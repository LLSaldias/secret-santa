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
  it("matches a shortened first name", () => {
    expect(suggestSeat("Florencia Pérez", seats("Mari", "Flor"))).toBe(1);
  });
  it("guesses a nickname by its first 3 letters", () => {
    expect(suggestSeat("Florencia Pérez", seats("Mari", "Flopi"))).toBe(1);
    expect(suggestSeat("María Gabriela López", seats("Lucas", "Gabi"))).toBe(1);
  });
  it("prefers a clear match over a nickname guess", () => {
    expect(suggestSeat("María Gabriela López", seats("María", "Gabi"))).toBe(0);
  });
  it("gives up when a nickname guess is ambiguous", () => {
    expect(suggestSeat("Florencia Pérez", seats("Flopi", "Floppy"))).toBeNull();
  });
  it("does not guess from 1-2 letter names", () => {
    expect(suggestSeat("Florencia Pérez", seats("Fl"))).toBe(0);
  });
  it("handles an empty Google name", () => {
    expect(suggestSeat("", seats("Lucas"))).toBeNull();
  });
});
