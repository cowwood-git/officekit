import { G1_CONCEPTS } from './concepts/g1';
import { G2_CONCEPTS } from './concepts/g2';
import { G3_CONCEPTS } from './concepts/g3';
import { G4_CONCEPTS } from './concepts/g4';
import { G5_CONCEPTS } from './concepts/g5';
import { G6_CONCEPTS } from './concepts/g6';
import { M1_CONCEPTS } from './concepts/m1';
import { M2_CONCEPTS } from './concepts/m2';
import { M3_CONCEPTS } from './concepts/m3';
import { G1_INTEGRATED } from './data/g1-integrated';
import { G1_KOREAN } from './data/g1-korean';
import { G1_LIFE } from './data/g1-life';
import { G1_STORY } from './data/g1-story';
import { G1_THURSDAY } from './data/g1-thursday';
import { G2_INTEGRATED } from './data/g2-integrated';
import { G2_KOREAN } from './data/g2-korean';
import { G2_LIFE } from './data/g2-life';
import { G2_STORY } from './data/g2-story';
import { G2_THURSDAY } from './data/g2-thursday';
import { G3_KOREAN } from './data/g3-korean';
import { G3_SCIENCE } from './data/g3-science';
import { G3_SOCIETY } from './data/g3-society';
import { G3_STORY } from './data/g3-story';
import { G3_THURSDAY } from './data/g3-thursday';
import { G4_KOREAN } from './data/g4-korean';
import { G4_SCIENCE } from './data/g4-science';
import { G4_SOCIETY } from './data/g4-society';
import { G4_STORY } from './data/g4-story';
import { G4_THURSDAY } from './data/g4-thursday';
import { G5_HISTORY } from './data/g5-history';
import { G5_KOREAN } from './data/g5-korean';
import { G5_SCIENCE } from './data/g5-science';
import { G5_SOCIETY } from './data/g5-society';
import { G5_THURSDAY } from './data/g5-thursday';
import { G6_KOREAN } from './data/g6-korean';
import { G6_SCIENCE } from './data/g6-science';
import { G6_SOCIETY } from './data/g6-society';
import { G6_THURSDAY } from './data/g6-thursday';
import { G6_WORLD } from './data/g6-world';
import { M1_HISTORY } from './data/m1-history';
import { M1_KOREAN } from './data/m1-korean';
import { M1_SCIENCE } from './data/m1-science';
import { M1_SOCIETY } from './data/m1-society';
import { M1_THURSDAY } from './data/m1-thursday';
import { M2_HISTORY } from './data/m2-history';
import { M2_KOREAN } from './data/m2-korean';
import { M2_SCIENCE } from './data/m2-science';
import { M2_SOCIETY } from './data/m2-society';
import { M2_THURSDAY } from './data/m2-thursday';
import { M3_HISTORY } from './data/m3-history';
import { M3_KOREAN } from './data/m3-korean';
import { M3_SCIENCE } from './data/m3-science';
import { M3_SOCIETY } from './data/m3-society';
import { M3_THURSDAY } from './data/m3-thursday';
import { HIGH_RISK_SOURCES } from './sources/high-risk';
import { GRADES } from './topics';
import {
  type ConceptMeta,
  type Grade,
  type RawTopic,
  type Subject,
  type Topic,
  weekly,
  withConcepts,
  withSentenceSources,
} from './types';

export const CONCEPTS: Readonly<Record<Grade, Readonly<Record<string, ConceptMeta>>>> = {
  1: G1_CONCEPTS,
  2: G2_CONCEPTS,
  3: G3_CONCEPTS,
  4: G4_CONCEPTS,
  5: G5_CONCEPTS,
  6: G6_CONCEPTS,
  7: M1_CONCEPTS,
  8: M2_CONCEPTS,
  9: M3_CONCEPTS,
};

const build = (
  grade: Grade,
  prefix: string,
  days: readonly (readonly [Subject, readonly RawTopic[]])[],
): readonly Topic[] =>
  withSentenceSources(withConcepts(weekly(prefix, days), CONCEPTS[grade]), HIGH_RISK_SOURCES);

/** 테스트·검사용 정적 목록. 앱은 `loadTopics()`로 한 학년만 받는다. */
export const TOPICS: Readonly<Record<Grade, readonly Topic[]>> = {
  1: build(1, 'g1', [
    ['국어', G1_KOREAN],
    ['통합', G1_INTEGRATED],
    ['이야기', G1_STORY],
    ['수학', G1_THURSDAY],
    ['생활', G1_LIFE],
  ]),
  2: build(2, 'g2', [
    ['국어', G2_KOREAN],
    ['통합', G2_INTEGRATED],
    ['이야기', G2_STORY],
    ['수학', G2_THURSDAY],
    ['생활', G2_LIFE],
  ]),
  3: build(3, 'g3', [
    ['과학', G3_SCIENCE],
    ['사회', G3_SOCIETY],
    ['국어', G3_KOREAN],
    ['수학', G3_THURSDAY],
    ['이야기', G3_STORY],
  ]),
  4: build(4, 'g4', [
    ['과학', G4_SCIENCE],
    ['사회', G4_SOCIETY],
    ['국어', G4_KOREAN],
    ['수학', G4_THURSDAY],
    ['이야기', G4_STORY],
  ]),
  5: build(5, 'g5', [
    ['과학', G5_SCIENCE],
    ['사회', G5_SOCIETY],
    ['국어', G5_KOREAN],
    ['수학', G5_THURSDAY],
    ['역사', G5_HISTORY],
  ]),
  6: build(6, 'g6', [
    ['과학', G6_SCIENCE],
    ['사회', G6_SOCIETY],
    ['국어', G6_KOREAN],
    ['수학', G6_THURSDAY],
    ['세계', G6_WORLD],
  ]),
  7: build(7, 'm1', [
    ['과학', M1_SCIENCE],
    ['사회', M1_SOCIETY],
    ['국어', M1_KOREAN],
    ['수학', M1_THURSDAY],
    ['역사', M1_HISTORY],
  ]),
  8: build(8, 'm2', [
    ['과학', M2_SCIENCE],
    ['사회', M2_SOCIETY],
    ['국어', M2_KOREAN],
    ['수학', M2_THURSDAY],
    ['역사', M2_HISTORY],
  ]),
  9: build(9, 'm3', [
    ['과학', M3_SCIENCE],
    ['사회', M3_SOCIETY],
    ['국어', M3_KOREAN],
    ['수학', M3_THURSDAY],
    ['역사', M3_HISTORY],
  ]),
};

export { GRADES };
