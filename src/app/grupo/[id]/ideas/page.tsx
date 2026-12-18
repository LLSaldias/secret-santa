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
const STEPS = ["Lo que te gusta", "Tus ideas"];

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
    requested >= 1 && requested <= STEPS.length ? requested : 1,
  );
  const save = useMutation(api.wishlist.setPreferences);
  const setSurprise = useMutation(api.wishlist.setSurprise);
  const { error, pending, run } = useRun();
  const [categories, setCategories] = useState(data.categories);
  const [sizes, setSizes] = useState(data.sizes);
  const [avoid, setAvoid] = useState(data.avoid);

  async function next() {
    if (step < STEPS.length) {
      const ok = await run(async () => {
        await save({ groupId, categories, sizes, avoid });
        return true;
      });
      if (ok) {
        setStep(step + 1);
        window.scrollTo({ top: 0 });
      }
    } else {
      // No ideas means "Sorprendeme"; with ideas, the giver goes by them.
      const surprise = data.items.length === 0;
      const ok = await run(async () => {
        await save({ groupId, categories, sizes, avoid });
        if (surprise !== data.surprise) await setSurprise({ groupId, surprise });
        return true;
      });
      if (ok) router.push(`/grupo/${groupId}`);
    }
  }

  const field =
    "w-full rounded-2xl bg-white px-4 py-3 text-ink outline-none focus:ring-4 focus:ring-pink";

  return (
    <Screen>
      <div className="flex flex-col gap-5">
        <BackToGroup groupId={groupId} />
        <StepProgress step={step} total={STEPS.length} label={STEPS[step - 1]} />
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
            <Title>Tus ideas de regalo</Title>
            <p className="text-center text-on-denim">
              Hasta {MAX_IDEAS} ideas, sin precio: quien te regale elige cuál y
              cuánto gastar (hasta {money(data.budget)}). ¿No se te ocurre nada?
              Tocá &quot;Sorprendeme&quot;.
            </p>
            <IdeaList groupId={groupId} data={data} />
            <details
              className="group rounded-[22px] bg-denim-deep p-4"
              open={!!(data.sizes || data.avoid)}
            >
              <summary className="cursor-pointer font-semibold">
                Talles y lo que no querés{" "}
                <span className="font-normal text-on-denim">(opcional)</span>
              </summary>
              <div className="mt-3 flex flex-col gap-3">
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
              </div>
            </details>
          </>
        )}

        <ErrorText>{error}</ErrorText>
        <div className="mt-auto flex flex-col gap-3 pt-6">
          <PrimaryButton
            onClick={next}
            disabled={pending}
            icon={
              step === 2 ? (
                data.items.length ? <Icon.check /> : <Icon.gift />
              ) : undefined
            }
          >
            {pending
              ? "Guardando…"
              : step === 2
                ? data.items.length
                  ? "Listo, terminar"
                  : "Sorprendeme"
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
              {item.note && (
                <p className="truncate text-sm text-muted">{item.note}</p>
              )}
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
  onDone,
}: {
  groupId: Id<"groups">;
  onDone: () => void;
}) {
  const add = useMutation(api.wishlist.add);
  const { error, pending, run } = useRun();
  const [title, setTitle] = useState("");
  const [note, setNote] = useState("");
  const [link, setLink] = useState("");
  const [icon, setIcon] = useState<IdeaIcon>("gift");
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
          disabled={pending}
          className="flex-1 rounded-full bg-ink py-3 font-semibold text-white disabled:opacity-50"
        >
          Guardar idea
        </button>
      </div>
    </form>
  );
}
