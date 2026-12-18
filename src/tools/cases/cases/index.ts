// 사례 목록 — 화면 순서(번호 순)
import type { CaseDef } from '../engine';
import { CASE_CO_N2 } from './c1-co-n2';
import { CASE_CDA_OFF } from './c2-cda-off';
import { CASE_PUMP } from './c3-pump';
import { CASE_PH } from './c4-ph';
import { CASE_FAN } from './c5-fan';

export const CASES: readonly CaseDef[] = [CASE_CO_N2, CASE_CDA_OFF, CASE_PUMP, CASE_PH, CASE_FAN];
