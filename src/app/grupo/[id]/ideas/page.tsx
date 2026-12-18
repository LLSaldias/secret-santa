"use client";

import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useMutation, useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { useState } from "react";
import { api } from "../../../../../convex/_generated/api";
import type { Id } from "../../../../../convex/_generated/dataModel";
import { IdeaIconPicker, IdeaTile } from "@/components/IdeaIcon";
import type { IdeaIcon } from "../../../../../convex/lib/ideaIcons";
import { SignedInOnly } from "@/components/Providers";
import {
  BackToGroup,
  Chip,
  ErrorText,
  Icon,
  Loading,
  Message,
  PrimaryButton,
  Screen,
  StepProgress,
  Title,
  money,
  useRun,
} from "@/components/ui";

const CATEGORIES = [
  "Libros",
  "Ropa",
  "Cocina",
  "Tecnología",
  "Deco",
  "Plantas",
  "Bienestar",
  "Juegos",
  "Música",
  "Experiencias",
  "Mate y café",
  "Deporte",
];
const MAX_IDEAS = 5;
const STEPS = ["Lo que te gusta", "Talles y lo que no", "Tus ideas"];

type Data = NonNullable<FunctionReturnType<typeof api.wishlist.mine>>;

export default function IdeasPage() {
  return (
    <SignedInOnly>
      <Wizard />
    </SignedInOnly>
  );
}

function Wizard() {
  const groupId = useParams<{ id: string }>().id as Id<"groups">;
  const data = useQuery(api.wishlist.mine, { groupId });
  if (data === undefined) return <Loading />;
  if (data === null) return <Message title="No sos parte de este grupo" />;
  return <Steps groupId={groupId} data={data} />;
}

function Steps({ groupId, data }: { groupId: Id<"groups">; data: Data }) {
  const router = useRouter();
  const requested = Number(useSearchParams().get("paso"));
  const [step, setStep] = useState(
    requested >= 1 && requested <= 3 ? requested : 1,
  );
  const save = useMutation(api.wishlist.setPreferences);
  const { error, pending, run } = useRun();
  const [categories, setCategories] = useState(data.categories);
  const [sizes, setSizes] = useState(data.sizes);
  const [avoid, setAvoid] = useState(data.avoid);

  async function next() {
    if (step < 3) {
      const ok = await run(async () => {
        await save({ groupId, categories, sizes, avoid });
        return true;
      });
      if (ok) {
        setStep(step + 1);
        window.scrollTo({ top: 0 });
      }
    } else {
      router.push(`/grupo/${groupId}`);
    }
  }

  const field =
    "w-full rounded-2xl bg-white px-4 py-3 text-ink outline-none focus:ring-4 focus:ring-pink";

  return (
    <Screen>
      <div className="flex flex-col gap-5">
        <BackToGroup groupId={groupId} />
        <StepProgress step={step} total={3} label={STEPS[step - 1]} />
      </div>

      <div className="mt-8 flex flex-1 flex-col gap-5">
        {step === 1 && (
          <>
            <Title>¿Qué te gusta?</Title>
            <p className="text-center text-on-denim">
              Tocá todas las que quieras. Le sirve a quien te toque para
              acertar.
            </p>
            <div className="flex flex-wrap justify-center gap-2">
              {CATEGORIES.map((c, i) => (
                <Chip
                  key={c}
                  index={i}
                  selected={categories.includes(c)}
                  onClick={() =>
                    setCategories((cs) =>
                      cs.includes(c) ? cs.filter((x) => x !== c) : [...cs, c],
                    )
                  }
                >
                  {c}
                </Chip>
              ))}
            </div>
          </>
        )}

        {step === 2 && (
          <>
            <Title>Talles y lo que no querés</Title>
            <p className="text-center text-on-denim">
              Las dos cosas son opcionales.
            </p>
            <label className="flex flex-col gap-2 text-sm font-semibold">
              Tus talles
              <input
                className={field}
                value={sizes}
                onChange={(e) => setSizes(e.target.value)}
                maxLength={120}
                placeholder="Remera M, zapatillas 40"
              />
            </label>
            <label className="flex flex-col gap-2 text-sm font-semibold">
              No me regales
              <input
                className={field}
                value={avoid}
                onChange={(e) => setAvoid(e.target.value)}
                maxLength={200}
                placeholder="Velas, perfumes…"
              />
            </label>
          </>
        )}

        {step === 3 && (
          <>
            <Title>Tus ideas de regalo</Title>
            <p className="text-center text-on-denim">
              Hasta {MAX_IDEAS} ideas de {money(data.budget)} o menos. Las vas a
              poder cambiar después.
            </p>
            <IdeaList groupId={groupId} data={data} />
          </>
        )}

        <ErrorText>{error}</ErrorText>
        <div className="mt-auto flex flex-col gap-3 pt-6">
          <PrimaryButton
            onClick={next}
            disabled={pending}
            icon={step === 3 ? <Icon.check /> : undefined}
          >
            {pending
              ? "Guardando…"
              : step === 3
                ? data.items.length
                  ? "Listo, terminar"
                  : "Terminar sin ideas"
                : "Siguiente"}
          </PrimaryButton>
          {step > 1 && (
            <button
              type="button"
              onClick={() => setStep(step - 1)}
              className="py-2 text-sm font-semibold text-on-denim"
            >
              Volver al paso anterior
            </button>
          )}
        </div>
      </div>
    </Screen>
  );
}

function PriceBar({ price, budget }: { price: number; budget: number }) {
  const pct = Math.min(100, (price / budget) * 100);
  return (
    <div
      className="h-1.5 w-full overflow-hidden rounded-full bg-pink-soft"
      aria-hidden="true"
    >
      <div
        className={`h-full rounded-full ${price > budget ? "bg-[#B8336A]" : "bg-pink"}`}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

function IdeaList({ groupId, data }: { groupId: Id<"groups">; data: Data }) {
  const remove = useMutation(api.wishlist.remove);
  const [adding, setAdding] = useState(data.items.length === 0);
  return (
    <section className="flex flex-col gap-3">
      <ul className="flex flex-col gap-3">
        {data.items.map((item) => (
          <li
            key={item._id}
            className="flex items-center gap-3 rounded-[22px] bg-white p-[6px] pr-3 text-ink"
          >
            <IdeaTile icon={item.icon} className="size-14 shrink-0" />
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <p className="truncate font-semibold">{item.title}</p>
              <p className="text-sm text-muted">{money(item.price)}</p>
              <PriceBar price={item.price} budget={data.budget} />
            </div>
            <button
              type="button"
              aria-label={`Quitar ${item.title}`}
              onClick={() => remove({ itemId: item._id })}
              className="grid size-9 shrink-0 place-items-center rounded-full bg-pink-soft text-[#B8336A]"
            >
              <Icon.x size={16} />
            </button>
          </li>
        ))}
      </ul>
      {adding ? (
        <AddIdea
          groupId={groupId}
          budget={data.budget}
          onDone={() => setAdding(false)}
        />
      ) : (
        data.items.length < MAX_IDEAS && (
          <button
            type="button"
            onClick={() => setAdding(true)}
            className="flex items-center justify-center gap-2 rounded-full border-2 border-dashed border-on-denim/50 py-3 font-semibold"
          >
            <Icon.plus size={18} /> Agregar otra idea ({data.items.length}/
            {MAX_IDEAS})
          </button>
        )
      )}
    </section>
  );
}

function AddIdea({
  groupId,
  budget,
  onDone,
}: {
  groupId: Id<"groups">;
  budget: number;
  onDone: () => void;
}) {
  const add = useMutation(api.wishlist.add);
  const { error, pending, run } = useRun();
  const [title, setTitle] = useState("");
  const [price, setPrice] = useState("");
  const [note, setNote] = useState("");
  const [link, setLink] = useState("");
  const [icon, setIcon] = useState<IdeaIcon>("gift");
  const n = Number(price);
  const over = n > budget;
  const field =
    "w-full rounded-2xl border border-muted/30 px-4 py-3 text-ink outline-none focus:ring-4 focus:ring-pink";

  return (
    <form
      className="flex flex-col gap-3 rounded-[22px] bg-white p-4 text-ink"
      onSubmit={async (e) => {
        e.preventDefault();
        const id = await run(() =>
          add({
            groupId,
            title,
            price: n,
            note: note || undefined,
            link: link || undefined,
            icon,
          }),
        );
        if (id) onDone();
      }}
    >
      <label className="flex flex-col gap-1 text-sm font-semibold">
        Idea
        <input
          className={field}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={80}
          placeholder="Un libro de cocina"
          required
        />
      </label>
      <IdeaIconPicker value={icon} onChange={setIcon} />
      <label className="flex flex-col gap-1 text-sm font-semibold">
        Precio estimado (ARS)
        <input
          className={field}
          inputMode="numeric"
          value={price}
          onChange={(e) => setPrice(e.target.value.replace(/\D/g, ""))}
          placeholder={String(budget)}
          aria-invalid={over}
          required
        />
      </label>
      {n > 0 && <PriceBar price={n} budget={budget} />}
      {over && (
        <p className="text-sm font-medium text-[#B8336A]">
          Se pasa del presupuesto de {money(budget)}.
        </p>
      )}
      <label className="flex flex-col gap-1 text-sm font-semibold">
        Nota (opcional)
        <input
          className={field}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          maxLength={200}
          placeholder="Talle, color, marca…"
        />
      </label>
      <label className="flex flex-col gap-1 text-sm font-semibold">
        Link (opcional)
        <input
          className={field}
          type="url"
          value={link}
          onChange={(e) => setLink(e.target.value)}
          placeholder="https://…"
        />
      </label>
      <ErrorText>{error}</ErrorText>
      <div className="flex gap-2">
        <button
          type="button"
          onClick={onDone}
          className="flex-1 rounded-full bg-pink-soft py-3 font-semibold text-[#B8336A]"
        >
          Cancelar
        </button>
        <button
          type="submit"
          disabled={pending || over}
          className="flex-1 rounded-full bg-ink py-3 font-semibold text-white disabled:opacity-50"
        >
          Guardar idea
        </button>
      </div>
    </form>
  );
}
