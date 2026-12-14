import type {ModelResponse} from './data';

export type Rating = {
  isCorrect: boolean | null;
  reasoning: number | null;
  clarity: number | null;
};

export const EMPTY_RATING: Rating = {
  isCorrect: null,
  reasoning: null,
  clarity: null,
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

// ── Pairwise ranking ─────────────────────────────────────────────────────────
// Binary insertion sort driven by the teacher's answers. Each response is
// inserted into the ranking built so far by comparing it with the middle of
// the range it could still land in, so orders implied by earlier answers are
// never asked about. Three responses take two or three comparisons; eight take
// at most seventeen instead of twenty-eight for every pair.

export type Sorter = {
  /** The ranking so far, best first. */
  ranked: string[];
  /** Responses not yet placed. */
  pending: string[];
  /** The response being placed, and the range it could still land in. */
  current: string | null;
  lo: number;
  hi: number;
};

/** Pull the next response in, or place the current one once its slot is known. */
function settle(s: Sorter): Sorter {
  let next = s;
  if (next.current !== null && next.lo >= next.hi) {
    const ranked = [...next.ranked];
    ranked.splice(next.lo, 0, next.current);
    next = {...next, ranked, current: null};
  }
  if (next.current === null && next.pending.length > 0) {
    const [current, ...pending] = next.pending;
    next = {...next, current, pending, lo: 0, hi: next.ranked.length};
  }
  return next;
}

export function startSorter(ids: string[]): Sorter {
  const [first, ...rest] = ids;
  return settle({ranked: [first], pending: rest, current: null, lo: 0, hi: 0});
}

export const isSorted = (s: Sorter) =>
  s.current === null && s.pending.length === 0;

/** The two responses to compare next: [the one being placed, the opponent]. */
export function nextPair(s: Sorter): [string, string] | null {
  if (s.current === null) return null;
  return [s.current, s.ranked[Math.floor((s.lo + s.hi) / 2)]];
}

export function answer(s: Sorter, winner: string): Sorter {
  const mid = Math.floor((s.lo + s.hi) / 2);
  return settle(winner === s.current ? {...s, hi: mid} : {...s, lo: mid + 1});
}

/** Most comparisons binary insertion can need for n responses. */
export function maxComparisons(n: number): number {
  let sum = 0;
  for (let k = 1; k < n; k++) sum += Math.ceil(Math.log2(k + 1));
  return sum;
}

export const MIN_REASON_LENGTH = 15;
