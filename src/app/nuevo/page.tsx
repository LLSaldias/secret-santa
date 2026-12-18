"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation } from "convex/react";
import { useUser } from "@clerk/nextjs";
import { useState } from "react";
import { api } from "../../../convex/_generated/api";
import { SignedInOnly } from "@/components/Providers";
import { ErrorText, Icon, PrimaryButton, Screen, Title, useRun } from "@/components/ui";

export default function NewGroupPage() {
  return (
    <SignedInOnly>
      <NewGroup />
    </SignedInOnly>
  );
}

const field =
  "w-full rounded-2xl bg-white px-4 py-3 text-ink placeholder:text-muted outline-none focus:ring-4 focus:ring-pink";

function NewGroup() {
  const router = useRouter();
  const create = useMutation(api.groups.create);
  const { error, pending, run } = useRun();
  const [name, setName] = useState("");
  const [budget, setBudget] = useState("");
  const [date, setDate] = useState("");
  const { user } = useUser();
  const [myName, setMyName] = useState<string | null>(null);
  const [others, setOthers] = useState(["", ""]);
  const shownMyName = myName ?? user?.firstName ?? "";
  const filled = others.map((o) => o.trim()).filter(Boolean);

  return (
    <Screen>
      <Link href="/" aria-label="Volver" className="grid size-11 place-items-center rounded-full bg-denim-deep">
        <Icon.back />
      </Link>
      <div className="mt-6">
        <Title>Nuevo amigo invisible</Title>
      </div>
      <form
        className="mt-8 flex flex-1 flex-col gap-4"
        onSubmit={async (e) => {
          e.preventDefault();
          const res = await run(() =>
            create({ name, budget: Number(budget), exchangeDate: date, myName: shownMyName, others: filled }),
          );
          if (res) router.push(`/grupo/${res.groupId}`);
        }}
      >
        <label className="flex flex-col gap-2 text-sm font-semibold">
          Nombre del grupo
          <input
            className={field}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Familia Pérez 2026"
            maxLength={60}
            required
          />
        </label>
        <label className="flex flex-col gap-2 text-sm font-semibold">
          Presupuesto por regalo (ARS)
          <input
            className={field}
            value={budget}
            onChange={(e) => setBudget(e.target.value.replace(/\D/g, ""))}
            inputMode="numeric"
            placeholder="20000"
            required
          />
        </label>
        <label className="flex flex-col gap-2 text-sm font-semibold">
          Fecha del intercambio
          <input
            className={field}
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            required
          />
        </label>
        <fieldset className="mt-2 flex flex-col gap-2">
          <legend className="mb-2 text-sm font-semibold">
            Participantes ({filled.length + 1}) · mínimo 3
          </legend>
          <p className="-mt-1 mb-1 text-sm text-on-denim">
            Cada persona va a elegir su nombre cuando abra el link. Usá nombres que se reconozcan.
          </p>
          <input
            className={field}
            value={shownMyName}
            onChange={(e) => setMyName(e.target.value)}
            maxLength={40}
            aria-label="Tu nombre"
            placeholder="Tu nombre"
            required
          />
          {others.map((o, i) => (
            <div key={i} className="flex gap-2">
              <input
                className={field}
                value={o}
                onChange={(e) => setOthers((xs) => xs.map((x, j) => (j === i ? e.target.value : x)))}
                maxLength={40}
                aria-label={`Participante ${i + 2}`}
                placeholder={`Participante ${i + 2}`}
              />
              {others.length > 2 && (
                <button
                  type="button"
                  aria-label={`Quitar participante ${i + 2}`}
                  onClick={() => setOthers((xs) => xs.filter((_, j) => j !== i))}
                  className="grid size-12 shrink-0 place-items-center rounded-full bg-denim-deep"
                >
                  <Icon.x size={16} />
                </button>
              )}
            </div>
          ))}
          <button
            type="button"
            onClick={() => setOthers((xs) => [...xs, ""])}
            className="flex items-center justify-center gap-2 rounded-full border-2 border-dashed border-on-denim/50 py-3 font-semibold"
          >
            <Icon.plus size={18} /> Agregar persona
          </button>
        </fieldset>
        <ErrorText>{error}</ErrorText>
        <div className="mt-auto pt-6">
          <PrimaryButton type="submit" disabled={pending || filled.length < 2 || !shownMyName.trim()}>
            {pending ? "Creando…" : "Crear grupo"}
          </PrimaryButton>
        </div>
      </form>
    </Screen>
  );
}
