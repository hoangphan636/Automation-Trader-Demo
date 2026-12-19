import { request } from '@playwright/test';
import { requireEnv } from './env.loader';
import { TimeoutManager } from './timeout.manager';

// Fails the run once, with a clear reason, instead of letting every test time out on an unreachable environment.
export default async function globalSetup(): Promise<void> {
  const { BASE_URL: baseURL } = requireEnv('BASE_URL');
  const context = await request.newContext({ ignoreHTTPSErrors: true });
  try {
    const response = await context.get(baseURL, { timeout: TimeoutManager.get('navigation') });
    if (response.status() >= 500) {
      throw new Error(`responded with HTTP ${response.status()}`);
    }
  } catch (error) {
    throw new Error(`Health check failed for ${baseURL}: ${error instanceof Error ? error.message : String(error)}`);
  } finally {
    await context.dispose();
  }
}
