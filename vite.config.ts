import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

// base './' — 어느 경로(GitHub Pages 하위 폴더·아티팩트)에 올려도 자산이 깨지지 않게
export default defineConfig({
  base: './',
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        name: '연소 화학 교실', short_name: '연소화학', lang: 'ko',
        theme_color: '#f7f8fa', background_color: '#f7f8fa', display: 'standalone',
        icons: [{ src: 'icon.svg', sizes: 'any', type: 'image/svg+xml' }]
      },
      workbox: { globPatterns: ['**/*.{js,css,html,svg,json}'] }
    })
  ],
  test: { environment: 'node' }
});
