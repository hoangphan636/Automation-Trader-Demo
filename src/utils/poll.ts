import { expect } from '@playwright/test';
import { TimeoutManager } from '../../config/timeout.manager';

export function pollAssertion<T>(read: () => Promise<T>, message: string) {
  return expect.poll(read, { message, timeout: TimeoutManager.get('assertion') });
}
