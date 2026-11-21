import { GRADE4 } from './topics-g4';
import { GRADE6 } from './topics-g6';
import type { Grade, Topic } from './types';

export const TOPICS: Readonly<Record<Grade, readonly Topic[]>> = { 4: GRADE4, 6: GRADE6 };
export const GRADES: readonly Grade[] = [4, 6];
