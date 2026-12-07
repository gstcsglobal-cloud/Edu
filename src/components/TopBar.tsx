export function TopBar({ title, back = '#/', backLabel = '목록' }: { title: string; back?: string; backLabel?: string }) {
  return (
    <header className="topbar">
      <a className="back" href={back} aria-label={`${backLabel}으로`}>‹ {backLabel}</a>
      <h1 className="topbar-title">{title}</h1>
    </header>
  );
}
