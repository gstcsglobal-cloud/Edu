// 공부 깊이(기초 / 심화까지 / 전문까지) — 모든 과목에 함께 걸리는 한 가지 설정(진도 저장소 prefs.level).
import { setLevel, useProgress } from '../lib/storage';
import { LEVELS, LEVEL_SETTING_LABEL } from '../lib/level';

export function LevelSetting() {
  const level = useProgress().prefs.level;
  return (
    <section className="level-set" aria-label="공부 깊이">
      <div className="level-set-head">공부 깊이</div>
      <div className="seg" role="radiogroup" aria-label="공부 깊이">
        {LEVELS.map((lv) => (
          <button key={lv} type="button" role="radio" aria-checked={level === lv}
            className={`seg-btn seg-${lv}${level === lv ? ' on' : ''}`} onClick={() => setLevel(lv)}>
            {LEVEL_SETTING_LABEL[lv]}
          </button>
        ))}
      </div>
      <p className="muted small level-hint">
        {level === 'basic' ? '처음이라면 기초만. 레슨 끝에서 심화 카드를 펼칠 수 있어요.'
          : level === 'deep' ? '자격증 필기 수준의 풀이 예제와 함정까지 보여요.'
          : '가정·한계·현장 판단까지 모두 보여요.'}
      </p>
    </section>
  );
}
