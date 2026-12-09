-- 보안 점검(get_advisors) 반영.
-- 1) my_family() 는 RLS 정책이 쓰는 도우미라 REST(/rpc)로 드러날 까닭이 없다 → 노출되지 않는 private 스키마로 옮긴다.
--    정책은 함수를 OID 로 잡고 있어 그대로 따라간다. 정책 평가에 필요하므로 authenticated 에 usage/execute 는 남긴다.
-- 2) 나머지 SECURITY DEFINER RPC 는 «일부러» 로그인한 가족 계정이 부르는 입구다(표에 직접 쓰기 권한이 없고,
--    규칙·상한·PIN 을 함수 안에서 검사한다). 경고는 의도된 설계로 둔다.
-- 3) earn_event 는 RLS 켜짐 + 정책 없음 = 아무도 직접 못 읽는다(멱등 기록은 earn 안에서만 본다). 의도된 설계.
-- 4) 외래키 인덱스(가족 삭제 연쇄가 표 전체를 훑지 않도록).
create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;
alter function public.my_family() set schema private;
revoke all on function private.my_family() from public, anon;
grant execute on function private.my_family() to authenticated;

create or replace function public.family_overview() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare fid uuid; wk date;
begin
  fid := private.my_family();
  if fid is null then return jsonb_build_object('family', null); end if;
  wk := date_trunc('week', public.kst_today())::date;
  return jsonb_build_object(
    'family', fid,
    'today', public.kst_today(),
    'settings', (select settings from public.family where id = fid),
    'pin', (select pin_hash is not null from public.family where id = fid),
    'recovery', (select recovery_hash is not null from public.family where id = fid),
    'pinFails', (select pin_total from public.family where id = fid),
    'profiles', coalesce((select jsonb_agg(jsonb_build_object(
        'id', p.id, 'name', p.name, 'avatar', p.avatar, 'grade', p.grade, 'wonPerCoin', p.won_per_coin, 'payoutCapWon', p.payout_cap_won,
        'balance', public.balance_of(p.id), 'locked', public.locked_of(p.id),
        'weekPaidWon', (select coalesce(sum(l.won), 0) from public.ledger l where l.profile_id = p.id and l.type = 'payout' and l.day >= wk),
        'cap', coalesce(p.payout_cap_won, case when p.grade >= 5 then 4000 else 3000 end),
        'masteredToday', (select coalesce(sum(l.coins), 0) from public.ledger l where l.profile_id = p.id and l.reason = 'mastered' and l.day = public.kst_today())
      ) order by p.created_at) from public.profile p where p.family_id = fid), '[]'::jsonb));
end $$;

comment on table public.earn_event is '벌기 사건의 멱등 기록(earn 함수 안에서만 읽고 쓴다). RLS 켜짐·정책 없음 = 직접 접근 차단(의도).';

create index if not exists activity_day_family_idx on public.activity_day(family_id);
create index if not exists coined_key_family_idx on public.coined_key(family_id);
create index if not exists earn_event_family_idx on public.earn_event(family_id);
