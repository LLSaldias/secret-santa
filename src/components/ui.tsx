"use client";

import Link from "next/link";
import { ConvexError } from "convex/values";
import {
  useEffect,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";

/* ---------- helpers ---------- */

export function errorMessage(e: unknown) {
  if (e instanceof ConvexError) return String(e.data);
  return "Algo salió mal. Probá de nuevo.";
}

/** Runs a mutation and keeps its pending/error state for the UI. */
export function useRun() {
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  async function run<T>(fn: () => Promise<T>): Promise<T | undefined> {
    setError(null);
    setPending(true);
    try {
      return await fn();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setPending(false);
    }
  }
  return { error, pending, run, setError };
}

export const money = (n: number) => `$${n.toLocaleString("es-AR")}`;

export const longDate = (d: string) =>
  new Date(`${d}T12:00:00`).toLocaleDateString("es-AR", {
    day: "numeric",
    month: "long",
  });

export function daysUntil(d: string) {
  const ms =
    new Date(`${d}T00:00:00`).getTime() - new Date().setHours(0, 0, 0, 0);
  return Math.round(ms / 86_400_000);
}

const TILES = [
  "#4C7BE6",
  "#E8706F",
  "#F2A445",
  "#8F7CF3",
  "#2F8F5B",
  "#C2457A",
];
export function tileColor(key: string) {
  let h = 0;
  for (const c of key) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return TILES[h % TILES.length];
}

/* ---------- icons (Lucide-style strokes) ---------- */

type IconProps = { size?: number; filled?: boolean };

function Svg({
  children,
  size = 20,
  filled,
}: IconProps & { children: ReactNode }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={filled ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

const icon = (d: ReactNode) => {
  const C = (p: IconProps) => <Svg {...p}>{d}</Svg>;
  return C;
};

export const Icon = {
  arrow: icon(<path d="M5 12h14M13 6l6 6-6 6" />),
  back: icon(<path d="m15 18-6-6 6-6" />),
  camera: icon(
    <>
      <path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1Z" />
      <circle cx="12" cy="13.5" r="3.5" />
    </>,
  ),
  gift: icon(
    <>
      <rect x="3" y="8" width="18" height="4" rx="1" />
      <path d="M12 8v13M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7" />
      <path d="M7.5 8a2.5 2.5 0 0 1 0-5C10 3 12 8 12 8s2-5 4.5-5a2.5 2.5 0 0 1 0 5" />
    </>,
  ),
  eye: icon(
    <>
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
      <circle cx="12" cy="12" r="3" />
    </>,
  ),
  eyeOff: icon(
    <path d="M10.7 5.1A10 10 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-2.2 3.2M6.6 6.6C3.9 8.4 2 12 2 12s3.5 7 10 7a9.7 9.7 0 0 0 5.4-1.6M9.9 9.9a3 3 0 0 0 4.2 4.2M2 2l20 20" />,
  ),
  users: icon(
    <>
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
    </>,
  ),
  list: icon(<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01" />),
  shuffle: icon(
    <>
      <path d="M2 18h1.4c1.3 0 2.5-.6 3.3-1.7l6.1-8.6c.7-1.1 2-1.7 3.3-1.7H22" />
      <path d="m18 2 4 4-4 4M2 6h1.9c1.5 0 2.9.9 3.6 2.2M22 18h-5.9c-1.3 0-2.6-.7-3.3-1.8l-.5-.8" />
      <path d="m18 14 4 4-4 4" />
    </>,
  ),
  heart: icon(
    <path d="M19 14c1.5-1.5 3-3.2 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.8 0-3 .5-4.5 2-1.5-1.5-2.7-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4 3 5.5l7 7Z" />,
  ),
  check: icon(<path d="M20 6 9 17l-5-5" />),
  pencil: icon(<path d="M17 3a2.8 2.8 0 0 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />),
  trash: icon(<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v6M14 11v6" />),
  clock: icon(
    <>
      <circle cx="12" cy="12" r="10" />
      <path d="M12 6v6l4 2" />
    </>,
  ),
  dots: icon(<path d="M5 12h.01M12 12h.01M19 12h.01" />),
  x: icon(<path d="M18 6 6 18M6 6l12 12" />),
  plus: icon(<path d="M12 5v14M5 12h14" />),
  chat: icon(
    <path d="M21 12a8 8 0 0 1-11.8 7L3 21l2-6.2A8 8 0 1 1 21 12Z" />,
  ),
  copy: icon(
    <>
      <rect x="9" y="9" width="13" height="13" rx="2" />
      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
    </>,
  ),
  share: icon(
    <path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8M16 6l-4-4-4 4M12 2v13" />,
  ),
  link: icon(
    <path d="M15 3h6v6M10 14 21 3M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />,
  ),
};

/* ---------- layout ---------- */

export function Screen({
  children,
  tone = "denim",
}: {
  children: ReactNode;
  tone?: "denim" | "coral";
}) {
  return (
    <main
      className={`mx-auto flex min-h-dvh w-full max-w-[440px] flex-col px-5 pt-6 pb-10 text-white ${
        tone === "coral" ? "bg-coral" : "bg-denim"
      }`}
    >
      {children}
    </main>
  );
}

export function Title({ children }: { children: ReactNode }) {
  return (
    <h1 className="text-center text-[36px] leading-[1.1] font-light tracking-tight text-balance">
      {children}
    </h1>
  );
}

export function Loading() {
  return (
    <Screen>
      <div className="m-auto flex flex-col items-center gap-4" role="status">
        <svg viewBox="0 0 64 64" className="loader-gift size-20" aria-hidden="true">
          <g className="loader-lid">
            <path d="M32 20c-3-7-13-8-13-2 0 4 7 5 13 2zm0 0c3-7 13-8 13-2 0 4-7 5-13 2z" fill="none" stroke="#fde3ee" strokeWidth="3.5" strokeLinejoin="round" />
            <rect x="11" y="20" width="42" height="11" rx="3" fill="#f07da8" />
            <rect x="28.5" y="20" width="7" height="11" fill="#fde3ee" />
          </g>
          <rect x="14" y="31" width="36" height="22" rx="3" fill="#e8706f" />
          <rect x="28.5" y="31" width="7" height="22" fill="#fde3ee" />
        </svg>
        <span className="text-sm text-on-denim">Cargando…</span>
      </div>
    </Screen>
  );
}

export function Message({ title, body }: { title: string; body?: string }) {
  return (
    <Screen>
      <div className="m-auto flex flex-col items-center gap-4 text-center">
        <Title>{title}</Title>
        {body && <p className="text-on-denim">{body}</p>}
        <Link
          href="/"
          className="rounded-full bg-white px-6 py-3 font-semibold text-ink"
        >
          Volver al inicio
        </Link>
      </div>
    </Screen>
  );
}

export function ErrorText({ children }: { children: ReactNode }) {
  if (!children) return null;
  return (
    <p
      role="alert"
      className="rounded-2xl bg-pink-soft px-4 py-3 text-sm font-medium text-[#B8336A]"
    >
      {children}
    </p>
  );
}

/* ---------- controls ---------- */

type PrimaryProps = {
  children: ReactNode;
  icon?: ReactNode;
  disabled?: boolean;
  onClick?: () => void;
  href?: string;
  type?: "button" | "submit";
  /** Sweeping highlight for the screen's main call to action. */
  shine?: boolean;
};

export function PrimaryButton({
  children,
  icon,
  disabled,
  onClick,
  href,
  type = "button",
  shine,
}: PrimaryProps) {
  const cls =
    (shine ? "cta-shine relative overflow-hidden " : "") +
    "flex h-[58px] w-full items-center justify-between rounded-full bg-white pl-6 pr-[5px] text-left font-semibold text-ink shadow-lg transition-transform duration-150 ease-out active:scale-[0.96] disabled:opacity-60 disabled:active:scale-100";
  const inner = (
    <>
      <span>{children}</span>
      <span className="grid size-12 place-items-center rounded-full bg-pink text-pink-ink">
        {icon ?? <Icon.arrow />}
      </span>
    </>
  );
  if (href) {
    return (
      <Link href={href} className={cls}>
        {inner}
      </Link>
    );
  }
  return (
    <button type={type} disabled={disabled} onClick={onClick} className={cls}>
      {inner}
    </button>
  );
}

export function Chip({
  children,
  selected,
  index = 0,
  onClick,
}: {
  children: ReactNode;
  selected?: boolean;
  index?: number;
  onClick?: () => void;
}) {
  const rot = selected ? ((index % 5) - 2) * 3 : 0; // -6°..6°, alternating
  const cls = `inline-flex items-center rounded-full px-4 py-2 text-sm font-medium transition ${
    selected ? "bg-pink text-pink-ink" : "bg-denim-deep text-on-denim"
  }`;
  if (!onClick) {
    return (
      <span className={cls} style={{ rotate: `${rot}deg` }}>
        {children}
      </span>
    );
  }
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={cls}
      style={{ rotate: `${rot}deg` }}
    >
      {children}
    </button>
  );
}

/**
 * Color tile with the person's photo as a centered circle (or their initial).
 * A circle never stretches the photo, and the slight zoom crops the dark
 * borders some avatars come with.
 */
export function PersonTile({
  name,
  id,
  imageUrl,
  size = "md",
}: {
  name: string;
  id: string;
  imageUrl?: string;
  size?: "md" | "lg";
}) {
  const lg = size === "lg";
  return (
    <div
      className={`grid place-items-center rounded-[16px] font-light text-white ${lg ? "h-24 text-5xl" : "h-16 text-3xl"}`}
      style={{ background: tileColor(id) }}
      aria-hidden="true"
    >
      {imageUrl ? (
        <span
          className={`block overflow-hidden rounded-full ring-2 ring-white ${lg ? "size-20" : "size-13"}`}
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- remote avatars, no optimizer needed */}
          <img
            src={imageUrl}
            alt=""
            referrerPolicy="no-referrer"
            className="size-full scale-130 object-cover"
          />
        </span>
      ) : (
        name.trim().charAt(0).toUpperCase() || "?"
      )}
    </div>
  );
}

/** Text link back to the group home: replaces the old icon navbar. */
export function BackToGroup({ groupId }: { groupId: string }) {
  return (
    <Link
      href={`/grupo/${groupId}`}
      className="inline-flex items-center gap-1 self-start rounded-full bg-denim-deep py-2 pr-4 pl-2 text-sm font-semibold"
    >
      <Icon.back size={18} /> Volver al grupo
    </Link>
  );
}

/** "Paso 2 de 3" with a progress bar. */
export function StepProgress({
  step,
  total,
  label,
}: {
  step: number;
  total: number;
  label: string;
}) {
  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm font-semibold text-on-denim">
        Paso {step} de {total} · {label}
      </p>
      <div
        className="h-2 overflow-hidden rounded-full bg-denim-deep"
        role="progressbar"
        aria-valuemin={1}
        aria-valuemax={total}
        aria-valuenow={step}
        aria-label={`Paso ${step} de ${total}`}
      >
        <div
          className="h-full rounded-full bg-pink transition-[width] duration-300 ease-out"
          style={{ width: `${(step / total) * 100}%` }}
        />
      </div>
    </div>
  );
}

/* ---------- in-app browser notice ---------- */

const IN_APP = /FBAN|FBAV|Instagram|WhatsApp|Line|wv\)/i;
const noop = () => () => {};

export function InAppBrowserNotice() {
  const inApp = useSyncExternalStore(
    noop,
    () => IN_APP.test(navigator.userAgent),
    () => false,
  );
  const [copied, setCopied] = useState(false);
  if (!inApp) return null;
  return (
    <div className="rounded-[22px] bg-denim-deep p-4 text-sm text-on-denim">
      <p className="font-semibold text-white">
        Abrí este link en Chrome o Safari
      </p>
      <p className="mt-1">
        Google no deja iniciar sesión desde el navegador de WhatsApp o
        Instagram. Copiá el link y pegalo en Chrome o Safari (o tocá los tres
        puntos y elegí &quot;Abrir en el navegador&quot;).
      </p>
      <button
        type="button"
        onClick={async () => {
          await navigator.clipboard.writeText(window.location.href);
          setCopied(true);
        }}
        className="mt-3 inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 font-semibold text-ink"
      >
        <Icon.copy size={16} /> {copied ? "¡Copiado!" : "Copiar link"}
      </button>
    </div>
  );
}

/**
 * Blurs the friend's name (or photo) so a glance over someone's shoulder
 * doesn't give it away. Tap to show; it hides again after a few seconds.
 */
/** Hidden-by-default state that hides itself again after a few seconds. */
export function useReveal(): [boolean, () => void] {
  const [shown, setShown] = useState(false);
  useEffect(() => {
    if (!shown) return;
    const t = window.setTimeout(() => setShown(false), 4000);
    return () => window.clearTimeout(t);
  }, [shown]);
  return [shown, () => setShown((v) => !v)];
}

/**
 * Blurred until revealed with a link-style "Mostrar nombre" button under it.
 * Pass `reveal` to share one toggle between several pieces (name and photo);
 * `button={false}` leaves the secondary ones without their own button.
 */
export function Secret({
  children,
  className = "",
  align = "center",
  dark = false,
  button = true,
  reveal,
}: {
  children: ReactNode;
  className?: string;
  /** "inline": the button sits next to the name, as in a title. */
  align?: "center" | "start" | "inline";
  /** On the denim background, so the link uses the light pink. */
  dark?: boolean;
  button?: boolean;
  reveal?: [boolean, () => void];
}) {
  const own = useReveal();
  const [shown, toggle] = reveal ?? own;
  const EyeIcon = shown ? Icon.eyeOff : Icon.eye;
  return (
    <span
      className={`inline-flex max-w-full ${
        align === "inline"
          ? "flex-row flex-wrap items-baseline gap-x-3"
          : align === "center"
            ? "flex-col items-center gap-1 text-center"
            : "flex-col items-start gap-1"
      } ${className}`}
    >
      {!shown && <span className="sr-only">Nombre oculto.</span>}
      {/* Tapping the name itself also toggles: a much bigger target on a phone.
          Keyboard and screen readers use the button below. */}
      <span
        aria-hidden={!shown}
        onClick={toggle}
        className={`block max-w-full cursor-pointer transition-[filter] duration-200 ease-out ${shown ? "" : "blur-md select-none"}`}
      >
        {children}
      </span>
      {button && (
        <button
          type="button"
          onClick={toggle}
          aria-pressed={shown}
          className={`inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-sm leading-normal font-semibold transition-transform duration-150 active:scale-[0.96] ${
            dark ? "bg-white/10 text-pink" : "bg-pink-soft text-[#B8336A]"
          }`}
        >
          <EyeIcon size={16} />
          {shown ? "Ocultar nombre" : "Mostrar nombre"}
        </button>
      )}
    </span>
  );
}
