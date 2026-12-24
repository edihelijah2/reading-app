import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';
import { APP_DESCRIPTION, APP_NAME } from './src/app/config.ts';
import { escapeHtml } from './scripts/escape-html.mjs';

export default defineConfig({
  plugins: [
    react(),
    {
      name: 'app-html-metadata',
      transformIndexHtml: (html) =>
        html
          .replaceAll('%APP_NAME%', () => escapeHtml(APP_NAME))
          .replaceAll('%APP_DESCRIPTION%', () => escapeHtml(APP_DESCRIPTION)),
    },
  ],
  build: {
    // No data: URLs, so a strict Content-Security-Policy stays simple.
    assetsInlineLimit: 0,
  },
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.{ts,tsx}', 'scripts/**/*.test.mjs'],
    setupFiles: ['./src/app/test-setup.ts'],
  },
});
