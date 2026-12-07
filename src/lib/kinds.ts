// 카드 종류·그림 id 의 «실행 시점» 목록 — schema.ts 는 타입만 있으므로 화면과 검사가 같은 목록을 쓰게 여기 둔다.
import type { CardKind, VisualId } from '../content/schema';

export const CARD_KINDS: readonly CardKind[] = ['analogy', 'visual', 'concept', 'formula', 'field', 'summary', 'example'];

export const KIND_LABEL: Record<CardKind, string> = {
  analogy: '비유',
  visual: '그림',
  concept: '개념',
  formula: '수식',
  field: '현장',
  summary: '정리',
  example: '풀이',
};

export const VISUAL_IDS: readonly VisualId[] = [
  'air-pie', 'atom-lego', 'molecule-gallery', 'states', 'change-compare', 'mass-balance', 'balance-game',
  'mol-bridge', 'gas-piston', 'volume-ratio', 'energy-diagram', 'heat-vs-temp', 'arrhenius', 'equilibrium', 'redox', 'ph-scale', 'calculator',
  'fire-triangle', 'lng-composition', 'air-requirement', 'lambda-scale', 'flame-sim', 'dilution', 'co-quench', 'flammability', 'mechanism', 'nox-paths', 'pfc-destruction',
  'mfc-units', 'wet-dry', 'converter', 'case-timeline', 'lel-meter', 'report-template',
];

export function isCardKind(v: unknown): v is CardKind {
  return typeof v === 'string' && (CARD_KINDS as readonly string[]).includes(v);
}
export function isVisualId(v: unknown): v is VisualId {
  return typeof v === 'string' && (VISUAL_IDS as readonly string[]).includes(v);
}
