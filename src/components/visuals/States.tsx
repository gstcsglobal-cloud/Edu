// 고체·액체·기체 입자 배치 — 위치는 고정값(새로 그릴 때마다 흔들리지 않게).
const SOLID = Array.from({ length: 16 }, (_, i) => ({ x: 16 + (i % 4) * 18, y: 30 + Math.floor(i / 4) * 18 }));
const LIQUID = [
  [14, 84], [31, 86], [48, 83], [65, 85], [82, 84], [20, 68], [38, 70], [56, 67], [74, 70], [28, 53], [47, 55], [66, 52],
].map(([x, y]) => ({ x, y }));
const GAS = [[18, 24], [70, 30], [44, 52], [20, 80], [78, 76], [52, 92]].map(([x, y]) => ({ x, y }));

function Panel({ title, sub, pts, ox }: { title: string; sub: string; pts: { x: number; y: number }[]; ox: number }) {
  return (
    <g transform={`translate(${ox} 0)`}>
      <rect x="4" y="10" width="92" height="96" rx="8" fill="#1e293b" stroke="#334155" />
      {pts.map((p, i) => <circle key={i} cx={p.x + 4} cy={p.y + 6} r="7.5" fill="#38bdf8" stroke="#0f172a" />)}
      <text x="50" y="126" textAnchor="middle" fontSize="13" fill="#e2e8f0" fontWeight="700">{title}</text>
      <text x="50" y="142" textAnchor="middle" fontSize="10" fill="#94a3b8">{sub}</text>
    </g>
  );
}

export function States() {
  return (
    <div className="viz">
      <svg viewBox="0 0 310 150" width="100%" role="img" aria-label="고체는 촘촘히 줄지어, 액체는 붙어서 움직이고, 기체는 멀리 흩어져 있다">
        <Panel ox={0} title="고체" sub="제자리에서 떨림" pts={SOLID} />
        <Panel ox={105} title="액체" sub="붙은 채 미끄러짐" pts={LIQUID} />
        <Panel ox={210} title="기체" sub="멀리 흩어져 날아다님" pts={GAS} />
      </svg>
    </div>
  );
}
