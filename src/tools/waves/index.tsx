// 파형 실험실 — 사인파·실효값·오실로스코프 / 페이저 / 3상 / 고조파·푸리에·샘플링·맥놀이.
// 계산은 전부 ./waves(순수 함수, 검사 있음). 이 파일과 *Panel.tsx 는 입력·그림·글만.
import { useState } from 'react';
import type { ToolMeta } from '../registry';
import { SinePanel } from './SinePanel';
import { PhasorPanel } from './PhasorPanel';
import { ThreePanel } from './ThreePanel';
import { HarmPanel } from './HarmPanel';
import './waves.css';

export const meta: ToolMeta = { title: '파형 실험실', back: '#/s/elec', kicker: '전기·제어' };

type Tab = 'sine' | 'phasor' | 'three' | 'harm';
const TABS: readonly { id: Tab; label: string }[] = [
  { id: 'sine', label: '사인파·실효값' },
  { id: 'phasor', label: '페이저' },
  { id: 'three', label: '3상' },
  { id: 'harm', label: '고조파 합성' },
];

export default function WavesTool() {
  const [tab, setTab] = useState<Tab>('sine');
  return (
    <div className="wv" data-noswipe>
      <p className="muted small wv-lead">교류·진동의 파형을 직접 바꿔 보며 실효값·위상·√3·THD 가 어디서 나오는지 확인해요.</p>
      <div className="wv-tabs" role="tablist" aria-label="실험 고르기">
        {TABS.map((t) => (
          <button key={t.id} type="button" role="tab" id={`wv-tab-${t.id}`} aria-selected={tab === t.id} aria-controls="wv-tabpanel"
            className={`wv-tab${tab === t.id ? ' on' : ''}`} onClick={() => setTab(t.id)}>{t.label}</button>
        ))}
      </div>
      <div id="wv-tabpanel" role="tabpanel" aria-labelledby={`wv-tab-${tab}`}>
        {tab === 'sine' && <SinePanel />}
        {tab === 'phasor' && <PhasorPanel />}
        {tab === 'three' && <ThreePanel />}
        {tab === 'harm' && <HarmPanel />}
      </div>
    </div>
  );
}
