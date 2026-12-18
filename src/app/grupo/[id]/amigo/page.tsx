"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../../../../convex/_generated/api";
import type { Id } from "../../../../../convex/_generated/dataModel";
import { IdeaTile } from "@/components/IdeaIcon";
import { SignedInOnly } from "@/components/Providers";
import {
  BackToGroup,
  ErrorText,
  Icon,
  Loading,
  PersonTile,
  Secret,
  Screen,
  Title,
  daysUntil,
  money,
  useReveal,
  useRun,
} from "@/components/ui";

export default function FriendPage() {
  return (
    <SignedInOnly>
      <Friend />
    </SignedInOnly>
  );
}

function Friend() {
  const groupId = useParams<{ id: string }>().id as Id<"groups">;
  const data = useQuery(api.draw.myAssignment, { groupId });
  const setPurchased = useMutation(api.draw.setPurchased);
  const unread = useQuery(api.chat.unread, { groupId }) ?? {
    friend: 0,
    santa: 0,
    friendAvailable: false,
  };
  const { error, pending, run } = useRun();
  // Name and photo reveal together with the one eye.
  const reveal = useReveal();

  if (data === undefined) return <Loading />;
  if (data === null || !data.revealedAt) {
    return (
      <Screen>
        <BackToGroup groupId={groupId} />
        <div className="m-auto flex flex-col items-center gap-4 text-center">
          <Title>Primero descubrí a quién le regalás</Title>
          <Link
            href={`/grupo/${groupId}/sorteo`}
            className="rounded-full bg-white px-6 py-3 font-semibold text-ink"
          >
            Ir al sorteo
          </Link>
        </div>
      </Screen>
    );
  }

  const days = daysUntil(data.exchangeDate);
  const prefs = [
    data.preferences.categories.length > 0 &&
      `Le gusta: ${data.preferences.categories.join(", ")}.`,
    data.preferences.sizes && `Talles: ${data.preferences.sizes}.`,
    data.preferences.avoid && `No le regales: ${data.preferences.avoid}.`,
  ].filter(Boolean);

  const when =
    days > 1
      ? `faltan ${days} días`
      : days === 1
        ? "es mañana"
        : days === 0
          ? "es hoy"
          : "ya pasó";

  return (
    <Screen tone="coral">
      <div className="flex items-center justify-between">
        <BackToGroup groupId={groupId} />
        <span className="rounded-full bg-ink/40 px-4 py-2 text-sm font-semibold">
          Secreto
        </span>
      </div>

      {/* Who: centered, like the roulette result. Name and photo share one reveal. */}
      <div className="mt-16 flex flex-col items-center rounded-[30px] bg-white px-6 pt-0 pb-5 text-center text-ink">
        <Secret className="-mt-10 rounded-full" reveal={reveal} button={false}>
          <span className="block size-20 overflow-hidden rounded-full ring-4 ring-white">
            <PersonTile
              name={data.receiver.name}
              id={data.receiver.id}
              imageUrl={data.receiver.imageUrl}
            />
          </span>
        </Secret>
        <p className="mt-3 text-sm font-semibold text-[#B8336A]">Le regalás a</p>
        <h1 className="text-[34px] leading-[1.1] font-light">
          <Secret reveal={reveal}>{data.receiver.name}</Secret>
        </h1>
        <p className="mt-1 text-sm text-muted tabular-nums">
          Hasta {money(data.budget)} · {when}
        </p>
        {prefs.length > 0 && (
          <ul className="mt-4 flex w-full flex-col gap-1 rounded-2xl bg-pink-soft p-4 text-left text-sm text-pretty">
            {prefs.map((t) => (
              <li key={t as string}>{t}</li>
            ))}
          </ul>
        )}
      </div>

      <section className="mt-4 flex flex-col gap-3 rounded-[30px] bg-white p-4 text-ink" aria-labelledby="ideas-title">
        <div className="flex items-baseline justify-between gap-2 px-1">
          <h2 id="ideas-title" className="text-lg font-semibold">
            Sus ideas
          </h2>
          {data.ideas.length > 0 && (
            <span className="text-xs text-muted">Marcá la que elegiste</span>
          )}
        </div>
        {data.ideas.length === 0 &&
          (data.surprise ? (
            <p className="rounded-2xl bg-pink-soft p-3 text-sm font-semibold text-pretty text-[#8A1F4D]">
              🎁 Pidió que lo sorprendas. Guiate por lo que le gusta, con hasta{" "}
              {money(data.budget)}.
            </p>
          ) : (
            <p className="px-1 text-sm text-muted">
              Todavía no cargó ideas. Las vas a ver acá apenas las sume.
            </p>
          ))}
        <ul className="flex flex-col gap-2">
          {data.ideas.map((idea) => {
            const chosen = data.purchasedItemId === idea._id;
            return (
              <li
                key={idea._id}
                className={`flex items-center gap-3 rounded-[22px] p-[6px] pr-2 transition-colors duration-150 ${
                  chosen ? "bg-pink-soft ring-2 ring-pink" : "bg-ink/[0.04]"
                }`}
              >
                <IdeaTile icon={idea.icon} className="size-14 shrink-0" />
                <div className="flex min-w-0 flex-1 flex-col">
                  <p className="leading-tight font-semibold text-pretty">
                    {idea.title}
                  </p>
                  {idea.note && (
                    <p className="text-xs text-muted text-pretty">{idea.note}</p>
                  )}
                  {idea.link && (
                    <a
                      href={idea.link}
                      target="_blank"
                      rel="noopener noreferrer nofollow"
                      className="mt-0.5 inline-flex items-center gap-1 self-start py-1 text-xs font-semibold text-[#B8336A]"
                    >
                      <Icon.link size={12} /> Ver link
                    </a>
                  )}
                </div>
                <button
                  type="button"
                  aria-label={
                    chosen ? `Desmarcar ${idea.title}` : `Elegir ${idea.title}`
                  }
                  aria-pressed={chosen}
                  onClick={() =>
                    run(() =>
                      setPurchased({
                        groupId,
                        purchased: data.purchased,
                        itemId: chosen ? undefined : idea._id,
                      }),
                    )
                  }
                  className={`grid size-11 shrink-0 place-items-center rounded-full bg-white shadow-sm transition-transform duration-150 active:scale-[0.9] ${
                    chosen ? "text-[#B8336A]" : "text-muted"
                  }`}
                >
                  <Icon.heart size={20} filled={chosen} />
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      <ErrorText>{error}</ErrorText>
      <div className="mt-4 flex gap-2">
        <Link
          href={`/grupo/${groupId}/chat?con=amigo`}
          className="relative flex flex-1 items-center justify-center rounded-full bg-white/90 px-3 py-3.5 text-sm font-semibold text-[#B8336A]"
        >
          Chat anónimo
          {unread.friend > 0 && (
            <span className="absolute -top-1 -right-1 grid size-6 place-items-center rounded-full bg-ink text-xs text-white">
              {unread.friend}
              <span className="sr-only"> mensajes nuevos</span>
            </span>
          )}
        </Link>
        <button
          type="button"
          aria-pressed={data.purchased}
          disabled={pending}
          onClick={() =>
            run(() =>
              setPurchased({
                groupId,
                purchased: !data.purchased,
                itemId: data.purchasedItemId,
              }),
            )
          }
          className={`flex flex-1 items-center justify-center gap-2 rounded-full px-3 py-3.5 text-sm font-semibold transition-transform duration-150 active:scale-[0.96] ${
            data.purchased ? "bg-ink text-white" : "bg-pink text-pink-ink"
          }`}
        >
          {data.purchased && <Icon.check size={16} />} Ya lo compré
        </button>
      </div>
    </Screen>
  );
}
