import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import './styles.css';

const root = document.getElementById('root');
if (root) {
  createRoot(root).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}

// 새 판이 배포돼도 열려 있던 앱은 옛 판을 계속 보여 줬다(사용자 «업데이트 안 되는데»).
// 서비스 워커가 새 판을 다 받으면 화면을 한 번 새로 불러오고(autoUpdate), 앱으로 돌아올 때·한 시간마다 새 판을 확인한다.
if ('serviceWorker' in navigator) {
  import('virtual:pwa-register').then(({ registerSW }) => {
    registerSW({
      immediate: true,
      onRegisteredSW(_url, reg) {
        if (!reg) return;
        const check = () => { if (navigator.onLine) reg.update().catch(() => undefined); };
        document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') check(); });
        setInterval(check, 60 * 60 * 1000);
      },
    });
  }).catch(() => undefined);
}
