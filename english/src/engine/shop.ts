// 상점 — 별(⭐)로만 산다. 코인은 여기서 쓰지 않는다(코인 = 용돈 약속).
import type { Profile } from './types';
import { addPetXp } from './pet';

export type ShopItem =
  | { id: string; kind: 'food'; emoji: string; name: string; price: number; xp: number }
  | { id: string; kind: 'hat'; emoji: string; name: string; price: number }
  | { id: string; kind: 'theme'; emoji: string; name: string; price: number; color: string };

export const SHOP: ShopItem[] = [
  { id: 'food-apple', kind: 'food', emoji: '🍎', name: '사과', price: 5, xp: 8 },
  { id: 'food-cookie', kind: 'food', emoji: '🍪', name: '쿠키', price: 12, xp: 20 },
  { id: 'food-cake', kind: 'food', emoji: '🍰', name: '케이크', price: 30, xp: 55 },
  { id: 'hat-cap', kind: 'hat', emoji: '🧢', name: '야구 모자', price: 40 },
  { id: 'hat-bow', kind: 'hat', emoji: '🎀', name: '리본', price: 40 },
  { id: 'hat-top', kind: 'hat', emoji: '🎩', name: '신사 모자', price: 80 },
  { id: 'hat-grad', kind: 'hat', emoji: '🎓', name: '학사모', price: 120 },
  { id: 'hat-crown', kind: 'hat', emoji: '👑', name: '왕관', price: 200 },
  { id: 'theme-sky', kind: 'theme', emoji: '🌤️', name: '하늘 테마', price: 0, color: '#8ecae6' },
  { id: 'theme-mint', kind: 'theme', emoji: '🌿', name: '민트 테마', price: 60, color: '#80ed99' },
  { id: 'theme-peach', kind: 'theme', emoji: '🍑', name: '복숭아 테마', price: 60, color: '#ffb4a2' },
  { id: 'theme-grape', kind: 'theme', emoji: '🍇', name: '포도 테마', price: 90, color: '#cdb4db' },
  { id: 'theme-sun', kind: 'theme', emoji: '🌻', name: '해바라기 테마', price: 90, color: '#ffd166' }
];

export const shopItem = (id: string) => SHOP.find((i) => i.id === id);

export type BuyResult = { profile: Profile; ok: boolean; reason?: 'stars' | 'owned' | 'unknown'; evolved?: boolean };

export function buy(p: Profile, id: string, today: string): BuyResult {
  const it = shopItem(id);
  if (!it) return { profile: p, ok: false, reason: 'unknown' };
  if (it.kind !== 'food' && (p.inventory.includes(id) || it.price === 0)) return { profile: p, ok: false, reason: 'owned' };
  if (p.stars < it.price) return { profile: p, ok: false, reason: 'stars' };
  const base = { ...p, stars: p.stars - it.price };
  if (it.kind === 'food') {
    const { pet, evolved } = addPetXp(p.pet, it.xp);
    return { profile: { ...base, pet: { ...pet, fedDay: today } }, ok: true, evolved };
  }
  return { profile: { ...base, inventory: [...p.inventory, id] }, ok: true };
}

export function equip(p: Profile, id: string | undefined, slot: 'hat' | 'theme'): Profile {
  if (id && !p.inventory.includes(id) && shopItem(id)?.price !== 0) return p;
  return { ...p, equipped: { ...p.equipped, [slot]: id } };
}
