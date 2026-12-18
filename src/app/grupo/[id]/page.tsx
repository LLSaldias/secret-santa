"use client";

import Link from "next/link";
import { GiftPile } from "@/components/art";
import { useParams } from "next/navigation";
import { useQuery } from "convex/react";
import { useEffect, useRef, useState } from "react";
import { api } from "../../../../convex/_generated/api";
import type { Id } from "../../../../convex/_generated/dataModel";
import { SignedInOnly } from "@/components/Providers";
import { People, shareInvite, type GroupData } from "./members";
import {
  Icon,
  Loading,
  Message,
  PrimaryButton,
  Screen,
  Secret,
  longDate,
  money,
} from "@/components/ui";

export default function GroupPage() {
  return (
    <SignedInOnly>
      <Group />
    </SignedInOnly>
  );
}

function Group() {
  const groupId = useParams<{ id: string }>().id as Id<"groups">;
  const group = useQuery(api.groups.get, { groupId });
  const [showPeople, setShowPeople] = useState(false);

  if (group === undefined) return <Loading />;
  if (group === null) {
    return (
      <Message
        title="No encontramos este grupo"
        body="Puede que lo hayan borrado o que no seas parte. Pedile el link a quien organiza."
      />
    );
  }

  const pendingJoin = group.members.filter((m) => !m.claimed).length;
  return (
    <Screen>
      <Link href="/" className="self-start text-sm font-semibold text-on-denim">
        ← Mis grupos
      </Link>
      {/* Compact header: the next step has to fit above the fold on a phone. */}
      <header className="mt-3 flex items-center gap-3">
        <GiftPile className="w-20 shrink-0" />
        <div className="min-w-0">
          <h1 className="text-[28px] leading-[1.1] font-light text-balance">
            {group.name}
          </h1>
          <p className="mt-1 text-sm text-on-denim">
            Hasta {money(group.budget)} · {longDate(group.exchangeDate)}
            <DaysLeft date={group.exchangeDate} />
          </p>
        </div>
      </header>
      <div className="mt-3 flex flex-wrap gap-1.5">
        <button
          type="button"
          aria-expanded={showPeople}
          aria-controls="people"
          onClick={() => setShowPeople((v) => !v)}
          className="flex min-h-10 items-center gap-1.5 rounded-full bg-denim-deep px-3 text-sm font-semibold transition-transform duration-150 active:scale-[0.96]"
        >
          <Icon.users size={16} />
          Integrantes ({group.members.length})
        </button>
        {group.isOwner && (
          <Link
            href={`/grupo/${group._id}/editar`}
            className="flex min-h-10 items-center gap-1.5 rounded-full bg-denim-deep px-3 text-sm font-semibold transition-transform duration-150 active:scale-[0.96]"
          >
            <Icon.pencil size={16} />
            Editar
          </Link>
        )}
        {group.isOwner && pendingJoin > 0 && (
          <button
            type="button"
            onClick={() => shareInvite(group)}
            className="flex min-h-10 items-center gap-1.5 rounded-full bg-pink text-pink-ink px-3 text-sm font-semibold transition-transform duration-150 active:scale-[0.96]"
          >
            <Icon.share size={16} />
            Invitar
            <span className="tabular-nums">({pendingJoin})</span>
            <span className="sr-only">
              {pendingJoin === 1 ? "falta 1 persona" : `faltan ${pendingJoin} personas`}
            </span>
          </button>
        )}
      </div>

      {showPeople && <People group={group} />}
      {group.status === "drawn" && <NewMessages groupId={group._id} />}
      <NextStep group={group} />
      {group.status === "drawn" && <Chats groupId={group._id} />}
      <SecretNote />
    </Screen>
  );
}

/** Hard-to-miss notice when someone wrote in one of my anonymous chats. */
function NewMessages({ groupId }: { groupId: Id<"groups"> }) {
  const unread = useQuery(api.chat.unread, { groupId });
  if (!unread) return null;
  const notes = [
    { n: unread.santa, con: "regalo", who: "Tu amigo invisible te escribió" },
    { n: unread.friend, con: "amigo", who: "Te escribió la persona a la que le regalás" },
  ].filter((x) => x.n > 0);
  if (notes.length === 0) return null;
  return (
    <div role="status" className="mt-3 flex flex-col gap-2">
      {notes.map((x) => (
        <Link
          key={x.con}
          href={`/grupo/${groupId}/chat?con=${x.con}`}
          className="flex min-h-14 items-center gap-3 rounded-[20px] bg-pink px-4 py-2 text-pink-ink transition-transform duration-150 active:scale-[0.97]"
        >
          <span className="relative grid size-9 shrink-0 place-items-center rounded-full bg-white/40">
            <Icon.chat size={18} />
            <span className="absolute -top-0.5 -right-0.5 size-3 rounded-full bg-coral ring-2 ring-pink motion-safe:animate-pulse" />
          </span>
          <span className="min-w-0 flex-1 leading-tight">
            <span className="block text-sm font-bold text-pretty">{x.who}</span>
            <span className="block text-xs tabular-nums">
              {x.n === 1 ? "1 mensaje nuevo" : `${x.n} mensajes nuevos`} · Leer
            </span>
          </span>
          <span aria-hidden className="text-lg font-bold">→</span>
        </Link>
      ))}
    </div>
  );
}

/** Entry to both anonymous chats, with unread badges. */
function Chats({ groupId }: { groupId: Id<"groups"> }) {
  const unread = useQuery(api.chat.unread, { groupId });
  if (!unread) return null;
  const rows = [
    {
      href: `/grupo/${groupId}/chat?con=amigo`,
      title: "Chat con tu amigo",
      detail: unread.friendAvailable
        ? "A quien le regalás. No sabe que sos vos."
        : "Se abre cuando descubras a quién le regalás.",
      n: unread.friend,
      on: unread.friendAvailable,
    },
    {
      href: `/grupo/${groupId}/chat?con=regalo`,
      title: "Chat con quien te regala",
      detail: "No sabés quién es. Te puede preguntar talles o gustos.",
      n: unread.santa,
      on: true,
    },
  ];
  return (
    <nav aria-label="Mensajes anónimos" className="mt-3 grid grid-cols-2 gap-2">
      {rows.map((r) => {
        const body = (
          <>
            <Icon.chat size={18} />
            <span className="min-w-0 flex-1 text-left leading-tight">
              {r.title}
            </span>
            {r.n > 0 && (
              <span className="grid size-6 shrink-0 place-items-center rounded-full bg-pink text-xs font-bold text-pink-ink tabular-nums">
                {r.n}
                <span className="sr-only"> mensajes nuevos</span>
              </span>
            )}
          </>
        );
        const cls =
          "flex min-h-14 items-center gap-2 rounded-[20px] bg-denim-deep px-3 py-2 text-sm font-semibold";
        return r.on ? (
          <Link
            key={r.href}
            href={r.href}
            className={`${cls} transition-transform duration-150 active:scale-[0.97]`}
          >
            {body}
          </Link>
        ) : (
          <div key={r.href} className={`${cls} opacity-50`} title={r.detail}>
            {body}
            <span className="sr-only">{r.detail}</span>
          </div>
        );
      })}
    </nav>
  );
}

type Step = {
  title: string;
  detail: string;
  done: boolean;
  href?: string;
  cta?: string;
  action?: string;
};

function stepsFor(group: GroupData): Step[] {
  const id = group._id;
  const p = group.progress;
  const base: Step[] = [
    { title: "Sumarte al grupo", detail: "Ya estás adentro.", done: true },
    {
      title: "Contar qué te gusta",
      detail: "Las categorías que te gustan.",
      done: p.preferences,
      href: `/grupo/${id}/ideas?paso=1`,
      cta: "Contar qué me gusta",
    },
    {
      title: "Cargar tus ideas de regalo",
      detail: p.ideas
        ? `Cargaste ${p.ideas} de 5.`
        : p.surprise
          ? "Pediste que te sorprendan."
          : "Hasta 5, o pedí que te sorprendan.",
      done: p.ideas > 0 || p.surprise,
      href: `/grupo/${id}/ideas?paso=2`,
      cta: "Cargar mis ideas",
    },
  ];
  return [
    ...base,
    {
      title: "Descubrir a quién le regalás",
      detail: "Girá la ruleta. Solo vos lo vas a ver.",
      done: p.revealed,
      // Once revealed, the next step's button already takes you to them.
      href: p.revealed ? undefined : `/grupo/${id}/sorteo`,
      cta: "Descubrir a quién le regalo",
    },
    {
      title: "Ver sus ideas y comprar el regalo",
      detail: p.purchased
        ? "Ya marcaste el regalo como comprado."
        : "Elegí una idea y marcá cuando lo compres.",
      done: p.purchased,
      href: p.revealed ? `/grupo/${id}/amigo` : undefined,
      cta: "Ver ideas de mi amigo invisible",
      action: "Ver ideas",
    },
  ];
}

function DaysLeft({ date }: { date: string }) {
  const [now] = useState(() => Date.now());
  const days = Math.ceil(
    (new Date(`${date}T00:00:00`).getTime() - now) / 86_400_000,
  );
  if (days < 0) return null;
  return (
    <span className="font-semibold text-white">
      {" "}
      ·{" "}
      {days === 0
        ? "¡es hoy!"
        : days === 1
          ? "falta 1 día"
          : `faltan ${days} días`}
    </span>
  );
}

/**
 * The screen's single call to action, right under the header. Once it scrolls
 * out of view, the same button sticks to the bottom so it's never lost.
 */
function NextStep({ group }: { group: GroupData }) {
  const steps = stepsFor(group);
  const i = steps.findIndex((s) => !s.done && s.href);
  const ref = useRef<HTMLElement>(null);
  const [away, setAway] = useState(false);
  // Only your own assignment, and only once you've spun.
  const mine = useQuery(
    api.draw.myAssignment,
    group.progress.revealed ? { groupId: group._id } : "skip",
  );
  const friend = mine?.revealedAt ? mine.receiver.name : null;
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) =>
      setAway(!e.isIntersecting && e.boundingClientRect.top < 0),
    );
    io.observe(el);
    return () => io.disconnect();
  }, [i]);

  if (i === -1) {
    return (
      <section className="mt-5 rounded-[26px] bg-denim-deep p-5" role="status">
        <p className="text-xs font-semibold tracking-wide text-pink uppercase">
          Todo listo
        </p>
        <p className="mt-1 text-lg font-semibold text-balance">
          Ya hiciste todo. Nos vemos el {longDate(group.exchangeDate)} con el
          regalo.
        </p>
        {friend && <FriendName name={friend} />}
        <MySteps group={group} />
      </section>
    );
  }
  const s = steps[i];
  return (
    <>
      <section
        ref={ref}
        aria-labelledby="next-title"
        className="cta-glow mt-5 rounded-[26px] bg-denim-deep p-4 ring-2 ring-pink/70"
      >
        {friend ? (
          <div className="mb-4 flex flex-col items-center text-center">
            <h2 id="next-title" className="sr-only">
              {s.title}
            </h2>
            <FriendName name={friend} />
          </div>
        ) : (
          <>
            <p className="px-1 text-xs font-semibold tracking-wide text-pink uppercase">
              Ahora te toca
            </p>
            <h2 id="next-title" className="mt-1 px-1 text-xl font-semibold">
              {s.title}
            </h2>
            <p className="mt-0.5 mb-4 px-1 text-sm text-pretty text-on-denim">
              {s.detail}
            </p>
          </>
        )}
        <PrimaryButton href={s.href} shine>
          {s.cta}
        </PrimaryButton>
        <MySteps group={group} />
      </section>
      {away && (
        <div className="fixed inset-x-0 bottom-0 z-20 mx-auto w-full max-w-[440px] bg-linear-to-t from-denim from-60% to-transparent px-4 pt-8 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <PrimaryButton href={s.href} shine>
            {s.cta}
          </PrimaryButton>
        </div>
      )}
      {/* Room so the sticky button never covers the end of the page. */}
      {away && <div aria-hidden="true" className="order-last h-20" />}
    </>
  );
}

function FriendName({ name }: { name: string }) {
  return (
    <div className="mt-2 flex flex-col items-center gap-1 text-center">
      <p className="text-sm font-semibold text-on-denim">
        Tu amigo invisible es
      </p>
      <Secret dark className="text-[32px] leading-[1.1] font-light">
        {name}
      </Secret>
    </div>
  );
}

/** The one rule everyone must see, in a line; the rest on demand. */
function SecretNote() {
  return (
    <section
      aria-label="Reglas del grupo"
      className="mt-3 rounded-2xl bg-pink-soft px-4 py-2 text-sm text-[#8A1F4D]"
    >
      <details className="group">
        <summary className="flex min-h-10 cursor-pointer list-none items-center gap-2 [&::-webkit-details-marker]:hidden">
          <span className="flex-1 font-semibold">
            🤫 Es secreto: no lo cuentes a nadie
          </span>
          <span className="underline underline-offset-2">
            <span className="group-open:hidden">Reglas</span>
            <span className="hidden group-open:inline">Ocultar</span>
          </span>
        </summary>
        <ul className="flex flex-col gap-1 pb-2">
          <li>• No cuentes a quién le regalás ni des pistas.</li>
          <li>• No pidas ayuda para comprar el regalo.</li>
          <li>
            • Ni &quot;mi regalo es fácil&quot;, ni &quot;ya lo compré&quot;.
            Nada.
          </li>
          <li>• Nadie, ni quien organiza, ve el sorteo completo.</li>
          <li>
            • Si alguien cuenta, quien organiza rehace el sorteo para todos.
          </li>
        </ul>
      </details>
    </section>
  );
}

/** Progress at a glance: dots and "Paso N de 5"; the full list on demand. */
function MySteps({ group }: { group: GroupData }) {
  const steps = stepsFor(group);
  const next = steps.find((s) => !s.done && s.href);
  const done = steps.filter((s) => s.done).length;
  return (
    <details open className="group mt-2 border-t border-on-denim/15 pt-1">
      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-3 px-1 text-sm [&::-webkit-details-marker]:hidden">
        <span className="flex gap-1" aria-hidden="true">
          {steps.map((s) => (
            <span
              key={s.title}
              className={`h-1.5 w-5 rounded-full ${
                s.done ? "bg-pink" : s === next ? "bg-white" : "bg-on-denim/25"
              }`}
            />
          ))}
        </span>
        <span className="flex-1 text-on-denim tabular-nums">
          {done === steps.length
            ? "Todos los pasos listos"
            : `${done} de ${steps.length} pasos`}
        </span>
        <span className="font-semibold text-pink underline underline-offset-4">
          <span className="group-open:hidden">Ver pasos</span>
          <span className="hidden group-open:inline">Ocultar</span>
        </span>
      </summary>
      <ol className="flex flex-col pb-1">
        {steps.map((s, i) => {
          const now = s === next;
          return (
            <li
              key={s.title}
              aria-current={now ? "step" : undefined}
              className={`flex min-h-9 items-center gap-2 px-1 text-sm ${
                now
                  ? "font-semibold text-white"
                  : s.done
                    ? "text-on-denim"
                    : "text-on-denim/60"
              }`}
            >
              <span
                className={`grid size-5 shrink-0 place-items-center rounded-full text-[11px] font-bold ${
                  s.done
                    ? "bg-pink text-pink-ink"
                    : now
                      ? "border-2 border-pink text-white"
                      : "border border-on-denim/40"
                }`}
                aria-hidden="true"
              >
                {s.done ? <Icon.check size={12} /> : i + 1}
              </span>
              <span className="min-w-0 flex-1 truncate">{s.title}</span>
              <span className="sr-only">
                {s.done ? "(hecho)" : "(pendiente)"}
              </span>
              {s.done && s.href && (
                <Link
                  href={s.href}
                  className="-my-2 px-2 py-2.5 font-semibold text-pink"
                >
                  {s.action ?? "Editar"}
                  <span className="sr-only"> {s.title.toLowerCase()}</span>
                </Link>
              )}
            </li>
          );
        })}
      </ol>
    </details>
  );
}
