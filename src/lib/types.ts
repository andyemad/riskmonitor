export type Direction = "up" | "down" | "flat";
export type Signal = "risk_on" | "risk_off" | "mixed";

export interface Instrument {
  name: string;
  symbol: string;
  price: number;
  change: number;
  changePercent: number;
  direction: Direction;
  previousClose: number;
}

export interface MarketData {
  signal: Signal;
  instruments: { ZN: Instrument; UB: Instrument; DX: Instrument };
  timestamp: string;
}
