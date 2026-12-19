export function lookup<T>(map: Record<string, T>, key: string, label: string): T {
  if (!Object.prototype.hasOwnProperty.call(map, key)) {
    throw new Error(`Unknown ${label} "${key}". Known: ${Object.keys(map).join(', ')}`);
  }
  return map[key];
}
