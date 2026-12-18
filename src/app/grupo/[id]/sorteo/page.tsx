"use client";

import { useParams } from "next/navigation";
import { useMutation, useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { api } from "../../../../../convex/_generated/api";
import type { Id } from "../../../../../convex/_generated/dataModel";
import { SignedInOnly } from "@/components/Providers";
import { GiftHero } from "@/components/art";
import {
  BackToGroup,
  ErrorText,
  Icon,
  Loading,
  Message,
  PersonTile,
  Secret,
  PrimaryButton,
  Screen,
  Title,
  useRun,
} from "@/components/ui";
import { MIN_PARTICIPANTS } from "../../../../../convex/lib/draw";

type Assignment = NonNullable<FunctionReturnType<typeof api.draw.myAssignment>>;

export default function DrawPage() {
  return (
    <SignedInOnly>
      <Draw />
    </SignedInOnly>
  );
}

function Draw() {
  const groupId = useParams<{ id: string }>().id as Id<"groups">;
  const data = useQuery(api.draw.myAssignment, { groupId });
  const group = useQuery(api.groups.get, { groupId });
  // Set when this person triggered the draw, so the roulette starts by itself.
  const [autoSpin, setAutoSpin] = useState(false);
  if (data === undefined || group === undefined) return <Loading />;
  if (group === null) return <Message title="No sos parte de este grupo" />;
  if (data === null) {
    const others = group.members
      .filter((m) => !m.isMe)
      .map((m) => ({ id: m.id, name: m.name, imageUrl: m.imageUrl }));
    return (
      <BeforeDraw
        groupId={groupId}
        others={others}
        onDrawn={() => setAutoSpin(true)}
      />
    );
  }
  return <Roulette groupId={groupId} data={data} autoSpin={autoSpin} />;
}

/**
 * Not drawn yet: same roulette screen, idle. Tapping it runs the draw for the
 * whole group (any member can), then the real roulette spins by itself.
 */
function BeforeDraw({
  groupId,
  others,
  onDrawn,
}: {
  groupId: Id<"groups">;
  others: { id: string; name: string; imageUrl?: string }[];
  onDrawn: () => void;
}) {
  const draw = useMutation(api.draw.run);
  const { error, pending, run } = useRun();
  const enough = others.length + 1 >= MIN_PARTICIPANTS;
  return (
    <Screen>
      <BackToGroup groupId={groupId} />
      <div className="mt-6">
        <Title>Tus posibles amigos invisibles</Title>
      </div>
      <p className="mt-3 text-center text-sm text-pretty text-on-denim">
        Te va a tocar una de estas personas (vos no estás). Solo vos vas a ver
        el resultado.
      </p>
      <ul className="mt-8 grid grid-cols-3 gap-3">
        {others.map((c) => (
          <li key={c.id} className="rounded-[22px] bg-white p-[5px] text-ink">
            <PersonTile name={c.name} id={c.id} imageUrl={c.imageUrl} />
            <p className="truncate px-1 py-1.5 text-center text-sm font-semibold">
              {c.name.split(" ")[0]}
            </p>
          </li>
        ))}
      </ul>
      <div className="mt-auto flex flex-col gap-3 pt-8">
        {!enough && (
          <p className="text-center text-on-denim">
            Hacen falta al menos {MIN_PARTICIPANTS} personas en el grupo.
          </p>
        )}
        <ErrorText>{error}</ErrorText>
        <PrimaryButton
          disabled={!enough || pending}
          icon={<Icon.shuffle />}
          onClick={async () => {
            const ok = await run(async () => {
              await draw({ groupId });
              return true;
            });
            if (ok) onDrawn();
          }}
        >
          {pending ? "Girando…" : "Descubrir a quién le regalo"}
        </PrimaryButton>
      </div>
    </Screen>
  );
}

const FAST_MS = 55;
const SLOW_MS = 475;
const LAPS = 4;

function Roulette({
  groupId,
  data,
  autoSpin,
}: {
  groupId: Id<"groups">;
  data: Assignment;
  autoSpin: boolean;
}) {
  const markRevealed = useMutation(api.draw.markRevealed);
  const reduceMotion = useReducedMotion();
  const target = Math.max(
    0,
    data.candidates.findIndex((c) => c.id === data.receiver.id),
  );
  const [active, setActive] = useState<number | null>(
    data.revealedAt ? target : null,
  );
  const [phase, setPhase] = useState<"idle" | "spinning" | "done">(
    data.revealedAt ? "done" : "idle",
  );
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  // Whoever triggered the draw sees the roulette start by itself. The cleanup
  // stops the timer; a remount (React StrictMode in dev) restarts the spin.
  useEffect(() => {
    if (!autoSpin || data.revealedAt) return;
    spin();
    return () => window.clearTimeout(timer.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoSpin]);

  function finish() {
    setActive(target);
    setPhase("done");
    markRevealed({ groupId }).catch(() => {});
  }

  function spin() {
    if (reduceMotion) return finish();
    setPhase("spinning");
    const n = data.candidates.length;
    const total = LAPS * n + target;
    let step = 0;
    const tick = () => {
      setActive(step % n);
      if (step === total) return finish();
      const t = step / total;
      step++;
      // Cubic ease: steps get slower and slower as it lands.
      timer.current = window.setTimeout(
        tick,
        FAST_MS + (SLOW_MS - FAST_MS) * t * t * t,
      );
    };
    tick();
  }

  return (
    <Screen>
      <BackToGroup groupId={groupId} />
      <div className="mt-6">
        <Title>Tus posibles amigos invisibles</Title>
      </div>
      <p className="mt-3 text-center text-sm text-pretty text-on-denim">
        Te va a tocar una de estas personas (vos no estás
        {data.excludedNames.length > 0 &&
          `, ni ${data.excludedNames.map((n) => n.split(" ")[0]).join(" ni ")}`}
        ). Solo vos vas a ver el resultado.
      </p>

      <ul
        className="mt-8 grid grid-cols-3 gap-3"
        aria-hidden={phase === "spinning"}
      >
        {data.candidates.map((c, i) => {
          // Once landed, the roulette stops pointing at anyone: the result lives blurred in the card.
          const isActive = phase !== "done" && active === i;
          return (
            <motion.li
              key={c.id ?? i}
              animate={{
                scale: isActive ? 1.06 : 1,
                opacity: 1,
              }}
              transition={{ duration: 0.12 }}
              className={`rounded-[22px] bg-white p-[5px] text-ink ${isActive ? "ring-4 ring-pink" : ""}`}
            >
              <PersonTile
                name={c.name}
                id={c.id ?? String(i)}
                imageUrl={c.imageUrl}
              />
              <p className="truncate px-1 py-1.5 text-center text-sm font-semibold">
                {c.name.split(" ")[0]}
              </p>
            </motion.li>
          );
        })}
      </ul>

      <div className="mt-auto flex flex-col gap-4 pt-8" aria-live="polite">
        {phase === "done" && !reduceMotion && <Confetti />}
        {phase === "done" ? (
          <motion.div
            initial={reduceMotion ? false : { y: 60, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ type: "spring", stiffness: 140, damping: 18 }}
            className="flex flex-col gap-4 rounded-[30px] bg-white p-6 text-center text-ink"
          >
            <GiftHero className="mx-auto -mt-16 w-28" />
            <p className="text-sm font-semibold text-muted">
              Tu amigo invisible es
            </p>
            <Secret className="text-[38px] leading-[1.1] font-light">
              {data.receiver.name}
            </Secret>
            <p className="-mt-2 text-xs text-muted">
              Tocá el nombre para verlo
            </p>
            <PrimaryButton
              href={`/grupo/${groupId}/amigo`}
              icon={<Icon.gift />}
            >
              Ver sus ideas
            </PrimaryButton>
          </motion.div>
        ) : (
          <PrimaryButton
            onClick={spin}
            disabled={phase === "spinning"}
            icon={<Icon.shuffle />}
          >
            {phase === "spinning" ? "Girando…" : "Descubrir a quién le regalo"}
          </PrimaryButton>
        )}
      </div>
    </Screen>
  );
}

const CONFETTI = [
  "#F07DA8",
  "#F2A445",
  "#FFFFFF",
  "#4C7BE6",
  "#E8706F",
  "#8F7CF3",
];

/** One-shot confetti burst when the result lands. Skipped with reduced motion. */
function Confetti() {
  return (
    <div
      className="pointer-events-none fixed inset-0 overflow-hidden"
      aria-hidden="true"
    >
      {Array.from({ length: 36 }, (_, i) => {
        const left = (i * 37) % 100;
        return (
          <motion.span
            key={i}
            className="absolute top-0 block h-3 w-2 rounded-sm"
            style={{
              left: `${left}%`,
              background: CONFETTI[i % CONFETTI.length],
            }}
            initial={{ y: -20, rotate: 0, opacity: 1 }}
            animate={{
              y: "105vh",
              rotate: (i % 2 ? 1 : -1) * 540,
              opacity: [1, 1, 0],
            }}
            transition={{
              duration: 2.2 + (i % 5) * 0.3,
              delay: (i % 7) * 0.08,
              ease: "easeIn",
            }}
          />
        );
      })}
    </div>
  );
}
