// 온라인 가족 연동 설정 — 공개 저장소에 두어도 되는 값만.
// publishable 키는 «공개용»이다(브라우저에 그대로 실린다). 권한은 서버의 RLS·RPC 가 지킨다. service_role 키는 절대 여기 두지 않는다.
export const SUPABASE_URL = 'https://fqhjhdtqbduyzndywvlz.supabase.co';
export const SUPABASE_KEY = 'sb_publishable_sVhp_9exHY7hkEOx3jww7w_olD7MfzK';
/** 가입 확인·비밀번호 재설정 메일의 링크가 돌아올 주소(대시보드 Auth → URL Configuration 의 Redirect URLs 에도 넣는다) */
export const APP_URL = 'https://gstcsglobal-cloud.github.io/Edu/english/';
/** 로그인 정보를 담는 localStorage 열쇠 — 이것이 있으면 앱을 열 때 온라인 모듈을 깨운다 */
export const AUTH_STORAGE_KEY = 'eq.auth';
/** 동기화 상태(대기열·기기별 rev) */
export const SYNC_KEY = 'eq.sync.v1';
/** 옛 기록을 가족 계정으로 옮길 때 아이마다 최대 코인(서버도 같은 상한) */
export const MIGRATE_MAX = 500;

/** 지금 주소가 메일 링크에서 돌아온 것인가(PKCE ?code=… · 오류 ?error_description=…) */
export function isAuthReturn(search = typeof window !== 'undefined' ? window.location.search : ''): boolean {
  return /[?&](code|error_description|eqauth)=/.test(search);
}

/** 이 기기가 인터넷으로 «돌아오는» 주소 — 실제 배포가 아니면(로컬 미리보기) 지금 주소를 쓴다 */
export function redirectUrl(kind: 'confirm' | 'reset'): string {
  const here = typeof window !== 'undefined' ? window.location.origin + window.location.pathname : APP_URL;
  const base = here.startsWith('https://gstcsglobal-cloud.github.io/') ? APP_URL : here;
  return `${base}?eqauth=${kind}`;
}
