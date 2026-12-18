"use client";

import Link from "next/link";
import { GiftPile } from "@/components/art";
import { useParams, useRouter } from "next/navigation";
import { useMutation, useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { useEffect, useRef, useState } from "react";
import { api } from "../../../../convex/_generated/api";
import type { Id } from "../../../../convex/_generated/dataModel";
import { SignedInOnly } from "@/components/Providers";
import { PhotoButton } from "@/components/PhotoButton";
import {
  ErrorText,
  Icon,
  Loading,
  Message,
  PersonTile,
  PrimaryButton,
  Screen,
  Secret,
  longDate,
  money,
  useRun,
} from "@/components/ui";

type GroupData = NonNullable<FunctionReturnType<typeof api.groups.get>>;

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
      <button
        type="button"
        aria-expanded={showPeople}
        aria-controls="people"
        onClick={() => setShowPeople((v) => !v)}
        className="mt-3 flex items-center gap-2 self-start rounded-full bg-denim-deep py-2 pr-4 pl-3 text-sm font-semibold transition-transform duration-150 active:scale-[0.96]"
      >
        <Icon.users size={16} />
        {showPeople
          ? "Ocultar integrantes"
          : `Ver integrantes (${group.members.length})`}
      </button>

      {showPeople && <People group={group} />}
      <NextStep group={group} />
      <SecretNote />
      <MySteps group={group} />
      {group.status === "drawn" && <Chats groupId={group._id} />}
      <div className="mt-6 flex flex-col gap-4 empty:hidden">
        {group.isOwner && pendingJoin > 0 && (
          <Share group={group} pending={pendingJoin} />
        )}
        {group.isOwner && group.status === "open" && (
          <OwnerPanel group={group} />
        )}
        {/* Only worth offering once someone has seen their result: right after a redo, nobody has. */}
        {group.isOwner &&
          group.status === "drawn" &&
          group.members.some((m) => m.revealed) && (
            <Redraw groupId={group._id} />
          )}
      </div>
      {group.isOwner && (
        <details className="mt-6 rounded-[22px] bg-denim-deep p-5">
          <summary className="cursor-pointer font-semibold">
            Editar grupo
          </summary>
          <Rules group={group} />
          <DeleteGroup groupId={group._id} />
        </details>
      )}
    </Screen>
  );
}

/** Entry to both anonymous chats, with unread badges. */
function Chats({ groupId }: { groupId: Id<"groups"> }) {
  const unread = useQuery(api.chat.unread, { groupId });
  if (!unread) return null;
  const rows = [
    {
      href: `/grupo/${groupId}/chat?con=amigo`,
      title: "Con tu amigo invisible",
      detail: unread.friendAvailable
        ? "A quien le regalás. No sabe que sos vos."
        : "Se abre cuando descubras a quién le regalás.",
      n: unread.friend,
      on: unread.friendAvailable,
    },
    {
      href: `/grupo/${groupId}/chat?con=regalo`,
      title: "Con quien te regala",
      detail: "No sabés quién es. Te puede preguntar talles o gustos.",
      n: unread.santa,
      on: true,
    },
  ];
  return (
    <section className="mt-8 flex flex-col gap-3" aria-labelledby="chats-title">
      <h2 id="chats-title" className="text-lg font-semibold">
        Mensajes anónimos
      </h2>
      <ul className="flex flex-col gap-2">
        {rows.map((r) => {
          const body = (
            <>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="font-semibold">{r.title}</span>
                <span className="text-sm text-on-denim">{r.detail}</span>
              </span>
              {r.n > 0 && (
                <span className="grid size-7 shrink-0 place-items-center rounded-full bg-pink text-sm font-bold text-pink-ink">
                  {r.n}
                  <span className="sr-only"> mensajes nuevos</span>
                </span>
              )}
            </>
          );
          return (
            <li key={r.href}>
              {r.on ? (
                <Link
                  href={r.href}
                  className="flex items-center gap-3 rounded-[22px] bg-denim-deep p-4"
                >
                  {body}
                </Link>
              ) : (
                <div className="flex items-center gap-3 rounded-[22px] bg-denim-deep p-4 opacity-60">
                  {body}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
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
      · {days === 0 ? "¡es hoy!" : days === 1 ? "falta 1 día" : `faltan ${days} días`}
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
      </section>
      {away && (
        <div className="fixed inset-x-0 bottom-0 z-20 mx-auto w-full max-w-[440px] bg-linear-to-t from-denim from-60% to-transparent px-4 pt-8 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <PrimaryButton href={s.href} shine>
            {s.cta}
          </PrimaryButton>
        </div>
      )}
      {/* Room so the sticky button never covers the end of the page. */}
      <div aria-hidden="true" className="order-last h-20" />
    </>
  );
}

function FriendName({ name }: { name: string }) {
  return (
    <div className="mt-2 flex flex-col items-center gap-1 text-center">
      <p className="text-sm font-semibold text-on-denim">Tu amigo invisible es</p>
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
      className="mt-4 rounded-2xl bg-pink-soft px-4 py-3 text-sm text-[#8A1F4D]"
    >
      <p className="font-semibold text-pretty">
        🤫 Es secreto: no cuentes a quién le regalás, no des pistas y no pidas ayuda para comprar el regalo.
      </p>
      <details className="group mt-1">
        <summary className="-my-1 cursor-pointer py-2 underline underline-offset-2">
          <span className="group-open:hidden">Ver reglas</span>
          <span className="hidden group-open:inline">Ocultar reglas</span>
        </summary>
        <ul className="mt-2 flex flex-col gap-1">
          <li>• Ni &quot;mi regalo es fácil&quot;, ni &quot;ya lo compré&quot;. Nada.</li>
          <li>• Nadie, ni quien organiza, ve el sorteo completo.</li>
          <li>• Si alguien cuenta, quien organiza rehace el sorteo para todos.</li>
        </ul>
      </details>
    </section>
  );
}

/** Progress at a glance: one quiet line per step; the current one is marked. */
function MySteps({ group }: { group: GroupData }) {
  const steps = stepsFor(group);
  const next = steps.find((s) => !s.done && s.href);
  return (
    <section className="mt-6 flex flex-col gap-2" aria-labelledby="steps-title">
      <h2 id="steps-title" className="text-lg font-semibold">
        Tus pasos
      </h2>
      <ol className="flex flex-col">
        {steps.map((s, i) => {
          const now = s === next;
          return (
            <li
              key={s.title}
              aria-current={now ? "step" : undefined}
              className={`flex min-h-10 items-center gap-2 px-1 text-sm ${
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
              {now && (
                <span className="rounded-full bg-pink px-2 py-0.5 text-[11px] text-pink-ink">
                  Ahora
                </span>
              )}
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
    </section>
  );
}

function People({ group }: { group: GroupData }) {
  const [editing, setEditing] = useState<string | null>(null);
  const drawn = group.status === "drawn";
  const editingMember = group.members.find((m) => m.id === editing);
  return (
    <section
      id="people"
      aria-label="Integrantes"
      className="mt-6 flex flex-col gap-4"
    >
      <ul className="grid grid-cols-2 gap-3">
        {group.members.map((m) => {
          const status = !m.claimed
            ? { icon: <Icon.clock size={14} />, text: "Todavía no entró" }
            : drawn
              ? m.revealed
                ? { icon: <Icon.check size={14} />, text: "Ya descubrió" }
                : { icon: <Icon.clock size={14} />, text: "Pendiente" }
              : m.ideaCount > 0
                ? { icon: <Icon.check size={14} />, text: "Ideas listas" }
                : { icon: <Icon.dots size={14} />, text: "Sin ideas" };
          return (
            <li
              key={m.id}
              className="relative rounded-[22px] bg-white p-[6px] text-ink"
            >
              <PersonTile name={m.name} id={m.id} imageUrl={m.imageUrl} />
              <div className="px-2 pt-2 pb-1">
                <p className="truncate font-semibold">
                  {m.name.split(" ")[0]}
                  {m.isMe ? " (vos)" : ""}
                </p>
                <p className="flex items-center gap-1 text-xs text-muted">
                  {status.icon} {status.text}
                </p>
              </div>
              {m.isMe && <PhotoButton hasOwnPhoto={m.hasOwnPhoto} />}
              {group.isOwner && (
                <button
                  type="button"
                  aria-label={`Editar a ${m.name}`}
                  aria-expanded={editing === m.id}
                  onClick={() => setEditing(editing === m.id ? null : m.id)}
                  className={`absolute top-2 left-2 grid size-8 place-items-center rounded-full shadow ${
                    editing === m.id
                      ? "bg-ink text-white"
                      : "bg-white/90 text-ink"
                  }`}
                >
                  <Icon.pencil size={14} />
                </button>
              )}
            </li>
          );
        })}
      </ul>
      {editingMember && (
        <EditMember
          key={editingMember.id}
          group={group}
          member={editingMember}
          onDone={() => setEditing(null)}
        />
      )}
      {group.isOwner && !drawn && <AddMember groupId={group._id} />}
    </section>
  );
}

type Member = GroupData["members"][number];

/** Organizer's editor for one person: rename, free their name, or remove them. */
function EditMember({
  group,
  member,
  onDone,
}: {
  group: GroupData;
  member: Member;
  onDone: () => void;
}) {
  const rename = useMutation(api.groups.renameMember);
  const release = useMutation(api.groups.releaseMember);
  const remove = useMutation(api.groups.removeMember);
  const { error, pending, run } = useRun();
  const [name, setName] = useState(member.name);
  const [confirm, setConfirm] = useState<"release" | "remove" | null>(null);
  const open = group.status === "open";
  const args = { groupId: group._id, memberId: member.id };
  const act = async (fn: () => Promise<unknown>) => {
    const ok = await run(async () => {
      await fn();
      return true;
    });
    if (ok) onDone();
  };
  const danger =
    "flex-1 rounded-full bg-pink-soft py-3 text-sm font-semibold text-[#B8336A] disabled:opacity-50";
  return (
    <div className="flex flex-col gap-3 rounded-[22px] bg-white p-4 text-ink">
      <form
        className="flex flex-col gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          act(() => rename({ ...args, name }));
        }}
      >
        <label className="text-sm font-semibold" htmlFor="member-name">
          Nombre
        </label>
        <div className="flex gap-2">
          <input
            id="member-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={40}
            required
            className="min-w-0 flex-1 rounded-full border border-muted/30 px-4 py-3 outline-none focus:ring-4 focus:ring-pink"
          />
          <button
            type="submit"
            disabled={pending || name.trim() === member.name}
            className="rounded-full bg-ink px-5 font-semibold text-white disabled:opacity-50"
          >
            Guardar
          </button>
        </div>
      </form>
      {open && !member.isOwner && (
        <div className="flex flex-col gap-2">
          {confirm ? (
            <>
              <p className="text-sm text-muted">
                {confirm === "release"
                  ? `Se borran las ideas y gustos que cargó quien entró como ${member.name}, y el nombre queda libre para elegir de nuevo.`
                  : `${member.name} sale del grupo, con sus ideas y exclusiones.`}
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setConfirm(null)}
                  className={danger}
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  disabled={pending}
                  onClick={() =>
                    act(() =>
                      confirm === "release" ? release(args) : remove(args),
                    )
                  }
                  className="flex-1 rounded-full bg-[#B8336A] py-3 text-sm font-semibold text-white disabled:opacity-50"
                >
                  {confirm === "release" ? "Sí, liberar" : "Sí, quitar"}
                </button>
              </div>
            </>
          ) : (
            <div className="flex gap-2">
              {member.claimed && (
                <button
                  type="button"
                  onClick={() => setConfirm("release")}
                  className={danger}
                >
                  Liberar nombre
                </button>
              )}
              <button
                type="button"
                onClick={() => setConfirm("remove")}
                className={danger}
              >
                Quitar del grupo
              </button>
            </div>
          )}
        </div>
      )}
      {!open && !member.isOwner && (
        <p className="text-xs text-muted">
          Después del sorteo solo se puede cambiar el nombre.
        </p>
      )}
      <ErrorText>{error}</ErrorText>
    </div>
  );
}

function AddMember({ groupId }: { groupId: Id<"groups"> }) {
  const add = useMutation(api.groups.addMember);
  const { error, pending, run } = useRun();
  const [name, setName] = useState("");
  return (
    <form
      className="flex flex-col gap-2"
      onSubmit={async (e) => {
        e.preventDefault();
        if (
          (await run(async () => (await add({ groupId, name }), true))) === true
        )
          setName("");
      }}
    >
      <div className="flex gap-2">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={40}
          placeholder="¿Falta alguien? Escribí su nombre"
          aria-label="Nombre de la persona a agregar"
          className="min-w-0 flex-1 rounded-full bg-white px-4 py-3 text-ink outline-none focus:ring-4 focus:ring-pink"
        />
        <button
          type="submit"
          disabled={!name.trim() || pending}
          aria-label="Agregar persona"
          className="grid size-12 shrink-0 place-items-center rounded-full bg-pink text-pink-ink disabled:opacity-50"
        >
          <Icon.plus size={18} />
        </button>
      </div>
      <ErrorText>{error}</ErrorText>
    </form>
  );
}

function Share({ group, pending }: { group: GroupData; pending: number }) {
  const [copied, setCopied] = useState(false);
  const link = () => `${window.location.origin}/g/${group.inviteCode}`;
  return (
    <div className="rounded-[22px] bg-denim-deep p-4">
      <p className="font-semibold">Invitá al resto</p>
      <p className="mt-1 text-sm text-on-denim">
        {pending === 1
          ? "Falta que entre 1 persona"
          : `Faltan entrar ${pending} personas`}
        . Mandá el link al grupo de WhatsApp: cada una elige su nombre.
      </p>
      <div className="mt-3 flex gap-2">
        <button
          type="button"
          onClick={() => {
            const text = [
              `🎁 *Amigo invisible · ${group.name}*`,
              "",
              `💸 Presupuesto: *${money(group.budget)}*`,
              `📅 Intercambio: *${longDate(group.exchangeDate)}*`,
              "",
              "*Cómo sumarte:*",
              "1️⃣ Abrí el link y entrá con Google",
              "2️⃣ Elegí tu nombre de la lista",
              "3️⃣ Cargá tus ideas de regalo y girá la ruleta",
              "",
              `👉 ${link()}`,
              "",
              "🤫 _Solo vos vas a saber a quién le regalás. No se lo cuentes a nadie._",
            ].join("\n");
            window.open(
              `https://wa.me/?text=${encodeURIComponent(text)}`,
              "_blank",
              "noopener",
            );
          }}
          className="flex flex-1 items-center justify-center gap-2 rounded-full bg-pink px-4 py-3 font-semibold text-pink-ink"
        >
          <Icon.share size={18} /> Compartir en WhatsApp
        </button>
        <button
          type="button"
          aria-label="Copiar link de invitación"
          onClick={async () => {
            await navigator.clipboard.writeText(link());
            setCopied(true);
          }}
          className="grid size-12 place-items-center rounded-full bg-white text-ink"
        >
          {copied ? <Icon.check size={18} /> : <Icon.copy size={18} />}
        </button>
      </div>
    </div>
  );
}

/** Organizer escape hatch when someone tells who they got. Two taps, in-page. */
function Redraw({ groupId }: { groupId: Id<"groups"> }) {
  const redo = useMutation(api.draw.redo);
  const { error, pending, run } = useRun();
  const [confirm, setConfirm] = useState(false);
  const [done, setDone] = useState(false);
  return (
    <div className="flex flex-col gap-3 rounded-[22px] bg-white p-5 text-ink">
      <h2 className="text-lg font-semibold">¿Alguien contó a quién le tocó?</h2>
      <p className="text-sm text-muted">
        Rehacé el sorteo: se arma uno nuevo, distinto del anterior siempre que
        se pueda, y todos tienen que volver a girar la ruleta. Avisá en el grupo
        de WhatsApp.
      </p>
      {done && (
        <p role="status" className="text-sm font-semibold">
          Listo, hay sorteo nuevo.
        </p>
      )}
      <ErrorText>{error}</ErrorText>
      {confirm ? (
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setConfirm(false)}
            className="flex-1 rounded-full bg-pink-soft py-3 font-semibold text-[#B8336A]"
          >
            Cancelar
          </button>
          <button
            type="button"
            disabled={pending}
            onClick={async () => {
              const ok = await run(async () => {
                await redo({ groupId });
                return true;
              });
              setConfirm(false);
              if (ok) setDone(true);
            }}
            className="flex-1 rounded-full bg-ink py-3 font-semibold text-white disabled:opacity-50"
          >
            Sí, rehacer para todos
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => {
            setDone(false);
            setConfirm(true);
          }}
          className="rounded-full bg-pink-soft py-3 font-semibold text-[#B8336A]"
        >
          Rehacer el sorteo
        </button>
      )}
    </div>
  );
}

function OwnerPanel({ group }: { group: GroupData }) {
  const exclusions = useQuery(api.exclusions.list, { groupId: group._id });
  const add = useMutation(api.exclusions.add);
  const removeEx = useMutation(api.exclusions.remove);
  const { error, pending, run } = useRun();
  const [a, setA] = useState("");
  const [b, setB] = useState("");
  const select =
    "min-w-0 flex-1 rounded-full border border-muted/30 bg-white px-4 py-3 text-ink outline-none focus:ring-4 focus:ring-pink";

  return (
    <div className="flex flex-col gap-4 rounded-[22px] bg-white p-5 text-ink">
      <div>
        <h2 className="text-lg font-semibold">Quiénes no se regalan entre sí</h2>
        <p className="text-sm text-muted">
          Por ejemplo, parejas o hermanos: no les va a tocar regalarse. Cargalo
          antes de que alguien gire la ruleta.
        </p>
      </div>
      <div className="flex gap-2">
        <select
          aria-label="Persona 1"
          className={select}
          value={a}
          onChange={(e) => setA(e.target.value)}
        >
          <option value="">Persona 1</option>
          {group.members.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name}
            </option>
          ))}
        </select>
        <select
          aria-label="Persona 2"
          className={select}
          value={b}
          onChange={(e) => setB(e.target.value)}
        >
          <option value="">Persona 2</option>
          {group.members.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name}
            </option>
          ))}
        </select>
      </div>
      <button
        type="button"
        disabled={!a || !b || pending}
        onClick={async () => {
          await run(() =>
            add({
              groupId: group._id,
              a: a as Id<"memberships">,
              b: b as Id<"memberships">,
            }),
          );
          setA("");
          setB("");
        }}
        className="rounded-full bg-pink-soft px-4 py-3 font-semibold text-[#B8336A] disabled:opacity-50"
      >
        Agregar pareja
      </button>
      {exclusions && exclusions.length > 0 && (
        <ul className="flex flex-col gap-2">
          {exclusions.map((e) => (
            <li
              key={e._id}
              className="flex items-center justify-between rounded-2xl bg-denim/10 px-4 py-2 text-sm"
            >
              <span>
                {e.a} <span className="text-muted">↔</span> {e.b}
              </span>
              <button
                type="button"
                aria-label={`Quitar la pareja ${e.a} y ${e.b}`}
                onClick={() => run(() => removeEx({ exclusionId: e._id }))}
                className="grid size-8 place-items-center rounded-full text-muted"
              >
                <Icon.x size={16} />
              </button>
            </li>
          ))}
        </ul>
      )}
      <ErrorText>{error}</ErrorText>
    </div>
  );
}

/** Always visible, right under the header. The secrecy rule is the one that matters most. */
function Rules({ group }: { group: GroupData }) {
  const update = useMutation(api.groups.update);
  const { error, pending, run } = useRun();
  const [name, setName] = useState(group.name);
  const [budget, setBudget] = useState(String(group.budget));
  const [date, setDate] = useState(group.exchangeDate);
  const [saved, setSaved] = useState(false);
  const drawn = group.status !== "open";
  const field =
    "w-full rounded-2xl bg-white px-4 py-3 text-ink outline-none focus:ring-4 focus:ring-pink";

  return (
    <section className="mt-4 flex flex-col gap-4">
      <form
        className="flex flex-col gap-3"
        onSubmit={async (e) => {
          e.preventDefault();
          setSaved(false);
          const ok = await run(async () => {
            await update({
              groupId: group._id,
              name,
              budget: Number(budget),
              exchangeDate: date,
            });
            return true;
          });
          if (ok) setSaved(true);
        }}
      >
        <label className="flex flex-col gap-1 text-sm">
          Nombre
          <input
            className={field}
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={60}
            required
          />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          Presupuesto (ARS)
          <input
            className={field}
            inputMode="numeric"
            value={budget}
            onChange={(e) => setBudget(e.target.value.replace(/\D/g, ""))}
            disabled={drawn}
            required
          />
          {drawn && (
            <span className="text-xs text-on-denim">
              Ya se sorteó: el presupuesto queda fijo.
            </span>
          )}
        </label>
        <label className="flex flex-col gap-1 text-sm">
          Fecha
          <input
            className={field}
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            required
          />
        </label>
        <ErrorText>{error}</ErrorText>
        {saved && (
          <p role="status" className="text-sm">
            Guardado.
          </p>
        )}
        <button
          type="submit"
          disabled={pending}
          className="rounded-full bg-white px-4 py-3 font-semibold text-ink disabled:opacity-60"
        >
          Guardar cambios
        </button>
      </form>
    </section>
  );
}

/** Two taps: deletes the group and everything in it for everyone. */
function DeleteGroup({ groupId }: { groupId: Id<"groups"> }) {
  const remove = useMutation(api.groups.remove);
  const router = useRouter();
  const { error, pending, run } = useRun();
  const [confirm, setConfirm] = useState(false);
  return (
    <section className="mt-6 flex flex-col gap-2 border-t border-on-denim/20 pt-5">
      <h3 className="font-semibold">Borrar grupo</h3>
      <p className="text-sm text-pretty text-on-denim">
        Se borra para todos: integrantes, ideas, sorteo y mensajes. No se puede
        deshacer.
      </p>
      {confirm ? (
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setConfirm(false)}
            className="flex-1 rounded-full bg-white/10 py-3 text-sm font-semibold"
          >
            Cancelar
          </button>
          <button
            type="button"
            disabled={pending}
            onClick={async () => {
              const ok = await run(async () => {
                await remove({ groupId });
                return true;
              });
              if (ok) router.replace("/");
            }}
            className="flex-1 rounded-full bg-[#B8336A] py-3 text-sm font-semibold text-white disabled:opacity-60"
          >
            Sí, borrar todo
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setConfirm(true)}
          className="rounded-full border border-pink py-3 text-sm font-semibold text-pink"
        >
          Borrar grupo
        </button>
      )}
      <ErrorText>{error}</ErrorText>
    </section>
  );
}
