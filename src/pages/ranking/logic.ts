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
 * The suggested order: correct answers first, then by reasoning + clarity,
 * highest first. Equal scores keep reading order — and are flagged as ties for
 * the annotator to settle, because the formula cannot.
 */
export function suggestOrder(
  responses: ModelResponse[],
  ratings: Record<string, Rating>,
): string[] {
  return responses
    .map((resp, index) => ({id: resp.id, index, r: ratings[resp.id]}))
    .sort((x, y) => {
      const cx = x.r.isCorrect ? 1 : 0;
      const cy = y.r.isCorrect ? 1 : 0;
      if (cx !== cy) return cy - cx;
      const diff = total(y.r) - total(x.r);
      return diff !== 0 ? diff : x.index - y.index;
    })
    .map(x => x.id);
}

/** Runs of two or more responses that the ratings cannot separate. */
export function tieGroups(
  order: string[],
  ratings: Record<string, Rating>,
): string[][] {
  const groups: string[][] = [];
  const keyOf = (id: string) =>
    `${ratings[id].isCorrect ? 1 : 0}:${total(ratings[id])}`;
  const byKey = new Map<string, string[]>();
  for (const id of order) {
    const key = keyOf(id);
    byKey.set(key, [...(byKey.get(key) ?? []), id]);
  }
  for (const ids of byKey.values()) {
    if (ids.length > 1) groups.push(ids);
  }
  return groups;
}

export const groupKey = (ids: string[]) => [...ids].sort().join('+');

/** Ratings signature, so the suggestion is rebuilt only when ratings change. */
export const ratingsSignature = (ratings: Record<string, Rating>) =>
  Object.entries(ratings)
    .map(([id, r]) => `${id}:${r.isCorrect}:${r.reasoning}:${r.clarity}`)
    .join('|');

export function moveItem(order: string[], key: string, to: number): string[] {
  const next = order.filter(id => id !== key);
  next.splice(to, 0, key);
  return next;
}

export const MIN_REASON_LENGTH = 15;
