export interface ServerClock {
  weekday: string;
  minutes: number;
}

export interface TradingSession {
  weekday: string;
  fromMinutes: number;
  toMinutes: number;
}

export const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export const TRADING_WEEKDAYS = WEEKDAYS.slice(1, 6);

// Platform text: "Server Time : 2026-12-19 04:35:09" (displayed in GMT +0200, same zone as trading hours)
export function parseServerClock(text: string): ServerClock {
  const match = /(\d{4})-(\d{2})-(\d{2})\s+(\d{2}):(\d{2})/.exec(text);
  if (!match) {
    throw new Error(`Cannot parse server time from "${text}"`);
  }
  const [, year, month, day, hour, minute] = match.map(Number);
  const weekday = WEEKDAYS[new Date(Date.UTC(year, month - 1, day)).getUTCDay()];
  return { weekday, minutes: hour * 60 + minute };
}

// Platform text per row: "Monday\n00:00 - 13:25"
export function parseSession(text: string): TradingSession {
  const match = /^\s*(\w+)\s+(\d{2}):(\d{2})\s*-\s*(\d{2}):(\d{2})/.exec(text);
  if (!match) {
    throw new Error(`Cannot parse trading session from "${text}"`);
  }
  const [fromH, fromM, toH, toM] = match.slice(2).map(Number);
  return { weekday: match[1], fromMinutes: fromH * 60 + fromM, toMinutes: toH * 60 + toM };
}

export function isMarketOpen(sessions: TradingSession[], clock: ServerClock): boolean {
  return sessions.some((s) => s.weekday === clock.weekday && clock.minutes >= s.fromMinutes && clock.minutes < s.toMinutes);
}
