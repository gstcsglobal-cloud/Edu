// 평형: 정반응 속도 = 역반응 속도(멈춘 게 아니라 «같은 빠르기로 오간다»).
// 고온 해리 CO2 ⇌ CO + ½O2: 약 2,000 K 이상에서 무시 못 할 만큼 일어나 열을 흡수한다.
// 숫자 근거(CONTENT_GUIDE §4 · engine/flame DISSOCIATION_NOTE): 메탄-공기 해리 무시 약 2,326 K vs 평형 약 2,226 K.
export function Equilibrium() {
  return (
    <div className="viz">
      <svg viewBox="0 0 320 190" width="320" role="img" aria-label="CO2 와 CO + 반 O2 사이의 양방향 화살표. 정반응 속도와 역반응 속도 막대가 같다.">
        <text x="56" y="40" textAnchor="middle" fontSize="17" fontWeight="800" fill="#1f2937">CO₂</text>
        <text x="250" y="40" textAnchor="middle" fontSize="17" fontWeight="800" fill="#1f2937">CO + ½O₂</text>
        <path d="M100 28 H196 M188 22 L196 28 L188 34" stroke="#f97316" strokeWidth="2.5" fill="none" />
        <path d="M196 44 H100 M108 38 L100 44 L108 50" stroke="#0ea5e9" strokeWidth="2.5" fill="none" />
        <text x="148" y="20" textAnchor="middle" fontSize="12" fill="#c2410c">정반응(해리)</text>
        <text x="148" y="64" textAnchor="middle" fontSize="12" fill="#0369a1">역반응(재결합)</text>
        <text x="16" y="98" fontSize="12.5" fill="#4b5563">정반응 속도</text>
        <rect x="100" y="86" width="180" height="16" rx="4" fill="#f97316" />
        <text x="16" y="126" fontSize="12.5" fill="#4b5563">역반응 속도</text>
        <rect x="100" y="114" width="180" height="16" rx="4" fill="#0ea5e9" />
        <text x="190" y="152" textAnchor="middle" fontSize="13" fill="#1f2937" fontWeight="700">두 속도가 같다 = 평형</text>
        <text x="160" y="178" textAnchor="middle" fontSize="12" fill="#4b5563">겉보기 조성은 그대로지만 분자는 계속 오간다</text>
      </svg>
      <p className="muted small viz-cap">불꽃처럼 뜨거우면(약 2,000 K 이상) 오른쪽(해리)이 늘어 열을 빨아들인다 — 그래서 실제 화염은 «해리 무시» 계산보다 낮다 (메탄-공기 약 2,226 K vs 2,326 K).</p>
    </div>
  );
}
