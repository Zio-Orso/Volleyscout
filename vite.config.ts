import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig} from 'vite';
import {VitePWA} from 'vite-plugin-pwa';

// base './' = tutti i percorsi sono relativi: l'app funziona sia nella radice di un dominio
// (Cloudflare Pages, dominio personale) sia in una sottocartella (GitHub Pages: utente.github.io/volleyscout/).
export default defineConfig({
  base: './',
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg', 'apple-touch-icon.png'],
      manifest: {
        id: './',
        name: 'VolleyScout — Miniscout Errori',
        short_name: 'VolleyScout',
        description:
          'Miniscout offline per pallavolo: 5 set, rotazioni, libero automatico e report errori per set e rotazione.',
        lang: 'it',
        theme_color: '#0f172a',
        background_color: '#f4f6f8',
        display: 'standalone',
        orientation: 'portrait',
        start_url: './',
        scope: './',
        icons: [
          {src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png', purpose: 'any'},
          {src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'any'},
          {src: 'pwa-maskable-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable'},
        ],
      },
      workbox: {
        // Tutto (JS, CSS, font, icone) viene messo in cache al primo caricamento:
        // nessuna risorsa esterna, quindi l'app è completa offline fin da subito.
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2,webmanifest}'],
        navigateFallback: 'index.html',
        cleanupOutdatedCaches: true,
      },
    }),
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, '.'),
    },
  },
});
