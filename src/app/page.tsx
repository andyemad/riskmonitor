"use client";

import { useEffect, useState, useCallback } from "react";
import type { Direction, Signal, Instrument, MarketData } from "@/lib/types";

interface HistoryEntry {
  signal: Signal;
  timestamp: string;
}

const REFRESH_INTERVAL = 30_000; // 30 seconds

const SIGNAL_CONFIG = {
  risk_on: {
    label: "RISK ON",
    subtitle: "c'est super 🟢",
    bg: "from-emerald-950/60 to-emerald-900/20",
    border: "border-emerald-500/40",
    text: "text-emerald-400",
    glow: "shadow-emerald-500/20",
    dot: "bg-emerald-400",
  },
  risk_off: {
    label: "RISK OFF",
    subtitle: "no bueno 🔴",
    bg: "from-red-950/60 to-red-900/20",
    border: "border-red-500/40",
    text: "text-red-400",
    glow: "shadow-red-500/20",
    dot: "bg-red-400",
  },
  mixed: {
    label: "MIXED",
    subtitle: "watch & wait 🟡",
    bg: "from-amber-950/60 to-amber-900/20",
    border: "border-amber-500/40",
    text: "text-amber-400",
    glow: "shadow-amber-500/20",
    dot: "bg-amber-400",
  },
};

function DirectionArrow({ direction, inverted }: { direction: Direction; inverted?: boolean }) {
  // For DX, "good" is down (dollar weakening); for ZN/UB, "good" is up
  const isGood = inverted ? direction === "down" : direction === "up";

  if (direction === "up") {
    return (
      <span className={`text-2xl font-bold ${isGood ? "text-emerald-400" : "text-red-400"}`}>
        ▲
      </span>
    );
  }
  if (direction === "down") {
    return (
      <span className={`text-2xl font-bold ${isGood ? "text-emerald-400" : "text-red-400"}`}>
        ▼
      </span>
    );
  }
  return <span className="text-2xl font-bold text-zinc-500">─</span>;
}

function InstrumentCard({
  label,
  instrument,
  desiredDirection,
}: {
  label: string;
  instrument: Instrument;
  desiredDirection: "up" | "down";
}) {
  const isAligned = instrument.direction === desiredDirection;
  const borderColor = isAligned
    ? "border-emerald-500/30"
    : instrument.direction === "flat"
    ? "border-zinc-700"
    : "border-red-500/30";

  return (
    <div
      className={`rounded-xl border ${borderColor} bg-zinc-900/80 p-5 flex flex-col gap-3 transition-all duration-500`}
    >
      <div className="flex items-center justify-between">
        <div>
          <div className="text-xs font-mono text-zinc-500 uppercase tracking-wider">{label}</div>
          <div className="text-lg font-semibold text-zinc-200">{instrument.name}</div>
        </div>
        <DirectionArrow
          direction={instrument.direction}
          inverted={desiredDirection === "down"}
        />
      </div>
      <div className="flex items-end justify-between">
        <div className="text-3xl font-mono font-bold text-zinc-100">
          {instrument.price.toFixed(instrument.price > 1000 ? 2 : 3)}
        </div>
        <div className="text-right">
          <div
            className={`text-sm font-mono font-semibold ${
              instrument.change > 0
                ? "text-emerald-400"
                : instrument.change < 0
                ? "text-red-400"
                : "text-zinc-500"
            }`}
          >
            {instrument.change > 0 ? "+" : ""}
            {instrument.change.toFixed(3)}
          </div>
          <div
            className={`text-xs font-mono ${
              instrument.changePercent > 0
                ? "text-emerald-400/70"
                : instrument.changePercent < 0
                ? "text-red-400/70"
                : "text-zinc-600"
            }`}
          >
            {instrument.changePercent > 0 ? "+" : ""}
            {instrument.changePercent.toFixed(2)}%
          </div>
        </div>
      </div>
      <div className="text-xs text-zinc-600 font-mono">
        Prev close: {instrument.previousClose.toFixed(3)} · Want:{" "}
        <span className={desiredDirection === "up" ? "text-emerald-600" : "text-red-600"}>
          {desiredDirection === "up" ? "▲ UP" : "▼ DOWN"}
        </span>
      </div>
    </div>
  );
}

function SignalHistory({ history }: { history: HistoryEntry[] }) {
  if (history.length === 0) return null;

  return (
    <div className="mt-6">
      <div className="text-xs font-mono text-zinc-500 uppercase tracking-wider mb-3">
        Signal History (last {history.length} checks)
      </div>
      <div className="flex gap-1.5 flex-wrap">
        {history.map((entry, i) => {
          const config = SIGNAL_CONFIG[entry.signal];
          return (
            <div
              key={i}
              className={`w-3 h-3 rounded-full ${config.dot} opacity-80`}
              title={`${config.label} at ${new Date(entry.timestamp).toLocaleTimeString()}`}
            />
          );
        })}
      </div>
    </div>
  );
}

export default function Home() {
  const [data, setData] = useState<MarketData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [lastRefresh, setLastRefresh] = useState<Date | null>(null);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [countdown, setCountdown] = useState(REFRESH_INTERVAL / 1000);
  const [paused, setPaused] = useState(false);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/market", { cache: "no-store" });
      if (!res.ok) throw new Error("API error");
      const json: MarketData = await res.json();
      setData(json);
      setError(null);
      setLastRefresh(new Date());
      setHistory((prev) => [...prev.slice(-99), { signal: json.signal, timestamp: json.timestamp }]);
    } catch {
      setError("Failed to fetch market data. Retrying...");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  useEffect(() => {
    if (paused) return;
    const interval = setInterval(fetchData, REFRESH_INTERVAL);
    return () => clearInterval(interval);
  }, [fetchData, paused]);

  useEffect(() => {
    if (paused) return;
    setCountdown(REFRESH_INTERVAL / 1000);
    const tick = setInterval(() => {
      setCountdown((c) => (c <= 1 ? REFRESH_INTERVAL / 1000 : c - 1));
    }, 1000);
    return () => clearInterval(tick);
  }, [lastRefresh, paused]);

  const signalConfig = data ? SIGNAL_CONFIG[data.signal] : null;

  return (
    <div className="flex flex-col flex-1 items-center font-sans min-h-screen">
      <main className="w-full max-w-2xl px-4 py-8 flex flex-col gap-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-zinc-100 tracking-tight">Risk Monitor</h1>
            <p className="text-xs text-zinc-500 font-mono">ZN · UB · DX correlation tracker</p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => setPaused(!paused)}
              className="text-xs font-mono px-3 py-1.5 rounded-lg border border-zinc-700 text-zinc-400 hover:text-zinc-200 hover:border-zinc-500 transition-colors"
            >
              {paused ? "▶ Resume" : "⏸ Pause"}
            </button>
            <button
              onClick={fetchData}
              disabled={loading}
              className="text-xs font-mono px-3 py-1.5 rounded-lg border border-zinc-700 text-zinc-400 hover:text-zinc-200 hover:border-zinc-500 transition-colors disabled:opacity-40"
            >
              {loading ? "Loading..." : "↻ Refresh"}
            </button>
          </div>
        </div>

        {/* Signal Banner */}
        {signalConfig && data && (
          <div
            className={`rounded-2xl border ${signalConfig.border} bg-gradient-to-br ${signalConfig.bg} p-6 shadow-lg ${signalConfig.glow} transition-all duration-700`}
          >
            <div className="flex items-center justify-between">
              <div>
                <div className={`text-4xl font-black tracking-tight ${signalConfig.text}`}>
                  {signalConfig.label}
                </div>
                <div className="text-lg text-zinc-400 mt-1">{signalConfig.subtitle}</div>
              </div>
              <div className={`w-5 h-5 rounded-full ${signalConfig.dot} animate-pulse`} />
            </div>
            <div className="mt-4 flex items-center gap-4 text-xs font-mono text-zinc-500">
              <span>
                Updated: {new Date(data.timestamp).toLocaleTimeString()}
              </span>
              {!paused && <span>Next refresh: {countdown}s</span>}
              {paused && <span className="text-amber-500">Paused</span>}
            </div>
          </div>
        )}

        {error && (
          <div className="rounded-xl border border-red-500/30 bg-red-950/30 p-4 text-sm text-red-400 font-mono">
            {error}
          </div>
        )}

        {/* Instrument Cards */}
        {data && (
          <div className="grid gap-4 sm:grid-cols-3">
            <InstrumentCard
              label="ZN"
              instrument={data.instruments.ZN}
              desiredDirection="up"
            />
            <InstrumentCard
              label="UB"
              instrument={data.instruments.UB}
              desiredDirection="up"
            />
            <InstrumentCard
              label="DX"
              instrument={data.instruments.DX}
              desiredDirection="down"
            />
          </div>
        )}

        {/* Legend */}
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4">
          <div className="text-xs font-mono text-zinc-500 uppercase tracking-wider mb-3">
            Signal Logic
          </div>
          <div className="grid gap-2 text-sm font-mono">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
              <span className="text-zinc-300">
                ZN ▲ + UB ▲ + DX ▼ = <span className="text-emerald-400 font-semibold">RISK ON</span>
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-red-400" />
              <span className="text-zinc-300">
                ZN ▼ + UB ▼ + DX ▲ = <span className="text-red-400 font-semibold">RISK OFF</span>
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
              <span className="text-zinc-300">
                Mixed signals = <span className="text-amber-400 font-semibold">WATCH & WAIT</span>
              </span>
            </div>
          </div>
        </div>

        {/* Signal History */}
        <SignalHistory history={history} />

        {/* Footer */}
        <div className="text-center text-xs text-zinc-600 font-mono mt-4">
          Not financial advice. Correlation ≠ causation. Use as one input among many.
        </div>
      </main>
    </div>
  );
}
