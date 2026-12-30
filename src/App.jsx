import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {
  Activity,
  Search,
  Plus,
  Trash2,
  Eye,
  EyeOff,
  Settings,
  Sun,
  Moon,
  RefreshCw,
  ZoomIn,
  ZoomOut,
  Maximize2,
  TrendingUp,
  Minus,
  Square,
  Type,
  MousePointer,
  Sliders,
  ChevronUp,
  X,
  Check,
  AlertTriangle,
  Wifi,
  WifiOff,
  Layers,
  KeyRound,
} from 'lucide-react';

// ============================================================================
// 1. CONSTANTS, PAIRS & LOCALIZATION (EN / ID)
// ============================================================================

const FX_PAIRS = [
  { symbol: 'EUR/USD', name: 'Euro / US Dollar', base: 1.0852, decimals: 5, pip: 0.0001, spread: 0.00012 },
  { symbol: 'GBP/USD', name: 'British Pound / US Dollar', base: 1.2684, decimals: 5, pip: 0.0001, spread: 0.00015 },
  { symbol: 'USD/JPY', name: 'US Dollar / Japanese Yen', base: 154.25, decimals: 3, pip: 0.01, spread: 0.014 },
  { symbol: 'USD/CHF', name: 'US Dollar / Swiss Franc', base: 0.8842, decimals: 5, pip: 0.0001, spread: 0.00016 },
  { symbol: 'AUD/USD', name: 'Australian Dollar / US Dollar', base: 0.6545, decimals: 5, pip: 0.0001, spread: 0.00014 },
  { symbol: 'USD/CAD', name: 'US Dollar / Canadian Dollar', base: 1.3895, decimals: 5, pip: 0.0001, spread: 0.00015 },
  { symbol: 'NZD/USD', name: 'New Zealand Dollar / US Dollar', base: 0.5982, decimals: 5, pip: 0.0001, spread: 0.00017 },
  { symbol: 'EUR/GBP', name: 'Euro / British Pound', base: 0.8556, decimals: 5, pip: 0.0001, spread: 0.00015 },
  { symbol: 'EUR/JPY', name: 'Euro / Japanese Yen', base: 167.38, decimals: 3, pip: 0.01, spread: 0.018 },
  { symbol: 'GBP/JPY', name: 'British Pound / Japanese Yen', base: 195.62, decimals: 3, pip: 0.01, spread: 0.022 },
];

const TIMEFRAMES = [
  { id: '1m', label: '1m', tdInterval: '1min', seconds: 60 },
  { id: '5m', label: '5m', tdInterval: '5min', seconds: 300 },
  { id: '15m', label: '15m', tdInterval: '15min', seconds: 900 },
  { id: '30m', label: '30m', tdInterval: '30min', seconds: 1800 },
  { id: '1h', label: '1h', tdInterval: '1h', seconds: 3600 },
  { id: '4h', label: '4h', tdInterval: '4h', seconds: 14400 },
  { id: '1d', label: '1D', tdInterval: '1day', seconds: 86400 },
  { id: '1w', label: '1W', tdInterval: '1week', seconds: 604800 },
];

const INDICATOR_CATALOG = [
  {
    type: 'SMA',
    name: 'Simple Moving Average (SMA)',
    category: 'overlay',
    defaultParams: { period: 20 },
    color: '#38bdf8',
    formula: 'SMA = Sum(Close, n) / n',
  },
  {
    type: 'EMA',
    name: 'Exponential Moving Average (EMA)',
    category: 'overlay',
    defaultParams: { period: 20 },
    color: '#f59e0b',
    formula: 'EMA_t = Close_t * k + EMA_{t-1} * (1 - k), k = 2 / (n + 1)',
  },
  {
    type: 'WMA',
    name: 'Weighted Moving Average (WMA)',
    category: 'overlay',
    defaultParams: { period: 20 },
    color: '#a855f7',
    formula: 'WMA = Sum(Close_i * i) / (n * (n + 1) / 2)',
  },
  {
    type: 'BB',
    name: 'Bollinger Bands (BB)',
    category: 'overlay',
    defaultParams: { period: 20, stdDev: 2 },
    color: '#6366f1',
    formula: 'Mid = SMA(n), Upper/Lower = Mid +/- (k * StdDev(n))',
  },
  {
    type: 'RSI',
    name: 'Relative Strength Index (RSI)',
    category: 'oscillator',
    defaultParams: { period: 14 },
    color: '#ec4899',
    formula: 'RSI = 100 - (100 / (1 + AvgGain / AvgLoss))',
  },
  {
    type: 'MACD',
    name: 'MACD (12, 26, 9)',
    category: 'oscillator',
    defaultParams: { fast: 12, slow: 26, signal: 9 },
    color: '#06b6d4',
    formula: 'MACD = EMA(fast) - EMA(slow), Signal = EMA(MACD, signal)',
  },
  {
    type: 'ATR',
    name: 'Average True Range (ATR)',
    category: 'oscillator',
    defaultParams: { period: 14 },
    color: '#f97316',
    formula: 'TR = max(H-L, |H-PrevC|, |L-PrevC|), ATR = WilderSmooth(TR, n)',
  },
  {
    type: 'STOCH',
    name: 'Stochastic Oscillator',
    category: 'oscillator',
    defaultParams: { kPeriod: 14, kSlow: 3, dPeriod: 3 },
    color: '#10b981',
    formula: '%K = SMA((Close - Low_n) / (High_n - Low_n) * 100, kSlow), %D = SMA(%K, d)',
  },
];

const I18N = {
  en: {
    watchlist: 'Watchlist',
    marketInfo: 'Market Info',
    indicators: 'Indicators',
    addIndicator: 'Add Indicator',
    searchSymbol: 'Search FX pair...',
    searchIndicator: 'Search indicator...',
    bid: 'Bid',
    ask: 'Ask',
    spread: 'Spread',
    provider: 'Data Provider',
    status: 'Feed Status',
    autoUpdate: 'Auto-Update',
    lastUpdate: 'Last Update',
    candleCloseIn: 'Next Bar In',
    activeIndicators: 'Active Indicators',
    clearDrawings: 'Clear All',
    deleteSelected: 'Delete Selected',
    apiKeySettings: 'Twelve Data API Key',
    demoNotice: 'DEMO DATA: Enter your Twelve Data API key to load real market candles.',
    refreshData: 'Refresh Now',
    resetView: 'Reset View',
    bidAskLines: 'Bid/Ask',
    enterNote: 'Enter chart note text:',
    save: 'Connect Twelve Data',
    disconnect: 'Disconnect',
    cancel: 'Cancel',
  },
  id: {
    watchlist: 'Daftar Pantau',
    marketInfo: 'Info Pasar',
    indicators: 'Indikator',
    addIndicator: 'Tambah Indikator',
    searchSymbol: 'Cari pasangan FX...',
    searchIndicator: 'Cari indikator...',
    bid: 'Bid',
    ask: 'Ask',
    spread: 'Spread',
    provider: 'Penyedia Data',
    status: 'Status Data',
    autoUpdate: 'Update Otomatis',
    lastUpdate: 'Pembaruan Terakhir',
    candleCloseIn: 'Candle Baru Dalam',
    activeIndicators: 'Indikator Aktif',
    clearDrawings: 'Hapus Semua',
    deleteSelected: 'Hapus Terpilih',
    apiKeySettings: 'API Key Twelve Data',
    demoNotice: 'DATA DEMO: Masukkan API Key Twelve Data Anda untuk memuat data pasar asli.',
    refreshData: 'Muat Ulang Sekarang',
    resetView: 'Reset Tampilan',
    bidAskLines: 'Garis Bid/Ask',
    enterNote: 'Masukkan teks catatan grafik:',
    save: 'Hubungkan Twelve Data',
    disconnect: 'Putuskan',
    cancel: 'Batal',
  },
};

// ============================================================================
// 2. TIMEFRAME BUCKET, CANDLE AGGREGATION & COUNTDOWN HELPERS (UTC)
// ============================================================================

function getCandleBucketMs(timestampMs, tfSeconds) {
  const sec = Math.floor(timestampMs / 1000);
  if (tfSeconds === 604800) {
    const weekOffset = 4 * 86400;
    const alignedSec = Math.floor((sec + weekOffset) / 604800) * 604800 - weekOffset;
    return alignedSec * 1000;
  }
  return Math.floor(sec / tfSeconds) * tfSeconds * 1000;
}

function applyPriceUpdateToCandles(prevCandles, rawPrice, timestampMs, tfObj, decimals) {
  if (!prevCandles || prevCandles.length === 0) {
    return { candles: prevCandles, openedNewBar: false };
  }

  const price = Number(rawPrice.toFixed(decimals));
  const bucketMs = getCandleBucketMs(timestampMs, tfObj.seconds);
  const last = prevCandles[prevCandles.length - 1];

  if (bucketMs < last.time) {
    return { candles: prevCandles, openedNewBar: false };
  }

  if (bucketMs === last.time) {
    const next = [...prevCandles];
    next[next.length - 1] = {
      ...last,
      close: price,
      high: Number(Math.max(last.high, price).toFixed(decimals)),
      low: Number(Math.min(last.low, price).toFixed(decimals)),
    };
    return { candles: next, openedNewBar: false };
  }

  const newCandle = {
    time: bucketMs,
    open: price,
    high: price,
    low: price,
    close: price,
  };
  const appended = [...prevCandles, newCandle];
  const bounded = appended.length > 500 ? appended.slice(appended.length - 500) : appended;
  return { candles: bounded, openedNewBar: true };
}

function formatRemainingTime(nowMs, tfSeconds) {
  const currentBucketMs = getCandleBucketMs(nowMs, tfSeconds);
  const nextBucketMs = currentBucketMs + tfSeconds * 1000;
  const diffSec = Math.max(0, Math.floor((nextBucketMs - nowMs) / 1000));
  const hrs = Math.floor(diffSec / 3600);
  const mins = Math.floor((diffSec % 3600) / 60);
  const secs = diffSec % 60;
  if (hrs > 0) {
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

// ============================================================================
// 3. PURE TECHNICAL INDICATOR MODULES (INDEPENDENT OF REACT)
// ============================================================================

function calcSMA(values, period) {
  const p = Math.max(1, Math.floor(period));
  const out = new Array(values.length).fill(null);
  let sum = 0;
  for (let i = 0; i < values.length; i++) {
    sum += values[i];
    if (i >= p) sum -= values[i - p];
    if (i >= p - 1) out[i] = sum / p;
  }
  return out;
}

function calcEMA(values, period) {
  const p = Math.max(1, Math.floor(period));
  const out = new Array(values.length).fill(null);
  if (values.length < p) return out;
  const k = 2 / (p + 1);
  let sum = 0;
  for (let i = 0; i < p; i++) sum += values[i];
  let prev = sum / p;
  out[p - 1] = prev;
  for (let i = p; i < values.length; i++) {
    prev = values[i] * k + prev * (1 - k);
    out[i] = prev;
  }
  return out;
}

function calcWMA(values, period) {
  const p = Math.max(1, Math.floor(period));
  const out = new Array(values.length).fill(null);
  const denom = (p * (p + 1)) / 2;
  for (let i = p - 1; i < values.length; i++) {
    let weightedSum = 0;
    for (let j = 0; j < p; j++) {
      weightedSum += values[i - p + 1 + j] * (j + 1);
    }
    out[i] = weightedSum / denom;
  }
  return out;
}

function calcBollinger(values, period = 20, mult = 2) {
  const p = Math.max(2, Math.floor(period));
  const mid = calcSMA(values, p);
  const upper = new Array(values.length).fill(null);
  const lower = new Array(values.length).fill(null);
  for (let i = p - 1; i < values.length; i++) {
    let variance = 0;
    for (let j = 0; j < p; j++) {
      const diff = values[i - j] - mid[i];
      variance += diff * diff;
    }
    const sd = Math.sqrt(variance / p);
    upper[i] = mid[i] + mult * sd;
    lower[i] = mid[i] - mult * sd;
  }
  return { upper, middle: mid, lower };
}

function calcRSI(values, period = 14) {
  const p = Math.max(1, Math.floor(period));
  const out = new Array(values.length).fill(null);
  if (values.length <= p) return out;
  let gainSum = 0;
  let lossSum = 0;
  for (let i = 1; i <= p; i++) {
    const diff = values[i] - values[i - 1];
    if (diff >= 0) gainSum += diff;
    else lossSum -= diff;
  }
  let avgGain = gainSum / p;
  let avgLoss = lossSum / p;
  out[p] = avgLoss === 0 ? 100 : 100 - 100 / (1 + avgGain / avgLoss);

  for (let i = p + 1; i < values.length; i++) {
    const diff = values[i] - values[i - 1];
    const gain = diff > 0 ? diff : 0;
    const loss = diff < 0 ? -diff : 0;
    avgGain = (avgGain * (p - 1) + gain) / p;
    avgLoss = (avgLoss * (p - 1) + loss) / p;
    out[i] = avgLoss === 0 ? 100 : 100 - 100 / (1 + avgGain / avgLoss);
  }
  return out;
}

function calcMACD(values, fast = 12, slow = 26, signal = 9) {
  const emaFast = calcEMA(values, fast);
  const emaSlow = calcEMA(values, slow);
  const macdLine = values.map((_, i) =>
    emaFast[i] !== null && emaSlow[i] !== null ? emaFast[i] - emaSlow[i] : null
  );
  const validStart = macdLine.findIndex((v) => v !== null);
  const signalLine = new Array(values.length).fill(null);
  const histogram = new Array(values.length).fill(null);

  if (validStart !== -1) {
    const validSlice = macdLine.slice(validStart);
    const sigSlice = calcEMA(validSlice, signal);
    for (let i = 0; i < sigSlice.length; i++) {
      if (sigSlice[i] !== null) {
        const idx = validStart + i;
        signalLine[idx] = sigSlice[i];
        histogram[idx] = macdLine[idx] - sigSlice[i];
      }
    }
  }
  return { macd: macdLine, signal: signalLine, histogram };
}

function calcATR(candles, period = 14) {
  const p = Math.max(1, Math.floor(period));
  const out = new Array(candles.length).fill(null);
  if (candles.length <= p) return out;
  const tr = candles.map((c, i) => {
    if (i === 0) return c.high - c.low;
    const prevClose = candles[i - 1].close;
    return Math.max(c.high - c.low, Math.abs(c.high - prevClose), Math.abs(c.low - prevClose));
  });
  let sum = 0;
  for (let i = 1; i <= p; i++) sum += tr[i];
  let atr = sum / p;
  out[p] = atr;
  for (let i = p + 1; i < candles.length; i++) {
    atr = (atr * (p - 1) + tr[i]) / p;
    out[i] = atr;
  }
  return out;
}

function calcStochastic(candles, kPeriod = 14, kSlow = 3, dPeriod = 3) {
  const kp = Math.max(1, Math.floor(kPeriod));
  const rawK = new Array(candles.length).fill(null);
  for (let i = kp - 1; i < candles.length; i++) {
    let highest = -Infinity;
    let lowest = Infinity;
    for (let j = 0; j < kp; j++) {
      highest = Math.max(highest, candles[i - j].high);
      lowest = Math.min(lowest, candles[i - j].low);
    }
    const range = highest - lowest;
    rawK[i] = range === 0 ? 50 : ((candles[i].close - lowest) / range) * 100;
  }
  const validStart = rawK.findIndex((v) => v !== null);
  const kLine = new Array(candles.length).fill(null);
  const dLine = new Array(candles.length).fill(null);
  if (validStart !== -1) {
    const smoothK = calcSMA(rawK.slice(validStart), kSlow);
    for (let i = 0; i < smoothK.length; i++) {
      if (smoothK[i] !== null) kLine[validStart + i] = smoothK[i];
    }
    const kStart = kLine.findIndex((v) => v !== null);
    if (kStart !== -1) {
      const smoothD = calcSMA(kLine.slice(kStart), dPeriod);
      for (let i = 0; i < smoothD.length; i++) {
        if (smoothD[i] !== null) dLine[kStart + i] = smoothD[i];
      }
    }
  }
  return { k: kLine, d: dLine };
}

function computeIndicatorData(candles, indicator) {
  const closes = candles.map((c) => c.close);
  const { type, params } = indicator;
  switch (type) {
    case 'SMA':
      return { values: calcSMA(closes, params.period || 20) };
    case 'EMA':
      return { values: calcEMA(closes, params.period || 20) };
    case 'WMA':
      return { values: calcWMA(closes, params.period || 20) };
    case 'BB':
      return calcBollinger(closes, params.period || 20, params.stdDev || 2);
    case 'RSI':
      return { values: calcRSI(closes, params.period || 14) };
    case 'MACD':
      return calcMACD(closes, params.fast || 12, params.slow || 26, params.signal || 9);
    case 'ATR':
      return { values: calcATR(candles, params.period || 14) };
    case 'STOCH':
      return calcStochastic(candles, params.kPeriod || 14, params.kSlow || 3, params.dPeriod || 3);
    default:
      return { values: [] };
  }
}

// ============================================================================
// 4. DETERMINISTIC DEMO FALLBACK & TWELVE DATA NORMALIZER
// ============================================================================

function hashString(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function generateDeterministicCandles(symbol, timeframeId, count = 260) {
  const pair = FX_PAIRS.find((p) => p.symbol === symbol) || FX_PAIRS[0];
  const tf = TIMEFRAMES.find((t) => t.id === timeframeId) || TIMEFRAMES[4];
  const rng = mulberry32(hashString(`${symbol}__${timeframeId}`));

  const anchorMs = getCandleBucketMs(Date.now(), tf.seconds);
  const stepMs = tf.seconds * 1000;
  const volScale = pair.pip * Math.sqrt(tf.seconds / 60) * 1.4;

  const candles = [];
  let price = pair.base * (0.992 + rng() * 0.016);

  for (let i = count - 1; i >= 0; i--) {
    const time = anchorMs - i * stepMs;
    const drift = (pair.base - price) * 0.025;
    const change = (rng() - 0.495) * volScale * 2.2 + drift;
    const open = price;
    const close = Math.max(pair.pip * 10, open + change);
    const wickUp = rng() * volScale * 1.3;
    const wickDown = rng() * volScale * 1.3;
    const high = Math.max(open, close) + wickUp;
    const low = Math.min(open, close) - wickDown;

    candles.push({
      time,
      open: Number(open.toFixed(pair.decimals)),
      high: Number(high.toFixed(pair.decimals)),
      low: Number(low.toFixed(pair.decimals)),
      close: Number(close.toFixed(pair.decimals)),
    });
    price = close;
  }
  return candles;
}

function normalizeTwelveDataCandles(payload, decimals = 5) {
  if (!payload || !Array.isArray(payload.values)) {
    throw new Error(payload?.message || 'Payload Twelve Data tidak valid');
  }
  const seen = new Set();
  const normalized = [];
  for (let i = payload.values.length - 1; i >= 0; i--) {
    const row = payload.values[i];
    const iso = row.datetime.includes(' ') ? row.datetime.replace(' ', 'T') + 'Z' : row.datetime + 'T00:00:00Z';
    const time = Date.parse(iso);
    if (Number.isNaN(time) || seen.has(time)) continue;
    seen.add(time);
    normalized.push({
      time,
      open: Number(Number(row.open).toFixed(decimals)),
      high: Number(Number(row.high).toFixed(decimals)),
      low: Number(Number(row.low).toFixed(decimals)),
      close: Number(Number(row.close).toFixed(decimals)),
    });
  }
  normalized.sort((a, b) => a.time - b.time);
  return normalized;
}

// ============================================================================
// 5. STORAGE HELPERS
// ============================================================================

const STORAGE_KEY = 'fx_terminal_v1_state';
const SESSION_KEY_NAME = 'fx_terminal_td_session_key';

function loadSavedState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function loadSessionApiKey() {
  try {
    return sessionStorage.getItem(SESSION_KEY_NAME) || '';
  } catch {
    return '';
  }
}

// ============================================================================
// 6. MAIN APPLICATION COMPONENT
// ============================================================================

export default function App() {
  const saved = useMemo(() => loadSavedState(), []);

  // Workspace & UI state
  const [theme, setTheme] = useState(saved?.theme || 'dark');
  const [lang, setLang] = useState(saved?.lang || 'id');
  const [symbol, setSymbol] = useState(saved?.symbol || 'EUR/USD');
  const [timeframe, setTimeframe] = useState(saved?.timeframe || '1h');
  const [chartType, setChartType] = useState(saved?.chartType || 'candlestick');
  const [showBidAsk, setShowBidAsk] = useState(saved?.showBidAsk ?? true);
  const [mobilePanel, setMobilePanel] = useState('chart');

  // Watchlist state
  const [watchlist, setWatchlist] = useState(
    saved?.watchlist || ['EUR/USD', 'GBP/USD', 'USD/JPY', 'USD/CHF', 'AUD/USD', 'USD/CAD', 'NZD/USD']
  );
  const [symbolSearch, setSymbolSearch] = useState('');
  const [showSymbolDropdown, setShowSymbolDropdown] = useState(false);

  // Indicators state
  const [indicators, setIndicators] = useState(
    saved?.indicators || [
      { id: 'ind_ema_20', type: 'EMA', params: { period: 20 }, visible: true, color: '#f59e0b' },
      { id: 'ind_rsi_14', type: 'RSI', params: { period: 14 }, visible: true, color: '#ec4899' },
    ]
  );
  const [showIndicatorModal, setShowIndicatorModal] = useState(false);
  const [indicatorSearch, setIndicatorSearch] = useState('');
  const [editingIndicatorId, setEditingIndicatorId] = useState(null);

  // Drawings state (keyed by symbol)
  const [drawingsBySymbol, setDrawingsBySymbol] = useState(saved?.drawingsBySymbol || {});
  const [activeTool, setActiveTool] = useState('cursor');
  const [selectedDrawingId, setSelectedDrawingId] = useState(null);
  const [draftDrawing, setDraftDrawing] = useState(null);

  // Twelve Data Direct API Key & Auto-Polling state
  const [apiKey, setApiKey] = useState(() => loadSessionApiKey());
  const [draftApiKey, setDraftApiKey] = useState(() => loadSessionApiKey());
  const [showApiKeyText, setShowApiKeyText] = useState(false);
  const [autoIntervalSec, setAutoIntervalSec] = useState(saved?.autoIntervalSec ?? 15);
  const [isTabVisible, setIsTabVisible] = useState(true);
  const [isPollingNow, setIsPollingNow] = useState(false);
  const [feedStatus, setFeedStatus] = useState(() => (loadSessionApiKey() ? 'DELAYED' : 'DEMO'));
  const [providerError, setProviderError] = useState('');
  const [showProviderModal, setShowProviderModal] = useState(false);
  const [lastUpdateTs, setLastUpdateTs] = useState(Date.now());
  const [nowClockMs, setNowClockMs] = useState(Date.now());

  // Chart data & viewport state
  const [candles, setCandles] = useState([]);
  const [quotesMap, setQuotesMap] = useState(() => {
    const initial = {};
    FX_PAIRS.forEach((p) => {
      const demo = generateDeterministicCandles(p.symbol, '1d', 30);
      const last = demo[demo.length - 1];
      const prev = demo[demo.length - 2] || last;
      initial[p.symbol] = {
        price: last.close,
        prevClose: prev.close,
        bid: Number((last.close - p.spread / 2).toFixed(p.decimals)),
        ask: Number((last.close + p.spread / 2).toFixed(p.decimals)),
      };
    });
    return initial;
  });
  const [isLoadingCandles, setIsLoadingCandles] = useState(false);
  const [visibleCount, setVisibleCount] = useState(85);
  const [rightOffset, setRightOffset] = useState(0);
  const [crosshair, setCrosshair] = useState(null);

  const canvasRef = useRef(null);
  const containerRef = useRef(null);
  const chartGeomRef = useRef(null);
  const dragStateRef = useRef(null);
  const rightOffsetRef = useRef(rightOffset);

  useEffect(() => {
    rightOffsetRef.current = rightOffset;
  }, [rightOffset]);

  const t = I18N[lang] || I18N.id;
  const pairMeta = useMemo(() => FX_PAIRS.find((p) => p.symbol === symbol) || FX_PAIRS[0], [symbol]);
  const tfMeta = useMemo(() => TIMEFRAMES.find((item) => item.id === timeframe) || TIMEFRAMES[4], [timeframe]);
  const symbolDrawings = useMemo(() => drawingsBySymbol[symbol] || [], [drawingsBySymbol, symbol]);

  // Simpan preferensi ruang kerja ke localStorage (tanpa API Key)
  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          theme,
          lang,
          symbol,
          timeframe,
          chartType,
          showBidAsk,
          autoIntervalSec,
          watchlist,
          indicators,
          drawingsBySymbol,
        })
      );
    } catch {
      // Abaikan jika penyimpanan penuh
    }
  }, [theme, lang, symbol, timeframe, chartType, showBidAsk, autoIntervalSec, watchlist, indicators, drawingsBySymbol]);

  // Deteksi visibilitas tab browser untuk menghemat kuota API otomatis
  useEffect(() => {
    const handleVisibility = () => setIsTabVisible(document.visibilityState === 'visible');
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, []);

  // Jam hitung mundur pergantian interval candle
  useEffect(() => {
    const clock = setInterval(() => setNowClockMs(Date.now()), 1000);
    return () => clearInterval(clock);
  }, []);

  // Muat riwayat candlestick awal saat simbol, timeframe, atau API Key berubah
  const loadMarketData = useCallback(async () => {
    setIsLoadingCandles(true);
    setProviderError('');
    const currentTf = TIMEFRAMES.find((item) => item.id === timeframe) || TIMEFRAMES[4];
    const cleanKey = apiKey.trim();

    if (!cleanKey) {
      const demoData = generateDeterministicCandles(symbol, timeframe, 260);
      setCandles(demoData);
      setFeedStatus('DEMO');
      setLastUpdateTs(Date.now());
      setIsLoadingCandles(false);
      return;
    }

    try {
      const url = `https://api.twelvedata.com/time_series?symbol=${encodeURIComponent(
        symbol
      )}&interval=${encodeURIComponent(currentTf.tdInterval)}&outputsize=250&apikey=${encodeURIComponent(
        cleanKey
      )}`;

      const res = await fetch(url);
      const data = await res.json();

      if (!res.ok || data.status === 'error') {
        throw new Error(data.message || `Twelve Data HTTP ${res.status}`);
      }

      const normalized = normalizeTwelveDataCandles(data, pairMeta.decimals);
      if (normalized.length === 0) {
        throw new Error('Twelve Data mengembalikan 0 candle untuk simbol ini.');
      }

      setCandles(normalized);
      const last = normalized[normalized.length - 1];
      const prevBar = normalized[normalized.length - 2] || last;

      setQuotesMap((prev) => ({
        ...prev,
        [symbol]: {
          price: last.close,
          prevClose: prevBar.close,
          bid: Number((last.close - pairMeta.spread / 2).toFixed(pairMeta.decimals)),
          ask: Number((last.close + pairMeta.spread / 2).toFixed(pairMeta.decimals)),
        },
      }));

      setFeedStatus('DELAYED');
      setLastUpdateTs(Date.now());
    } catch (err) {
      const isNetworkBlocked =
        err instanceof TypeError || String(err.message).toLowerCase().includes('failed to fetch');
      const friendlyMsg = isNetworkBlocked
        ? 'Gagal menjangkau api.twelvedata.com (periksa koneksi internet, VPN, atau ekstensi AdBlock/CORS).'
        : err.message || 'Gagal memuat data dari Twelve Data';

      setProviderError(friendlyMsg);
      setFeedStatus('DEMO');
      setCandles(generateDeterministicCandles(symbol, timeframe, 260));
    } finally {
      setIsLoadingCandles(false);
    }
  }, [apiKey, symbol, timeframe, pairMeta]);

  useEffect(() => {
    loadMarketData();
  }, [loadMarketData]);

  // ==========================================================================
  // AUTO-POLLING BERKALA TANPA REFRESH MANUAL (ENDPOINT RINGAN /price)
  // ==========================================================================

  useEffect(() => {
    const cleanKey = apiKey.trim();
    if (!cleanKey || autoIntervalSec <= 0 || !isTabVisible) return;

    let isCancelled = false;

    const pollLatestPrice = async () => {
      if (isCancelled) return;
      setIsPollingNow(true);
      try {
        const url = `https://api.twelvedata.com/price?symbol=${encodeURIComponent(
          symbol
        )}&apikey=${encodeURIComponent(cleanKey)}`;

        const res = await fetch(url);
        const data = await res.json();
        if (isCancelled) return;

        if (!res.ok || data.status === 'error' || !data.price) {
          const isRateLimit = res.status === 429 || data.code === 429;
          setProviderError(
            isRateLimit
              ? 'Batas kuota API per menit tercapai. Menunggu siklus berikutnya...'
              : data.message || `Gagal memperbarui harga (HTTP ${res.status})`
          );
          return;
        }

        const latestPrice = Number(data.price);
        if (Number.isNaN(latestPrice)) return;

        const nowMs = Date.now();
        const cleanPrice = Number(latestPrice.toFixed(pairMeta.decimals));

        setProviderError('');
        setFeedStatus('DELAYED');
        setLastUpdateTs(nowMs);

        setQuotesMap((prev) => ({
          ...prev,
          [symbol]: {
            ...(prev[symbol] || { prevClose: cleanPrice }),
            price: cleanPrice,
            bid: Number((cleanPrice - pairMeta.spread / 2).toFixed(pairMeta.decimals)),
            ask: Number((cleanPrice + pairMeta.spread / 2).toFixed(pairMeta.decimals)),
          },
        }));

        setCandles((prevCandles) => {
          const { candles: updatedCandles, openedNewBar } = applyPriceUpdateToCandles(
            prevCandles,
            cleanPrice,
            nowMs,
            tfMeta,
            pairMeta.decimals
          );
          if (openedNewBar && rightOffsetRef.current > 0) {
            setRightOffset((off) => off + 1);
          }
          return updatedCandles;
        });
      } catch {
        if (!isCancelled) {
          setProviderError('Gangguan jaringan sementara saat auto-update.');
        }
      } finally {
        if (!isCancelled) setIsPollingNow(false);
      }
    };

    const timer = setInterval(pollLatestPrice, autoIntervalSec * 1000);
    return () => {
      isCancelled = true;
      clearInterval(timer);
    };
  }, [apiKey, autoIntervalSec, isTabVisible, symbol, pairMeta, tfMeta]);

  // Hitung seluruh indikator aktif
  const computedIndicators = useMemo(() => {
    return indicators.map((ind) => ({
      ...ind,
      meta: INDICATOR_CATALOG.find((c) => c.type === ind.type),
      data: ind.visible ? computeIndicatorData(candles, ind) : null,
    }));
  }, [candles, indicators]);

  // Shortcut keyboard (Delete untuk menghapus gambar terpilih, Escape untuk batal)
  useEffect(() => {
    const onKeyDown = (e) => {
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) return;
      if ((e.key === 'Delete' || e.key === 'Backspace') && selectedDrawingId) {
        setDrawingsBySymbol((prev) => ({
          ...prev,
          [symbol]: (prev[symbol] || []).filter((d) => d.id !== selectedDrawingId),
        }));
        setSelectedDrawingId(null);
      } else if (e.key === 'Escape') {
        setActiveTool('cursor');
        setDraftDrawing(null);
        setSelectedDrawingId(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedDrawingId, symbol]);

  // ============================================================================
  // 7. HIGH-DPI MULTI-PANE CANVAS RENDERER
  // ============================================================================

  const renderChart = useCallback(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container || candles.length === 0) return;

    const rect = container.getBoundingClientRect();
    const width = Math.max(300, Math.floor(rect.width));
    const height = Math.max(260, Math.floor(rect.height));
    const dpr = window.devicePixelRatio || 1;

    if (canvas.width !== width * dpr || canvas.height !== height * dpr) {
      canvas.width = width * dpr;
      canvas.height = height * dpr;
    }

    const ctx = canvas.getContext('2d');
    ctx.save();
    ctx.scale(dpr, dpr);

    const isDark = theme === 'dark';
    const colors = {
      bg: isDark ? '#0b0f19' : '#ffffff',
      grid: isDark ? '#1a2234' : '#e2e8f0',
      border: isDark ? '#263044' : '#cbd5e1',
      text: isDark ? '#94a3b8' : '#475569',
      textStrong: isDark ? '#f1f5f9' : '#0f172a',
      bull: '#10b981',
      bear: '#ef4444',
      line: '#38bdf8',
      crosshair: isDark ? '#64748b' : '#94a3b8',
      badgeBg: isDark ? '#1e293b' : '#e2e8f0',
    };

    ctx.fillStyle = colors.bg;
    ctx.fillRect(0, 0, width, height);

    const axisRightW = 72;
    const axisBottomH = 26;
    const plotW = Math.max(100, width - axisRightW);
    const totalPlotH = Math.max(120, height - axisBottomH);

    const activeOverlays = computedIndicators.filter((i) => i.visible && i.meta?.category === 'overlay');
    const activeOscillators = computedIndicators.filter((i) => i.visible && i.meta?.category === 'oscillator');

    const oscCount = activeOscillators.length;
    const oscTotalRatio = oscCount === 0 ? 0 : Math.min(0.52, oscCount * 0.19);
    const mainH = Math.floor(totalPlotH * (1 - oscTotalRatio));
    const singleOscH = oscCount > 0 ? Math.floor((totalPlotH - mainH) / oscCount) : 0;

    const clampedVisible = Math.max(15, Math.min(candles.length, visibleCount));
    const maxOffset = Math.max(0, candles.length - clampedVisible);
    const clampedOffset = Math.max(0, Math.min(maxOffset, rightOffset));
    const endIdx = candles.length - clampedOffset;
    const startIdx = Math.max(0, endIdx - clampedVisible);
    const rightMarginSlots = clampedOffset === 0 ? 3 : 0;
    const totalSlots = endIdx - startIdx + rightMarginSlots;
    const stepX = plotW / Math.max(1, totalSlots);

    const idxToX = (idx) => (idx - startIdx + 0.5) * stepX;
    const xToIdx = (x) => Math.round(x / stepX - 0.5 + startIdx);

    let minPrice = Infinity;
    let maxPrice = -Infinity;
    for (let i = startIdx; i < endIdx; i++) {
      const c = candles[i];
      minPrice = Math.min(minPrice, c.low);
      maxPrice = Math.max(maxPrice, c.high);
      activeOverlays.forEach((ov) => {
        if (ov.type === 'BB' && ov.data) {
          if (ov.data.upper[i] !== null) maxPrice = Math.max(maxPrice, ov.data.upper[i]);
          if (ov.data.lower[i] !== null) minPrice = Math.min(minPrice, ov.data.lower[i]);
        } else if (ov.data?.values?.[i] !== null && ov.data?.values?.[i] !== undefined) {
          maxPrice = Math.max(maxPrice, ov.data.values[i]);
          minPrice = Math.min(minPrice, ov.data.values[i]);
        }
      });
    }

    if (!Number.isFinite(minPrice) || !Number.isFinite(maxPrice) || minPrice === maxPrice) {
      minPrice = pairMeta.base - pairMeta.pip * 20;
      maxPrice = pairMeta.base + pairMeta.pip * 20;
    }
    const padPrice = (maxPrice - minPrice) * 0.08;
    minPrice -= padPrice;
    maxPrice += padPrice;

    const priceToY = (price) => {
      const ratio = (price - minPrice) / (maxPrice - minPrice);
      return mainH - ratio * (mainH - 28) - 10;
    };
    const yToPrice = (y) => {
      const ratio = (mainH - 10 - y) / (mainH - 28);
      return minPrice + ratio * (maxPrice - minPrice);
    };

    chartGeomRef.current = {
      plotW,
      mainH,
      totalPlotH,
      startIdx,
      endIdx,
      stepX,
      idxToX,
      xToIdx,
      priceToY,
      yToPrice,
    };

    // Grid horizontal & label harga
    ctx.font = '11px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textBaseline = 'middle';
    const priceGridCount = 6;
    for (let g = 0; g <= priceGridCount; g++) {
      const p = minPrice + ((maxPrice - minPrice) * g) / priceGridCount;
      const y = Math.round(priceToY(p)) + 0.5;
      if (y < 14 || y > mainH - 6) continue;
      ctx.strokeStyle = colors.grid;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(plotW, y);
      ctx.stroke();

      ctx.fillStyle = colors.text;
      ctx.fillText(p.toFixed(pairMeta.decimals), plotW + 6, y);
    }

    // Grid vertikal & sumbu waktu bawah
    const labelEvery = Math.max(1, Math.floor(85 / stepX));
    for (let i = startIdx; i < endIdx; i++) {
      if ((i - startIdx) % labelEvery !== 0) continue;
      const x = Math.round(idxToX(i)) + 0.5;
      ctx.strokeStyle = colors.grid;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, totalPlotH);
      ctx.stroke();

      const d = new Date(candles[i].time);
      const timeStr =
        timeframe === '1d' || timeframe === '1w'
          ? d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
          : d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit', hour12: false });
      ctx.fillStyle = colors.text;
      ctx.fillText(timeStr, Math.max(2, x - 18), totalPlotH + 14);
    }

    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, plotW, mainH);
    ctx.clip();

    // Render Candlestick / OHLC / Line / Area
    const candleW = Math.max(2, Math.min(22, stepX * 0.68));
    if (chartType === 'candlestick' || chartType === 'bar') {
      for (let i = startIdx; i < endIdx; i++) {
        const c = candles[i];
        const x = idxToX(i);
        const isBull = c.close >= c.open;
        const col = isBull ? colors.bull : colors.bear;
        const yOpen = priceToY(c.open);
        const yClose = priceToY(c.close);
        const yHigh = priceToY(c.high);
        const yLow = priceToY(c.low);

        ctx.strokeStyle = col;
        ctx.fillStyle = col;
        ctx.lineWidth = 1.2;

        ctx.beginPath();
        ctx.moveTo(x, yHigh);
        ctx.lineTo(x, yLow);
        ctx.stroke();

        if (chartType === 'candlestick') {
          const top = Math.min(yOpen, yClose);
          const bodyH = Math.max(1.5, Math.abs(yClose - yOpen));
          ctx.fillRect(x - candleW / 2, top, candleW, bodyH);
        } else {
          const tick = Math.max(3, candleW / 2);
          ctx.beginPath();
          ctx.moveTo(x - tick, yOpen);
          ctx.lineTo(x, yOpen);
          ctx.moveTo(x, yClose);
          ctx.lineTo(x + tick, yClose);
          ctx.stroke();
        }
      }
    } else {
      ctx.beginPath();
      let started = false;
      for (let i = startIdx; i < endIdx; i++) {
        const x = idxToX(i);
        const y = priceToY(candles[i].close);
        if (!started) {
          ctx.moveTo(x, y);
          started = true;
        } else {
          ctx.lineTo(x, y);
        }
      }
      ctx.strokeStyle = colors.line;
      ctx.lineWidth = 2;
      ctx.stroke();

      if (chartType === 'area' && endIdx > startIdx) {
        ctx.lineTo(idxToX(endIdx - 1), mainH);
        ctx.lineTo(idxToX(startIdx), mainH);
        ctx.closePath();
        const grad = ctx.createLinearGradient(0, 0, 0, mainH);
        grad.addColorStop(0, 'rgba(56, 189, 248, 0.28)');
        grad.addColorStop(1, 'rgba(56, 189, 248, 0.01)');
        ctx.fillStyle = grad;
        ctx.fill();
      }
    }

    // Render Indikator Overlay
    const drawLineSeries = (arr, strokeColor, lineWidth = 1.5, dash = []) => {
      ctx.save();
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = lineWidth;
      ctx.setLineDash(dash);
      ctx.beginPath();
      let active = false;
      for (let i = startIdx; i < endIdx; i++) {
        const val = arr?.[i];
        if (val === null || val === undefined) {
          active = false;
          continue;
        }
        const x = idxToX(i);
        const y = priceToY(val);
        if (!active) {
          ctx.moveTo(x, y);
          active = true;
        } else {
          ctx.lineTo(x, y);
        }
      }
      ctx.stroke();
      ctx.restore();
    };

    activeOverlays.forEach((ov) => {
      if (ov.type === 'BB' && ov.data) {
        drawLineSeries(ov.data.upper, ov.color, 1.2, [4, 3]);
        drawLineSeries(ov.data.middle, ov.color, 1.4);
        drawLineSeries(ov.data.lower, ov.color, 1.2, [4, 3]);
      } else if (ov.data?.values) {
        drawLineSeries(ov.data.values, ov.color, 1.6);
      }
    });

    // Garis Harga Terakhir & Bid/Ask
    const latestCandle = candles[candles.length - 1];
    const quote = quotesMap[symbol];
    if (latestCandle) {
      const yLast = priceToY(latestCandle.close);
      ctx.save();
      ctx.strokeStyle = latestCandle.close >= latestCandle.open ? colors.bull : colors.bear;
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, yLast);
      ctx.lineTo(plotW, yLast);
      ctx.stroke();
      ctx.restore();

      if (showBidAsk && quote) {
        const yAsk = priceToY(quote.ask);
        const yBid = priceToY(quote.bid);
        ctx.save();
        ctx.setLineDash([2, 3]);
        ctx.lineWidth = 1;
        ctx.strokeStyle = 'rgba(239, 68, 68, 0.55)';
        ctx.beginPath();
        ctx.moveTo(0, yAsk);
        ctx.lineTo(plotW, yAsk);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(16, 185, 129, 0.55)';
        ctx.beginPath();
        ctx.moveTo(0, yBid);
        ctx.lineTo(plotW, yBid);
        ctx.stroke();
        ctx.restore();
      }
    }

    // Render Anotasi Gambar Pengguna
    const allDrawings = draftDrawing ? [...symbolDrawings, draftDrawing] : symbolDrawings;
    allDrawings.forEach((d) => {
      const isSelected = d.id === selectedDrawingId;
      ctx.save();
      ctx.strokeStyle = isSelected ? '#facc15' : d.color || '#38bdf8';
      ctx.fillStyle = isSelected ? '#facc15' : d.color || '#38bdf8';
      ctx.lineWidth = isSelected ? 2.2 : 1.6;

      const x1 = idxToX(d.p1.idx);
      const y1 = priceToY(d.p1.price);
      const x2 = d.p2 ? idxToX(d.p2.idx) : x1;
      const y2 = d.p2 ? priceToY(d.p2.price) : y1;

      if (d.type === 'trendline') {
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
        if (isSelected) {
          ctx.fillRect(x1 - 3, y1 - 3, 6, 6);
          ctx.fillRect(x2 - 3, y2 - 3, 6, 6);
        }
      } else if (d.type === 'hline') {
        ctx.beginPath();
        ctx.moveTo(0, y1);
        ctx.lineTo(plotW, y1);
        ctx.stroke();
      } else if (d.type === 'vline') {
        ctx.beginPath();
        ctx.moveTo(x1, 0);
        ctx.lineTo(x1, mainH);
        ctx.stroke();
      } else if (d.type === 'rect') {
        const rx = Math.min(x1, x2);
        const ry = Math.min(y1, y2);
        const rw = Math.abs(x2 - x1);
        const rh = Math.abs(y2 - y1);
        ctx.fillStyle = isSelected ? 'rgba(250, 204, 21, 0.16)' : 'rgba(56, 189, 248, 0.14)';
        ctx.fillRect(rx, ry, rw, rh);
        ctx.strokeRect(rx, ry, rw, rh);
      } else if (d.type === 'text') {
        ctx.font = 'bold 12px system-ui, sans-serif';
        ctx.fillText(d.label || 'Note', x1 + 4, y1 - 4);
        ctx.fillRect(x1 - 2, y1 - 2, 4, 4);
      }
      ctx.restore();
    });

    ctx.restore(); // Akhiri clip panel utama

    // Lencana Harga Terkini + Hitung Mundur Candle Baru pada Sumbu Y Kanan
    if (latestCandle) {
      const yLast = Math.max(14, Math.min(mainH - 14, priceToY(latestCandle.close)));
      ctx.fillStyle = latestCandle.close >= latestCandle.open ? colors.bull : colors.bear;
      ctx.fillRect(plotW + 1, yLast - 13, axisRightW - 2, 26);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 11px ui-monospace, monospace';
      ctx.fillText(latestCandle.close.toFixed(pairMeta.decimals), plotW + 6, yLast - 4);
      ctx.font = '9px ui-monospace, monospace';
      ctx.fillStyle = 'rgba(255,255,255,0.88)';
      ctx.fillText(formatRemainingTime(nowClockMs, tfMeta.seconds), plotW + 6, yLast + 7);
    }

    // Render Sub-Panel Osilator Terpisah
    activeOscillators.forEach((osc, oIdx) => {
      const paneTop = mainH + oIdx * singleOscH;
      const paneBottom = paneTop + singleOscH;
      const innerTop = paneTop + 20;
      const innerH = Math.max(24, singleOscH - 26);

      ctx.strokeStyle = colors.border;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, paneTop + 0.5);
      ctx.lineTo(width, paneTop + 0.5);
      ctx.stroke();

      let oMin = Infinity;
      let oMax = -Infinity;

      if (osc.type === 'RSI' || osc.type === 'STOCH') {
        oMin = 0;
        oMax = 100;
      } else if (osc.type === 'MACD' && osc.data) {
        for (let i = startIdx; i < endIdx; i++) {
          [osc.data.macd[i], osc.data.signal[i], osc.data.histogram[i]].forEach((v) => {
            if (v !== null && v !== undefined) {
              oMin = Math.min(oMin, v);
              oMax = Math.max(oMax, v);
            }
          });
        }
        const absMax = Math.max(Math.abs(oMin), Math.abs(oMax), 0.0001);
        oMin = -absMax * 1.15;
        oMax = absMax * 1.15;
      } else if (osc.type === 'ATR' && osc.data) {
        for (let i = startIdx; i < endIdx; i++) {
          const v = osc.data.values[i];
          if (v !== null && v !== undefined) {
            oMin = Math.min(oMin, v);
            oMax = Math.max(oMax, v);
          }
        }
        if (!Number.isFinite(oMin)) {
          oMin = 0;
          oMax = 1;
        } else {
          oMin = Math.max(0, oMin * 0.9);
          oMax = oMax * 1.1 || 1;
        }
      }

      const valToOscY = (v) => innerTop + innerH - ((v - oMin) / (oMax - oMin || 1)) * innerH;

      if (osc.type === 'RSI' || osc.type === 'STOCH') {
        const upperLvl = osc.type === 'RSI' ? 70 : 80;
        const lowerLvl = osc.type === 'RSI' ? 30 : 20;
        [upperLvl, lowerLvl].forEach((lvl) => {
          const yL = valToOscY(lvl);
          ctx.save();
          ctx.strokeStyle = colors.grid;
          ctx.setLineDash([3, 3]);
          ctx.beginPath();
          ctx.moveTo(0, yL);
          ctx.lineTo(plotW, yL);
          ctx.stroke();
          ctx.restore();
          ctx.fillStyle = colors.text;
          ctx.fillText(String(lvl), plotW + 6, yL);
        });
      } else {
        ctx.fillStyle = colors.text;
        ctx.fillText(oMax.toFixed(osc.type === 'ATR' ? pairMeta.decimals : 5), plotW + 6, innerTop + 4);
        ctx.fillText(oMin.toFixed(osc.type === 'ATR' ? pairMeta.decimals : 5), plotW + 6, paneBottom - 8);
      }

      const drawOscLine = (arr, col, lw = 1.5) => {
        ctx.save();
        ctx.strokeStyle = col;
        ctx.lineWidth = lw;
        ctx.beginPath();
        let active = false;
        for (let i = startIdx; i < endIdx; i++) {
          const v = arr?.[i];
          if (v === null || v === undefined) {
            active = false;
            continue;
          }
          const x = idxToX(i);
          const y = valToOscY(v);
          if (!active) {
            ctx.moveTo(x, y);
            active = true;
          } else {
            ctx.lineTo(x, y);
          }
        }
        ctx.stroke();
        ctx.restore();
      };

      if (osc.type === 'MACD' && osc.data) {
        const yZero = valToOscY(0);
        for (let i = startIdx; i < endIdx; i++) {
          const h = osc.data.histogram[i];
          if (h === null || h === undefined) continue;
          const x = idxToX(i);
          const yH = valToOscY(h);
          ctx.fillStyle = h >= 0 ? 'rgba(16, 185, 129, 0.55)' : 'rgba(239, 68, 68, 0.55)';
          ctx.fillRect(x - candleW * 0.4, Math.min(yZero, yH), Math.max(1.5, candleW * 0.8), Math.abs(yH - yZero));
        }
        drawOscLine(osc.data.macd, '#38bdf8', 1.5);
        drawOscLine(osc.data.signal, '#f59e0b', 1.3);
      } else if (osc.type === 'STOCH' && osc.data) {
        drawOscLine(osc.data.k, '#10b981', 1.5);
        drawOscLine(osc.data.d, '#f97316', 1.3);
      } else if (osc.data?.values) {
        drawOscLine(osc.data.values, osc.color, 1.6);
      }

      const lastIdx = candles.length - 1;
      let valLabel = '';
      if (osc.type === 'MACD' && osc.data?.macd[lastIdx] !== null) {
        valLabel = `${osc.data.macd[lastIdx]?.toFixed(5)} / ${osc.data.signal[lastIdx]?.toFixed(5)}`;
      } else if (osc.type === 'STOCH' && osc.data?.k[lastIdx] !== null) {
        valLabel = `%K ${osc.data.k[lastIdx]?.toFixed(1)}  %D ${osc.data.d[lastIdx]?.toFixed(1)}`;
      } else if (osc.data?.values?.[lastIdx] !== null) {
        valLabel = osc.data.values[lastIdx]?.toFixed(osc.type === 'ATR' ? pairMeta.decimals : 2);
      }
      ctx.fillStyle = colors.text;
      ctx.font = '11px system-ui, sans-serif';
      ctx.fillText(
        `${osc.type}(${Object.values(osc.params).join(',')}) ${valLabel ? ': ' + valLabel : ''}`,
        10,
        paneTop + 11
      );
    });

    // Garis pembatas sumbu
    ctx.strokeStyle = colors.border;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(plotW + 0.5, 0);
    ctx.lineTo(plotW + 0.5, totalPlotH);
    ctx.moveTo(0, totalPlotH + 0.5);
    ctx.lineTo(width, totalPlotH + 0.5);
    ctx.stroke();

    // Render Crosshair
    if (crosshair && crosshair.x >= 0 && crosshair.x <= plotW && crosshair.y >= 0 && crosshair.y <= totalPlotH) {
      ctx.save();
      ctx.strokeStyle = colors.crosshair;
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(crosshair.x, 0);
      ctx.lineTo(crosshair.x, totalPlotH);
      ctx.moveTo(0, crosshair.y);
      ctx.lineTo(plotW, crosshair.y);
      ctx.stroke();
      ctx.restore();

      if (crosshair.y <= mainH) {
        const hoverPrice = yToPrice(crosshair.y);
        ctx.fillStyle = colors.badgeBg;
        ctx.fillRect(plotW + 1, crosshair.y - 9, axisRightW - 2, 18);
        ctx.fillStyle = colors.textStrong;
        ctx.font = '11px ui-monospace, monospace';
        ctx.fillText(hoverPrice.toFixed(pairMeta.decimals), plotW + 6, crosshair.y);
      }

      const cIdx = Math.max(0, Math.min(candles.length - 1, crosshair.index));
      const hoverTime = new Date(candles[cIdx].time).toLocaleString(undefined, {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      });
      ctx.fillStyle = colors.badgeBg;
      const boxW = 94;
      const boxX = Math.max(2, Math.min(plotW - boxW, crosshair.x - boxW / 2));
      ctx.fillRect(boxX, totalPlotH + 2, boxW, 20);
      ctx.fillStyle = colors.textStrong;
      ctx.fillText(hoverTime, boxX + 6, totalPlotH + 13);
    }

    ctx.restore();
  }, [
    candles,
    theme,
    computedIndicators,
    visibleCount,
    rightOffset,
    pairMeta,
    tfMeta,
    nowClockMs,
    timeframe,
    chartType,
    quotesMap,
    symbol,
    showBidAsk,
    symbolDrawings,
    draftDrawing,
    selectedDrawingId,
    crosshair,
  ]);

  useEffect(() => {
    renderChart();
  }, [renderChart]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const obs = new ResizeObserver(() => renderChart());
    obs.observe(el);
    return () => obs.disconnect();
  }, [renderChart]);

  // ============================================================================
  // 8. MOUSE & DRAWING INTERACTIONS ON CANVAS
  // ============================================================================

  const getCanvasPoint = (e) => {
    const rect = canvasRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const geom = chartGeomRef.current;
    if (!geom) return { x, y, idx: candles.length - 1, price: pairMeta.base };
    return {
      x,
      y,
      idx: geom.xToIdx(x),
      price: geom.yToPrice(y),
    };
  };

  const findDrawingAtPoint = (x, y) => {
    const geom = chartGeomRef.current;
    if (!geom) return null;
    for (let i = symbolDrawings.length - 1; i >= 0; i--) {
      const d = symbolDrawings[i];
      const x1 = geom.idxToX(d.p1.idx);
      const y1 = geom.priceToY(d.p1.price);
      if (d.type === 'hline' && Math.abs(y - y1) < 7) return d;
      if (d.type === 'vline' && Math.abs(x - x1) < 7) return d;
      if (d.type === 'text' && Math.hypot(x - x1, y - y1) < 22) return d;
      if (d.type === 'trendline' && d.p2) {
        const x2 = geom.idxToX(d.p2.idx);
        const y2 = geom.priceToY(d.p2.price);
        const len2 = (x2 - x1) ** 2 + (y2 - y1) ** 2 || 1;
        const proj = Math.max(0, Math.min(1, ((x - x1) * (x2 - x1) + (y - y1) * (y2 - y1)) / len2));
        const dist = Math.hypot(x - (x1 + proj * (x2 - x1)), y - (y1 + proj * (y2 - y1)));
        if (dist < 8) return d;
      }
      if (d.type === 'rect' && d.p2) {
        const x2 = geom.idxToX(d.p2.idx);
        const y2 = geom.priceToY(d.p2.price);
        if (
          x >= Math.min(x1, x2) - 5 &&
          x <= Math.max(x1, x2) + 5 &&
          y >= Math.min(y1, y2) - 5 &&
          y <= Math.max(y1, y2) + 5
        ) {
          return d;
        }
      }
    }
    return null;
  };

  const handleMouseDown = (e) => {
    const pt = getCanvasPoint(e);
    if (activeTool === 'cursor') {
      const hit = findDrawingAtPoint(pt.x, pt.y);
      if (hit) {
        setSelectedDrawingId(hit.id);
        dragStateRef.current = {
          mode: 'moveDrawing',
          drawingId: hit.id,
          startIdx: pt.idx,
          startPrice: pt.price,
          origP1: { ...hit.p1 },
          origP2: hit.p2 ? { ...hit.p2 } : null,
        };
      } else {
        setSelectedDrawingId(null);
        dragStateRef.current = {
          mode: 'pan',
          startX: pt.x,
          origOffset: rightOffset,
        };
      }
      return;
    }

    const id = `drw_${Date.now()}`;
    if (activeTool === 'hline' || activeTool === 'vline') {
      const newDrw = { id, type: activeTool, p1: { idx: pt.idx, price: pt.price }, color: '#38bdf8' };
      setDrawingsBySymbol((prev) => ({ ...prev, [symbol]: [...(prev[symbol] || []), newDrw] }));
      setSelectedDrawingId(id);
      setActiveTool('cursor');
    } else if (activeTool === 'text') {
      const note = window.prompt(t.enterNote, 'Key Support / Zone');
      if (note && note.trim()) {
        const newDrw = { id, type: 'text', p1: { idx: pt.idx, price: pt.price }, label: note.trim(), color: '#f59e0b' };
        setDrawingsBySymbol((prev) => ({ ...prev, [symbol]: [...(prev[symbol] || []), newDrw] }));
        setSelectedDrawingId(id);
      }
      setActiveTool('cursor');
    } else if (activeTool === 'trendline' || activeTool === 'rect') {
      setDraftDrawing({
        id,
        type: activeTool,
        p1: { idx: pt.idx, price: pt.price },
        p2: { idx: pt.idx, price: pt.price },
        color: '#38bdf8',
      });
    }
  };

  const handleMouseMove = (e) => {
    const pt = getCanvasPoint(e);
    setCrosshair({ x: pt.x, y: pt.y, index: pt.idx });

    if (draftDrawing) {
      setDraftDrawing((prev) => (prev ? { ...prev, p2: { idx: pt.idx, price: pt.price } } : null));
      return;
    }

    const drag = dragStateRef.current;
    if (!drag) return;

    if (drag.mode === 'pan' && chartGeomRef.current) {
      const deltaBars = Math.round((pt.x - drag.startX) / chartGeomRef.current.stepX);
      const maxOffset = Math.max(0, candles.length - visibleCount);
      setRightOffset(Math.max(0, Math.min(maxOffset, drag.origOffset + deltaBars)));
    } else if (drag.mode === 'moveDrawing') {
      const dIdx = pt.idx - drag.startIdx;
      const dPrice = pt.price - drag.startPrice;
      setDrawingsBySymbol((prev) => ({
        ...prev,
        [symbol]: (prev[symbol] || []).map((d) => {
          if (d.id !== drag.drawingId) return d;
          return {
            ...d,
            p1: { idx: drag.origP1.idx + dIdx, price: drag.origP1.price + dPrice },
            p2: drag.origP2 ? { idx: drag.origP2.idx + dIdx, price: drag.origP2.price + dPrice } : undefined,
          };
        }),
      }));
    }
  };

  const handleMouseUp = () => {
    if (draftDrawing) {
      setDrawingsBySymbol((prev) => ({
        ...prev,
        [symbol]: [...(prev[symbol] || []), draftDrawing],
      }));
      setSelectedDrawingId(draftDrawing.id);
      setDraftDrawing(null);
      setActiveTool('cursor');
    }
    dragStateRef.current = null;
  };

  const handleWheel = (e) => {
    e.preventDefault();
    const factor = e.deltaY > 0 ? 1.12 : 0.88;
    setVisibleCount((prev) => Math.max(15, Math.min(candles.length, Math.round(prev * factor))));
  };

  // ============================================================================
  // 9. WATCHLIST, INDICATOR & API KEY ACTIONS
  // ============================================================================

  const addWatchlistSymbol = (sym) => {
    if (!watchlist.includes(sym)) setWatchlist([...watchlist, sym]);
    setSymbol(sym);
    setSymbolSearch('');
    setShowSymbolDropdown(false);
  };

  const removeWatchlistSymbol = (sym) => {
    if (watchlist.length <= 1) return;
    const next = watchlist.filter((s) => s !== sym);
    setWatchlist(next);
    if (symbol === sym) setSymbol(next[0]);
  };

  const moveWatchlistSymbol = (idx, dir) => {
    const target = idx + dir;
    if (target < 0 || target >= watchlist.length) return;
    const next = [...watchlist];
    [next[idx], next[target]] = [next[target], next[idx]];
    setWatchlist(next);
  };

  const addIndicator = (catalogItem) => {
    const newInd = {
      id: `ind_${catalogItem.type}_${Date.now()}`,
      type: catalogItem.type,
      params: { ...catalogItem.defaultParams },
      visible: true,
      color: catalogItem.color,
    };
    setIndicators([...indicators, newInd]);
    setShowIndicatorModal(false);
    setIndicatorSearch('');
  };

  const saveApiKeyAndConnect = () => {
    const cleaned = draftApiKey.trim();
    setApiKey(cleaned);
    if (cleaned && autoIntervalSec === 0) {
      setAutoIntervalSec(15);
    }
    try {
      if (cleaned) sessionStorage.setItem(SESSION_KEY_NAME, cleaned);
      else sessionStorage.removeItem(SESSION_KEY_NAME);
    } catch {
      // Abaikan jika sessionStorage dibatasi
    }
    setShowProviderModal(false);
  };

  const disconnectApiKey = () => {
    setDraftApiKey('');
    setApiKey('');
    setProviderError('');
    try {
      sessionStorage.removeItem(SESSION_KEY_NAME);
    } catch {
      // Abaikan
    }
    setShowProviderModal(false);
  };

  // Statistik kuotasi aktif
  const hoveredCandle =
    crosshair && candles[crosshair.index] ? candles[crosshair.index] : candles[candles.length - 1] || null;
  const activeQuote = quotesMap[symbol] || {
    price: hoveredCandle?.close || pairMeta.base,
    prevClose: hoveredCandle?.open || pairMeta.base,
    bid: pairMeta.base,
    ask: pairMeta.base + pairMeta.spread,
  };
  const dailyDiff = activeQuote.price - activeQuote.prevClose;
  const dailyPct = activeQuote.prevClose ? (dailyDiff / activeQuote.prevClose) * 100 : 0;
  const spreadPips = ((activeQuote.ask - activeQuote.bid) / pairMeta.pip).toFixed(1);

  const statusBadgeColor = {
    DEMO: 'bg-amber-500/20 text-amber-400 border-amber-500/40',
    LIVE: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40',
    DELAYED: 'bg-sky-500/20 text-sky-400 border-sky-500/40',
    DISCONNECTED: 'bg-rose-500/20 text-rose-400 border-rose-500/40',
  }[feedStatus];

  const isDark = theme === 'dark';

  return (
    <div
      className={`h-screen w-screen overflow-hidden flex flex-col select-none text-xs ${
        isDark ? 'bg-[#080c14] text-slate-200' : 'bg-slate-100 text-slate-800'
      }`}
    >
      {/* =================================================================== */}
      {/* TOP BAR                                                             */}
      {/* =================================================================== */}
      <header
        className={`h-11 px-3 border-b flex items-center justify-between gap-2 shrink-0 ${
          isDark ? 'bg-[#0d1320] border-slate-800' : 'bg-white border-slate-300'
        }`}
      >
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 font-bold tracking-wider text-sm text-sky-400">
            <Activity className="w-4 h-4" />
            <span>FX TERMINAL</span>
          </div>

          {/* Pencarian Simbol */}
          <div className="relative">
            <div
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded border ${
                isDark ? 'bg-slate-900 border-slate-700' : 'bg-slate-100 border-slate-300'
              }`}
            >
              <Search className="w-3.5 h-3.5 text-slate-400" />
              <input
                type="text"
                value={showSymbolDropdown ? symbolSearch : symbol}
                onFocus={() => {
                  setSymbolSearch('');
                  setShowSymbolDropdown(true);
                }}
                onChange={(e) => {
                  setSymbolSearch(e.target.value);
                  setShowSymbolDropdown(true);
                }}
                placeholder={t.searchSymbol}
                className="bg-transparent outline-none w-24 sm:w-32 font-semibold"
              />
            </div>

            {showSymbolDropdown && (
              <div
                className={`absolute left-0 mt-1 w-64 rounded border shadow-xl z-50 max-h-64 overflow-y-auto ${
                  isDark ? 'bg-[#111827] border-slate-700' : 'bg-white border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between px-2.5 py-1.5 border-b border-slate-700/50 text-[11px] text-slate-400">
                  <span>FX Pairs</span>
                  <button onClick={() => setShowSymbolDropdown(false)}>
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
                {FX_PAIRS.filter(
                  (p) =>
                    p.symbol.toLowerCase().includes(symbolSearch.toLowerCase()) ||
                    p.name.toLowerCase().includes(symbolSearch.toLowerCase())
                ).map((p) => (
                  <button
                    key={p.symbol}
                    onClick={() => addWatchlistSymbol(p.symbol)}
                    className={`w-full px-3 py-1.5 text-left flex items-center justify-between hover:bg-sky-500/15 ${
                      p.symbol === symbol ? 'text-sky-400 font-semibold' : ''
                    }`}
                  >
                    <span>{p.symbol}</span>
                    <span className="text-[11px] text-slate-400 truncate max-w-[130px]">{p.name}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Pilihan Timeframe */}
          <div className="hidden md:flex items-center gap-0.5">
            {TIMEFRAMES.map((tf) => (
              <button
                key={tf.id}
                onClick={() => setTimeframe(tf.id)}
                className={`px-2 py-1 rounded font-medium transition ${
                  timeframe === tf.id
                    ? 'bg-sky-500 text-white'
                    : isDark
                    ? 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                    : 'text-slate-600 hover:bg-slate-200'
                }`}
              >
                {tf.label}
              </button>
            ))}
          </div>
        </div>

        {/* Kontrol Kanan: Auto-Update Interval, Refresh Manual, Status API, Bahasa, Tema */}
        <div className="flex items-center gap-2">
          {apiKey && (
            <div
              className={`hidden sm:flex items-center gap-1.5 px-2 py-1 rounded border text-[11px] ${
                autoIntervalSec > 0
                  ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-400'
                  : isDark
                  ? 'border-slate-700 bg-slate-900 text-slate-400'
                  : 'border-slate-300 bg-slate-100 text-slate-600'
              }`}
              title={t.autoUpdate}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  autoIntervalSec > 0 && isTabVisible
                    ? isPollingNow
                      ? 'bg-sky-400 animate-ping'
                      : 'bg-emerald-400 animate-pulse'
                    : 'bg-slate-500'
                }`}
              />
              <span className="font-semibold">AUTO</span>
              <select
                value={autoIntervalSec}
                onChange={(e) => setAutoIntervalSec(Number(e.target.value))}
                className="bg-transparent outline-none font-mono font-bold cursor-pointer"
              >
                <option value={15} className="bg-slate-900 text-slate-200">15s</option>
                <option value={30} className="bg-slate-900 text-slate-200">30s</option>
                <option value={60} className="bg-slate-900 text-slate-200">60s</option>
                <option value={0} className="bg-slate-900 text-slate-200">OFF</option>
              </select>
            </div>
          )}

          <button
            onClick={loadMarketData}
            disabled={isLoadingCandles}
            title={t.refreshData}
            className={`p-1.5 rounded border ${
              isDark ? 'border-slate-700 hover:bg-slate-800 text-slate-300' : 'border-slate-300 hover:bg-slate-200'
            }`}
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoadingCandles || isPollingNow ? 'animate-spin text-sky-400' : ''}`} />
          </button>

          <button
            onClick={() => {
              setDraftApiKey(apiKey);
              setShowProviderModal(true);
            }}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded border font-mono text-[11px] font-semibold ${statusBadgeColor}`}
            title={t.apiKeySettings}
          >
            {feedStatus === 'DISCONNECTED' ? <WifiOff className="w-3 h-3" /> : <Wifi className="w-3 h-3" />}
            <span>{apiKey ? `TWELVE DATA · ${feedStatus}` : 'DEMO'}</span>
          </button>

          <button
            onClick={() => setLang(lang === 'en' ? 'id' : 'en')}
            className={`px-2 py-1 rounded border font-semibold ${
              isDark ? 'border-slate-700 hover:bg-slate-800' : 'border-slate-300 hover:bg-slate-200'
            }`}
            title="Switch Language (EN / ID)"
          >
            {lang.toUpperCase()}
          </button>

          <button
            onClick={() => setTheme(isDark ? 'light' : 'dark')}
            className={`p-1.5 rounded border ${
              isDark ? 'border-slate-700 hover:bg-slate-800' : 'border-slate-300 hover:bg-slate-200'
            }`}
            title="Toggle Theme"
          >
            {isDark ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5" />}
          </button>
        </div>
      </header>

      {/* Banner Status Demo / Peringatan Twelve Data */}
      {(feedStatus === 'DEMO' || providerError) && (
        <div
          className={`px-3 py-1 border-b text-[11px] flex items-center justify-between shrink-0 ${
            providerError
              ? 'bg-rose-950/60 border-rose-800/60 text-rose-200'
              : isDark
              ? 'bg-amber-950/40 border-amber-800/40 text-amber-300'
              : 'bg-amber-50 border-amber-300 text-amber-900'
          }`}
        >
          <div className="flex items-center gap-1.5 truncate">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">{providerError ? providerError : t.demoNotice}</span>
          </div>
          <button
            onClick={() => {
              setDraftApiKey(apiKey);
              setShowProviderModal(true);
            }}
            className="underline font-semibold ml-2 shrink-0 hover:opacity-80"
          >
            {t.apiKeySettings}
          </button>
        </div>
      )}

      {/* Navigasi Mobile */}
      <div className="flex lg:hidden border-b border-slate-800 bg-slate-900/60 shrink-0">
        {['watchlist', 'chart', 'info'].map((tab) => (
          <button
            key={tab}
            onClick={() => setMobilePanel(tab)}
            className={`flex-1 py-1.5 font-semibold uppercase tracking-wider ${
              mobilePanel === tab ? 'text-sky-400 border-b-2 border-sky-400' : 'text-slate-400'
            }`}
          >
            {tab === 'watchlist' ? t.watchlist : tab === 'info' ? t.marketInfo : 'Chart'}
          </button>
        ))}
      </div>

      {/* =================================================================== */}
      {/* MAIN 3-COLUMN WORKSPACE                                             */}
      {/* =================================================================== */}
      <div className="flex-1 flex overflow-hidden">
        {/* KOLOM KIRI: WATCHLIST */}
        <aside
          className={`${
            mobilePanel === 'watchlist' ? 'flex' : 'hidden'
          } lg:flex flex-col w-full lg:w-60 border-r shrink-0 ${
            isDark ? 'bg-[#0b0f19] border-slate-800' : 'bg-white border-slate-300'
          }`}
        >
          <div className="px-3 py-2 border-b border-slate-800/70 flex items-center justify-between font-semibold">
            <span>{t.watchlist}</span>
            <span className="text-[11px] text-slate-400">{watchlist.length}</span>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-slate-800/40">
            {watchlist.map((sym, idx) => {
              const meta = FX_PAIRS.find((p) => p.symbol === sym) || FX_PAIRS[0];
              const q = quotesMap[sym] || { price: meta.base, prevClose: meta.base };
              const diff = q.price - q.prevClose;
              const pct = q.prevClose ? (diff / q.prevClose) * 100 : 0;
              const isPos = diff >= 0;
              const active = sym === symbol;

              return (
                <div
                  key={sym}
                  onClick={() => {
                    setSymbol(sym);
                    setMobilePanel('chart');
                  }}
                  className={`px-3 py-2 cursor-pointer flex items-center justify-between group transition ${
                    active
                      ? isDark
                        ? 'bg-sky-500/15 border-l-2 border-l-sky-400'
                        : 'bg-sky-50 border-l-2 border-l-sky-500'
                      : isDark
                      ? 'hover:bg-slate-800/50'
                      : 'hover:bg-slate-100'
                  }`}
                >
                  <div>
                    <div className="font-bold">{sym}</div>
                    <div className="text-[10px] text-slate-400">{meta.name.split('/')[0]}</div>
                  </div>

                  <div className="flex items-center gap-2">
                    <div className="text-right font-mono">
                      <div className="font-semibold">{q.price.toFixed(meta.decimals)}</div>
                      <div className={`text-[10px] ${isPos ? 'text-emerald-400' : 'text-rose-400'}`}>
                        {isPos ? '+' : ''}
                        {pct.toFixed(2)}%
                      </div>
                    </div>

                    <div
                      className="hidden group-hover:flex flex-col items-center gap-0.5"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button onClick={() => moveWatchlistSymbol(idx, -1)} className="hover:text-sky-400">
                        <ChevronUp className="w-3 h-3" />
                      </button>
                      <button onClick={() => removeWatchlistSymbol(sym)} className="hover:text-rose-400">
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </aside>

        {/* KOLOM TENGAH: TOOLBAR CHART + ALAT GAMBAR + CANVAS */}
        <main
          className={`${
            mobilePanel === 'chart' ? 'flex' : 'hidden'
          } lg:flex flex-col flex-1 min-w-0 overflow-hidden`}
        >
          {/* Sub-Toolbar Chart */}
          <div
            className={`px-2.5 py-1.5 border-b flex flex-wrap items-center justify-between gap-2 shrink-0 ${
              isDark ? 'bg-[#0d1320] border-slate-800' : 'bg-slate-50 border-slate-300'
            }`}
          >
            <div className="flex items-center gap-1.5">
              <select
                value={timeframe}
                onChange={(e) => setTimeframe(e.target.value)}
                className={`md:hidden px-2 py-1 rounded border font-semibold ${
                  isDark ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-300'
                }`}
              >
                {TIMEFRAMES.map((tf) => (
                  <option key={tf.id} value={tf.id}>
                    {tf.label}
                  </option>
                ))}
              </select>

              {[
                { id: 'candlestick', label: 'Candles' },
                { id: 'bar', label: 'OHLC' },
                { id: 'line', label: 'Line' },
                { id: 'area', label: 'Area' },
              ].map((mode) => (
                <button
                  key={mode.id}
                  onClick={() => setChartType(mode.id)}
                  className={`px-2 py-1 rounded text-[11px] font-medium ${
                    chartType === mode.id
                      ? 'bg-sky-500/20 text-sky-400 border border-sky-500/40'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {mode.label}
                </button>
              ))}

              <button
                onClick={() => setShowIndicatorModal(true)}
                className={`flex items-center gap-1 px-2.5 py-1 rounded border text-[11px] font-medium ml-1 ${
                  isDark
                    ? 'bg-slate-800/80 border-slate-700 hover:border-sky-500 text-slate-200'
                    : 'bg-white border-slate-300 hover:border-sky-500'
                }`}
              >
                <Layers className="w-3.5 h-3.5 text-sky-400" />
                <span>{t.indicators}</span>
              </button>
            </div>

            <div className="flex items-center gap-1">
              <button
                onClick={() => setShowBidAsk(!showBidAsk)}
                className={`px-2 py-1 rounded text-[11px] border ${
                  showBidAsk
                    ? 'border-sky-500/40 bg-sky-500/15 text-sky-400'
                    : 'border-slate-700 text-slate-400'
                }`}
              >
                {t.bidAskLines}
              </button>
              <button
                onClick={() => setVisibleCount((v) => Math.max(15, Math.round(v * 0.8)))}
                className="p-1.5 rounded hover:bg-slate-800 text-slate-400"
                title="Zoom In"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setVisibleCount((v) => Math.min(candles.length, Math.round(v * 1.25)))}
                className="p-1.5 rounded hover:bg-slate-800 text-slate-400"
                title="Zoom Out"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => {
                  setVisibleCount(85);
                  setRightOffset(0);
                }}
                className="p-1.5 rounded hover:bg-slate-800 text-slate-400"
                title={t.resetView}
              >
                <Maximize2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Legenda OHLC & Overlay Indikator */}
          <div
            className={`px-3 py-1 border-b flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] font-mono shrink-0 ${
              isDark ? 'bg-[#0b0f19] border-slate-800/80' : 'bg-white border-slate-200'
            }`}
          >
            <span className="font-bold text-sky-400">
              {symbol} · {timeframe.toUpperCase()}
            </span>
            {hoveredCandle && (
              <div className="flex items-center gap-2.5 text-slate-400">
                <span>
                  O{' '}
                  <strong className={isDark ? 'text-slate-200' : 'text-slate-800'}>
                    {hoveredCandle.open.toFixed(pairMeta.decimals)}
                  </strong>
                </span>
                <span>
                  H <strong className="text-emerald-400">{hoveredCandle.high.toFixed(pairMeta.decimals)}</strong>
                </span>
                <span>
                  L <strong className="text-rose-400">{hoveredCandle.low.toFixed(pairMeta.decimals)}</strong>
                </span>
                <span>
                  C{' '}
                  <strong className={isDark ? 'text-slate-200' : 'text-slate-800'}>
                    {hoveredCandle.close.toFixed(pairMeta.decimals)}
                  </strong>
                </span>
              </div>
            )}
            {computedIndicators
              .filter((i) => i.visible && i.meta?.category === 'overlay')
              .map((ov) => (
                <span key={ov.id} style={{ color: ov.color }} className="font-sans font-medium">
                  {ov.type}({Object.values(ov.params).join(',')})
                </span>
              ))}
          </div>

          {/* Area Grafik Utama */}
          <div className="flex-1 flex min-h-0 relative">
            {/* Toolbar Gambar Vertikal */}
            <div
              className={`w-10 border-r py-2 flex flex-col items-center gap-1.5 shrink-0 ${
                isDark ? 'bg-[#0d1320] border-slate-800' : 'bg-slate-50 border-slate-300'
              }`}
            >
              {[
                { id: 'cursor', icon: MousePointer, label: 'Select / Pan' },
                { id: 'trendline', icon: TrendingUp, label: 'Trendline' },
                { id: 'hline', icon: Minus, label: 'Horizontal Line' },
                { id: 'vline', icon: Sliders, label: 'Vertical Line' },
                { id: 'rect', icon: Square, label: 'Rectangle / Zone' },
                { id: 'text', icon: Type, label: 'Text Note' },
              ].map((tool) => {
                const Icon = tool.icon;
                return (
                  <button
                    key={tool.id}
                    onClick={() => setActiveTool(tool.id)}
                    title={tool.label}
                    className={`p-2 rounded transition ${
                      activeTool === tool.id
                        ? 'bg-sky-500 text-white'
                        : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </button>
                );
              })}

              <div className="w-5 border-t border-slate-700 my-1" />

              {selectedDrawingId && (
                <button
                  onClick={() => {
                    setDrawingsBySymbol((prev) => ({
                      ...prev,
                      [symbol]: (prev[symbol] || []).filter((d) => d.id !== selectedDrawingId),
                    }));
                    setSelectedDrawingId(null);
                  }}
                  title={t.deleteSelected}
                  className="p-2 rounded text-rose-400 hover:bg-rose-500/20"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}

              {symbolDrawings.length > 0 && (
                <button
                  onClick={() => {
                    setDrawingsBySymbol((prev) => ({ ...prev, [symbol]: [] }));
                    setSelectedDrawingId(null);
                  }}
                  title={t.clearDrawings}
                  className="p-2 rounded text-slate-400 hover:text-rose-400"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Canvas Grafik */}
            <div ref={containerRef} className="flex-1 relative overflow-hidden">
              {isLoadingCandles && (
                <div className="absolute inset-0 bg-slate-950/50 flex items-center justify-center z-20">
                  <RefreshCw className="w-6 h-6 text-sky-400 animate-spin" />
                </div>
              )}
              <canvas
                ref={canvasRef}
                onMouseDown={handleMouseDown}
                onMouseMove={handleMouseMove}
                onMouseUp={handleMouseUp}
                onMouseLeave={() => {
                  setCrosshair(null);
                  handleMouseUp();
                }}
                onWheel={handleWheel}
                className={`block w-full h-full ${activeTool === 'cursor' ? 'cursor-crosshair' : 'cursor-cell'}`}
              />
            </div>
          </div>
        </main>

        {/* KOLOM KANAN: INFO PASAR & INDIKATOR AKTIF */}
        <aside
          className={`${
            mobilePanel === 'info' ? 'flex' : 'hidden'
          } lg:flex flex-col w-full lg:w-68 border-l shrink-0 overflow-y-auto ${
            isDark ? 'bg-[#0b0f19] border-slate-800' : 'bg-white border-slate-300'
          }`}
        >
          {/* Kartu Kuotasi */}
          <div className="p-3 border-b border-slate-800/70">
            <div className="text-[11px] text-slate-400 uppercase tracking-wider font-semibold">{t.marketInfo}</div>
            <div className="mt-1 flex items-baseline justify-between">
              <span className="text-base font-bold">{symbol}</span>
              <span className={`font-mono font-semibold ${dailyDiff >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                {dailyDiff >= 0 ? '+' : ''}
                {dailyPct.toFixed(2)}%
              </span>
            </div>
            <div className="text-2xl font-mono font-bold mt-0.5 text-sky-400">
              {activeQuote.price.toFixed(pairMeta.decimals)}
            </div>

            <div className="grid grid-cols-3 gap-1.5 mt-3 pt-2.5 border-t border-slate-800/60 font-mono text-[11px]">
              <div>
                <div className="text-slate-400 font-sans">{t.bid}</div>
                <div className="font-semibold text-emerald-400">{activeQuote.bid.toFixed(pairMeta.decimals)}</div>
              </div>
              <div>
                <div className="text-slate-400 font-sans">{t.ask}</div>
                <div className="font-semibold text-rose-400">{activeQuote.ask.toFixed(pairMeta.decimals)}</div>
              </div>
              <div>
                <div className="text-slate-400 font-sans">{t.spread}</div>
                <div className="font-semibold">{spreadPips} pips</div>
              </div>
            </div>
          </div>

          {/* Metadata Twelve Data & Timer Interval */}
          <div className="p-3 border-b border-slate-800/70 space-y-1.5 text-[11px]">
            <div className="flex justify-between">
              <span className="text-slate-400">{t.provider}</span>
              <span className="font-semibold">TWELVE DATA</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">{t.status}</span>
              <span className="font-mono font-semibold">{feedStatus}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-slate-400">{t.autoUpdate}</span>
              <select
                value={autoIntervalSec}
                onChange={(e) => setAutoIntervalSec(Number(e.target.value))}
                className={`px-1.5 py-0.5 rounded border font-mono text-[11px] ${
                  isDark ? 'bg-slate-900 border-slate-700' : 'bg-slate-100 border-slate-300'
                }`}
              >
                <option value={15}>Every 15s</option>
                <option value={30}>Every 30s</option>
                <option value={60}>Every 60s</option>
                <option value={0}>OFF</option>
              </select>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">{t.candleCloseIn}</span>
              <span className="font-mono font-semibold text-sky-400">
                {formatRemainingTime(nowClockMs, tfMeta.seconds)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">{t.lastUpdate}</span>
              <span className="font-mono">{new Date(lastUpdateTs).toLocaleTimeString()}</span>
            </div>
          </div>

          {/* Daftar Indikator Aktif */}
          <div className="p-3 flex-1">
            <div className="flex items-center justify-between mb-2">
              <span className="font-semibold uppercase tracking-wider text-[11px] text-slate-400">
                {t.activeIndicators}
              </span>
              <button
                onClick={() => setShowIndicatorModal(true)}
                className="text-sky-400 hover:underline flex items-center gap-0.5 font-semibold"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add</span>
              </button>
            </div>

            <div className="space-y-2">
              {indicators.map((ind) => (
                <div
                  key={ind.id}
                  className={`p-2 rounded border ${
                    isDark ? 'bg-slate-900/70 border-slate-800' : 'bg-slate-50 border-slate-200'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5 font-semibold">
                      <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: ind.color }} />
                      <span>
                        {ind.type} ({Object.values(ind.params).join(', ')})
                      </span>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() =>
                          setEditingIndicatorId(editingIndicatorId === ind.id ? null : ind.id)
                        }
                        className="p-1 text-slate-400 hover:text-sky-400"
                        title="Configure"
                      >
                        <Settings className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() =>
                          setIndicators(
                            indicators.map((item) =>
                              item.id === ind.id ? { ...item, visible: !item.visible } : item
                            )
                          )
                        }
                        className="p-1 text-slate-400 hover:text-slate-200"
                      >
                        {ind.visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                      </button>
                      <button
                        onClick={() => setIndicators(indicators.filter((item) => item.id !== ind.id))}
                        className="p-1 text-slate-400 hover:text-rose-400"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {editingIndicatorId === ind.id && (
                    <div className="mt-2 pt-2 border-t border-slate-800 space-y-1.5">
                      {Object.entries(ind.params).map(([key, val]) => (
                        <div key={key} className="flex items-center justify-between">
                          <label className="text-[11px] text-slate-400 capitalize">{key}</label>
                          <input
                            type="number"
                            min="1"
                            max="200"
                            value={val}
                            onChange={(e) => {
                              const num = Math.max(1, Number(e.target.value) || 1);
                              setIndicators(
                                indicators.map((item) =>
                                  item.id === ind.id
                                    ? { ...item, params: { ...item.params, [key]: num } }
                                    : item
                                )
                              );
                            }}
                            className={`w-16 px-1.5 py-0.5 rounded border text-right font-mono ${
                              isDark ? 'bg-slate-950 border-slate-700' : 'bg-white border-slate-300'
                            }`}
                          />
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </aside>
      </div>

      {/* =================================================================== */}
      {/* MODAL 1: KATALOG INDIKATOR                                          */}
      {/* =================================================================== */}
      {showIndicatorModal && (
        <div className="fixed inset-0 bg-black/65 flex items-center justify-center z-50 p-4">
          <div
            className={`w-full max-w-md rounded-lg border shadow-2xl overflow-hidden ${
              isDark ? 'bg-[#0f172a] border-slate-700' : 'bg-white border-slate-300'
            }`}
          >
            <div className="px-4 py-3 border-b border-slate-700/60 flex items-center justify-between font-bold text-sm">
              <span>{t.addIndicator}</span>
              <button onClick={() => setShowIndicatorModal(false)}>
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 border-b border-slate-700/60">
              <input
                type="text"
                autoFocus
                value={indicatorSearch}
                onChange={(e) => setIndicatorSearch(e.target.value)}
                placeholder={t.searchIndicator}
                className={`w-full px-3 py-1.5 rounded border outline-none ${
                  isDark ? 'bg-slate-900 border-slate-700' : 'bg-slate-100 border-slate-300'
                }`}
              />
            </div>

            <div className="max-h-72 overflow-y-auto divide-y divide-slate-800/50">
              {INDICATOR_CATALOG.filter(
                (item) =>
                  item.name.toLowerCase().includes(indicatorSearch.toLowerCase()) ||
                  item.type.toLowerCase().includes(indicatorSearch.toLowerCase())
              ).map((item) => (
                <button
                  key={item.type}
                  onClick={() => addIndicator(item)}
                  className="w-full px-4 py-2.5 text-left hover:bg-sky-500/15 flex items-start justify-between gap-2"
                >
                  <div>
                    <div className="font-semibold">{item.name}</div>
                    <div className="text-[11px] font-mono text-slate-400 mt-0.5">{item.formula}</div>
                  </div>
                  <span className="text-[10px] uppercase px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 shrink-0">
                    {item.category}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* MODAL 2: KONFIGURASI API KEY TWELVE DATA (LANGSUNG)                 */}
      {/* =================================================================== */}
      {showProviderModal && (
        <div className="fixed inset-0 bg-black/65 flex items-center justify-center z-50 p-4">
          <div
            className={`w-full max-w-md rounded-lg border shadow-2xl overflow-hidden ${
              isDark ? 'bg-[#0f172a] border-slate-700' : 'bg-white border-slate-300'
            }`}
          >
            <div className="px-4 py-3 border-b border-slate-700/60 flex items-center justify-between font-bold text-sm">
              <div className="flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-sky-400" />
                <span>{t.apiKeySettings}</span>
              </div>
              <button onClick={() => setShowProviderModal(false)}>
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 space-y-3">
              <div>
                <label className="block font-semibold mb-1">Twelve Data API Key</label>
                <div className="relative flex items-center">
                  <input
                    type={showApiKeyText ? 'text' : 'password'}
                    autoFocus
                    value={draftApiKey}
                    onChange={(e) => setDraftApiKey(e.target.value)}
                    placeholder="Tempel API Key Twelve Data Anda..."
                    className={`w-full pl-3 pr-9 py-2 rounded border font-mono ${
                      isDark ? 'bg-slate-900 border-slate-700' : 'bg-slate-100 border-slate-300'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowApiKeyText(!showApiKeyText)}
                    className="absolute right-2.5 text-slate-400 hover:text-slate-200"
                    title="Tampilkan / Sembunyikan API Key"
                  >
                    {showApiKeyText ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                <p className="text-[11px] text-slate-400 mt-1.5">
                  Terhubung langsung ke <code>api.twelvedata.com</code> dengan pembaruan harga otomatis tanpa refresh manual.
                </p>
              </div>

              <div className="pt-2 flex items-center justify-between gap-2">
                {apiKey ? (
                  <button
                    onClick={disconnectApiKey}
                    className="px-3 py-1.5 rounded border border-rose-500/40 text-rose-400 hover:bg-rose-500/15 text-[11px]"
                  >
                    {t.disconnect}
                  </button>
                ) : (
                  <span />
                )}

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setShowProviderModal(false)}
                    className="px-3 py-1.5 rounded border border-slate-600 hover:bg-slate-800"
                  >
                    {t.cancel}
                  </button>
                  <button
                    onClick={saveApiKeyAndConnect}
                    className="px-3 py-1.5 rounded bg-sky-500 hover:bg-sky-600 text-white font-semibold flex items-center gap-1"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>{t.save}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}