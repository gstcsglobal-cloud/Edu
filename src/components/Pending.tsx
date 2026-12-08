// 본문을 받는 동안 · 받지 못했을 때 한 줄(라이트 화면의 기존 .empty 글자 그대로).
export function Pending({ error, retry }: { error?: unknown; retry?: () => void }) {
  if (!error) return <p className="empty" role="status" aria-live="polite">불러오는 중…</p>;
  return (
    <>
      <p className="empty" role="alert">내용을 불러오지 못했어요. 인터넷 연결을 확인하고 다시 시도해 주세요.</p>
      {retry && <button type="button" className="btn btn-wide" onClick={retry}>다시 시도</button>}
    </>
  );
}
