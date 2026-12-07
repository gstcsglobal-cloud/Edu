import type { VisualId } from '../content/schema';
import { AirPie } from './visuals/AirPie';
import { AtomLego } from './visuals/AtomLego';
import { MoleculeGallery } from './visuals/MoleculeGallery';
import { States } from './visuals/States';
import { ChangeCompare } from './visuals/ChangeCompare';
import { MassBalance } from './visuals/MassBalance';
import { BalanceGame } from './BalanceGame';

export function Visual({ id }: { id: VisualId | string }) {
  switch (id) {
    case 'air-pie': return <AirPie />;
    case 'atom-lego': return <AtomLego />;
    case 'molecule-gallery': return <MoleculeGallery />;
    case 'states': return <States />;
    case 'change-compare': return <ChangeCompare />;
    case 'mass-balance': return <MassBalance />;
    case 'balance-game': return <BalanceGame compact />;
    default: return null; // 모르는 그림 id — 본문만 보인다(검사 validate.test.ts 가 잡는다)
  }
}
