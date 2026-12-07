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
import { FlameSim } from './FlameSim';
import { FireTriangle } from './visuals/FireTriangle';
import { LngComposition } from './visuals/LngComposition';
import { AirRequirement } from './visuals/AirRequirement';
import { LambdaScale } from './visuals/LambdaScale';
import { Dilution } from './visuals/Dilution';
import { CoQuench } from './visuals/CoQuench';
import { Flammability } from './visuals/Flammability';
import { Mechanism } from './visuals/Mechanism';
import { NoxPaths } from './visuals/NoxPaths';
import { PfcDestruction } from './visuals/PfcDestruction';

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
    case 'fire-triangle': return <FireTriangle />;
    case 'lng-composition': return <LngComposition />;
    case 'air-requirement': return <AirRequirement />;
    case 'lambda-scale': return <LambdaScale />;
    case 'flame-sim': return <FlameSim compact />;
    case 'dilution': return <Dilution />;
    case 'co-quench': return <CoQuench />;
    case 'flammability': return <Flammability />;
    case 'mechanism': return <Mechanism />;
    case 'nox-paths': return <NoxPaths />;
    case 'pfc-destruction': return <PfcDestruction />;
    default: return null; // 모르는 그림 id — 본문만 보인다(검사 validate.test.ts 가 잡는다)
  }
}
