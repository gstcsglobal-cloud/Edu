import type { VisualId } from '../content/schema';
import { AirPie } from './visuals/AirPie';
import { AtomLego } from './visuals/AtomLego';
import { MoleculeGallery } from './visuals/MoleculeGallery';
import { States } from './visuals/States';
import { ChangeCompare } from './visuals/ChangeCompare';
import { MassBalance } from './visuals/MassBalance';
import { BalanceGame } from './BalanceGame';
import { MolBridge } from './visuals/MolBridge';
import { GasPiston } from './visuals/GasPiston';
import { VolumeRatio } from './visuals/VolumeRatio';
import { EnergyDiagram } from './visuals/EnergyDiagram';
import { HeatVsTemp } from './visuals/HeatVsTemp';
import { Arrhenius } from './visuals/Arrhenius';
import { Equilibrium } from './visuals/Equilibrium';
import { Redox } from './visuals/Redox';
import { PhScale } from './visuals/PhScale';
import { Calculator } from './Calculator';

export function Visual({ id }: { id: VisualId | string }) {
  switch (id) {
    case 'air-pie': return <AirPie />;
    case 'atom-lego': return <AtomLego />;
    case 'molecule-gallery': return <MoleculeGallery />;
    case 'states': return <States />;
    case 'change-compare': return <ChangeCompare />;
    case 'mass-balance': return <MassBalance />;
    case 'balance-game': return <BalanceGame compact />;
    case 'mol-bridge': return <MolBridge />;
    case 'gas-piston': return <GasPiston />;
    case 'volume-ratio': return <VolumeRatio />;
    case 'energy-diagram': return <EnergyDiagram />;
    case 'heat-vs-temp': return <HeatVsTemp />;
    case 'arrhenius': return <Arrhenius />;
    case 'equilibrium': return <Equilibrium />;
    case 'redox': return <Redox />;
    case 'ph-scale': return <PhScale />;
    case 'calculator': return <Calculator compact />;
    default: return null; // 모르는 그림 id — 본문만 보인다(검사 validate.test.ts 가 잡는다)
  }
}
