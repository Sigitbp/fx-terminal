import http from 'http';
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { WebSocketServer, WebSocket } from 'ws';

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

const PORT = Number(process.env.PORT) || 3001;
const API_KEY = (process.env.TWELVEDATA_API_KEY || '').trim();
const REST_BASE_URL = 'https://api.twelvedata.com';
const WS_BASE_URL = 'wss://ws.twelvedata.com/v1/quotes/price';

const ALLOWED_INTERVALS = new Set([
  '1min',
  '5min',
  '15min',
  '30min',
  '1h',
  '4h',
  '1day',
  '1week',
]);

// Konfigurasi Exponential Backoff + Jitter
const BACKOFF_BASE_MS = 1000;
const BACKOFF_MAX_MS = 30000;

// ============================================================================
// RATE LIMITER SEDERHANA (MELINDUNGI KUOTA API PROVIDER)
// ============================================================================

const requestLogByIp = new Map();
const RATE_WINDOW_MS = 60_000;
const MAX_REQUESTS_PER_WINDOW = 30;

function rateLimitCandles(req, res, next) {
  const ip = req.ip || 'local';
  const now = Date.now();
  const timestamps = (requestLogByIp.get(ip) || []).filter(
    (ts) => now - ts < RATE_WINDOW_MS
  );

  if (timestamps.length >= MAX_REQUESTS_PER_WINDOW) {
    return res.status(429).json({
      error: 'Terlalu banyak permintaan dari klien. Coba lagi dalam beberapa detik.',
    });
  }

  timestamps.push(now);
  requestLogByIp.set(ip, timestamps);
  next();
}

// ============================================================================
// REST ENDPOINTS (/api/health & /api/candles)
// ============================================================================

app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    configured: Boolean(API_KEY),
    provider: process.env.MARKET_DATA_PROVIDER || 'demo',
    activeSubscriptions: Array.from(symbolSubscribers.keys()),
    upstreamState: upstreamWs ? upstreamWs.readyState : WebSocket.CLOSED,
  });
});

app.get('/api/candles', rateLimitCandles, async (req, res) => {
  if (!API_KEY) {
    return res.status(503).json({
      error: 'TWELVEDATA_API_KEY belum dikonfigurasi di file .env server.',
    });
  }

  const symbol = String(req.query.symbol || 'EUR/USD').trim().toUpperCase();
  const interval = String(req.query.interval || '1h').trim();
  const outputsize = Math.min(500, Math.max(10, Number(req.query.outputsize) || 250));

  if (!/^[A-Z]{3}\/[A-Z]{3}$/.test(symbol)) {
    return res.status(400).json({ error: 'Format simbol FX tidak valid (contoh: EUR/USD).' });
  }

  if (!ALLOWED_INTERVALS.has(interval)) {
    return res.status(400).json({ error: `Interval tidak didukung: ${interval}` });
  }

  try {
    const url = `${REST_BASE_URL}/time_series?symbol=${encodeURIComponent(
      symbol
    )}&interval=${encodeURIComponent(interval)}&outputsize=${outputsize}&apikey=${encodeURIComponent(
      API_KEY
    )}`;

    const response = await fetch(url);
    const data = await response.json();

    if (!response.ok || data.status === 'error') {
      const statusCode = response.status === 429 || data.code === 429 ? 429 : 502;
      return res.status(statusCode).json({
        error: data.message || `Provider mengembalikan status HTTP ${response.status}`,
      });
    }

    res.json(data);
  } catch {
    res.status(500).json({ error: 'Gagal menghubungi server penyedia data pasar.' });
  }
});

// ============================================================================
// WEBSOCKET RELAY (REFERENCE-COUNTING + EXPONENTIAL BACKOFF)
// ============================================================================

const server = http.createServer(app);
const wss = new WebSocketServer({ server });

// Map<symbol, Set<WebSocket>> untuk mencegah duplikasi subscription ke provider
const symbolSubscribers = new Map();
// WeakMap<WebSocket, Set<symbol>> untuk melacak simbol per tab browser
const clientSubscriptions = new WeakMap();

let upstreamWs = null;
let reconnectAttempt = 0;
let reconnectTimer = null;
let upstreamDisabledByPlan = false;

function computeBackoffWithJitter(attempt) {
  const expDelay = Math.min(BACKOFF_MAX_MS, BACKOFF_BASE_MS * Math.pow(2, attempt));
  const jitter = Math.floor(Math.random() * 600);
  return expDelay + jitter;
}

function broadcastToAllClients(payload) {
  const serialized = JSON.stringify(payload);
  wss.clients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(serialized);
    }
  });
}

function broadcastToSymbolSubscribers(symbol, payload) {
  const subs = symbolSubscribers.get(symbol);
  if (!subs || subs.size === 0) return;
  const serialized = JSON.stringify(payload);
  subs.forEach((client) => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(serialized);
    }
  });
}

function sendUpstreamAction(action, symbols) {
  if (!upstreamWs || upstreamWs.readyState !== WebSocket.OPEN || symbols.length === 0) return;
  upstreamWs.send(
    JSON.stringify({
      action,
      params: { symbols: symbols.join(',') },
    })
  );
}

function scheduleUpstreamReconnect() {
  if (reconnectTimer || symbolSubscribers.size === 0 || !API_KEY || upstreamDisabledByPlan) return;

  const delayMs = computeBackoffWithJitter(reconnectAttempt);
  reconnectAttempt += 1;

  broadcastToAllClients({
    type: 'status',
    status: 'RECONNECTING',
    attempt: reconnectAttempt,
    retryInMs: delayMs,
  });

  reconnectTimer = setTimeout(() => {
    reconnectTimer = null;
    connectUpstream();
  }, delayMs);
}

function connectUpstream() {
  if (!API_KEY) {
    broadcastToAllClients({
      type: 'status',
      status: 'DISCONNECTED',
      message: 'TWELVEDATA_API_KEY belum diatur di file .env server.',
    });
    return;
  }

  if (symbolSubscribers.size === 0 || upstreamDisabledByPlan) return;
  if (
    upstreamWs &&
    (upstreamWs.readyState === WebSocket.OPEN || upstreamWs.readyState === WebSocket.CONNECTING)
  ) {
    return;
  }

  // API key hanya dipakai di sisi server, tidak pernah terekspos ke browser
  const ws = new WebSocket(`${WS_BASE_URL}?apikey=${encodeURIComponent(API_KEY)}`);
  upstreamWs = ws;

  ws.on('open', () => {
    reconnectAttempt = 0;
    broadcastToAllClients({ type: 'status', status: 'LIVE' });
    sendUpstreamAction('subscribe', Array.from(symbolSubscribers.keys()));
  });

  ws.on('message', (raw) => {
    try {
      const msg = JSON.parse(raw.toString());

      // Event tick harga real-time
      if (msg.event === 'price' && msg.symbol && typeof msg.price === 'number') {
        const timestampUtc = msg.timestamp ? Number(msg.timestamp) * 1000 : Date.now();
        broadcastToSymbolSubscribers(msg.symbol, {
          type: 'tick',
          symbol: msg.symbol,
          price: msg.price,
          bid: typeof msg.bid === 'number' ? msg.bid : null,
          ask: typeof msg.ask === 'number' ? msg.ask : null,
          timestamp: timestampUtc,
        });
        return;
      }

      // Jika paket gratis menolak WebSocket stream, alihkan status ke DELAYED secara aman
      if (msg.event === 'subscribe-status' && msg.status === 'error') {
        upstreamDisabledByPlan = true;
        broadcastToAllClients({
          type: 'status',
          status: 'DELAYED',
          message:
            'WebSocket stream tidak tersedia pada paket API saat ini. Menggunakan data historis REST.',
        });
        ws.close();
      }
    } catch {
      // Abaikan payload non-JSON atau rusak dari upstream
    }
  });

  ws.on('close', () => {
    if (upstreamWs === ws) upstreamWs = null;
    if (!upstreamDisabledByPlan && symbolSubscribers.size > 0) {
      scheduleUpstreamReconnect();
    } else if (!upstreamDisabledByPlan) {
      broadcastToAllClients({ type: 'status', status: 'DISCONNECTED' });
    }
  });

  ws.on('error', () => {
    console.error('[WS Relay] Terjadi gangguan koneksi upstream ke penyedia data.');
  });
}

function subscribeClientSymbols(client, symbols) {
  const cleanSymbols = symbols
    .map((s) => String(s).trim().toUpperCase())
    .filter((s) => /^[A-Z]{3}\/[A-Z]{3}$/.test(s));

  if (!clientSubscriptions.has(client)) {
    clientSubscriptions.set(client, new Set());
  }
  const clientSet = clientSubscriptions.get(client);
  const newlyAdded = [];

  cleanSymbols.forEach((sym) => {
    if (clientSet.has(sym)) return;
    clientSet.add(sym);

    if (!symbolSubscribers.has(sym)) {
      symbolSubscribers.set(sym, new Set());
      newlyAdded.push(sym);
    }
    symbolSubscribers.get(sym).add(client);
  });

  if (!upstreamWs && symbolSubscribers.size > 0) {
    connectUpstream();
  } else if (newlyAdded.length > 0) {
    sendUpstreamAction('subscribe', newlyAdded);
  }
}

function unsubscribeClientSymbols(client, symbols) {
  const clientSet = clientSubscriptions.get(client);
  if (!clientSet) return;

  const removedFromUpstream = [];
  symbols.forEach((sym) => {
    if (!clientSet.has(sym)) return;
    clientSet.delete(sym);

    const subs = symbolSubscribers.get(sym);
    if (subs) {
      subs.delete(client);
      if (subs.size === 0) {
        symbolSubscribers.delete(sym);
        removedFromUpstream.push(sym);
      }
    }
  });

  if (removedFromUpstream.length > 0) {
    sendUpstreamAction('unsubscribe', removedFromUpstream);
  }

  if (symbolSubscribers.size === 0 && upstreamWs) {
    clearTimeout(reconnectTimer);
    reconnectTimer = null;
    upstreamWs.close();
    upstreamWs = null;
  }
}

wss.on('connection', (client) => {
  client.isAlive = true;
  client.on('pong', () => {
    client.isAlive = true;
  });

  const initialStatus = !API_KEY
    ? 'DISCONNECTED'
    : upstreamDisabledByPlan
    ? 'DELAYED'
    : upstreamWs?.readyState === WebSocket.OPEN
    ? 'LIVE'
    : 'RECONNECTING';

  client.send(JSON.stringify({ type: 'status', status: initialStatus }));

  client.on('message', (raw) => {
    try {
      const msg = JSON.parse(raw.toString());
      if (msg.action === 'subscribe' && Array.isArray(msg.symbols)) {
        subscribeClientSymbols(client, msg.symbols);
      } else if (msg.action === 'unsubscribe' && Array.isArray(msg.symbols)) {
        unsubscribeClientSymbols(client, msg.symbols);
      }
    } catch {
      client.send(JSON.stringify({ type: 'error', message: 'Format pesan WebSocket tidak valid.' }));
    }
  });

  client.on('close', () => {
    const clientSet = clientSubscriptions.get(client);
    if (clientSet) {
      unsubscribeClientSymbols(client, Array.from(clientSet));
    }
  });
});

const heartbeatInterval = setInterval(() => {
  wss.clients.forEach((client) => {
    if (client.isAlive === false) return client.terminate();
    client.isAlive = false;
    client.ping();
  });
}, 30_000);

wss.on('close', () => clearInterval(heartbeatInterval));

server.listen(PORT, () => {
  console.log(`FX Terminal Server aktif di http://localhost:${PORT}`);
});