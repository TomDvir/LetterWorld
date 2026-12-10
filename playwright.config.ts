import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 60000,
  use: {
    baseURL: 'http://localhost:4173',
    trace: 'off',
    launchOptions: { executablePath: process.env.CHROME_PATH ?? '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'] },
  },
  webServer: [
    { command: 'npx vite preview --port 4173 --outDir docs', port: 4173, reuseExistingServer: true },
    { command: 'npx tsx server/dev.ts', port: 8787, reuseExistingServer: true },
  ],
});
