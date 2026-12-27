import { defineConfig, devices } from '@playwright/test';
/** Runs against the production build: pnpm build, then pnpm test:e2e. */
const gpu = { channel: process.env['CI'] ? undefined : 'chrome', launchOptions: { args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] } };
export default defineConfig({
  testDir: 'e2e', testMatch: '*.spec.ts', timeout: 60_000, workers: 3, fullyParallel: true, reporter: [['list']], use: { baseURL: 'http://localhost:4173', trace: 'retain-on-failure', ...gpu },
  projects: [{ name: 'desktop', testIgnore: '*phone*', use: { viewport: { width: 1440, height: 900 } } }, { name: 'phone', testMatch: '*phone*.spec.ts', use: { ...devices['Pixel 7'], ...gpu } }],
  webServer: { command: 'pnpm preview', url: 'http://localhost:4173', reuseExistingServer: true },
});
