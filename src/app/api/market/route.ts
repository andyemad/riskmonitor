import YahooFinance from "yahoo-finance2";
import type { Direction, Signal } from "@/lib/types";

export const dynamic = "force-dynamic";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const yf = new (YahooFinance as any)({ suppressNotices: ["yahooSurvey"] });

const SYMBOLS = {
  ZN: "ZN=F", // 10-Year T-Note Futures
  UB: "UB=F", // Ultra Bond (30-Year) Futures
  DX: "DX-Y.NYB", // US Dollar Index
} as const;

interface QuoteResult {
  regularMarketPrice?: number;
  regularMarketChange?: number;
  regularMarketChangePercent?: number;
  regularMarketPreviousClose?: number;
}

function getDirection(change: number): Direction {
  if (change > 0) return "up";
  if (change < 0) return "down";
  return "flat";
}

function computeSignal(zn: Direction, ub: Direction, dx: Direction): Signal {
  // Risk ON: bonds up, dollar down
  if (
    (zn === "up" || zn === "flat") &&
    (ub === "up" || ub === "flat") &&
    dx === "down"
  )
    return "risk_on";

  // Risk OFF: bonds down, dollar up
  if (
    (zn === "down" || zn === "flat") &&
    (ub === "down" || ub === "flat") &&
    dx === "up"
  )
    return "risk_off";

  return "mixed";
}

function extractQuote(quote: QuoteResult) {
  return {
    price: quote.regularMarketPrice ?? 0,
    change: quote.regularMarketChange ?? 0,
    changePercent: quote.regularMarketChangePercent ?? 0,
    previousClose: quote.regularMarketPreviousClose ?? 0,
  };
}

export async function GET() {
  try {
    const [znQuote, ubQuote, dxQuote]: QuoteResult[] = await Promise.all([
      yf.quote(SYMBOLS.ZN),
      yf.quote(SYMBOLS.UB),
      yf.quote(SYMBOLS.DX),
    ]);

    const zn = extractQuote(znQuote);
    const ub = extractQuote(ubQuote);
    const dx = extractQuote(dxQuote);

    const instruments = {
      ZN: { name: "10Y T-Note", symbol: SYMBOLS.ZN, ...zn, direction: getDirection(zn.change) },
      UB: { name: "Ultra Bond 30Y", symbol: SYMBOLS.UB, ...ub, direction: getDirection(ub.change) },
      DX: { name: "Dollar Index", symbol: SYMBOLS.DX, ...dx, direction: getDirection(dx.change) },
    };

    const signal = computeSignal(
      instruments.ZN.direction,
      instruments.UB.direction,
      instruments.DX.direction
    );

    return Response.json({
      signal,
      instruments,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error("Market data fetch error:", error);
    return Response.json(
      { error: "Failed to fetch market data" },
      { status: 500 }
    );
  }
}
