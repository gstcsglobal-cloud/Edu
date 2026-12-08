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
        theme_color: '#f7f8fa', background_color: '#f7f8fa', display: 'standalone',
        name: '연소 화학 교실', short_name: '연소화학', lang: 'ko',
        start_url: './', scope: './', id: './', orientation: 'portrait',
        description: '화학 기초부터 연소·배기 측정·안전까지 — 스크러버 보전 엔지니어용 학습 앱',
        // PNG 아이콘이 있어야 안드로이드 크롬이 «앱 설치»를 띄우고, 아이폰 홈 화면 아이콘이 선명하다(SVG 만으로는 부족)
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          { src: 'icon.svg', sizes: 'any', type: 'image/svg+xml' }
        ]
      },
      workbox: { globPatterns: ['**/*.{js,css,html,svg,json,png}'] }
    })
  ],
  test: { environment: 'node' }
});
