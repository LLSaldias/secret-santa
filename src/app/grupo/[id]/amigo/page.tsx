"use client";

import Link from "next/link";
import { GiftHero } from "@/components/art";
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

  return (
    <Screen tone="coral">
      <div className="flex items-center justify-between">
        <BackToGroup groupId={groupId} />
        <span className="rounded-full bg-ink/40 px-4 py-2 text-sm font-semibold">
          Secreto
        </span>
      </div>
      <GiftHero className="mx-auto -mb-2 w-56" />
      <div className="flex flex-col gap-5 rounded-[30px] bg-white p-6 text-ink">
        <div className="flex items-start gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-[#B8336A]">Le regalás a</p>
            <h1 className="text-[34px] leading-[1.1] font-light">
              <Secret align="start" reveal={reveal}>{data.receiver.name}</Secret>
            </h1>
            <p className="mt-2 text-sm text-muted">
              Hasta {money(data.budget)} ·{" "}
              {days > 1
                ? `faltan ${days} días`
                : days === 1
                  ? "es mañana"
                  : days === 0
                    ? "es hoy"
                    : "ya pasó"}
            </p>
          </div>
          <Secret className="shrink-0 rounded-full" reveal={reveal} button={false}>
            <span className="block size-16 overflow-hidden rounded-full ring-4 ring-pink">
              <PersonTile
                name={data.receiver.name}
                id={data.receiver.id}
                imageUrl={data.receiver.imageUrl}
              />
            </span>
          </Secret>
        </div>
        <blockquote className="rounded-2xl bg-pink-soft p-4 text-sm text-ink">
          {prefs.length > 0
            ? prefs.join(" ")
            : "Todavía no cargó sus gustos. Mirá sus ideas o volvé más tarde."}
        </blockquote>
        <div className="flex gap-2">
          <Link
            href={`/grupo/${groupId}/chat?con=amigo`}
            className="relative flex flex-1 items-center justify-center rounded-full bg-pink-soft px-3 py-3 text-sm font-semibold text-[#B8336A]"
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
            className={`flex flex-1 items-center justify-center gap-2 rounded-full px-3 py-3 text-sm font-semibold ${
              data.purchased ? "bg-ink text-white" : "bg-pink text-pink-ink"
            }`}
          >
            {data.purchased && <Icon.check size={16} />} Ya lo compré
          </button>
        </div>
        <ErrorText>{error}</ErrorText>

        <section className="flex flex-col gap-3">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="font-semibold">Sus ideas</h2>
            {data.ideas.length > 0 && (
              <span className="text-xs text-muted">
                Tocá el corazón para elegir
              </span>
            )}
          </div>
          {data.ideas.length === 0 &&
            (data.surprise ? (
              <p className="rounded-2xl bg-pink-soft p-3 text-sm font-semibold text-[#8A1F4D]">
                🎁 Pidió que lo sorprendas. Guiate por lo que le gusta, con
                hasta {money(data.budget)}.
              </p>
            ) : (
              <p className="text-sm text-muted">
                Todavía no cargó ideas. Las vas a ver acá apenas las sume.
              </p>
            ))}
          <ul className="grid grid-cols-2 gap-3">
            {data.ideas.map((idea) => {
              const chosen = data.purchasedItemId === idea._id;
              return (
                <li
                  key={idea._id}
                  className="relative flex flex-col rounded-[22px] border border-muted/20 p-[5px]"
                >
                  <IdeaTile icon={idea.icon} className="h-20" size={28} />
                  <button
                    type="button"
                    aria-label={
                      chosen
                        ? `Desmarcar ${idea.title}`
                        : `Elegir ${idea.title}`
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
                    className={`absolute top-2 right-2 grid size-9 place-items-center rounded-full bg-white ${
                      chosen ? "text-[#B8336A]" : "text-muted"
                    }`}
                  >
                    <Icon.heart size={18} filled={chosen} />
                  </button>
                  <div className="flex flex-col gap-0.5 px-2 py-2">
                    <p className="font-semibold leading-tight">{idea.title}</p>
                    {idea.note && (
                      <p className="text-xs text-muted">{idea.note}</p>
                    )}
                    {idea.link && (
                      <a
                        href={idea.link}
                        target="_blank"
                        rel="noopener noreferrer nofollow"
                        className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-[#B8336A]"
                      >
                        <Icon.link size={12} /> Ver link
                      </a>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      </div>
    </Screen>
  );
}
