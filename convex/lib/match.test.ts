import { describe, expect, it } from "vitest";
import { suggestSeat } from "./match";

const seats = (...names: string[]) => names.map((name, id) => ({ id, name }));

describe("suggestSeat", () => {
  it("matches a first name inside the full Google name", () => {
    expect(suggestSeat("Lucas Saldias", seats("Mari", "Lucas", "Javi"))).toBe(1);
  });
  it("ignores accents and case", () => {
    expect(suggestSeat("lucia perez", seats("Lucía", "Gabi"))).toBe(0);
  });
  it("accepts an initial for the last name", () => {
    expect(suggestSeat("Lucas Saldias", seats("Lucas S", "Lucas M"))).toBe(0);
  });
  it("gives up when two seats match", () => {
    expect(suggestSeat("Lucas Saldias", seats("Lucas", "Lucas"))).toBeNull();
  });
  it("does not match nicknames or partial first names", () => {
    expect(suggestSeat("Florencia Pérez", seats("Flopi", "Flor"))).toBeNull();
  });
  it("handles an empty Google name", () => {
    expect(suggestSeat("", seats("Lucas"))).toBeNull();
  });
});
