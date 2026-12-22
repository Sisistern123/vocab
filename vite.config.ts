import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

// BASE_PATH is set by the GitHub Pages workflow (e.g. "/vocab-app/")
export default defineConfig({
  base: process.env.BASE_PATH ?? '/',
  server: { host: true },
  preview: { host: true },
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'Vocab – Chinese & Japanese',
        short_name: 'Vocab',
        description: 'Chinese and Japanese vocabulary lists with offline dictionaries',
        display: 'standalone',
        start_url: '.',
        scope: '.',
        background_color: '#f2f2f7',
        theme_color: '#f2f2f7',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png}'],
        // Dictionaries are large: download each one the first time its language is opened, then keep it offline
        runtimeCaching: [
          {
            urlPattern: ({ url }) => url.pathname.includes('/dict/') && url.pathname.endsWith('.tsv'),
            handler: 'CacheFirst',
            options: {
              cacheName: 'dictionaries',
              expiration: { maxEntries: 10, maxAgeSeconds: 60 * 60 * 24 * 180 },
              cacheableResponse: { statuses: [200] },
            },
          },
        ],
      },
    }),
  ],
})
