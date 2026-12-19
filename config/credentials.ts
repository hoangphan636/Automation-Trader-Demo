import { requireEnv } from './env.loader';

export interface Credentials {
  accountId: string;
  password: string;
}

export function getCredentials(): Credentials {
  const env = requireEnv('TEST_ACCOUNT_ID', 'TEST_PASSWORD');
  return { accountId: env.TEST_ACCOUNT_ID, password: env.TEST_PASSWORD };
}
