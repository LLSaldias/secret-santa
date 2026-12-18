"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useMutation, useQuery } from "convex/react";
import { useState } from "react";
import { api } from "../../../../../convex/_generated/api";
import type { Id } from "../../../../../convex/_generated/dataModel";
import { SignedInOnly } from "@/components/Providers";
import {
  ErrorText,
  Icon,
  Loading,
  Message,
  Screen,
  useRun,
} from "@/components/ui";
import { People, Share, type GroupData } from "../members";

export default function EditGroupPage() {
  return (
    <SignedInOnly>
      <EditGroup />
    </SignedInOnly>
  );
}

/** Everything only the organizer does, away from everyone's group screen. */
function EditGroup() {
  const groupId = useParams<{ id: string }>().id as Id<"groups">;
  const group = useQuery(api.groups.get, { groupId });
  if (group === undefined) return <Loading />;
  if (group === null || !group.isOwner) {
    return (
      <Message
        title="Solo quien organiza puede editar el grupo"
        body="Si algo está mal, avisale a quien organiza."
      />
    );
  }
  return (
    <Screen>
      <Link
        href={`/grupo/${groupId}`}
        className="self-start text-sm font-semibold text-on-denim"
      >
        ← Volver al grupo
      </Link>
      <h1 className="mt-3 text-[28px] leading-[1.1] font-light text-balance">
        Editar grupo
      </h1>

      {group.members.some((m) => !m.claimed) && (
        <div className="mt-6">
          <Share
            group={group}
            pending={group.members.filter((m) => !m.claimed).length}
          />
        </div>
      )}

      <h2 className="mt-6 text-lg font-semibold">Integrantes</h2>
      <p className="text-sm text-pretty text-on-denim">
        Tocá el lápiz para cambiar un nombre o corregir quién entró con cuál.
      </p>
      <People group={group} editable />

      <div className="mt-6 flex flex-col gap-4">
        <OwnerPanel group={group} />
        {group.status === "drawn" && group.members.some((m) => m.revealed) && (
          <Redraw groupId={group._id} />
        )}
      </div>

      <section className="mt-6 rounded-[22px] bg-denim-deep p-5">
        <h2 className="text-lg font-semibold">Datos del grupo</h2>
        <Rules group={group} />
        <DeleteGroup groupId={group._id} />
      </section>
    </Screen>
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
  const drawn = group.status === "drawn";
  const select =
    "min-w-0 flex-1 rounded-full border border-muted/30 bg-white px-4 py-3 text-ink outline-none focus:ring-4 focus:ring-pink";

  return (
    <div className="flex flex-col gap-4 rounded-[22px] bg-white p-5 text-ink">
      <div>
        <h2 className="text-lg font-semibold">
          Quiénes no se regalan entre sí
        </h2>
        <p className="text-sm text-pretty text-muted">
          Por ejemplo, parejas o hermanos: no les va a tocar regalarse.
        </p>
        {drawn && (
          <p className="mt-2 rounded-2xl bg-pink-soft px-3 py-2 text-sm font-semibold text-pretty text-[#8A1F4D]">
            Ya se sorteó: agregar o sacar una pareja rehace el sorteo y todos
            vuelven a girar la ruleta. Avisá en el grupo de WhatsApp.
          </p>
        )}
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
          if (drawn && !window.confirm("Esto rehace el sorteo para todos. ¿Seguimos?")) return;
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
        {drawn ? "Agregar y rehacer el sorteo" : "Agregar pareja"}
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
                onClick={() => {
                  if (drawn && !window.confirm("Esto rehace el sorteo para todos. ¿Seguimos?")) return;
                  run(() => removeEx({ exclusionId: e._id }));
                }}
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
    "w-full min-w-0 rounded-2xl bg-white px-4 py-3 text-base text-ink outline-none focus:ring-4 focus:ring-pink disabled:bg-white/40 disabled:text-ink/60";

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
