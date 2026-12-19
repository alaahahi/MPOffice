import { defineConfig, devices } from '@playwright/test';
import { E2E_ENV, E2E_PORT, E2E_URL } from './tests/e2e/env';

export default defineConfig({
    testDir: './tests/e2e',
    globalSetup: './tests/e2e/global-setup.ts',
    fullyParallel: false,
    forbidOnly: !!process.env.CI,
    retries: process.env.CI ? 2 : 0,
    workers: 1,
    reporter: 'html',
    // A server of its own, so that tests never write to the database you work in.
    webServer: {
        command: `node tests/e2e/prepare-storage.mjs && php artisan serve --port=${E2E_PORT} --no-reload`,
        url: `${E2E_URL}/up`,
        env: E2E_ENV,
        reuseExistingServer: false,
    },
    use: {
        baseURL: E2E_URL,
        locale: 'ar',
        trace: 'on-first-retry',
        screenshot: 'only-on-failure',
    },
    projects: [
        { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    ],
});
