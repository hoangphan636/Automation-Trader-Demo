import { expect, test } from '@playwright/test';
import { requireEnv } from '../../config/env.loader';
import globalSetup from '../../config/global-setup';
import { ROUTES, routeRegex } from '../../config/routes';
import { TimeoutManager } from '../../config/timeout.manager';
import { INSTRUMENTS, instrument } from '../../src/data/instruments';
import { lookup } from '../../src/utils/lookup';
import { TestData, summarize } from '../../src/reporters/extent-model';
import { TRADING_WEEKDAYS } from '../../src/utils/market-hours';
import { parseNumber, relativeError } from '../../src/utils/math';
import { expectedLossGain, expectedMargin, isBuy, stopTakeTargets } from '../../src/utils/trade-math';

test('timeout profiles keep their values per environment', () => {
  expect(TimeoutManager.forEnvironment('QA')).toEqual({ action: 12000, assertion: 8000, navigation: 35000, testBudget: 75000, maxCap: 120000 });
  expect(TimeoutManager.forEnvironment('sit').assertion).toBe(6000);
  expect(TimeoutManager.forEnvironment('prod')).toEqual(TimeoutManager.forEnvironment('dev'));
  expect(TimeoutManager.forEnvironment('preprod').testBudget).toBe(90000);
  expect(() => TimeoutManager.forEnvironment('nope')).toThrow(/Unknown TEST_ENV "nope". Known: dev/);
});

test('summarize is the single source for result counts', () => {
  const t = (status: TestData['status'], flaky = false) => ({ status, flaky }) as TestData;
  expect(summarize([t('passed'), t('passed', true), t('failed'), t('timedOut'), t('skipped'), t('interrupted')])).toEqual({
    total: 6, passed: 1, flaky: 1, failed: 2, skipped: 2,
  });
  expect(summarize([])).toEqual({ total: 0, passed: 0, flaky: 0, failed: 0, skipped: 0 });
});

test('active environment name defaults to qa and is lower-cased', () => {
  const saved = process.env.TEST_ENV;
  try {
    delete process.env.TEST_ENV;
    expect(TimeoutManager.environment()).toBe('qa');
    process.env.TEST_ENV = 'UAT';
    expect(TimeoutManager.environment()).toBe('uat');
    expect(TimeoutManager.current()).toEqual(TimeoutManager.forEnvironment('uat'));
  } finally {
    if (saved === undefined) delete process.env.TEST_ENV;
    else process.env.TEST_ENV = saved;
  }
});

test('routeRegex matches the route and its query or sub path only', () => {
  expect(routeRegex(ROUTES.trade).test('https://h/web/trade')).toBe(true);
  expect(routeRegex(ROUTES.trade).test('https://h/web/trade?x=1')).toBe(true);
  expect(routeRegex(ROUTES.trade).test('https://h/web/trading')).toBe(false);
});

test('lookup and requireEnv reject unknown keys', () => {
  expect(lookup({ a: 1 }, 'a', 'thing')).toBe(1);
  expect(() => lookup({ a: 1 }, 'constructor', 'thing')).toThrow(/Unknown thing "constructor"/);
  expect(() => requireEnv('ZZ_MISSING_ENV')).toThrow(/Missing ZZ_MISSING_ENV/);
  expect(() => instrument('NOPE')).toThrow(/Unknown instrument "NOPE"/);
});

test('instrument catalogue keeps the observed contract data', () => {
  expect(INSTRUMENTS.EURUSD).toMatchObject({ symbol: 'EURUSD', minVolume: '0.01', contractSize: '100000', marginBasis: 'ask', leverage: 100 });
  expect(INSTRUMENTS.USDJPY.marginBasis).toBe('unit');
  expect(INSTRUMENTS.XAGUSD).toMatchObject({ minVolume: '0.1', volumeStep: '0.1', contractSize: '5000', leverage: 50 });
  expect(Object.keys(INSTRUMENTS)).toEqual(['EURUSD', 'GBPUSD', 'USDJPY', 'XAUUSD', 'XAGUSD', 'UKOIL']);
});

test('number and trade maths', () => {
  expect(parseNumber('1,234.50 USD')).toBe(1234.5);
  expect(relativeError(1.01, 1)).toBeCloseTo(0.01);
  expect(TRADING_WEEKDAYS).toEqual(['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday']);
  expect(isBuy('BUY')).toBe(true);
  expect(isBuy('SELL')).toBe(false);
  expect(stopTakeTargets(true, 100, 10, 20, 0.5)).toEqual({ stopLoss: 95, takeProfit: 110 });
  expect(stopTakeTargets(false, 100, 10, 20, 0.5)).toEqual({ stopLoss: 105, takeProfit: 90 });
  expect(expectedLossGain(true, 100, 95, 110, 2)).toEqual({ loss: 10, gain: 20 });
  expect(expectedMargin('ask', 1000, 2, 100)).toBe(20);
  expect(expectedMargin('unit', 1000, 2, 100)).toBe(10);
});

test('health check fails fast with a clear reason when the environment is unreachable', async () => {
  const saved = process.env.BASE_URL;
  try {
    process.env.BASE_URL = 'http://127.0.0.1:1';
    await expect(globalSetup()).rejects.toThrow(/Health check failed for http:\/\/127\.0\.0\.1:1/);
    delete process.env.BASE_URL;
    await expect(globalSetup()).rejects.toThrow(/Missing BASE_URL/);
  } finally {
    if (saved === undefined) delete process.env.BASE_URL;
    else process.env.BASE_URL = saved;
  }
});
