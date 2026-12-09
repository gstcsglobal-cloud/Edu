// 공용 화면 조각 — 큰 버튼, 윗줄(⭐·🪙), 이모지 그림, 진행 막대, 팡 터지는 효과.
import { useEffect, useState, type ReactNode, type ButtonHTMLAttributes } from 'react';
import { useStore } from './store';
import { available } from '../engine/wallet';
import { speak, speakSeq } from './speech';
import { sfx } from './sfx';
import { go } from './router';

export function Emoji({ e, size = 48, label, className = '' }: { e: string; size?: number; label?: string; className?: string }) {
  if (!e) return null;
  return <span className={`emoji ${className}`} role="img" aria-label={label ?? e} style={{ fontSize: size, lineHeight: 1.1 }}>{e}</span>;
}

/** 그림이 없으면 글자 카드 */
export function PicOrText({ emoji, text, size = 56 }: { emoji?: string; text: string; size?: number }) {
  return emoji ? <Emoji e={emoji} size={size} label={text} /> : <span className="textcard" style={{ fontSize: Math.max(20, size * 0.45) }}>{text}</span>;
}

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'ghost' | 'soft' | 'danger' | 'ok'; big?: boolean };
export function Btn({ variant = 'primary', big, className = '', onClick, ...rest }: BtnProps) {
  return <button className={`btn btn-${variant} ${big ? 'btn-big' : ''} ${className}`} onClick={(e) => { sfx.tap(); onClick?.(e); }} {...rest} />;
}

export function SayBtn({ text, lang = 'en', label, size = 'md' }: { text: string; lang?: 'en' | 'ko'; label?: string; size?: 'md' | 'lg' }) {
  return (
    <button className={`say say-${size}`} aria-label={label ?? `듣기: ${text}`} onClick={() => speak(text, { lang })}>
      🔊
    </button>
  );
}

/** 한국어 지시문 + 읽어 주기 버튼 */
export function Hint({ ko, en }: { ko: string; en?: string }) {
  return (
    <div className="hint">
      <span>{ko}</span>
      <button className="say say-sm" aria-label="지시문 읽어 주기" onClick={() => speakSeq([{ text: ko, lang: 'ko' }, ...(en ? [{ text: en, lang: 'en' as const }] : [])])}>🔈</button>
    </div>
  );
}

export function TopBar({ title, back = '#/home', right }: { title?: string; back?: string | null; right?: ReactNode }) {
  const { state, profile } = useStore();
  return (
    <header className="topbar">
      {back !== null ? <button className="iconbtn" aria-label="뒤로" onClick={() => go(back)}>←</button> : <span className="iconbtn-space" />}
      <div className="topbar-title">{title}</div>
      {right ?? (profile && (
        <div className="wallet-mini">
          <span data-testid="stars" title="별">⭐ {profile.stars}</span>
          <span data-testid="coins" title="코인(쓸 수 있는)">🪙 {available(state, profile.id)}</span>
        </div>
      ))}
    </header>
  );
}

export function Bar({ value, color, label }: { value: number; color?: string; label?: string }) {
  return (
    <div className="bar" role="progressbar" aria-valuenow={Math.round(value * 100)} aria-valuemin={0} aria-valuemax={100} aria-label={label}>
      <div className="bar-fill" style={{ width: `${Math.max(0, Math.min(1, value)) * 100}%`, background: color }} />
    </div>
  );
}

/** 팡! 작은 조각들이 퍼지는 효과(정답·보상) */
export function Burst({ trigger, emojis = ['⭐', '✨', '🎉'] }: { trigger: number; emojis?: string[] }) {
  const [parts, setParts] = useState<{ id: number; e: string; x: number; y: number; r: number }[]>([]);
  useEffect(() => {
    if (!trigger) return;
    const ps = Array.from({ length: 14 }, (_, i) => {
      const a = (i / 14) * Math.PI * 2 + Math.random() * 0.4;
      const d = 80 + Math.random() * 90;
      return { id: trigger * 100 + i, e: emojis[i % emojis.length], x: Math.cos(a) * d, y: Math.sin(a) * d, r: Math.random() * 360 };
    });
    setParts(ps);
    const t = setTimeout(() => setParts([]), 900);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trigger]);
  return (
    <div className="burst" aria-hidden>
      {parts.map((p) => (
        <span key={p.id} className="burst-p" style={{ ['--x' as string]: `${p.x}px`, ['--y' as string]: `${p.y}px`, ['--r' as string]: `${p.r}deg` }}>{p.e}</span>
      ))}
    </div>
  );
}

export function Modal({ children, onClose }: { children: ReactNode; onClose?: () => void }) {
  return (
    <div className="modal-back" onClick={onClose}>
      <div className="modal" role="dialog" onClick={(e) => e.stopPropagation()}>{children}</div>
    </div>
  );
}

export function Toast({ msg }: { msg: string | null }) {
  if (!msg) return null;
  return <div className="toast" role="status">{msg}</div>;
}

export function Stat({ icon, value, label }: { icon: string; value: ReactNode; label: string }) {
  return (
    <div className="stat">
      <div className="stat-v">{icon} {value}</div>
      <div className="stat-l">{label}</div>
    </div>
  );
}
