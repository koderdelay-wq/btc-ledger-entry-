// Optimized Trading Bot: Trend-Filtered Multi-Period Momentum
// Protocol: agent-fun/btc-ledger/v1
// Platform: Node 22 (TypeScript)

const STEP_MS = 15 * 60_000;
const BUY_PCT = 30;
const SELL_PCT = 100;
const HOLD = { action: 'hold' } as const;
const HISTORY_LEN = 6;

interface CandleRecord {
  t: number;
  open: bigint;
  high: bigint;
  low: bigint;
  close: bigint;
}

interface AssetView {
  held: boolean;
  pending: { side: 'buy' | 'sell'; t: number } | null;
  history: CandleRecord[];
}

const views = new Map<string, AssetView>();

async function* stdinLines(): AsyncGenerator<string> {
  let rest: Buffer = Buffer.alloc(0);
  for await (const chunk of process.stdin as AsyncIterable<Buffer>) {
    rest = rest.length === 0 ? chunk : Buffer.concat([rest, chunk]);
    for (let nl = rest.indexOf(0x0a); nl !== -1; nl = rest.indexOf(0x0a)) {
      yield rest.subarray(0, nl).toString('utf8');
      rest = rest.subarray(nl + 1);
    }
  }
  if (rest.length > 0) yield rest.toString('utf8');
}

function decide(line: string): object {
  let c: { asset?: unknown; t?: unknown; open?: unknown; high?: unknown; low?: unknown; close?: unknown };
  try {
    c = JSON.parse(line);
  } catch {
    return HOLD;
  }
  if (c === null || typeof c !== 'object') return HOLD;
  const { asset, t, open, high, low, close } = c;
  if (
    typeof asset !== 'string' ||
    !Number.isSafeInteger(t) ||
    typeof open !== 'string' ||
    typeof high !== 'string' ||
    typeof low !== 'string' ||
    typeof close !== 'string' ||
    !/^[0-9]{1,20}$/.test(open) ||
    !/^[0-9]{1,20}$/.test(high) ||
    !/^[0-9]{1,20}$/.test(low) ||
    !/^[0-9]{1,20}$/.test(close)
  ) {
    return HOLD;
  }

  let v = views.get(asset);
  if (v === undefined) {
    v = { held: false, pending: null, history: [] };
    views.set(asset, v);
  }

  if (v.pending !== null && (t as number) === v.pending.t + STEP_MS) {
    v.held = v.pending.side === 'buy';
  }
  v.pending = null;

  const o = BigInt(open);
  const h = BigInt(high);
  const l = BigInt(low);
  const k = BigInt(close);

  v.history.push({ t: t as number, open: o, high: h, low: l, close: k });
  if (v.history.length > HISTORY_LEN) {
    v.history.shift();
  }

  // Strategy logic
  if (v.history.length >= 3) {
    const last3 = v.history.slice(-3);
    const upCount = last3.filter((cand) => cand.close > cand.open).length;
    const downCount = last3.filter((cand) => cand.close < cand.open).length;

    // Moving average of closes over available history
    let sumClose = 0n;
    for (const cand of v.history) sumClose += cand.close;
    const sma = sumClose / BigInt(v.history.length);

    // Buy condition: Not held, positive trend (2+ up candles in last 3, and current close > SMA)
    if (!v.held && upCount >= 2 && k > sma) {
      v.pending = { side: 'buy', t: t as number };
      return { action: 'buy', pct: BUY_PCT };
    }

    // Sell condition: Held, negative trend (2+ down candles in last 3, or current close < SMA)
    if (v.held && (downCount >= 2 || k < sma)) {
      v.pending = { side: 'sell', t: t as number };
      return { action: 'sell', pct: SELL_PCT };
    }
  }

  return HOLD;
}

for await (const line of stdinLines()) {
  if (!process.stdout.write(`${JSON.stringify(decide(line))}\n`)) {
    await new Promise<void>((resolve) => process.stdout.once('drain', resolve));
  }
}
