import { Converter } from '../components/Converter';
import { TopBar } from '../components/TopBar';
import { autoChem } from '../components/Formula';

export function ConvertPage() {
  return (
    <main className="page">
      <TopBar title="배기 농도 변환기" back="#/s/chem" kicker="연소·화학" />
      <p className="muted small">{autoChem('ppm ↔ mg/Nm³ ↔ 절대량(g/h). 습가스(wet)·건가스(dry), 표준산소 보정까지 — 계산 순서대로 보여줘요.')}</p>
      <Converter />
    </main>
  );
}
