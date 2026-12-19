import { lookup } from '../src/utils/lookup';

export type TestEnv = 'dev' | 'sit' | 'qa' | 'uat' | 'preprod' | 'prod';
export type TimeoutCategory = 'assertion' | 'navigation';

export interface TimeoutProfile {
  action: number;
  assertion: number;
  navigation: number;
  testBudget: number;
  maxCap: number;
}

const FAST: TimeoutProfile = { action: 10_000, assertion: 5_000, navigation: 30_000, testBudget: 60_000, maxCap: 90_000 };
const STANDARD: TimeoutProfile = { action: 12_000, assertion: 8_000, navigation: 35_000, testBudget: 75_000, maxCap: 120_000 };
const SLOW: TimeoutProfile = { action: 15_000, assertion: 8_000, navigation: 40_000, testBudget: 90_000, maxCap: 120_000 };

const PROFILES: Record<TestEnv, TimeoutProfile> = {
  dev: FAST,
  sit: { ...STANDARD, assertion: 6_000 },
  qa: STANDARD,
  uat: SLOW,
  preprod: SLOW,
  prod: FAST,
};

export class TimeoutManager {
  static forEnvironment(rawEnv: string): TimeoutProfile {
    return lookup(PROFILES, rawEnv.toLowerCase(), 'TEST_ENV');
  }

  private static envName(): string {
    return process.env.TEST_ENV || 'qa';
  }

  static current(): TimeoutProfile {
    return TimeoutManager.forEnvironment(TimeoutManager.envName());
  }

  // Public name of the active environment, shown in reports.
  static environment(): string {
    return TimeoutManager.envName().toLowerCase();
  }

  static get(category: TimeoutCategory): number {
    const profile = TimeoutManager.current();
    return Math.min(profile[category], profile.maxCap);
  }
}
