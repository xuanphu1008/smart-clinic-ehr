import { defineConfig, devices } from '@playwright/test';
import { localStack, randomPassword, REPO_ROOT } from './support/local-stack';

process.env.PLAYWRIGHT_NO_COPY_PROMPT = '1';
process.env.STAFF_TEST_PASSWORD ??= randomPassword();

const { apiUrl, publishableKey } = localStack();

export default defineConfig({
  testDir: '.',
  reporter: 'list',
  use: { ...devices['Desktop Chrome'], baseURL: 'http://localhost:3000', locale: 'vi-VN' },
  webServer: {
    command: 'npm run build -w @smart-clinic/web && npm run start -w @smart-clinic/web',
    cwd: REPO_ROOT,
    url: 'http://localhost:3000',
    reuseExistingServer: false,
    timeout: 300_000,
    env: {
      NEXT_PUBLIC_SUPABASE_URL: apiUrl,
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: publishableKey,
      SITE_URL: 'http://localhost:3000',
      NEXT_TELEMETRY_DISABLED: '1',
    },
  },
});
