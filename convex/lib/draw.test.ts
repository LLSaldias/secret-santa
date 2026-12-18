import { describe, expect, it } from "vitest";
import { drawCycle } from "./draw";

const people = (n: number) => Array.from({ length: n }, (_, i) => `p${i}`);

function expectSingleCycle(
  participants: string[],
  assignments: { giver: string; receiver: string }[],
  exclusions: [string, string][] = [],
) {
  const next = new Map(assignments.map((a) => [a.giver, a.receiver]));
  expect(next.size).toBe(participants.length);
  expect(new Set(next.values()).size).toBe(participants.length);
  for (const [g, r] of next) {
    expect(g).not.toBe(r);
    expect(next.get(r)).not.toBe(g); // no crossed pairs (n >= 3)
    for (const [a, b] of exclusions) {
      expect([g, r].sort()).not.toEqual([a, b].sort());
    }
  }
  // Walking from anyone visits everyone exactly once: a single cycle.
  let cur = participants[0];
  const seen = new Set<string>();
  do {
    seen.add(cur);
    cur = next.get(cur)!;
  } while (cur !== participants[0]);
  expect(seen.size).toBe(participants.length);
}

const PENTAGRAM: [string, string][] = [
  ["p0", "p2"],
  ["p0", "p3"],
  ["p1", "p3"],
  ["p1", "p4"],
  ["p2", "p4"],
];

describe("drawCycle", () => {
  it("builds a valid single cycle for n = 3..15 (200 runs each)", () => {
    for (let n = 3; n <= 15; n++) {
      const ps = people(n);
      for (let run = 0; run < 200; run++) {
        const res = drawCycle(ps, []);
        expect(res.ok).toBe(true);
        if (res.ok) expectSingleCycle(ps, res.assignments);
      }
    }
  });

  it("respects 4 excluded couples among 8 people (500 runs)", () => {
    const ps = people(8);
    const ex: [string, string][] = [
      ["p0", "p1"],
      ["p2", "p3"],
      ["p4", "p5"],
      ["p6", "p7"],
    ];
    for (let run = 0; run < 500; run++) {
      const res = drawCycle(ps, ex);
      expect(res.ok).toBe(true);
      if (res.ok) expectSingleCycle(ps, res.assignments, ex);
    }
  });

  it("detects the impossible case: 3 people + 1 couple", () => {
    expect(drawCycle(people(3), [["p0", "p1"]])).toEqual({
      ok: false,
      reason: "impossible",
    });
  });

  it("finds the only solution when exclusions leave a single cycle", () => {
    // 5 people: excluding the pentagram leaves only the pentagon p0-p1-p2-p3-p4.
    const ps = people(5);
    const pentagon = new Set(["p0|p1", "p1|p2", "p2|p3", "p3|p4", "p0|p4"]);
    for (let run = 0; run < 50; run++) {
      const res = drawCycle(ps, PENTAGRAM);
      expect(res.ok).toBe(true);
      if (!res.ok) continue;
      expectSingleCycle(ps, res.assignments, PENTAGRAM);
      for (const { giver, receiver } of res.assignments) {
        expect(pentagon.has([giver, receiver].sort().join("|"))).toBe(true);
      }
    }
  });

  it("falls back to backtracking when shuffling never hits a cycle", () => {
    let i = 0;
    const stuckRng = () => [0.1, 0.9, 0.5, 0.3][i++ % 4];
    const ps = people(5);
    const res = drawCycle(ps, PENTAGRAM, stuckRng);
    expect(res.ok).toBe(true);
    if (res.ok) expectSingleCycle(ps, res.assignments, PENTAGRAM);
  });

  it("rejects too few and too many participants", () => {
    expect(drawCycle(people(2), [])).toEqual({ ok: false, reason: "too_few" });
    expect(drawCycle(people(41), [])).toEqual({ ok: false, reason: "too_many" });
  });

  it("produces different results across runs", () => {
    const ps = people(6);
    const seen = new Set<string>();
    for (let run = 0; run < 50; run++) {
      const res = drawCycle(ps, []);
      if (res.ok) seen.add(res.assignments.map((a) => a.receiver).join(","));
    }
    expect(seen.size).toBeGreaterThan(10);
  });

  it("a redraw avoiding the previous pairs never repeats any of them (200 runs, n = 8)", () => {
    const people = ["a", "b", "c", "d", "e", "f", "g", "h"];
    for (let r = 0; r < 200; r++) {
      const first = drawCycle(people, []);
      if (!first.ok) throw new Error("first draw failed");
      const prev = first.assignments.map((a) => [a.giver, a.receiver] as [string, string]);
      const second = drawCycle(people, [], undefined, prev);
      expect(second.ok).toBe(true);
      if (!second.ok) return;
      for (const { giver, receiver } of second.assignments) {
        expect(prev.some(([g, rc]) => g === giver && rc === receiver)).toBe(false);
      }
    }
  });
});
