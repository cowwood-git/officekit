import { G5_HISTORY } from './data/g5-history';
import { G5_KOREAN } from './data/g5-korean';
import { G5_SCIENCE } from './data/g5-science';
import { G5_SOCIETY } from './data/g5-society';
import { G5_THURSDAY } from './data/g5-thursday';
import { M1_HISTORY } from './data/m1-history';
import { M1_KOREAN } from './data/m1-korean';
import { M1_SCIENCE } from './data/m1-science';
import { M1_SOCIETY } from './data/m1-society';
import { M1_THURSDAY } from './data/m1-thursday';
import { GRADE4 } from './topics-g4';
import { GRADE6 } from './topics-g6';
import { type Grade, type Topic, weekly } from './types';

/** 4·6학년은 4주치(첫 판), 5학년·중1은 52주(1년)치. 요일마다 과목이 정해져 있다. */
export const TOPICS: Readonly<Record<Grade, readonly Topic[]>> = {
  4: GRADE4,
  5: weekly('g5', [
    ['과학', G5_SCIENCE],
    ['사회', G5_SOCIETY],
    ['국어', G5_KOREAN],
    ['수학', G5_THURSDAY],
    ['역사', G5_HISTORY],
  ]),
  6: GRADE6,
  7: weekly('m1', [
    ['과학', M1_SCIENCE],
    ['사회', M1_SOCIETY],
    ['국어', M1_KOREAN],
    ['수학', M1_THURSDAY],
    ['역사', M1_HISTORY],
  ]),
};
export const GRADES: readonly Grade[] = [4, 5, 6, 7];
