import { lookup } from '../utils/lookup';

export type InstrumentMarginBasis = 'ask' | 'unit';

export interface Instrument {
  symbol: string;
  descriptionIncludes: string;
  minVolume: string;
  maxVolume: string;
  volumeStep: string;
  contractSize: string;
  // 'ask' margin = units x ask / leverage; 'unit' margin = units / leverage (USD-base pairs)
  marginBasis: InstrumentMarginBasis;
  leverage: number;
}

type InstrumentSpec = Omit<Instrument, 'symbol'>;

const FOREX = { minVolume: '0.01', maxVolume: '100', volumeStep: '0.01', contractSize: '100000', marginBasis: 'ask', leverage: 100 } as const;
const TENTH_LOT = { minVolume: '0.1', maxVolume: '100', volumeStep: '0.1', marginBasis: 'ask', leverage: 100 } as const;

// Observed on the AQX Trader demo environment (see docs/test-data-and-environment.md).
const CATALOGUE: Record<string, InstrumentSpec> = {
  EURUSD: { ...FOREX, descriptionIncludes: 'Euro vs United States Dollar' },
  GBPUSD: { ...FOREX, descriptionIncludes: 'Great Britain Pound vs US Dollar' },
  USDJPY: { ...FOREX, descriptionIncludes: 'US Dollar vs Japanese Yen', marginBasis: 'unit' },
  XAUUSD: { ...TENTH_LOT, descriptionIncludes: 'Gold vs Dollar', contractSize: '100' },
  XAGUSD: { ...TENTH_LOT, descriptionIncludes: 'Silver vs US Dollar', contractSize: '5000', leverage: 50 },
  UKOIL: { ...TENTH_LOT, descriptionIncludes: 'Brent Crude Oil', contractSize: '1000' },
};

export const INSTRUMENTS: Record<string, Instrument> = Object.fromEntries(
  Object.entries(CATALOGUE).map(([symbol, spec]) => [symbol, { symbol, ...spec }]),
);

export function instrument(symbol: string): Instrument {
  return lookup(INSTRUMENTS, symbol, 'instrument');
}
