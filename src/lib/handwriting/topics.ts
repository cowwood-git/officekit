import { HIGH_RISK_SOURCES } from './sources/high-risk';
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

/**
 * 학년 → 주제 목록. 9개 학년 × 52주 × 5과목이라 전부 한 번에 내려받으면 스크립트가 너무 커진다.
 * 그래서 학년별 데이터는 동적 import로 나누고, 고른 학년의 1년치만 받는다.
 * 테스트처럼 전 학년이 한꺼번에 필요한 곳은 `topics-static.ts`를 쓴다.
 */
export const GRADES: readonly Grade[] = [1, 2, 3, 4, 5, 6, 7, 8, 9];

type DayLoader = readonly [Subject, () => Promise<readonly RawTopic[]>];

type ConceptLoader = () => Promise<Readonly<Record<string, ConceptMeta>>>;

/** 학년별 개념 메타데이터도 동적 import로 나눠, 고른 학년 것만 받는다. */
const CONCEPT_LOADERS: Readonly<Record<Grade, ConceptLoader>> = {
  1: async () => (await import('./concepts/g1')).G1_CONCEPTS,
  2: async () => (await import('./concepts/g2')).G2_CONCEPTS,
  3: async () => (await import('./concepts/g3')).G3_CONCEPTS,
  4: async () => (await import('./concepts/g4')).G4_CONCEPTS,
  5: async () => (await import('./concepts/g5')).G5_CONCEPTS,
  6: async () => (await import('./concepts/g6')).G6_CONCEPTS,
  7: async () => (await import('./concepts/m1')).M1_CONCEPTS,
  8: async () => (await import('./concepts/m2')).M2_CONCEPTS,
  9: async () => (await import('./concepts/m3')).M3_CONCEPTS,
};

const LOADERS: Readonly<Record<Grade, readonly DayLoader[]>> = {
  1: [
    ['국어', async () => (await import('./data/g1-korean')).G1_KOREAN],
    ['통합', async () => (await import('./data/g1-integrated')).G1_INTEGRATED],
    ['이야기', async () => (await import('./data/g1-story')).G1_STORY],
    ['수학', async () => (await import('./data/g1-thursday')).G1_THURSDAY],
    ['생활', async () => (await import('./data/g1-life')).G1_LIFE],
  ],
  2: [
    ['국어', async () => (await import('./data/g2-korean')).G2_KOREAN],
    ['통합', async () => (await import('./data/g2-integrated')).G2_INTEGRATED],
    ['이야기', async () => (await import('./data/g2-story')).G2_STORY],
    ['수학', async () => (await import('./data/g2-thursday')).G2_THURSDAY],
    ['생활', async () => (await import('./data/g2-life')).G2_LIFE],
  ],
  3: [
    ['과학', async () => (await import('./data/g3-science')).G3_SCIENCE],
    ['사회', async () => (await import('./data/g3-society')).G3_SOCIETY],
    ['국어', async () => (await import('./data/g3-korean')).G3_KOREAN],
    ['수학', async () => (await import('./data/g3-thursday')).G3_THURSDAY],
    ['이야기', async () => (await import('./data/g3-story')).G3_STORY],
  ],
  4: [
    ['과학', async () => (await import('./data/g4-science')).G4_SCIENCE],
    ['사회', async () => (await import('./data/g4-society')).G4_SOCIETY],
    ['국어', async () => (await import('./data/g4-korean')).G4_KOREAN],
    ['수학', async () => (await import('./data/g4-thursday')).G4_THURSDAY],
    ['이야기', async () => (await import('./data/g4-story')).G4_STORY],
  ],
  5: [
    ['과학', async () => (await import('./data/g5-science')).G5_SCIENCE],
    ['사회', async () => (await import('./data/g5-society')).G5_SOCIETY],
    ['국어', async () => (await import('./data/g5-korean')).G5_KOREAN],
    ['수학', async () => (await import('./data/g5-thursday')).G5_THURSDAY],
    ['역사', async () => (await import('./data/g5-history')).G5_HISTORY],
  ],
  6: [
    ['과학', async () => (await import('./data/g6-science')).G6_SCIENCE],
    ['사회', async () => (await import('./data/g6-society')).G6_SOCIETY],
    ['국어', async () => (await import('./data/g6-korean')).G6_KOREAN],
    ['수학', async () => (await import('./data/g6-thursday')).G6_THURSDAY],
    ['세계', async () => (await import('./data/g6-world')).G6_WORLD],
  ],
  7: [
    ['과학', async () => (await import('./data/m1-science')).M1_SCIENCE],
    ['사회', async () => (await import('./data/m1-society')).M1_SOCIETY],
    ['국어', async () => (await import('./data/m1-korean')).M1_KOREAN],
    ['수학', async () => (await import('./data/m1-thursday')).M1_THURSDAY],
    ['역사', async () => (await import('./data/m1-history')).M1_HISTORY],
  ],
  8: [
    ['과학', async () => (await import('./data/m2-science')).M2_SCIENCE],
    ['사회', async () => (await import('./data/m2-society')).M2_SOCIETY],
    ['국어', async () => (await import('./data/m2-korean')).M2_KOREAN],
    ['수학', async () => (await import('./data/m2-thursday')).M2_THURSDAY],
    ['역사', async () => (await import('./data/m2-history')).M2_HISTORY],
  ],
  9: [
    ['과학', async () => (await import('./data/m3-science')).M3_SCIENCE],
    ['사회', async () => (await import('./data/m3-society')).M3_SOCIETY],
    ['국어', async () => (await import('./data/m3-korean')).M3_KOREAN],
    ['수학', async () => (await import('./data/m3-thursday')).M3_THURSDAY],
    ['역사', async () => (await import('./data/m3-history')).M3_HISTORY],
  ],
};

/** 고른 학년의 1년치(52주 × 5과목 = 260주제)만 불러와 주 단위로 엮는다. */
export async function loadTopics(grade: Grade): Promise<readonly Topic[]> {
  const days = await Promise.all(
    LOADERS[grade].map(async ([subject, load]) => [subject, await load()] as const),
  );
  const prefix = grade >= 7 ? `m${grade - 6}` : `g${grade}`;
  const built = weekly(prefix, days);
  const concepts = await CONCEPT_LOADERS[grade]();
  return withSentenceSources(withConcepts(built, concepts), HIGH_RISK_SOURCES);
}
