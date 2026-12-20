
import { createReadStream, existsSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import type { Plugin, Connect } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

const contentDir = fileURLToPath(new URL('../../content', import.meta.url));

function serveContent(req: Connect.IncomingMessage, res: import('node:http').ServerResponse, next: Connect.NextFunction) {
  const rel = decodeURIComponent((req.url ?? '/').split('?')[0]);
  const file = join(contentDir, rel);
  if (!file.startsWith(contentDir) || !existsSync(file) || !statSync(file).isFile()) {
    return next();
  }
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  createReadStream(file).pipe(res);
}

// Serve /content/* sia in dev che in preview leggendo la cartella content/ del repository
function contentDev(): Plugin {
  return {
    name: 'content-dev',
    configureServer(server) {
      server.middlewares.use('/content', serveContent);
    },
    configurePreviewServer(server) {
      server.middlewares.use('/content', serveContent);
    },
  };
}

export default defineConfig({
  plugins: [
    react(),
    contentDev(),
    VitePWA({
      strategies: 'injectManifest',
      srcDir: 'src',
      filename: 'sw.ts',
      registerType: 'autoUpdate',
      manifest: {
        name: 'ExpLore',
        short_name: 'ExpLore',
        description: 'Serious game sul patrimonio culturale di Bari',
        lang: 'it',
        theme_color: '#0f4c5c',
        background_color: '#ffffff',
        display: 'standalone',
        start_url: '/',
        icons: [
          { src: 'pwa-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512.png', sizes: '512x512', type: 'image/png' },
        ],
      },
      injectManifest: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
      },
    }),
  ],
  server: {
    proxy: { '/api': 'http://127.0.0.1:3000' },
    allowedHosts: ['.trycloudflare.com'],
  },
  preview: {
    proxy: { '/api': 'http://127.0.0.1:3000' },
  },
});
