import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { lessonIndexPlugin } from './src/content/indexPlugin.ts';

// base './' — 어느 경로(GitHub Pages 하위 폴더·아티팩트)에 올려도 자산이 깨지지 않게
export default defineConfig({
  base: './',
  plugins: [
    // 레슨 목차(?lesson-index) — 첫 화면은 목차만, 본문은 과목별 묶음으로(src/content/load.ts)
    lessonIndexPlugin(),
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
      // 오프라인에서도 모든 강의가 열리도록 과목별 콘텐츠 묶음까지 미리 받아 둔다(첫 화면은 기다리지 않는다 — 서비스 워커가 뒤에서 받는다).
      // 상한은 묶음 하나의 크기 — 과목 하나가 2 MiB 를 넘을 수 있어 넉넉히 둔다.
      // english/ 는 따로 빌드되는 독립 앱(자기 서비스 워커) — 이 앱의 워커가 그 주소를 가로채 학습 앱 첫 화면을 내주지 않게 막는다.
      // 녹음 목소리(public/tts — mp3 수천 개)는 미리 받지 않는다: 들은 것만 저장(CacheFirst)해 오프라인에서도 다시 들린다.
      //   목록 tts/index.json 은 녹음을 더할 때마다 바뀌니 NetworkFirst(오프라인이면 저장본).
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,json,png}'],
        globIgnores: ['**/tts/**'],
        maximumFileSizeToCacheInBytes: 16 * 1024 * 1024,
        navigateFallbackDenylist: [/\/english(\/|$)/],
        runtimeCaching: [
          { urlPattern: /\/tts\/index\.json$/, handler: 'NetworkFirst', options: { cacheName: 'tts-index', networkTimeoutSeconds: 4 } },
          {
            urlPattern: /\/tts\/[a-z]{2}\/[a-z_]+\/[0-9a-f]{16}\.mp3$/,
            handler: 'CacheFirst',
            // 오디오 요소는 범위 요청(206)을 보낸다 — 저장본에서 범위를 잘라 주고(rangeRequests), 저장은 온전한 200 만(재생 뒤 앱이 한 번 받아 둔다)
            options: { cacheName: 'tts', rangeRequests: true, cacheableResponse: { statuses: [200] }, expiration: { maxEntries: 3000 } },
          },
        ],
      }
    })
  ],
  build: {
    rollupOptions: {
      output: {
        // 콘텐츠 JSON 은 과목별로 묶는다 — 한 과목을 열면 그 과목 본문만 받고, 코드만 바뀐 배포에서 콘텐츠를 다시 받지 않게.
        //   lessons-<과목> · summaries-<과목> · glossary(모든 과목 한 벌). chem 은 옛 자리(src/content/lessons 등).
        // 목차(?lesson-index → 가상 모듈)는 .json 으로 끝나지 않아 여기 걸리지 않고 첫 화면 묶음에 남는다.
        manualChunks: (id) => {
          if (!id.endsWith('.json')) return undefined;
          const m = /\/src\/content\/(?:subjects\/([^/]+)\/)?(lessons|summaries|glossary-parts|glossary)(?:\/|\.json$)/.exec(id);
          if (!m) return undefined;
          if (m[2].startsWith('glossary')) return 'glossary';
          return `${m[2]}-${m[1] ?? 'chem'}`;
        },
      },
    },
    chunkSizeWarningLimit: 4096,
  },
  // english/ 는 자기 vitest 로 따로 돈다(독립 앱)
  test: { environment: 'node', exclude: ['**/node_modules/**', 'english/**', 'dist/**'] }
});
