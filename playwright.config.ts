import { defineBddConfig } from './demo-app/node_modules/playwright-bdd';
import { existsSync } from 'node:fs';
import { loadEnvFile } from 'node:process';
import { defineConfig, devices } from '@playwright/test';

if (existsSync('.env')) {
  loadEnvFile();
}

// Playwright configures servers and reporters per invocation. Activate the local
// project explicitly so ordinary Toolshop runs keep their original artifacts.
const demoSelected = process.argv.some((arg, i, args) =>
  arg === '--project=demo' || (arg === '--project' && args[i + 1] === 'demo'));
if (demoSelected) process.env.SHIPMENT_DEMO_RUN = '1';
const demoRun = process.env.SHIPMENT_DEMO_RUN === '1';
const demoDir = defineBddConfig({
  features: 'features/**/*.feature',
  steps: 'tests/demo/steps.ts',
  outputDir: 'tests/demo',
  importTestFrom: './fixtures/demo-bdd.ts',
});
const demoURL = 'http://127.0.0.1:' + (process.env.DEMO_PORT ?? '4179');

export default defineConfig({
  testDir: './tests',
  testIgnore: '**/demo/**',
  globalSetup: demoRun ? undefined : './fixtures/reseed-guard.ts',
  webServer: demoRun ? { command: 'npm run demo:start', url: demoURL + '/health', reuseExistingServer: false } : undefined,
  workers: 2,
  retries: process.env.CI ? 1 : 0,
  forbidOnly: Boolean(process.env.CI),
  reporter: demoRun ? [['list'], ['json', { outputFile: 'test-results/demo-results.json' }]] : [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: process.env.BASE_URL ?? 'https://practicesoftwaretesting.com',
    testIdAttribute: 'data-test',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: demoRun ? [{ name: 'demo', testDir: demoDir, testIgnore: [], outputDir: 'test-results/demo-artifacts',
    use: { ...devices['Desktop Chrome'], baseURL: demoURL } }] : [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
});
