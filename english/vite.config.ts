import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

// base './' — /Edu/english/ 같은 하위 경로에 올려도 자산이 깨지지 않게(라우팅은 해시라 서버 설정이 필요 없다).
export default defineConfig({
  base: './',
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: 'auto',
      includeAssets: ['icon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: '영어 모험', short_name: '영어 모험', lang: 'ko',
        description: '초등학생이 스스로 하는 영어 모험 — 알파벳부터 문법까지',
        theme_color: '#ffb703', background_color: '#fff8e7', display: 'standalone',
        start_url: './', scope: './', id: './', orientation: 'portrait',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          { src: 'icon.svg', sizes: 'any', type: 'image/svg+xml' }
        ]
      },
      // 오프라인에서 모든 것이 열리도록 전부 미리 받아 둔다(콘텐츠 JSON 은 번들 안에 들어 있다).
      workbox: { globPatterns: ['**/*.{js,css,html,svg,png,webmanifest}'], maximumFileSizeToCacheInBytes: 8 * 1024 * 1024 }
    })
  ],
  build: { chunkSizeWarningLimit: 4096 },
  test: { environment: 'node', include: ['src/**/*.test.ts'] }
});
