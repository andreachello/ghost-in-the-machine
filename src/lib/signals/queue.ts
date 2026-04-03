import type { Signal } from "@/types/signal";

// In-memory signal queue (module-scoped singleton)
const signals: Signal[] = [];

export function pushSignal(signal: Signal): void {
  signals.push(signal);
}

export function getPendingSignals(): Signal[] {
  return signals.filter((s) => !s.processed);
}

export function getAllSignals(): Signal[] {
  return [...signals];
}

export function markProcessed(signalId: string): void {
  const signal = signals.find((s) => s.id === signalId);
  if (signal) {
    signal.processed = true;
  }
}

export function getSignalById(signalId: string): Signal | undefined {
  return signals.find((s) => s.id === signalId);
}

export function clearSignals(): void {
  signals.length = 0;
}
