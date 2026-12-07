import { Molecule } from '../Molecule';
import { Formula } from '../Formula';

export function ChangeCompare() {
  return (
    <div className="viz compare">
      <div className="compare-col">
        <div className="compare-head">물리 변화</div>
        <div className="compare-row">
          <Molecule formula="H2O" size={46} />
          <span className="arrow-s">→</span>
          <Molecule formula="H2O" size={46} />
        </div>
        <p className="small">얼음 → 물: 분자는 <b>그대로</b> <Formula text="H2O" />, 배치만 바뀜</p>
      </div>
      <div className="compare-col">
        <div className="compare-head">화학 변화</div>
        <div className="compare-row">
          <Molecule formula="CH4" size={40} />
          <span className="plus">+</span>
          <Molecule formula="O2" size={40} />
          <span className="arrow-s">→</span>
          <Molecule formula="CO2" size={40} />
          <span className="plus">+</span>
          <Molecule formula="H2O" size={40} />
        </div>
        <p className="small">연소: 원자가 <b>다시 짝지어</b> 새 분자가 생김</p>
      </div>
    </div>
  );
}
