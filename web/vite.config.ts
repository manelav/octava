/// <reference types="node" />
import { createReadStream, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';

/**
 * Publica el motor en /motor con el .js y el .wasm juntos y con el mismo nombre. Así el .js encuentra
 * su .wasm por su propia ruta: pasársela tras la almohadilla falla cuando responde el service worker.
 */
function motor(): Plugin {
  const archivos = (['js', 'wasm'] as const).map((ext) => ({
    ruta: `motor/stockfish.${ext}`,
    origen: createRequire(import.meta.url).resolve(`stockfish/bin/stockfish-19-lite-single.${ext}`),
    tipo: ext === 'js' ? 'text/javascript' : 'application/wasm',
  }));
  return {
    name: 'motor',
    configureServer(servidor) {
      servidor.middlewares.use((pedido, respuesta, seguir) => {
        const archivo = archivos.find((a) => pedido.url === `/${a.ruta}`);
        if (!archivo) {
          seguir();
          return;
        }
        respuesta.setHeader('Content-Type', archivo.tipo);
        createReadStream(archivo.origen).pipe(respuesta);
      });
    },
    generateBundle() {
      for (const a of archivos) this.emitFile({ type: 'asset', fileName: a.ruta, source: readFileSync(a.origen) });
    },
  };
}

export default defineConfig({
  plugins: [
    react(),
    motor(),
    VitePWA({
      registerType: 'autoUpdate',
      // El motor pesa 1,8 MB: se guarda para poder jugar sin conexión.
      workbox: { globPatterns: ['**/*.{js,css,html,svg,woff2,wasm}'], maximumFileSizeToCacheInBytes: 3_000_000 },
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
