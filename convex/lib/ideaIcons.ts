// Icons a gift idea can show. Shared by Convex (validation) and the UI (drawing).
export const IDEA_ICONS = [
  "gift",
  "book",
  "shirt",
  "cook",
  "tech",
  "candle",
  "plant",
  "spa",
  "game",
  "music",
  "ticket",
  "mate",
  "sport",
] as const;
export type IdeaIcon = (typeof IDEA_ICONS)[number];

export function isIdeaIcon(x: unknown): x is IdeaIcon {
  return typeof x === "string" && (IDEA_ICONS as readonly string[]).includes(x);
}
