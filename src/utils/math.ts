export function parseNumber(text: string): number {
  const match = /-?\d[\d,]*\.?\d*/.exec(text.replace(/\s+/g, ' '));
  if (!match) {
    throw new Error(`No number found in "${text}"`);
  }
  return Number(match[0].replace(/,/g, ''));
}

export function relativeError(actual: number, expected: number): number {
  return Math.abs(actual - expected) / Math.max(Math.abs(expected), 1);
}
