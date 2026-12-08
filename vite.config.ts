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
        name: '학습 어플리케이션', short_name: '학습', lang: 'ko',
        start_url: './', scope: './', id: './', orientation: 'portrait',
        description: '언어(영어·일본어·중국어)와 설비 기술(수학·화학·전기·계측·유체·열·기계·도면·재료·배기·안전·보전)을 스스로 골라 배우는 학습 앱',
        // PNG 아이콘이 있어야 안드로이드 크롬이 «앱 설치»를 띄우고, 아이폰 홈 화면 아이콘이 선명하다(SVG 만으로는 부족)
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          { src: 'icon.svg', sizes: 'any', type: 'image/svg+xml' }
        ]
      },
      // 오프라인에서도 모든 강의가 열리도록 콘텐츠 묶음까지 미리 받아 둔다(기본 상한 2 MiB 로는 강의가 늘면 빠진다).
      workbox: { globPatterns: ['**/*.{js,css,html,svg,json,png}'], maximumFileSizeToCacheInBytes: 16 * 1024 * 1024 }
    })
  ],
  build: {
    rollupOptions: {
      output: {
        // 강의 JSON 은 화면 코드와 따로 묶는다 — 코드만 바뀐 배포에서 콘텐츠를 다시 받지 않게.
        manualChunks: (id) => (id.includes('/src/content/') && id.endsWith('.json') ? 'content' : undefined),
      },
    },
    chunkSizeWarningLimit: 4096,
  },
  test: { environment: 'node' }
});
