import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        name: 'Octava',
        short_name: 'Octava',
        description: 'Aprende ajedrez de peón a dama',
        lang: 'es',
        display: 'standalone',
        background_color: '#DCE4F7',
        theme_color: '#17213F',
        icons: [{ src: 'icono.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' }],
      },
    }),
  ],
  test: {
    environment: 'jsdom',
    setupFiles: './pruebas/preparar.ts',
    restoreMocks: true,
    coverage: {
      include: ['src/**/*.{ts,tsx}'],
      exclude: ['src/main.tsx', 'src/**/*.test.*'],
      thresholds: { lines: 80, functions: 80, statements: 80, branches: 80 },
    },
  },
});
