/** 상단 막대 — kicker 는 제목 위의 작은 글(레슨 화면의 과목 이름 등). */
export function TopBar({ title, back = '#/', backLabel = '목록', kicker }: { title: string; back?: string; backLabel?: string; kicker?: string }) {
  return (
    <header className="topbar">
      <a className="back" href={back} aria-label={`${backLabel}으로`}>‹ {backLabel}</a>
      <h1 className="topbar-title">
        {kicker && <span className="topbar-kicker">{kicker}</span>}
        {title}
      </h1>
    </header>
  );
}
