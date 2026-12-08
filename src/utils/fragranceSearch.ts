import { FRAGRANCES, Fragrance } from '../data/fragrances';

const NAME_SYNONYM_GROUPS: readonly (readonly string[])[] = [
  ['amber', 'ambre'],
  ['cedar', 'cedre'],
  ['jasmine', 'jasmin'],
  ['bergamot', 'bergamote'],
  ['tuberose', 'tubereuse'],
  ['saffron', 'safran'],
  ['honey', 'miel'],
  ['leather', 'cuir'],
  ['smoke', 'smoked', 'fumee', 'fume'],
  ['tobacco', 'tabac'],
  ['cherry', 'cerise'],
  ['incense', 'encens'],
  ['sandalwood', 'santal'],
  ['velvet', 'velours'],
  ['grapefruit', 'pamplemousse'],
  ['treasure', 'tresor'],
];

const SYNONYM_MAP: Map<string, readonly string[]> = (() => {
  const map = new Map<string, readonly string[]>();
  for (const group of NAME_SYNONYM_GROUPS) {
    for (const term of group) {
      map.set(term, group);
    }
  }
  return map;
})();

export function normalizeSearchText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function damerauLevenshteinAtMostOne(a: string, b: string): boolean {
  if (a === b) return true;
  const lenA = a.length;
  const lenB = b.length;
  if (Math.abs(lenA - lenB) > 1) return false;

  if (lenA === lenB) {
    let diffs = 0;
    let firstDiff = -1;
    for (let i = 0; i < lenA; i++) {
      if (a[i] !== b[i]) {
        diffs++;
        if (firstDiff === -1) firstDiff = i;
        else if (
          diffs === 2 &&
          i === firstDiff + 1 &&
          a[firstDiff] === b[i] &&
          a[i] === b[firstDiff]
        ) {
          // Single adjacent transposition
          continue;
        }
        if (diffs > 1) return false;
      }
    }
    return diffs === 1 || diffs === 2;
  }

  const longer = lenA > lenB ? a : b;
  const shorter = lenA > lenB ? b : a;
  let i = 0;
  let j = 0;
  let skipped = false;
  while (i < longer.length && j < shorter.length) {
    if (longer[i] === shorter[j]) {
      i++;
      j++;
    } else {
      if (skipped) return false;
      skipped = true;
      i++;
    }
  }
  return true;
}

function getBilingualEquivalents(token: string): string[] {
  const exact = SYNONYM_MAP.get(token);
  if (exact) {
    return exact.filter((w) => w !== token);
  }
  if (token.length >= 4) {
    const matches: string[] = [];
    for (const [key, group] of SYNONYM_MAP.entries()) {
      if (key.startsWith(token)) {
        for (const candidate of group) {
          if (candidate !== token && !matches.includes(candidate)) {
            matches.push(candidate);
          }
        }
      }
    }
    return matches;
  }
  return [];
}

export function scoreFragranceNameMatch(productName: string, rawQuery: string): number {
  const normalizedQuery = normalizeSearchText(rawQuery);
  if (!normalizedQuery) return 0;

  const queryTokens = normalizedQuery.split(' ').filter(Boolean);
  if (queryTokens.length === 0) return 0;

  const normalizedName = normalizeSearchText(productName);
  const nameTokens = normalizedName.split(' ').filter(Boolean);

  let totalScore = 0;

  for (const qToken of queryTokens) {
    let bestTokenScore = 0;

    for (let idx = 0; idx < nameTokens.length; idx++) {
      const nToken = nameTokens[idx];
      if (nToken === qToken) {
        bestTokenScore = Math.max(bestTokenScore, idx === 0 ? 500 : 400);
      } else if (nToken.startsWith(qToken)) {
        bestTokenScore = Math.max(bestTokenScore, idx === 0 ? 320 : 250);
      }
    }

    if (bestTokenScore === 0) {
      const equivalents = getBilingualEquivalents(qToken);
      for (let idx = 0; idx < nameTokens.length; idx++) {
        const nToken = nameTokens[idx];
        for (const eq of equivalents) {
          if (nToken === eq || (qToken.length >= 4 && nToken.startsWith(eq))) {
            bestTokenScore = Math.max(bestTokenScore, idx === 0 ? 280 : 220);
          }
        }
      }
    }

    if (bestTokenScore === 0 && qToken.length >= 3 && normalizedName.includes(qToken)) {
      bestTokenScore = 180;
    }

    if (bestTokenScore === 0 && qToken.length >= 4) {
      for (const nToken of nameTokens) {
        if (nToken.length >= 4 && damerauLevenshteinAtMostOne(qToken, nToken)) {
          bestTokenScore = Math.max(bestTokenScore, 90);
        }
      }
    }

    if (bestTokenScore === 0) {
      return 0;
    }

    totalScore += bestTokenScore;
  }

  if (normalizedName === normalizedQuery) {
    totalScore += 1000;
  } else if (normalizedName.startsWith(normalizedQuery)) {
    totalScore += 200;
  }

  return totalScore;
}

export function searchFragrancesByName(
  query: string,
  catalog: readonly Fragrance[] = FRAGRANCES
): Fragrance[] {
  const normalizedQuery = normalizeSearchText(query);
  if (!normalizedQuery) return [];

  const scored: { fragrance: Fragrance; score: number; index: number }[] = [];

  for (let i = 0; i < catalog.length; i++) {
    const fragrance = catalog[i];
    const score = scoreFragranceNameMatch(fragrance.name, query);
    if (score > 0) {
      scored.push({ fragrance, score, index: i });
    }
  }

  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return a.index - b.index;
  });

  return scored.map((entry) => entry.fragrance);
}
