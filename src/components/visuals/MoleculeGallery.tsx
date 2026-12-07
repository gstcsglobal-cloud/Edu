import { Molecule, ELEMENT_COLOR } from '../Molecule';

const LIST: { f: string; name: string }[] = [
  { f: 'CH4', name: '메테인' }, { f: 'O2', name: '산소' }, { f: 'CO2', name: '이산화탄소' },
  { f: 'H2O', name: '물' }, { f: 'N2', name: '질소' }, { f: 'CO', name: '일산화탄소' },
];

export function MoleculeGallery() {
  return (
    <div className="viz">
      <div className="gallery">
        {LIST.map((m) => (
          <div key={m.f} className="gallery-item">
            <Molecule formula={m.f} size={84} label />
            <div className="muted small">{m.name}</div>
          </div>
        ))}
      </div>
      <ul className="legend legend-row">
        {(['C', 'H', 'O', 'N'] as const).map((e) => (
          <li key={e}><span className="swatch swatch-round" style={{ background: ELEMENT_COLOR[e] }} />{e}</li>
        ))}
      </ul>
    </div>
  );
}
