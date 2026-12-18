"use client";

import Link from "next/link";
import { CountTile, Countdown, GiftPile } from "@/components/art";
import { useParams } from "next/navigation";
import { useMutation, useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { useState } from "react";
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
        title="No sos parte de este grupo"
        body="Pedile el link de invitación a quien organiza."
      />
    );
  }

  const pendingJoin = group.members.filter((m) => !m.claimed).length;
  return (
    <Screen>
      <Link href="/" className="self-start text-sm font-semibold text-on-denim">
        ← Mis grupos
      </Link>
      <header className="mt-2 flex flex-col items-center gap-3 text-center">
        <GiftPile className="w-44" />
        <h1 className="text-[34px] leading-[1.1] font-light text-balance">
          {group.name}
        </h1>
        <button
          type="button"
          aria-expanded={showPeople}
          aria-controls="people"
          onClick={() => setShowPeople((v) => !v)}
          className="flex items-center gap-2 rounded-full bg-denim-deep py-2 pr-4 pl-3 text-sm font-semibold transition-transform duration-150 active:scale-[0.96]"
        >
          <Icon.users size={16} />
          {showPeople
            ? "Ocultar integrantes"
            : `Ver integrantes (${group.members.length})`}
        </button>
        <p className="text-on-denim">
          Intercambio el {longDate(group.exchangeDate)}
        </p>
        <Countdown date={group.exchangeDate}>
          <CountTile value={money(group.budget)} label="tope por regalo" />
        </Countdown>
      </header>

      {showPeople && <People group={group} />}
      <RulesCard />
      <MySteps group={group} />
      {group.status === "drawn" && <Chats groupId={group._id} />}
      <div className="mt-6 flex flex-col gap-4 empty:hidden">
        {group.isOwner && pendingJoin > 0 && (
          <Share group={group} pending={pendingJoin} />
        )}
        {group.isOwner && group.status === "open" && (
          <OwnerPanel group={group} />
        )}
        {/* Only worth offering once someone else has seen their result: right after a redo, nobody has. */}
        {group.isOwner &&
          group.status === "drawn" &&
          group.members.some((m) => m.revealed && !m.isMe) && (
            <Redraw groupId={group._id} />
          )}
      </div>
      {group.isOwner && group.status === "open" && (
        <details className="mt-6 rounded-[22px] bg-denim-deep p-5">
          <summary className="cursor-pointer font-semibold">
            Editar grupo
          </summary>
          <Rules group={group} />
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
      detail: "Categorías, talles y lo que no querés.",
      done: p.preferences,
      href: `/grupo/${id}/ideas?paso=1`,
      cta: "Contar qué me gusta",
    },
    {
      title: "Cargar tus ideas de regalo",
      detail: p.ideas
        ? `Cargaste ${p.ideas} de 5.`
        : `Hasta 5, de ${money(group.budget)} o menos.`,
      done: p.ideas > 0,
      href: `/grupo/${id}/ideas?paso=3`,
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

/**
 * Done and upcoming steps are one quiet line each; only the next step is big,
 * as the screen's single call to action.
 */
function MySteps({ group }: { group: GroupData }) {
  const steps = stepsFor(group);
  const next = steps.find((s) => !s.done && s.href);
  return (
    <section className="mt-8 flex flex-col gap-3" aria-labelledby="steps-title">
      <h2 id="steps-title" className="text-lg font-semibold">
        Tus pasos
      </h2>
      <ol className="flex flex-col">
        {steps.map((s, i) => {
          if (s === next) {
            return (
              <li key={s.title} className="my-2 flex flex-col gap-2">
                <p className="px-1 text-sm text-pretty text-on-denim">
                  <span className="font-semibold text-white">
                    {i + 1}. {s.title}.
                  </span>{" "}
                  {s.detail}
                </p>
                <PrimaryButton href={s.href}>{s.cta}</PrimaryButton>
              </li>
            );
          }
          return (
            <li
              key={s.title}
              className={`flex min-h-10 items-center gap-2 px-1 text-sm ${s.done ? "text-on-denim" : "text-on-denim/60"}`}
            >
              <span
                className={`grid size-5 shrink-0 place-items-center rounded-full text-[11px] font-bold ${
                  s.done ? "bg-pink text-pink-ink" : "border border-on-denim/40"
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
    </section>
  );
}

function People({ group }: { group: GroupData }) {
  const remove = useMutation(api.groups.removeMember);
  const { error, run } = useRun();
  const [removing, setRemoving] = useState<string | null>(null);
  const drawn = group.status === "drawn";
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
              {group.isOwner && !drawn && !m.isOwner && (
                <button
                  type="button"
                  aria-label={`Quitar a ${m.name} del grupo`}
                  onClick={() => {
                    // Two taps: the first asks, the second removes.
                    if (removing !== m.id) return setRemoving(m.id);
                    setRemoving(null);
                    run(() => remove({ groupId: group._id, memberId: m.id }));
                  }}
                  className={`absolute top-2 right-2 flex h-8 items-center justify-center rounded-full text-ink ${
                    removing === m.id
                      ? "bg-[#B8336A] px-3 text-xs font-semibold text-white"
                      : "w-8 bg-white/90"
                  }`}
                >
                  {removing === m.id ? "¿Quitar?" : <Icon.x size={16} />}
                </button>
              )}
            </li>
          );
        })}
      </ul>
      <ErrorText>{error}</ErrorText>
      {group.isOwner && !drawn && <AddMember groupId={group._id} />}
    </section>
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
            const text = `🎁 ¡Amigo invisible ${group.name}! Presupuesto ${money(group.budget)}. Entrá y elegí tu nombre: ${link()}`;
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
        <h2 className="text-lg font-semibold">Panel de organizador</h2>
        <p className="text-sm text-muted">
          Parejas que no se regalan entre sí (en ninguna dirección). Cargalas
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
function RulesCard() {
  return (
    <section
      aria-labelledby="rules-title"
      className="mt-6 flex flex-col gap-3 rounded-[22px] bg-white p-5 text-ink"
    >
      <h2 id="rules-title" className="text-lg font-semibold">
        Reglas del grupo
      </h2>
      <p className="rounded-2xl bg-pink-soft p-3 text-sm font-semibold text-[#8A1F4D]">
        Es secreto: no le cuentes a nadie a quién le regalás. Ni pistas, ni
        &quot;mi regalo es fácil&quot;, ni &quot;ya lo compré&quot;. Nada.
      </p>
      <ul className="flex flex-col gap-1.5 text-sm text-muted">
        <li>• Nadie, ni quien organiza, ve el sorteo completo.</li>
        <li>
          • Si alguien cuenta, quien organiza rehace el sorteo para todos.
        </li>
      </ul>
    </section>
  );
}

function Rules({ group }: { group: GroupData }) {
  const update = useMutation(api.groups.update);
  const { error, pending, run } = useRun();
  const [name, setName] = useState(group.name);
  const [budget, setBudget] = useState(String(group.budget));
  const [date, setDate] = useState(group.exchangeDate);
  const [saved, setSaved] = useState(false);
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
            required
          />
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
