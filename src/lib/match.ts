import { interestById, type InterestCategory } from "@/config/interests";

/**
 * Shared-interest matching. Interests come from the fixed config list, so
 * ids match exactly. Score weights rarer-feeling categories higher; the
 * weights live here in one place.
 */
export const categoryWeights: Record<InterestCategory, number> = {
  music: 1,
  film: 1,
  food: 1,
  outdoors: 1.5,
  creative: 2,
  tech: 1.5,
  study: 2,
  life: 1,
  weekend: 1,
};

export type SharedInterests = {
  ids: string[];
  labels: string[];
  score: number;
};

export function getSharedInterests(
  a: readonly string[] = [],
  b: readonly string[] = []
): SharedInterests {
  const bSet = new Set(b);
  const ids = a.filter((id) => bSet.has(id) && interestById(id));
  const labels = ids.map((id) => interestById(id)!.label);
  const score = ids.reduce((sum, id) => {
    const category = interestById(id)?.category;
    return sum + (category ? categoryWeights[category] : 1);
  }, 0);
  return { ids, labels, score };
}

/** Small deterministic tie-break bonus: same looking-for, same area. */
export function matchBonus(input: {
  sameArea: boolean;
  sameLookingFor: boolean;
}): number {
  return (input.sameArea ? 2 : 0) + (input.sameLookingFor ? 1 : 0);
}
