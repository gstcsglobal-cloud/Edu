// 해시 라우팅 — #/home, #/play/pop … (하위 경로에 올려도 서버 설정 없이 돈다)
import { useEffect, useState } from 'react';

export function parseHash(h: string): string[] {
  return h.replace(/^#\/?/, '').split('/').filter(Boolean).map(decodeURIComponent);
}

export function useRoute(): string[] {
  const [r, setR] = useState(() => parseHash(window.location.hash));
  useEffect(() => {
    const on = () => { setR(parseHash(window.location.hash)); window.scrollTo(0, 0); };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return r;
}

export function go(hash: string) {
  const h = hash.startsWith('#') ? hash : `#${hash}`;
  if (window.location.hash === h) window.dispatchEvent(new HashChangeEvent('hashchange'));
  else window.location.hash = h;
}
