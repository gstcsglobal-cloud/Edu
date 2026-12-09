-- 영어 모험 — 온라인 가족 연동(DESIGN §9).
-- 한 가족 = Supabase Auth 계정 하나(아버지 이메일). 기기마다 한 번 로그인, 아이는 별명 프로필만.
-- 돈(코인·용돈)은 서버가 정답: 장부는 덧붙이기만(쓰기는 SECURITY DEFINER 함수로만), 날짜는 서버 now() 의 한국 날짜(KST).
-- 표는 모두 RLS — 자기 가족 것만 읽고, 직접 쓰기 권한은 아무에게도 주지 않는다.

create extension if not exists pgcrypto with schema extensions;

-- ───────── 표 ─────────
create table public.family (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null unique default auth.uid() references auth.users(id) on delete cascade,
  settings jsonb not null default '{}'::jsonb,
  pin_hash text,
  pin_set_at timestamptz,
  recovery_hash text,
  pin_fails int not null default 0,
  pin_until timestamptz,
  pin_total int not null default 0,
  created_at timestamptz not null default now()
);

create table public.profile (
  id text primary key check (char_length(id) between 1 and 64),
  family_id uuid not null references public.family(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 8),
  avatar text not null default '🦊' check (char_length(avatar) <= 16),
  grade int not null default 3 check (grade between 1 and 9),
  won_per_coin int check (won_per_coin between 1 and 1000),
  payout_cap_won int check (payout_cap_won between 0 and 1000000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index profile_family on public.profile(family_id);

-- 익힘 코인을 받은 SRS 열쇠 — 열쇠마다 평생 한 번(기본 키가 막는다)
create table public.coined_key (
  profile_id text not null references public.profile(id) on delete cascade,
  key text not null check (char_length(key) between 1 and 80),
  family_id uuid not null references public.family(id) on delete cascade,
  at timestamptz not null default now(),
  primary key (profile_id, key)
);

-- 모험·복습을 한 날(KST) — 연속일 보너스를 서버가 확인
create table public.activity_day (
  profile_id text not null references public.profile(id) on delete cascade,
  day date not null,
  family_id uuid not null references public.family(id) on delete cascade,
  primary key (profile_id, day)
);

create table public.ledger (
  seq bigint generated always as identity primary key,
  family_id uuid not null references public.family(id) on delete cascade,
  profile_id text not null references public.profile(id) on delete cascade,
  type text not null check (type in ('earn', 'payout', 'correction', 'migration')),
  reason text check (reason in ('mastered', 'reviewDone', 'adventure', 'weekly', 'streak7')),
  coins int not null,
  won int,
  note text check (char_length(note) <= 200),
  request_id uuid,
  event_id uuid unique,
  at timestamptz not null default now(),
  day date not null
);
create index ledger_profile_day on public.ledger(profile_id, day);
create index ledger_family on public.ledger(family_id, seq);

create table public.allowance_request (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.family(id) on delete cascade,
  profile_id text not null references public.profile(id) on delete cascade,
  coins int not null check (coins > 0),
  won int not null check (won >= 0),
  rate int not null check (rate between 1 and 1000),
  status text not null default 'pending' check (status in ('pending', 'held', 'approved', 'rejected', 'cancelled')),
  created_at timestamptz not null default now(),
  decided_at timestamptz,
  message text check (char_length(message) <= 120),
  paid_coins int,
  paid_won int,
  seen boolean not null default true
);
create unique index allowance_one_open on public.allowance_request(profile_id) where status in ('pending', 'held');
create index allowance_family on public.allowance_request(family_id, created_at desc);

-- 아이 진도(SRS·별·펫·통계) — 기기 사이에 나누는 «덩어리». rev 로 낙관적 동시성.
create table public.profile_state (
  profile_id text primary key references public.profile(id) on delete cascade,
  family_id uuid not null references public.family(id) on delete cascade,
  state jsonb not null,
  rev int not null default 1,
  updated_at timestamptz not null default now()
);
create index profile_state_family on public.profile_state(family_id);

-- 같은 «받기» 사건이 두 번 와도(재전송) 한 번만 — 0 코인 결과도 남긴다
create table public.earn_event (
  event_id uuid primary key,
  family_id uuid not null references public.family(id) on delete cascade,
  result jsonb not null,
  at timestamptz not null default now()
);

create table public.audit (
  id bigint generated always as identity primary key,
  family_id uuid not null references public.family(id) on delete cascade,
  at timestamptz not null default now(),
  kind text not null,
  detail jsonb not null default '{}'::jsonb
);
create index audit_family on public.audit(family_id, id desc);

-- ───────── 장부는 고칠 수도 지울 수도 없다(계정 삭제에 따른 연쇄 삭제만) ─────────
create function public.ledger_append_only() returns trigger
language plpgsql set search_path = '' as $$
begin
  if tg_op = 'UPDATE' or pg_trigger_depth() <= 1 then
    raise exception '장부는 덧붙이기만 할 수 있어요(ledger is append-only)';
  end if;
  return old;
end $$;
create trigger ledger_no_update before update on public.ledger for each row execute function public.ledger_append_only();
create trigger ledger_no_delete before delete on public.ledger for each row execute function public.ledger_append_only();

-- ───────── 권한: 읽기만(RLS 로 자기 가족), 쓰기는 함수로만 ─────────
alter table public.family enable row level security;
alter table public.profile enable row level security;
alter table public.coined_key enable row level security;
alter table public.activity_day enable row level security;
alter table public.ledger enable row level security;
alter table public.allowance_request enable row level security;
alter table public.profile_state enable row level security;
alter table public.earn_event enable row level security;
alter table public.audit enable row level security;

revoke all on public.family, public.profile, public.coined_key, public.activity_day, public.ledger,
  public.allowance_request, public.profile_state, public.earn_event, public.audit from anon, authenticated;
-- PIN 해시·복구 해시·실패 횟수는 가족 계정에게도 보이지 않는다(같은 계정을 쓰는 아이 기기가 해시를 받아 대입 공격하지 못하게)
grant select (id, owner, settings, pin_set_at, created_at) on public.family to authenticated;
grant select on public.profile, public.coined_key, public.activity_day, public.ledger, public.allowance_request, public.profile_state, public.audit to authenticated;

create function public.my_family() returns uuid
language sql stable security definer set search_path = '' as $$
  select id from public.family where owner = (select auth.uid())
$$;
revoke all on function public.my_family() from public, anon;
grant execute on function public.my_family() to authenticated;

create policy family_owner on public.family for select to authenticated using (owner = (select auth.uid()));
create policy profile_family on public.profile for select to authenticated using (family_id = (select public.my_family()));
create policy coined_family on public.coined_key for select to authenticated using (family_id = (select public.my_family()));
create policy activity_family on public.activity_day for select to authenticated using (family_id = (select public.my_family()));
create policy ledger_family on public.ledger for select to authenticated using (family_id = (select public.my_family()));
create policy request_family on public.allowance_request for select to authenticated using (family_id = (select public.my_family()));
create policy state_family on public.profile_state for select to authenticated using (family_id = (select public.my_family()));
create policy audit_family on public.audit for select to authenticated using (family_id = (select public.my_family()));
-- earn_event: 정책 없음 = 아무도 직접 못 읽음

-- ───────── 도우미 ─────────
create function public.kst_today() returns date
language sql stable set search_path = '' as $$ select (now() at time zone 'Asia/Seoul')::date $$;

create function public.fam_setting(p_settings jsonb, p_key text, p_default int, p_min int, p_max int) returns int
language sql immutable set search_path = '' as $$
  select greatest(p_min, least(p_max, coalesce(
    case when jsonb_typeof(p_settings -> p_key) = 'number' then floor((p_settings ->> p_key)::numeric)::int end, p_default)))
$$;

/** 로그인한 가족(없으면 예외) — 행을 잠근다(PIN 실패 횟수·동시 승인) */
create function public.fam_row() returns public.family
language plpgsql security definer set search_path = '' as $$
declare f public.family;
begin
  if (select auth.uid()) is null then raise exception 'not-signed-in'; end if;
  select * into f from public.family where owner = (select auth.uid()) for update;
  if f.id is null then raise exception 'no-family'; end if;
  return f;
end $$;

/**
 * PIN 확인 — 실패 횟수를 «저장»해야 하니 예외를 던지지 않고 결과를 돌려준다.
 * 5번 틀릴 때마다 잠금이 길어진다(30초 → 2분 → 10분 → 1시간).
 */
create function public.fam_pin_check(p_family uuid, p_pin text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare f public.family; lock_s int;
begin
  select * into f from public.family where id = p_family for update;
  if f.pin_hash is null then return jsonb_build_object('ok', false, 'error', 'no-pin'); end if;
  if f.pin_until is not null and f.pin_until > now() then
    return jsonb_build_object('ok', false, 'error', 'locked', 'wait_ms', ceil(extract(epoch from (f.pin_until - now())) * 1000));
  end if;
  if p_pin is not null and p_pin ~ '^[0-9]{4,6}$' and extensions.crypt(p_pin, f.pin_hash) = f.pin_hash then
    update public.family set pin_fails = 0, pin_until = null where id = p_family;
    return jsonb_build_object('ok', true);
  end if;
  f.pin_fails := f.pin_fails + 1;
  lock_s := case when f.pin_fails % 5 <> 0 then 0
    else (array[30, 120, 600, 3600])[least(4, f.pin_fails / 5)] end;
  update public.family set pin_fails = f.pin_fails, pin_total = pin_total + 1,
    pin_until = case when lock_s > 0 then now() + make_interval(secs => lock_s) else null end
  where id = p_family;
  insert into public.audit(family_id, kind, detail) values (p_family, 'pin-fail', jsonb_build_object('fails', f.pin_fails));
  return jsonb_build_object('ok', false, 'error', case when lock_s > 0 then 'locked' else 'pin' end, 'fails', f.pin_fails, 'wait_ms', lock_s * 1000);
end $$;

create function public.balance_of(p_profile text) returns int
language sql stable security definer set search_path = '' as $$
  select coalesce(sum(coins), 0)::int from public.ledger where profile_id = p_profile
$$;
create function public.locked_of(p_profile text) returns int
language sql stable security definer set search_path = '' as $$
  select coalesce(sum(coins), 0)::int from public.allowance_request where profile_id = p_profile and status in ('pending', 'held')
$$;

/** 내 가족의 프로필인가(아니면 예외) */
create function public.own_profile(p_family uuid, p_profile text) returns public.profile
language plpgsql security definer set search_path = '' as $$
declare p public.profile;
begin
  select * into p from public.profile where id = p_profile and family_id = p_family;
  if p.id is null then raise exception 'no-profile'; end if;
  return p;
end $$;

revoke all on function public.fam_row(), public.fam_pin_check(uuid, text), public.balance_of(text), public.locked_of(text),
  public.own_profile(uuid, text), public.kst_today(), public.fam_setting(jsonb, text, int, int, int) from public, anon, authenticated;

-- ───────── 공개 함수(로그인한 가족만) ─────────

/** 가족 만들기(이미 있으면 그대로) */
create function public.ensure_family() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare fid uuid;
begin
  if (select auth.uid()) is null then raise exception 'not-signed-in'; end if;
  insert into public.family(owner) values ((select auth.uid())) on conflict (owner) do nothing;
  select id into fid from public.family where owner = (select auth.uid());
  return jsonb_build_object('family', fid, 'pin', (select pin_hash is not null from public.family where id = fid));
end $$;

/** PIN 정하기·바꾸기 — 처음이면 옛 PIN 없이, 아니면 옛 PIN 확인. 복구 코드는 해시만. */
create function public.set_pin(p_old text, p_new text, p_recovery text default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare f public.family; chk jsonb;
begin
  f := public.fam_row();
  if p_new is null or p_new !~ '^[0-9]{4,6}$' then return jsonb_build_object('ok', false, 'error', 'format'); end if;
  if f.pin_hash is not null then
    chk := public.fam_pin_check(f.id, p_old);
    if not (chk ->> 'ok')::boolean then return chk; end if;
  end if;
  update public.family set pin_hash = extensions.crypt(p_new, extensions.gen_salt('bf', 8)), pin_set_at = now(),
    recovery_hash = case when p_recovery is not null and char_length(p_recovery) between 8 and 40 then extensions.crypt(upper(p_recovery), extensions.gen_salt('bf', 8)) else recovery_hash end,
    pin_fails = 0, pin_until = null
  where id = f.id;
  insert into public.audit(family_id, kind) values (f.id, case when f.pin_hash is null then 'pin-set' else 'pin-change' end);
  return jsonb_build_object('ok', true);
end $$;

/** 복구 코드로 새 PIN(같은 잠금 규칙) */
create function public.reset_pin(p_recovery text, p_new text, p_new_recovery text default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare f public.family; lock_s int;
begin
  f := public.fam_row();
  if f.recovery_hash is null then return jsonb_build_object('ok', false, 'error', 'no-recovery'); end if;
  if f.pin_until is not null and f.pin_until > now() then
    return jsonb_build_object('ok', false, 'error', 'locked', 'wait_ms', ceil(extract(epoch from (f.pin_until - now())) * 1000));
  end if;
  if p_new is null or p_new !~ '^[0-9]{4,6}$' then return jsonb_build_object('ok', false, 'error', 'format'); end if;
  if p_recovery is null or extensions.crypt(upper(p_recovery), f.recovery_hash) <> f.recovery_hash then
    f.pin_fails := f.pin_fails + 1;
    lock_s := case when f.pin_fails % 5 <> 0 then 0 else (array[30, 120, 600, 3600])[least(4, f.pin_fails / 5)] end;
    update public.family set pin_fails = f.pin_fails, pin_total = pin_total + 1,
      pin_until = case when lock_s > 0 then now() + make_interval(secs => lock_s) else null end where id = f.id;
    return jsonb_build_object('ok', false, 'error', case when lock_s > 0 then 'locked' else 'recovery' end, 'wait_ms', lock_s * 1000);
  end if;
  update public.family set pin_hash = extensions.crypt(p_new, extensions.gen_salt('bf', 8)), pin_set_at = now(), pin_fails = 0, pin_until = null,
    recovery_hash = case when p_new_recovery is not null and char_length(p_new_recovery) between 8 and 40 then extensions.crypt(upper(p_new_recovery), extensions.gen_salt('bf', 8)) else null end
  where id = f.id;
  insert into public.audit(family_id, kind) values (f.id, 'pin-recover');
  return jsonb_build_object('ok', true);
end $$;

/** PIN 만 확인(부모 화면 열기) — 같은 잠금 규칙 */
create function public.verify_pin(p_pin text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare f public.family;
begin
  f := public.fam_row();
  return public.fam_pin_check(f.id, p_pin);
end $$;

/** 프로필 만들기·이름/얼굴 바꾸기(돈과 무관). 학년은 처음 만들 때만 — 바꾸려면 set_profile_money(PIN). */
create function public.upsert_profile(p_id text, p_name text, p_avatar text, p_grade int) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare f public.family; n int;
begin
  f := public.fam_row();
  if exists (select 1 from public.profile where id = p_id and family_id <> f.id) then raise exception 'profile-id-taken'; end if;
  select count(*) into n from public.profile where family_id = f.id;
  if not exists (select 1 from public.profile where id = p_id) and n >= 6 then raise exception 'too-many-profiles'; end if;
  insert into public.profile(id, family_id, name, avatar, grade)
    values (p_id, f.id, left(btrim(p_name), 8), left(coalesce(p_avatar, '🦊'), 16), greatest(1, least(9, coalesce(p_grade, 3))))
  on conflict (id) do update set name = excluded.name, avatar = excluded.avatar, updated_at = now();
  return jsonb_build_object('ok', true);
end $$;

/** 학년·아이별 환율·주간 상한(PIN) */
create function public.set_profile_money(p_pin text, p_id text, p_grade int, p_won_per_coin int, p_payout_cap_won int) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare f public.family; chk jsonb;
begin
  f := public.fam_row();
  chk := public.fam_pin_check(f.id, p_pin);
  if not (chk ->> 'ok')::boolean then return chk; end if;
  perform public.own_profile(f.id, p_id);
  update public.profile set grade = greatest(1, least(9, coalesce(p_grade, grade))),
    won_per_coin = case when p_won_per_coin is null then null else greatest(1, least(1000, p_won_per_coin)) end,
    payout_cap_won = case when p_payout_cap_won is null then null else greatest(0, least(1000000, p_payout_cap_won)) end,
    updated_at = now()
  where id = p_id;
  insert into public.audit(family_id, kind, detail) values (f.id, 'profile-money', jsonb_build_object('profile', p_id, 'grade', p_grade, 'rate', p_won_per_coin, 'cap', p_payout_cap_won));
  return jsonb_build_object('ok', true);
end $$;

/** 가족 설정(PIN) — 범위로 맞춰 저장 */
create function public.set_settings(p_pin text, p_settings jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare f public.family; chk jsonb; s jsonb;
begin
  f := public.fam_row();
  chk := public.fam_pin_check(f.id, p_pin);
  if not (chk ->> 'ok')::boolean then return chk; end if;
  s := jsonb_build_object(
    'wonPerCoin', public.fam_setting(p_settings, 'wonPerCoin', 10, 1, 1000),
    'minRequestCoins', public.fam_setting(p_settings, 'minRequestCoins', 100, 1, 1000),
    'dailyCoinCap', public.fam_setting(p_settings, 'dailyCoinCap', 30, 0, 1000));
  update public.family set settings = s where id = f.id;
  insert into public.audit(family_id, kind, detail) values (f.id, 'settings', s);
  return jsonb_build_object('ok', true, 'settings', s);
end $$;

/** 진도 덩어리 올리기 — base_rev 가 서버 rev 와 다르면 저장하지 않고 서버 것을 돌려준다(기기가 합쳐서 다시) */
create function public.put_state(p_profile text, p_state jsonb, p_base_rev int) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare f public.family; cur public.profile_state;
begin
  f := public.fam_row();
  perform public.own_profile(f.id, p_profile);
  if octet_length(p_state::text) > 1500000 then raise exception 'state-too-large'; end if;
  select * into cur from public.profile_state where profile_id = p_profile for update;
  if cur.profile_id is null then
    insert into public.profile_state(profile_id, family_id, state, rev) values (p_profile, f.id, p_state, 1);
    return jsonb_build_object('ok', true, 'rev', 1);
  end if;
  if cur.rev <> coalesce(p_base_rev, -1) then
    return jsonb_build_object('ok', false, 'error', 'conflict', 'rev', cur.rev, 'state', cur.state);
  end if;
  update public.profile_state set state = p_state, rev = cur.rev + 1, updated_at = now() where profile_id = p_profile;
  return jsonb_build_object('ok', true, 'rev', cur.rev + 1);
end $$;

/**
 * 코인 받기 — 서버가 규칙을 다시 센다(KST 날짜):
 *  mastered: 처음 보는 열쇠마다 2코인(평생 한 번) · 하루 상한(dailyCoinCap)은 이것에만
 *  adventure·reviewDone: 하루 한 번 10 · weekly: 일요일, 주 한 번 50 · streak7: 최근 8일 중 7일 이상 활동한 날, 6일 안에 또 없음 30
 *  day: 코인 없이 «활동한 날»만(밤 복습 등 — 연속일 확인용)
 * p_day 는 오늘 또는 어제(KST)만 받는다(오프라인으로 어제 한 것을 오늘 올릴 때) — 그 밖은 오늘.
 * p_event 가 같으면 처음 결과를 그대로 돌려준다(재전송 안전).
 */
create function public.earn(p_event uuid, p_profile text, p_reason text, p_keys text[] default '{}', p_day date default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  f public.family; prof public.profile; d date; today date; res jsonb; amount int := 0; granted int := 0; capped boolean := false;
  cap int; used int; room int; new_keys text[]; take int; wk date;
begin
  f := public.fam_row();
  prof := public.own_profile(f.id, p_profile);
  select result into res from public.earn_event where event_id = p_event;
  if res is not null then return res || jsonb_build_object('replay', true); end if;
  perform pg_advisory_xact_lock(hashtextextended('earn:' || p_profile, 0));
  today := public.kst_today();
  d := case when p_day = today - 1 then p_day else today end;

  if p_reason in ('adventure', 'reviewDone', 'day') then
    insert into public.activity_day(profile_id, day, family_id) values (p_profile, d, f.id) on conflict do nothing;
  end if;

  if p_reason = 'mastered' then
    if coalesce(array_length(p_keys, 1), 0) > 200 then raise exception 'too-many-keys'; end if;
    select coalesce(array_agg(k order by ord), '{}') into new_keys from (
      select distinct on (k) k, ord from unnest(p_keys) with ordinality as u(k, ord)
      where k is not null and char_length(k) between 1 and 80
        and not exists (select 1 from public.coined_key c where c.profile_id = p_profile and c.key = u.k)
      order by k, ord) z;
    cap := public.fam_setting(f.settings, 'dailyCoinCap', 30, 0, 1000);
    select coalesce(sum(coins), 0) into used from public.ledger where profile_id = p_profile and day = d and type = 'earn' and reason = 'mastered';
    room := greatest(0, cap - used);
    take := least(coalesce(array_length(new_keys, 1), 0), room / 2);
    amount := coalesce(array_length(new_keys, 1), 0) * 2;
    capped := take < coalesce(array_length(new_keys, 1), 0);
    if take > 0 then
      insert into public.coined_key(profile_id, key, family_id) select p_profile, k, f.id from unnest(new_keys[1:take]) as k;
      granted := take * 2;
    end if;
  elsif p_reason in ('adventure', 'reviewDone') then
    amount := 10;
    if not exists (select 1 from public.ledger where profile_id = p_profile and day = d and reason = p_reason) then granted := 10; end if;
  elsif p_reason = 'weekly' then
    amount := 50;
    wk := date_trunc('week', d)::date;
    if extract(isodow from d) = 7 and not exists (select 1 from public.ledger where profile_id = p_profile and reason = 'weekly' and day >= wk and day < wk + 7) then granted := 50; end if;
  elsif p_reason = 'streak7' then
    amount := 30;
    if exists (select 1 from public.activity_day where profile_id = p_profile and day = d)
       and (select count(*) from public.activity_day where profile_id = p_profile and day between d - 7 and d) >= 7
       and not exists (select 1 from public.ledger where profile_id = p_profile and reason = 'streak7' and day > d - 6) then granted := 30; end if;
  elsif p_reason <> 'day' then
    raise exception 'bad-reason';
  end if;

  if granted > 0 then
    insert into public.ledger(family_id, profile_id, type, reason, coins, note, event_id, day)
      values (f.id, p_profile, 'earn', p_reason, granted, case when p_reason = 'mastered' then (granted / 2) || '개' end, p_event, d);
  end if;
  res := jsonb_build_object('granted', granted, 'asked', amount, 'capped', capped, 'day', d, 'balance', public.balance_of(p_profile));
  insert into public.earn_event(event_id, family_id, result) values (p_event, f.id, res);
  return res;
end $$;

/** 용돈 요청 — PIN 이 정해진 가족만 · 최소 단위 · 쓸 수 있는 코인 · 대기 요청은 하나 */
create function public.request_allowance(p_id uuid, p_profile text, p_coins int) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare f public.family; prof public.profile; minc int; rate int; avail int; r public.allowance_request;
begin
  f := public.fam_row();
  prof := public.own_profile(f.id, p_profile);
  select * into r from public.allowance_request where id = p_id;
  if r.id is not null then
    if r.profile_id <> p_profile then raise exception 'request-id-taken'; end if;
    return jsonb_build_object('ok', true, 'request', to_jsonb(r), 'replay', true);
  end if;
  if f.pin_hash is null then return jsonb_build_object('ok', false, 'error', 'no-pin'); end if;
  perform pg_advisory_xact_lock(hashtextextended('earn:' || p_profile, 0));
  minc := public.fam_setting(f.settings, 'minRequestCoins', 100, 1, 1000);
  if p_coins is null or p_coins < minc then return jsonb_build_object('ok', false, 'error', 'min', 'min', minc); end if;
  if exists (select 1 from public.allowance_request where profile_id = p_profile and status in ('pending', 'held')) then
    return jsonb_build_object('ok', false, 'error', 'pending');
  end if;
  avail := public.balance_of(p_profile) - public.locked_of(p_profile);
  if p_coins > avail then return jsonb_build_object('ok', false, 'error', 'funds', 'available', avail); end if;
  rate := coalesce(prof.won_per_coin, public.fam_setting(f.settings, 'wonPerCoin', 10, 1, 1000));
  insert into public.allowance_request(id, family_id, profile_id, coins, won, rate) values (p_id, f.id, p_profile, p_coins, p_coins * rate, rate)
    returning * into r;
  return jsonb_build_object('ok', true, 'request', to_jsonb(r));
end $$;

/** 아이가 대기 요청을 거둔다(코인은 그대로) */
create function public.cancel_request(p_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare f public.family; n int;
begin
  f := public.fam_row();
  update public.allowance_request set status = 'cancelled', decided_at = now() where id = p_id and family_id = f.id and status in ('pending', 'held');
  get diagnostics n = row_count;
  return jsonb_build_object('ok', n = 1);
end $$;

/** 아이가 결과를 봤다 */
create function public.mark_seen(p_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare f public.family;
begin
  f := public.fam_row();
  update public.allowance_request set seen = true where id = p_id and family_id = f.id;
  return jsonb_build_object('ok', true);
end $$;

/**
 * 부모 결정(PIN 은 서버가 확인 · 잠금은 저장된다).
 * approve: p_coins 로 일부만(1..요청 코인), p_reprice 면 지금 환율 · 아이별 주간 지급 상한(KST 월요일 시작) · 잔액 확인 → 장부에 payout(서버 시각)
 */
create function public.decide_request(p_id uuid, p_decision text, p_pin text, p_message text default null, p_coins int default null, p_reprice boolean default false) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare f public.family; chk jsonb; r public.allowance_request; prof public.profile; coins int; rate int; won int; cap int; paid int; wk date; msg text;
begin
  f := public.fam_row();
  chk := public.fam_pin_check(f.id, p_pin);
  if not (chk ->> 'ok')::boolean then return chk; end if;
  select * into r from public.allowance_request where id = p_id and family_id = f.id for update;
  if r.id is null then return jsonb_build_object('ok', false, 'error', 'not-found'); end if;
  if r.status not in ('pending', 'held') then return jsonb_build_object('ok', false, 'error', 'status'); end if;
  msg := nullif(left(btrim(coalesce(p_message, '')), 120), '');
  if p_decision in ('hold', 'reject') then
    update public.allowance_request set status = case when p_decision = 'hold' then 'held' else 'rejected' end, decided_at = now(), message = msg, seen = false where id = p_id;
    insert into public.audit(family_id, kind, detail) values (f.id, 'decide', jsonb_build_object('request', p_id, 'decision', p_decision));
    return jsonb_build_object('ok', true);
  end if;
  if p_decision <> 'approve' then return jsonb_build_object('ok', false, 'error', 'decision'); end if;
  perform pg_advisory_xact_lock(hashtextextended('earn:' || r.profile_id, 0));
  prof := public.own_profile(f.id, r.profile_id);
  coins := coalesce(p_coins, r.coins);
  if coins < 1 or coins > r.coins then return jsonb_build_object('ok', false, 'error', 'coins'); end if;
  rate := case when p_reprice then coalesce(prof.won_per_coin, public.fam_setting(f.settings, 'wonPerCoin', 10, 1, 1000)) else r.rate end;
  won := coins * rate;
  cap := coalesce(prof.payout_cap_won, case when prof.grade >= 5 then 4000 else 3000 end);
  wk := date_trunc('week', public.kst_today())::date;
  select coalesce(sum(l.won), 0) into paid from public.ledger l where l.profile_id = r.profile_id and l.type = 'payout' and l.day >= wk;
  if paid + won > cap then
    return jsonb_build_object('ok', false, 'error', 'weekly-cap', 'room_won', greatest(0, cap - paid), 'room_coins', greatest(0, cap - paid) / rate);
  end if;
  if coins > public.balance_of(r.profile_id) then return jsonb_build_object('ok', false, 'error', 'funds'); end if;
  insert into public.ledger(family_id, profile_id, type, coins, won, note, request_id, day)
    values (f.id, r.profile_id, 'payout', -coins, won, msg, r.id, public.kst_today());
  update public.allowance_request set status = 'approved', decided_at = now(), message = msg, paid_coins = coins, paid_won = won, seen = false where id = p_id;
  insert into public.audit(family_id, kind, detail) values (f.id, 'decide', jsonb_build_object('request', p_id, 'decision', 'approve', 'coins', coins, 'won', won));
  return jsonb_build_object('ok', true, 'paid_coins', coins, 'paid_won', won);
end $$;

/** 부모 정정(PIN) — ± 코인, 사유 필수 */
create function public.add_correction(p_pin text, p_profile text, p_coins int, p_note text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare f public.family; chk jsonb;
begin
  f := public.fam_row();
  chk := public.fam_pin_check(f.id, p_pin);
  if not (chk ->> 'ok')::boolean then return chk; end if;
  perform public.own_profile(f.id, p_profile);
  if p_coins is null or p_coins = 0 or abs(p_coins) > 1000 then return jsonb_build_object('ok', false, 'error', 'coins'); end if;
  if char_length(btrim(coalesce(p_note, ''))) = 0 then return jsonb_build_object('ok', false, 'error', 'note'); end if;
  if p_coins < 0 and public.balance_of(p_profile) - public.locked_of(p_profile) + p_coins < 0 then return jsonb_build_object('ok', false, 'error', 'funds'); end if;
  insert into public.ledger(family_id, profile_id, type, coins, note, day) values (f.id, p_profile, 'correction', p_coins, left(p_note, 200), public.kst_today());
  return jsonb_build_object('ok', true);
end $$;

/** 이 기기의 옛 잔액을 가족 계정으로(PIN) — 프로필마다 한 번, 최대 500코인, 장부에 'migration' 줄로 */
create function public.migrate_coins(p_pin text, p_profile text, p_coins int, p_note text default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare f public.family; chk jsonb; c int;
begin
  f := public.fam_row();
  chk := public.fam_pin_check(f.id, p_pin);
  if not (chk ->> 'ok')::boolean then return chk; end if;
  perform public.own_profile(f.id, p_profile);
  if exists (select 1 from public.ledger where profile_id = p_profile and type = 'migration') then return jsonb_build_object('ok', false, 'error', 'already'); end if;
  c := greatest(0, least(500, coalesce(p_coins, 0)));
  if c > 0 then
    insert into public.ledger(family_id, profile_id, type, coins, note, day) values (f.id, p_profile, 'migration', c, left(coalesce(p_note, '이 기기 기록 옮김'), 200), public.kst_today());
  end if;
  insert into public.audit(family_id, kind, detail) values (f.id, 'migrate', jsonb_build_object('profile', p_profile, 'asked', p_coins, 'granted', c));
  return jsonb_build_object('ok', true, 'granted', c);
end $$;

/** 가족 한눈에 — 아이마다 잔액·묶인 코인·쓸 수 있는 코인·이번 주 지급(원)·주간 상한 */
create function public.family_overview() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare fid uuid; wk date;
begin
  fid := public.my_family();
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

revoke all on function public.ensure_family(), public.set_pin(text, text, text), public.reset_pin(text, text, text), public.verify_pin(text),
  public.upsert_profile(text, text, text, int), public.set_profile_money(text, text, int, int, int), public.set_settings(text, jsonb),
  public.put_state(text, jsonb, int), public.earn(uuid, text, text, text[], date), public.request_allowance(uuid, text, int),
  public.cancel_request(uuid), public.mark_seen(uuid), public.decide_request(uuid, text, text, text, int, boolean),
  public.add_correction(text, text, int, text), public.migrate_coins(text, text, int, text), public.family_overview() from public, anon;
grant execute on function public.ensure_family(), public.set_pin(text, text, text), public.reset_pin(text, text, text), public.verify_pin(text),
  public.upsert_profile(text, text, text, int), public.set_profile_money(text, text, int, int, int), public.set_settings(text, jsonb),
  public.put_state(text, jsonb, int), public.earn(uuid, text, text, text[], date), public.request_allowance(uuid, text, int),
  public.cancel_request(uuid), public.mark_seen(uuid), public.decide_request(uuid, text, text, text, int, boolean),
  public.add_correction(text, text, int, text), public.migrate_coins(text, text, int, text), public.family_overview() to authenticated;

-- 아버지 폰에 «새 요청» 알림(Realtime — RLS 를 따른다)
alter publication supabase_realtime add table public.allowance_request;
