import type { ReactNode } from "react";
import type { IdeaIcon } from "../../convex/lib/ideaIcons";
import { IDEA_ICONS } from "../../convex/lib/ideaIcons";

/** Label (for screen readers and the picker), tile color and stroke drawing per icon. */
const ICONS: Record<IdeaIcon, { label: string; color: string; d: ReactNode }> =
  {
    gift: {
      label: "Regalo",
      color: "#C2457A",
      d: (
        <>
          <rect x="3" y="8" width="18" height="4" rx="1" />
          <path d="M12 8v13M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7" />
          <path d="M7.5 8a2.5 2.5 0 0 1 0-5C10 3 12 8 12 8s2-5 4.5-5a2.5 2.5 0 0 1 0 5" />
        </>
      ),
    },
    book: {
      label: "Libro",
      color: "#4C7BE6",
      d: (
        <path d="M4 19.5V5a2 2 0 0 1 2-2h14v16H6.5A2.5 2.5 0 0 0 4 21.5Zm0 0A2.5 2.5 0 0 1 6.5 17H20" />
      ),
    },
    shirt: {
      label: "Ropa",
      color: "#8F7CF3",
      d: (
        <path d="M20.4 6.6 16 4a4 4 0 0 1-8 0L3.6 6.6l1.9 4 2.5-1V20h8V9.6l2.5 1Z" />
      ),
    },
    cook: {
      label: "Cocina",
      color: "#E8706F",
      d: (
        <path d="M3 10h18M5 10v7a3 3 0 0 0 3 3h8a3 3 0 0 0 3-3v-7M9 6V4M12 6V3M15 6V4" />
      ),
    },
    tech: {
      label: "Tecnología",
      color: "#2A2F45",
      d: (
        <>
          <path d="M3 18v-6a9 9 0 0 1 18 0v6" />
          <path d="M21 19a2 2 0 0 1-2 2h-1v-6h3zM3 19a2 2 0 0 0 2 2h1v-6H3z" />
        </>
      ),
    },
    candle: {
      label: "Deco",
      color: "#F2A445",
      d: (
        <path d="M9 10h6v11H9zM12 10V8M12 3c1.2 1.3 1.2 2.6 0 3.5-1.2-.9-1.2-2.2 0-3.5Z" />
      ),
    },
    plant: {
      label: "Plantas",
      color: "#2F8F5B",
      d: (
        <path d="M7 14h10l-1.5 7h-7ZM12 14V9m0 0c0-3 2-5 5-5 0 3-2 5-5 5Zm0 2c0-2.5-1.7-4-4-4 0 2.3 1.5 4 4 4Z" />
      ),
    },
    spa: {
      label: "Bienestar",
      color: "#C2457A",
      d: <path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11Z" />,
    },
    game: {
      label: "Juegos",
      color: "#4C7BE6",
      d: (
        <>
          <rect x="2" y="7" width="20" height="11" rx="5" />
          <path d="M7 11v3M5.5 12.5h3M15 12h.01M17.5 13.5h.01" />
        </>
      ),
    },
    music: {
      label: "Música",
      color: "#8F7CF3",
      d: (
        <>
          <path d="M9 18V5l12-2v13" />
          <circle cx="6" cy="18" r="3" />
          <circle cx="18" cy="16" r="3" />
        </>
      ),
    },
    ticket: {
      label: "Experiencias",
      color: "#E8706F",
      d: (
        <path d="M2 9a3 3 0 0 0 0 6v3a1 1 0 0 0 1 1h18a1 1 0 0 0 1-1v-3a3 3 0 0 0 0-6V6a1 1 0 0 0-1-1H3a1 1 0 0 0-1 1ZM14 5v2m0 4v2m0 4v2" />
      ),
    },
    mate: {
      label: "Mate y café",
      color: "#2F8F5B",
      d: <path d="M6 9h12s1 2 1 5a7 7 0 0 1-14 0c0-3 1-5 1-5ZM14 9l3-6" />,
    },
    sport: {
      label: "Deporte",
      color: "#F2A445",
      d: (
        <>
          <circle cx="12" cy="12" r="9" />
          <path d="m12 7 4 3-1.5 5h-5L8 10Zm0-4v4m4 3 4.5-1.5M14.5 15l2.5 4m-7.5-4L7 19m1-9L3.5 8.5" />
        </>
      ),
    },
  };

function pick(icon?: string) {
  return ICONS[
    (IDEA_ICONS as readonly string[]).includes(icon ?? "")
      ? (icon as IdeaIcon)
      : "gift"
  ];
}

export function IdeaGlyph({
  icon,
  size = 24,
}: {
  icon?: string;
  size?: number;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {pick(icon).d}
    </svg>
  );
}

/** Colored tile with the idea's icon, like the idea cards of the design. */
export function IdeaTile({
  icon,
  className = "",
  size = 24,
}: {
  icon?: string;
  className?: string;
  size?: number;
}) {
  return (
    <div
      className={`grid place-items-center rounded-[16px] text-white ${className}`}
      style={{ background: pick(icon).color }}
      aria-hidden="true"
    >
      <IdeaGlyph icon={icon} size={size} />
    </div>
  );
}

/** Radio-style picker shown when adding an idea. */
export function IdeaIconPicker({
  value,
  onChange,
}: {
  value: IdeaIcon;
  onChange: (v: IdeaIcon) => void;
}) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-1 text-sm font-semibold">Ícono</legend>
      <div className="flex flex-wrap gap-2">
        {IDEA_ICONS.map((k) => {
          const on = k === value;
          return (
            <button
              key={k}
              type="button"
              aria-label={ICONS[k].label}
              aria-pressed={on}
              onClick={() => onChange(k)}
              className={`grid size-11 place-items-center rounded-2xl text-white transition ${on ? "ring-4 ring-pink" : "opacity-70"}`}
              style={{ background: ICONS[k].color }}
            >
              <IdeaGlyph icon={k} size={20} />
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}
