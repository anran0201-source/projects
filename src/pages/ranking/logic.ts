import type {ModelResponse} from './data';

export type Rating = {
  isCorrect: boolean | null;
  reasoning: number | null;
  clarity: number | null;
  /** Optional observations while reading; seeds the ranking reason later. */
  notes: string;
};

export const EMPTY_RATING: Rating = {
  isCorrect: null,
  reasoning: null,
  clarity: null,
  notes: '',
};

export const isRated = (r: Rating) =>
  r.isCorrect !== null && r.reasoning !== null && r.clarity !== null;

export const total = (r: Rating) => (r.reasoning ?? 0) + (r.clarity ?? 0);

/**
 * How the ratings alone would order two responses: correct beats incorrect,
 * then the higher reasoning + clarity total wins. Positive when `a` rates
 * higher than `b`, 0 when the ratings cannot separate them.
 */
export function compareRatings(a: Rating, b: Rating): number {
  const ca = a.isCorrect ? 1 : 0;
  const cb = b.isCorrect ? 1 : 0;
  if (ca !== cb) return ca - cb;
  return total(a) - total(b);
}

export type Mismatch = {
  /** The response the teacher ranked higher. */
  above: string;
  /** The response the teacher ranked lower, though it rated higher. */
  below: string;
};

/**
 * Every pair the teacher ordered against their own ratings. Ties in ratings
 * are never flagged: any order between them is consistent.
 */
export function findMismatches(
  order: string[],
  ratings: Record<string, Rating>,
): Mismatch[] {
  const out: Mismatch[] = [];
  for (let i = 0; i < order.length; i++) {
    for (let j = i + 1; j < order.length; j++) {
      if (compareRatings(ratings[order[j]], ratings[order[i]]) > 0) {
        out.push({above: order[i], below: order[j]});
      }
    }
  }
  return out;
}

/**
 * Shuffle the responses for this teacher, then letter them in the order shown,
 * so no model is always read first or always called "Response A".
 */
export function shuffleForTeacher(responses: ModelResponse[]): ModelResponse[] {
  const copy = [...responses];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.map((r, i) => ({
    ...r,
    label: `Response ${String.fromCharCode(65 + i)}`,
  }));
}

export function moveItem(order: string[], key: string, to: number): string[] {
  const next = order.filter(id => id !== key);
  next.splice(to, 0, key);
  return next;
}

export const MIN_REASON_LENGTH = 15;
