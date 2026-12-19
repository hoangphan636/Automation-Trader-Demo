import type { InstrumentMarginBasis } from '../data/instruments';

export function isBuy(side: string): boolean {
  return side === 'BUY';
}

export function stopTakeTargets(buy: boolean, reference: number, stopLossPoints: number, takeProfitPoints: number, point: number) {
  const direction = buy ? 1 : -1;
  return {
    stopLoss: reference - direction * stopLossPoints * point,
    takeProfit: reference + direction * takeProfitPoints * point,
  };
}

export function expectedLossGain(buy: boolean, entry: number, stopLoss: number, takeProfit: number, units: number) {
  return {
    loss: Math.abs(buy ? entry - stopLoss : stopLoss - entry) * units,
    gain: Math.abs(buy ? takeProfit - entry : entry - takeProfit) * units,
  };
}

export function expectedMargin(basis: InstrumentMarginBasis, units: number, ask: number, leverage: number): number {
  return basis === 'ask' ? (units * ask) / leverage : units / leverage;
}
