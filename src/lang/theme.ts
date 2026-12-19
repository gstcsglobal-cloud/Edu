// 외국어 화면의 색 — 테마(라이트·다크) × 강조색. .lg-app 에 CSS 변수로 얹는다(앱 전체 색은 건드리지 않는다).
// 라이트 + 파랑이 기본이고, 그 값은 앱 토큰(src/styles.css :root)과 똑같다 — 예전 화면 그대로.
// 대비 규칙(theme.test.ts 가 잰다): 강조색 바탕의 흰 글자 ≥ 4.5:1, 강조 글자색(accentText)과 흐린 글자(muted)·본문은 카드 바탕에서 ≥ 4.5:1.
import type { Accent } from './settings';

export interface Palette {
  bg: string; panel: string; panel2: string; line: string; lineStrong: string; text: string; muted: string;
  ok: string; okBg: string; okLine: string; okInk: string;
  bad: string; badBg: string;
  warm: string; warmBg: string; warmLine: string; warmInk: string;
  whyTitle: string; whyLine: string; whyBg: string; whyBgOn: string; whyInk: string;
}

export const LIGHT: Palette = {
  bg: '#f7f8fa', panel: '#ffffff', panel2: '#f2f4f7', line: '#e3e7ec', lineStrong: '#c9d0d9', text: '#1f2937', muted: '#5b6472',
  ok: '#15803d', okBg: '#ecfdf3', okLine: '#86d9a4', okInk: '#14532d',
  bad: '#b91c1c', badBg: '#fef2f2',
  warm: '#92400e', warmBg: '#fffbeb', warmLine: '#fde68a', warmInk: '#78350f',
  whyTitle: '#6d28d9', whyLine: '#ddd6fe', whyBg: '#f5f3ff', whyBgOn: '#ede9fe', whyInk: '#4c1d95',
};

export const DARK: Palette = {
  bg: '#111827', panel: '#1b2433', panel2: '#253044', line: '#334155', lineStrong: '#4b5a70', text: '#e8ecf1', muted: '#a9b3c1',
  ok: '#5fd38d', okBg: '#12301f', okLine: '#2f7a4c', okInk: '#bdf0d0',
  bad: '#ff9b9b', badBg: '#3a1717',
  warm: '#f6c66b', warmBg: '#33270f', warmLine: '#6b5320', warmInk: '#fbe3b0',
  whyTitle: '#c4b5fd', whyLine: '#4c3d80', whyBg: '#261f40', whyBgOn: '#31285a', whyInk: '#ddd6fe',
};

/** accent: 단추 바탕(흰 글자) · text: 라이트에서 글자로 쓸 때 · darkText: 다크에서 글자로 쓸 때 · soft/line: 옅은 바탕·테두리 */
export const ACCENT_COLORS: Record<Accent, { label: string; accent: string; text: string; darkText: string; soft: string; line: string; darkSoft: string; darkLine: string }> = {
  blue: { label: '파랑', accent: '#2563eb', text: '#2563eb', darkText: '#93b4f8', soft: '#eef3fe', line: '#9db8f5', darkSoft: '#1c2c4d', darkLine: '#3d5a9a' },
  green: { label: '초록', accent: '#15803d', text: '#15803d', darkText: '#6fd69a', soft: '#ecfdf3', line: '#86d9a4', darkSoft: '#14301f', darkLine: '#2f7a4c' },
  purple: { label: '보라', accent: '#6d28d9', text: '#6d28d9', darkText: '#c4b5fd', soft: '#f5f3ff', line: '#c4b5fd', darkSoft: '#2a2148', darkLine: '#5b47a0' },
  orange: { label: '주황', accent: '#c2410c', text: '#c2410c', darkText: '#fdab7d', soft: '#fff4ed', line: '#fdba8c', darkSoft: '#3a2214', darkLine: '#8a4a26' },
  teal: { label: '청록', accent: '#0f766e', text: '#0f766e', darkText: '#5eddd0', soft: '#ecfdf9', line: '#7dd3c8', darkSoft: '#11302d', darkLine: '#2a6f68' },
};

export function themeVars(dark: boolean, accent: Accent): Record<string, string> {
  const p = dark ? DARK : LIGHT;
  const a = ACCENT_COLORS[accent] ?? ACCENT_COLORS.blue;
  return {
    '--lg-bg': p.bg, '--lg-panel': p.panel, '--lg-panel-2': p.panel2, '--lg-line': p.line, '--lg-line-strong': p.lineStrong,
    '--lg-text': p.text, '--lg-muted': p.muted,
    '--lg-ok': p.ok, '--lg-ok-bg': p.okBg, '--lg-ok-line': p.okLine, '--lg-ok-ink': p.okInk,
    '--lg-bad': p.bad, '--lg-bad-bg': p.badBg,
    '--lg-warm': p.warm, '--lg-warm-bg': p.warmBg, '--lg-warm-line': p.warmLine, '--lg-warm-ink': p.warmInk,
    '--lg-why-title': p.whyTitle, '--lg-why-line': p.whyLine, '--lg-why-bg': p.whyBg, '--lg-why-bg-on': p.whyBgOn, '--lg-why-ink': p.whyInk,
    '--lg-accent': a.accent, '--lg-accent-text': dark ? a.darkText : a.text,
    '--lg-accent-soft': dark ? a.darkSoft : a.soft, '--lg-accent-line': dark ? a.darkLine : a.line,
    // 큰 듣기 단추 테두리 — 라이트·파랑은 예전 그 옅은 파랑 그대로
    '--lg-accent-line-soft': dark ? a.darkLine : accent === 'blue' ? '#c7d7fb' : a.line,
  };
}

/** WCAG 상대 휘도 대비(검사·설정 화면용) */
export function contrast(a: string, b: string): number {
  const lum = (hex: string) => {
    const n = parseInt(hex.slice(1), 16);
    const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
      const s = v / 255;
      return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
  };
  const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
}
