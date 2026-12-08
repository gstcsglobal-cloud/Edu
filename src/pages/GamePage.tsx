import { BalanceGame } from '../components/BalanceGame';
import { TopBar } from '../components/TopBar';

export function GamePage() {
  return (
    <main className="page">
      <TopBar title="반응식 맞추기" back="#/s/chem" kicker="연소·화학" />
      <p className="muted small">분자 타일을 반응물·생성물 칸으로 끌어 놓으면 그 분자가 하나 더 들어가요. 타일을 눌러도 됩니다.</p>
      <BalanceGame />
    </main>
  );
}
