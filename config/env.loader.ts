import fs from 'fs';
import path from 'path';

const REQUIRED = ['BASE_URL', 'TEST_ACCOUNT_ID', 'TEST_PASSWORD'];

export function requireEnv<K extends string>(...keys: K[]): Record<K, string> {
  const missing = keys.filter((key) => !process.env[key]);
  if (missing.length > 0) {
    throw new Error(`Missing ${missing.join(', ')}. Fill them in .env (copy .env.example); wrap a value containing "#" in double quotes.`);
  }
  return Object.fromEntries(keys.map((key) => [key, process.env[key] as string])) as Record<K, string>;
}

// Unlike dotenv, everything after the first "=" is the value, so an unquoted "#" in a password is kept.
export function parseEnv(text: string): Record<string, string> {
  const values: Record<string, string> = {};
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) {
      continue;
    }
    const separator = line.indexOf('=');
    if (separator < 1) {
      continue;
    }
    const key = line.slice(0, separator).trim();
    let value = line.slice(separator + 1).trim();
    if (/^(["']).*\1$/.test(value)) {
      value = value.slice(1, -1);
    }
    values[key] = value;
  }
  return values;
}

export function loadEnv(file = path.resolve(__dirname, '..', '.env')): void {
  if (fs.existsSync(file)) {
    for (const [key, value] of Object.entries(parseEnv(fs.readFileSync(file, 'utf8')))) {
      if (process.env[key] === undefined) {
        process.env[key] = value;
      }
    }
  }
  requireEnv(...REQUIRED);
}
