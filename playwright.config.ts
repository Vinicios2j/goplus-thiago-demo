import { defineConfig, devices } from '@playwright/test';

const gl = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
// Domínio fictício só para testar o build de produção localmente (nada é publicado).
const PROD_TEST_URL = 'https://www.dominio-a-definir.com.br';

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: true,
  workers: 4,
  reporter: [['list'], ['json', { outputFile: 'qa/evidence/playwright-results.json' }]],
  use: { baseURL: 'http://localhost:4173', launchOptions: { args: gl }, trace: 'retain-on-failure' },
  projects: [
    { name: 'demo', testIgnore: /prod\.spec/, use: { ...devices['Desktop Chrome'], launchOptions: { args: gl } } },
    { name: 'prod', testMatch: /prod\.spec/, use: { ...devices['Desktop Chrome'], baseURL: 'http://localhost:4174', launchOptions: { args: gl } } },
  ],
  webServer: [
    { command: 'npm run build && npx vite preview --port 4173 --strictPort', port: 4173, reuseExistingServer: false, timeout: 180_000 },
    {
      command: `VITE_SITE_URL=${PROD_TEST_URL} npx vite build --mode production-real --outDir dist-prod && VITE_SITE_URL=${PROD_TEST_URL} npx vite preview --mode production-real --outDir dist-prod --port 4174 --strictPort`,
      port: 4174, reuseExistingServer: false, timeout: 180_000,
    },
  ],
});
