"use client";

import { useState, type ReactNode } from "react";

/**
 * Hand-drawn flat illustrations (summer Christmas: Argentina is hot in December).
 * Pure SVG, decorative only (aria-hidden), palette from docs/DESIGN.md.
 */

const RED = "#D9434B";
const SKIN = "#F5C7A1";
const INK = "#2A2F45";
const PINK = "#F07DA8";
const BOX = "#3A4A75";
const GOLD = "#F2A445";

type Props = { className?: string };

/** Four-point sparkle. */
function Sparkle({
  x,
  y,
  s = 1,
  fill = "#fff",
}: {
  x: number;
  y: number;
  s?: number;
  fill?: string;
}) {
  return (
    <path
      transform={`translate(${x} ${y}) scale(${s})`}
      d="M0-10C1-3 3-1 10 0 3 1 1 3 0 10-1 3-3 1-10 0-3-1-1-3 0-10Z"
      fill={fill}
    />
  );
}

/** Gift box with a ribbon and bow, like screen 5 of the design. */
function Box({
  x,
  y,
  w,
  h,
  color = BOX,
  ribbon = PINK,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  color?: string;
  ribbon?: string;
}) {
  const lid = h * 0.28;
  const cx = x + w / 2;
  return (
    <g>
      <rect
        x={x + w * 0.05}
        y={y + lid}
        width={w * 0.9}
        height={h - lid}
        rx={w * 0.06}
        fill={color}
      />
      <rect x={x} y={y} width={w} height={lid} rx={w * 0.06} fill={color} />
      <rect
        x={x + w * 0.05}
        y={y + lid}
        width={w * 0.9}
        height={3}
        fill="#000"
        opacity={0.15}
      />
      <rect x={cx - w * 0.08} y={y} width={w * 0.16} height={h} fill={ribbon} />
      <path
        d={`M${cx} ${y}C${cx - w * 0.4} ${y - h * 0.4} ${cx - w * 0.45} ${y + h * 0.05} ${cx} ${y}M${cx} ${y}C${cx + w * 0.4} ${y - h * 0.4} ${cx + w * 0.45} ${y + h * 0.05} ${cx} ${y}`}
        fill="none"
        stroke={ribbon}
        strokeWidth={w * 0.09}
        strokeLinecap="round"
      />
      <circle
        cx={cx}
        cy={y}
        r={w * 0.08}
        fill={ribbon}
        stroke="#000"
        strokeOpacity={0.12}
      />
    </g>
  );
}

/** Papá Noel de verano: sunglasses, short sleeves, bermudas and flip-flops, holding a gift. */
export function SummerSanta({ className }: Props) {
  return (
    <svg viewBox="0 0 220 250" className={className} aria-hidden="true">
      {/* sun */}
      <g transform="translate(184 36)">
        {Array.from({ length: 8 }, (_, i) => (
          <rect
            key={i}
            x={-2.5}
            y={-30}
            width={5}
            height={10}
            rx={2.5}
            fill={GOLD}
            transform={`rotate(${i * 45})`}
          />
        ))}
        <circle r={16} fill={GOLD} />
      </g>
      <Sparkle x={26} y={40} s={0.9} />
      <Sparkle x={200} y={110} s={0.6} fill={PINK} />
      <Sparkle x={18} y={160} s={0.5} />

      <ellipse cx={104} cy={238} rx={62} ry={8} fill="#000" opacity={0.15} />
      {/* legs + flip-flops */}
      <rect x={80} y={196} width={16} height={36} rx={7} fill={SKIN} />
      <rect x={112} y={196} width={16} height={36} rx={7} fill={SKIN} />
      <ellipse cx={86} cy={234} rx={15} ry={5} fill={PINK} />
      <ellipse cx={122} cy={234} rx={15} ry={5} fill={PINK} />
      {/* bermudas */}
      <path d="M62 176h84l4 30h-38l-8-12-8 12H58Z" fill="#4C7BE6" />
      <circle cx={78} cy={194} r={3} fill="#fff" opacity={0.7} />
      <circle cx={132} cy={188} r={3} fill="#fff" opacity={0.7} />
      <circle cx={104} cy={184} r={2.5} fill="#fff" opacity={0.7} />
      {/* torso */}
      <path d="M58 128c0-18 14-28 46-28s46 10 46 28v52H58Z" fill={RED} />
      <rect x={100} y={104} width={8} height={62} fill="#fff" opacity={0.9} />
      <rect x={58} y={166} width={92} height={12} fill={INK} />
      <rect
        x={95}
        y={164}
        width={18}
        height={16}
        rx={3}
        fill="none"
        stroke={GOLD}
        strokeWidth={4}
      />
      {/* left arm, waving */}
      <path
        d="M64 116 44 94"
        stroke={RED}
        strokeWidth={22}
        strokeLinecap="round"
      />
      <path
        d="M44 94 34 70"
        stroke={SKIN}
        strokeWidth={13}
        strokeLinecap="round"
      />
      <circle cx={33} cy={66} r={9} fill={SKIN} />
      {/* right arm, holding the gift */}
      <path
        d="M144 116 158 138"
        stroke={RED}
        strokeWidth={22}
        strokeLinecap="round"
      />
      <path
        d="M158 138 154 156"
        stroke={SKIN}
        strokeWidth={13}
        strokeLinecap="round"
      />
      <Box x={132} y={152} w={52} h={44} />
      {/* head */}
      <circle cx={104} cy={70} r={30} fill={SKIN} />
      <path
        d="M72 70c0 32 14 52 32 52s32-20 32-52c-8 10-18 15-32 15s-24-5-32-15Z"
        fill="#fff"
      />
      <path
        d="M86 88c6-6 12-6 18-2 6-4 12-4 18 2-6 4-12 4-18 1-6 3-12 3-18-1Z"
        fill="#fff"
        stroke="#D3DAEC"
        strokeWidth={1.5}
      />
      <circle cx={104} cy={80} r={6} fill="#EE8C8C" />
      <circle cx={80} cy={78} r={5} fill={PINK} opacity={0.45} />
      <circle cx={128} cy={78} r={5} fill={PINK} opacity={0.45} />
      {/* sunglasses */}
      <rect x={80} y={61} width={20} height={13} rx={6} fill={INK} />
      <rect x={108} y={61} width={20} height={13} rx={6} fill={INK} />
      <path d="M100 65h8" stroke={INK} strokeWidth={3} />
      <path
        d="M84 64h6M112 64h6"
        stroke="#fff"
        strokeWidth={2}
        strokeLinecap="round"
        opacity={0.6}
      />
      {/* hat */}
      <path
        d="M74 50c4-26 24-38 46-34 14 3 24 14 30 30-8-6-14-6-18-2l-12 6Z"
        fill={RED}
      />
      <rect x={70} y={42} width={68} height={14} rx={7} fill="#fff" />
      <circle cx={150} cy={48} r={9} fill="#fff" />
    </svg>
  );
}

/** Big gift with sparkles: hero for "Tu amigo invisible". */
export function GiftHero({ className }: Props) {
  return (
    <svg viewBox="0 0 200 170" className={className} aria-hidden="true">
      <ellipse cx={100} cy={160} rx={70} ry={8} fill="#000" opacity={0.15} />
      <Box x={50} y={62} w={100} h={96} />
      <Sparkle x={30} y={44} s={1} />
      <Sparkle x={172} y={34} s={0.7} />
      <Sparkle x={178} y={112} s={0.5} />
      <circle cx={40} cy={112} r={4} fill="#fff" />
      <circle cx={146} cy={16} r={3} fill="#fff" />
      <circle cx={60} cy={18} r={2.5} fill="#fff" />
    </svg>
  );
}

/** Pile of gifts: empty states and section headers. */
export function GiftPile({ className }: Props) {
  return (
    <svg viewBox="0 0 200 130" className={className} aria-hidden="true">
      <ellipse cx={100} cy={122} rx={84} ry={7} fill="#000" opacity={0.15} />
      <Box x={22} y={66} w={64} h={56} color="#E8706F" ribbon="#fff" />
      <Box x={116} y={74} w={56} h={48} color="#2F8F5B" ribbon={GOLD} />
      <Box x={72} y={34} w={58} h={54} />
      <Sparkle x={180} y={40} s={0.7} />
      <Sparkle x={20} y={34} s={0.5} />
    </svg>
  );
}

/** Days/hours tiles until the exchange, like the "coming to town" card of the reference. */
export function CountTile({
  value,
  label,
}: {
  value: string | number;
  label: string;
}) {
  return (
    <div className="flex min-w-20 flex-col items-center rounded-2xl bg-denim-deep px-3 py-2">
      <span className="text-3xl font-light tabular-nums">{value}</span>
      <span className="text-xs text-on-denim">{label}</span>
    </div>
  );
}

export function Countdown({
  date,
  children,
}: {
  date: string;
  children?: ReactNode;
}) {
  const [now] = useState(() => Date.now());
  const ms = new Date(`${date}T00:00:00`).getTime() - now;
  if (ms <= 0)
    return <div className="flex justify-center gap-2">{children}</div>;
  const days = Math.floor(ms / 86_400_000);
  const hours = Math.floor((ms % 86_400_000) / 3_600_000);
  return (
    <div className="flex justify-center gap-2">
      {children}
      <div
        className="flex gap-2"
        role="timer"
        aria-label={`Faltan ${days} días y ${hours} horas`}
      >
        <CountTile value={days} label={days === 1 ? "día" : "días"} />
        <CountTile value={hours} label={hours === 1 ? "hora" : "horas"} />
      </div>
    </div>
  );
}
