/** "Lucía Pérez" -> ["lucia", "perez"]: lowercase, no accents, words only. */
function words(name: string): string[] {
  return name
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean);
}

/**
 * The free seat whose name matches the Google name, or null. Two passes, and
 * only a single, unambiguous hit counts (two "Lucas" means no suggestion):
 * 1. Clear match: the seat's first word starts a Google word ("Lucas" or
 *    "Flor" in "Florencia Pérez"), and any other word starts one too ("Lucas S").
 * 2. Only if nothing matched clearly, a nickname guess on the first 3 letters
 *    ("Flopi" ~ Florencia, "Gabi" ~ María Gabriela).
 * It's a hint: the person confirms, and the organizer can move them if wrong.
 */
export function suggestSeat<Id>(
  googleName: string,
  seats: { id: Id; name: string }[],
): Id | null {
  const mine = words(googleName);
  if (mine.length === 0) return null;
  const named = seats.map((s) => ({ id: s.id, w: words(s.name) })).filter((s) => s.w.length > 0);
  const startsMine = (w: string) => mine.some((m) => m.startsWith(w));

  const clear = named.filter((s) => s.w.every(startsMine));
  if (clear.length > 0) return clear.length === 1 ? clear[0].id : null;

  const stem = (w: string) => (w.length >= 3 ? w.slice(0, 3) : null);
  const guess = named.filter((s) => {
    const st = stem(s.w[0]);
    return !!st && mine.some((m) => stem(m) === st);
  });
  return guess.length === 1 ? guess[0].id : null;
}
