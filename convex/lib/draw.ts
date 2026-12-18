// Pure draw algorithm. No Convex imports: tested with vitest.

export type Rng = () => number; // uniform in [0, 1)

export type DrawResult<T> =
  | { ok: true; assignments: { giver: T; receiver: T }[] }
  | { ok: false; reason: "too_few" | "too_many" | "impossible" };

export const MIN_PARTICIPANTS = 3;
export const MAX_PARTICIPANTS = 40;
const SHUFFLE_ATTEMPTS = 2000;

export function secureRandom(): number {
  const buf = new Uint32Array(1);
  crypto.getRandomValues(buf);
  return buf[0] / 2 ** 32;
}

function shuffle<T>(arr: T[], rng: Rng): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * Builds a single cycle A→B→C→…→A over all participants, so nobody gets
 * themselves and there are no crossed pairs (A↔B). Exclusion pairs can't
 * give to each other in either direction; `avoid` pairs are one-way
 * (giver → receiver), used to keep a redraw from repeating the old one.
 */
export function drawCycle<T>(
  participants: T[],
  exclusions: [T, T][],
  rng: Rng = secureRandom,
  avoid: [T, T][] = [],
): DrawResult<T> {
  const n = participants.length;
  if (n < MIN_PARTICIPANTS) return { ok: false, reason: "too_few" };
  if (n > MAX_PARTICIPANTS) return { ok: false, reason: "too_many" };

  const idx = new Map(participants.map((p, i) => [p, i]));
  const blocked = participants.map(() => new Set<number>());
  participants.forEach((_, i) => blocked[i].add(i));
  for (const [a, b] of exclusions) {
    const ia = idx.get(a);
    const ib = idx.get(b);
    if (ia === undefined || ib === undefined) continue;
    blocked[ia].add(ib);
    blocked[ib].add(ia);
  }
  for (const [g, r] of avoid) {
    const ig = idx.get(g);
    const ir = idx.get(r);
    if (ig !== undefined && ir !== undefined) blocked[ig].add(ir);
  }
  const ok = (from: number, to: number) => !blocked[from].has(to);
  const toResult = (order: number[]): DrawResult<T> => ({
    ok: true,
    assignments: order.map((g, k) => ({
      giver: participants[g],
      receiver: participants[order[(k + 1) % n]],
    })),
  });

  // Fast path: random orderings until one forms a valid cycle.
  const all = participants.map((_, i) => i);
  for (let t = 0; t < SHUFFLE_ATTEMPTS; t++) {
    const order = shuffle(all, rng);
    if (order.every((g, k) => ok(g, order[(k + 1) % n]))) return toResult(order);
  }

  // Exhaustive randomized backtracking: finds a cycle or proves none exists.
  // ponytail: exponential worst case; fine for ≤40 people since dense graphs
  // succeed in the fast path and impossible ones are small/heavily excluded.
  const start = Math.floor(rng() * n);
  const order = [start];
  const used = new Set(order);
  const dfs = (): boolean => {
    const last = order[order.length - 1];
    if (order.length === n) return ok(last, start);
    for (const next of shuffle(all, rng)) {
      if (used.has(next) || !ok(last, next)) continue;
      order.push(next);
      used.add(next);
      if (dfs()) return true;
      order.pop();
      used.delete(next);
    }
    return false;
  };
  return dfs() ? toResult(order) : { ok: false, reason: "impossible" };
}
