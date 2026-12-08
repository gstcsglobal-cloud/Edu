import { Calculator } from '../components/Calculator';
import { TopBar } from '../components/TopBar';
import { autoChem } from '../components/Formula';

export function CalcPage() {
  return (
    <main className="page">
      <TopBar title="연소 계산기" back="#/s/chem" kicker="연소·화학" />
      <p className="muted small">{autoChem('CH4 버너에 들어가는 유량을 넣으면 공기비·화력·배기·화염 온도를 바로 계산해요.')}</p>
      <Calculator />
    </main>
  );
}
