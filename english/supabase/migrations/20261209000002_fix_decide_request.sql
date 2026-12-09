-- decide_request: 변수 coins/won 이 열 이름과 겹쳐 «ambiguous» — v_ 접두로(서버 검사에서 발견)
/**
 * 부모 결정(PIN 은 서버가 확인 · 잠금은 저장된다).
 * approve: p_coins 로 일부만(1..요청 코인), p_reprice 면 지금 환율 · 아이별 주간 지급 상한(KST 월요일 시작) · 잔액 확인 → 장부에 payout(서버 시각)
 */
create or replace function public.decide_request(p_id uuid, p_decision text, p_pin text, p_message text default null, p_coins int default null, p_reprice boolean default false) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare f public.family; chk jsonb; r public.allowance_request; prof public.profile; v_coins int; v_rate int; v_won int; cap int; paid int; wk date; msg text;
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
  v_coins := coalesce(p_coins, r.coins);
  if v_coins < 1 or v_coins > r.coins then return jsonb_build_object('ok', false, 'error', 'coins'); end if;
  v_rate := case when p_reprice then coalesce(prof.won_per_coin, public.fam_setting(f.settings, 'wonPerCoin', 10, 1, 1000)) else r.rate end;
  v_won := v_coins * v_rate;
  cap := coalesce(prof.payout_cap_won, case when prof.grade >= 5 then 4000 else 3000 end);
  wk := date_trunc('week', public.kst_today())::date;
  select coalesce(sum(l.won), 0) into paid from public.ledger l where l.profile_id = r.profile_id and l.type = 'payout' and l.day >= wk;
  if paid + v_won > cap then
    return jsonb_build_object('ok', false, 'error', 'weekly-cap', 'room_won', greatest(0, cap - paid), 'room_coins', greatest(0, cap - paid) / v_rate);
  end if;
  if v_coins > public.balance_of(r.profile_id) then return jsonb_build_object('ok', false, 'error', 'funds'); end if;
  insert into public.ledger(family_id, profile_id, type, coins, won, note, request_id, day)
    values (f.id, r.profile_id, 'payout', -v_coins, v_won, msg, r.id, public.kst_today());
  update public.allowance_request set status = 'approved', decided_at = now(), message = msg, paid_coins = v_coins, paid_won = v_won, seen = false where id = p_id;
  insert into public.audit(family_id, kind, detail) values (f.id, 'decide', jsonb_build_object('request', p_id, 'decision', 'approve', 'coins', v_coins, 'won', v_won));
  return jsonb_build_object('ok', true, 'paid_coins', v_coins, 'paid_won', v_won);
end $$;

