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
 * The free seat whose name matches the Google name, or null.
 * A seat matches when its first word is one of the Google words and any other
 * word starts one ("Lucas S" ~ "Lucas Saldias"). Only a single, unambiguous
 * match counts: two "Lucas" means no suggestion. The person still confirms.
 */
export function suggestSeat<Id>(
  googleName: string,
  seats: { id: Id; name: string }[],
): Id | null {
  const mine = words(googleName);
  if (mine.length === 0) return null;
  const hits = seats.filter((s) => {
    const [first, ...rest] = words(s.name);
    return (
      !!first &&
      mine.includes(first) &&
      rest.every((w) => mine.some((m) => m.startsWith(w)))
    );
  });
  return hits.length === 1 ? hits[0].id : null;
}
