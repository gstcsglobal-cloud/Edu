-- 가입 즉시 이메일 확인 처리 — 대시보드의 Site URL 을 바꿀 수 없어(관리 도구 없음) 확인 메일 링크가 localhost 로 간다.
-- 가족 하나만 쓰는 앱이고, 남이 가입해도 RLS 로 자기 가족 데이터만 보이므로 «메일 확인»을 생략해도 우리 가족 데이터는 안전하다.
create or replace function private.auto_confirm_email()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.email_confirmed_at is null then
    new.email_confirmed_at := now();
  end if;
  return new;
end $$;
revoke all on function private.auto_confirm_email() from public, anon, authenticated;
drop trigger if exists eq_auto_confirm on auth.users;
create trigger eq_auto_confirm before insert on auth.users
  for each row execute function private.auto_confirm_email();
