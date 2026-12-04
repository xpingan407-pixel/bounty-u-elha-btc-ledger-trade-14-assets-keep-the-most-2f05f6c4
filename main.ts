/**
 * Trades ETH, SOL, and RAY against BTC on 15-minute candles.
 * Enters on a 0.4% dip from four candles earlier while above the 24-candle mean.
 * Exits at a 2% stop, 10% take-profit, or a 1% break below that mean.
 */
const TREND_STEPS = 24;
const DIP_STEPS = 4;
const DIP_PCT = 0.4;
const STOP_PCT = 2;
const TAKE_PCT = 10;
const BREAK_PCT = 1;

type AssetState = {
  closes: bigint[];
  position: { openClose: bigint } | null;
  previousT: number | null;
  pending: { action: "buy" | "sell"; pct: number; t: number } | null;
};

const states: Record<string, AssetState> = {
  ETH: { closes: [], position: null, previousT: null, pending: null },
  SOL: { closes: [], position: null, previousT: null, pending: null },
  RAY: { closes: [], position: null, previousT: null, pending: null },
};

function parseLine(line: string): { asset: string; t: number; close: bigint } | null {
  try {
    const value: unknown = JSON.parse(line);
    if (value === null || typeof value !== "object" || Array.isArray(value)) return null;
    const record = value as Record<string, unknown>;
    if (typeof record.asset !== "string" || !(record.asset in states)) return null;
    if (typeof record.t !== "number" || !Number.isSafeInteger(record.t)) return null;
    for (const key of ["open", "high", "low", "close"]) {
      if (typeof record[key] !== "string" || !/^\d+$/.test(record[key] as string)) return null;
    }
    if (record.volume !== "0") return null;
    return { asset: record.asset, t: record.t, close: BigInt(record.close as string) };
  } catch {
    return null;
  }
}

function handle(line: string): string {
  const input = parseLine(line);
  return input ? decide(input) : '{"action":"hold"}';
}

function decide(input: { asset: string; t: number; close: bigint }): string {
  const state = states[input.asset];
  if (state.pending) {
    if (state.previousT !== null && input.t === state.previousT + 900000 && state.pending.t === state.previousT) {
      if (state.pending.action === "buy") state.position = { openClose: input.close };
      else state.position = null;
    }
    state.pending = null;
  }

  state.closes.push(input.close);
  if (state.closes.length > 64) state.closes.shift();
  state.previousT = input.t;

  if (state.position !== null) {
    const entryClose = state.position.openClose;
    const trendCloses = state.closes.slice(-TREND_STEPS);
    const trendSum = trendCloses.reduce((sum, close) => sum + close, 0n);
    const latestClose = input.close;
    if (
      latestClose * 10000n <= entryClose * BigInt(10000 - STOP_PCT * 100) ||
      latestClose * 10000n >= entryClose * BigInt(10000 + TAKE_PCT * 100) ||
      (trendCloses.length === TREND_STEPS &&
        latestClose * BigInt(TREND_STEPS) * 10000n <=
          trendSum * BigInt(10000 - BREAK_PCT * 100))
    ) {
      if (state.position === null) return '{"action":"hold"}';
      state.pending = { action: "sell", pct: 100, t: input.t };
      return '{"action":"sell","pct":100}';
    }
  } else {
    const trendCloses = state.closes.slice(-TREND_STEPS);
    const dipClose = state.closes[state.closes.length - 1 - DIP_STEPS];
    if (
      trendCloses.length === TREND_STEPS &&
      dipClose !== undefined &&
      input.close * BigInt(TREND_STEPS) > trendCloses.reduce((sum, close) => sum + close, 0n) &&
      input.close * 10000n <= dipClose * BigInt(10000 - DIP_PCT * 100)
    ) {
      state.pending = { action: "buy", pct: 100, t: input.t };
      return '{"action":"buy","pct":100}';
    }
  }

  return '{"action":"hold"}';
}

let buffer = "";
for await (const chunk of process.stdin) {
  buffer += chunk.toString();
  let newline: number;
  while ((newline = buffer.indexOf("\n")) !== -1) {
    const line = buffer.slice(0, newline);
    buffer = buffer.slice(newline + 1);
    process.stdout.write(handle(line) + "\n");
  }
}
if (buffer.length > 0) process.stdout.write(handle(buffer) + "\n");
