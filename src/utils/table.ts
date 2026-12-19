import type { DataTable } from 'playwright-bdd';

export function firstColumn(table: DataTable): string[] {
  return table.raw().slice(1).map((row) => row[0]);
}
