"use client";

import { useMutation } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { useState } from "react";
import { api } from "../../../../convex/_generated/api";
import type { Id } from "../../../../convex/_generated/dataModel";
import { PhotoButton } from "@/components/PhotoButton";
import {
  ErrorText,
  Icon,
  PersonTile,
  longDate,
  money,
  useRun,
} from "@/components/ui";

export type GroupData = NonNullable<FunctionReturnType<typeof api.groups.get>>;

export function People({
  group,
  editable = false,
}: {
  group: GroupData;
  /** The organizer's edit screen: pencils, the editor and "add someone". */
  editable?: boolean;
}) {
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
              {editable && (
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
      {editable && !drawn && <AddMember groupId={group._id} />}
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
  const move = useMutation(api.groups.moveMember);
  const freeSeats = group.members.filter((m) => !m.claimed);
  const [toSeat, setToSeat] = useState("");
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
        {member.claimed ? (
          <p className="-mt-1 flex items-start gap-2 text-sm text-muted">
            <span className="block size-6 shrink-0 overflow-hidden rounded-full">
              <PersonTile
                name={member.accountName ?? member.name}
                id={member.id}
                imageUrl={member.imageUrl}
              />
            </span>
            <span className="min-w-0 text-pretty">
              Entró con la cuenta de Google de{" "}
              <strong className="font-semibold text-ink">
                {member.accountName ?? "alguien sin nombre"}
              </strong>
            </span>
          </p>
        ) : (
          <p className="-mt-1 text-sm text-muted">Todavía no entró nadie con este nombre.</p>
        )}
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
      {member.claimed &&
        !member.isOwner &&
        (open || !member.revealed) &&
        freeSeats.length > 0 &&
        !confirm && (
          <form
            className="flex flex-col gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (toSeat)
                act(() =>
                  move({ ...args, toSeatId: toSeat as Id<"memberships"> }),
                );
            }}
          >
            <label className="text-sm font-semibold" htmlFor="move-to">
              ¿Entró con el nombre equivocado?
            </label>
            <p className="-mt-1 text-xs text-muted text-pretty">
              Pasá su cuenta al nombre correcto. Se lleva sus gustos e ideas.
            </p>
            <div className="flex gap-2">
              <select
                id="move-to"
                value={toSeat}
                onChange={(e) => setToSeat(e.target.value)}
                className="min-h-11 min-w-0 flex-1 rounded-full border border-muted/30 bg-white px-4 outline-none focus:ring-4 focus:ring-pink"
              >
                <option value="">Elegí el nombre</option>
                {freeSeats.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
              <button
                type="submit"
                disabled={!toSeat || pending}
                className="rounded-full bg-ink px-5 font-semibold text-white disabled:opacity-50"
              >
                Pasar
              </button>
            </div>
          </form>
        )}
      {!member.isOwner && (open || (member.claimed && !member.revealed)) && (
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
              {open && (
                <button
                  type="button"
                  onClick={() => setConfirm("remove")}
                  className={danger}
                >
                  Quitar del grupo
                </button>
              )}
            </div>
          )}
        </div>
      )}
      {!open && !member.isOwner && (
        <p className="text-xs text-muted">
          Después del sorteo no se puede quitar a nadie. Corregir quién es quién
          se puede mientras esa persona no haya girado la ruleta.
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

export const inviteLink = (group: GroupData) =>
  `${window.location.origin}/g/${group.inviteCode}`;

/** Opens WhatsApp with the formatted invite for the group chat. */
export function shareInvite(group: GroupData) {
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
    `👉 ${inviteLink(group)}`,
    "",
    "🤫 _Solo vos vas a saber a quién le regalás. No se lo cuentes a nadie._",
  ].join("\n");
  window.open(
    `https://wa.me/?text=${encodeURIComponent(text)}`,
    "_blank",
    "noopener",
  );
}

export function Share({ group, pending }: { group: GroupData; pending: number }) {
  const [copied, setCopied] = useState(false);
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
            shareInvite(group);
          }}
          className="flex flex-1 items-center justify-center gap-2 rounded-full bg-pink px-4 py-3 font-semibold text-pink-ink"
        >
          <Icon.share size={18} /> Compartir en WhatsApp
        </button>
        <button
          type="button"
          aria-label="Copiar link de invitación"
          onClick={async () => {
            await navigator.clipboard.writeText(inviteLink(group));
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
