"use client";

import Link from "next/link";
import { GiftPile, SummerSanta } from "@/components/art";
import { SignInButton, SignOutButton } from "@clerk/nextjs";
import { AuthLoading, Authenticated, Unauthenticated, useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { StoreUser } from "@/components/Providers";
import {
  Icon,
  InAppBrowserNotice,
  Loading,
  PrimaryButton,
  Screen,
  Title,
  longDate,
  money,
} from "@/components/ui";

export default function Home() {
  return (
    <>
      <AuthLoading>
        <Loading />
      </AuthLoading>
      <Unauthenticated>
        <Landing />
      </Unauthenticated>
      <Authenticated>
        <StoreUser>
          <MyGroups />
        </StoreUser>
      </Authenticated>
    </>
  );
}

function Landing() {
  return (
    <Screen>
      <div className="mt-10 flex flex-col items-center gap-6">
        <SummerSanta className="w-56" />
        <Title>Amigo invisible sin papelitos</Title>
        <ol className="flex w-full flex-col gap-2">
          {[
            ["Armá el grupo", "Cargá los nombres y mandá un link por WhatsApp."],
            ["Cada uno pide", "Ideas de regalo dentro del presupuesto."],
            ["Girá la ruleta", "Solo vos ves a quién le regalás. Nadie más."],
          ].map(([t, d], i) => (
            <li key={t} className="flex items-center gap-3 rounded-[22px] bg-denim-deep p-3">
              <span className="grid size-8 shrink-0 place-items-center rounded-full bg-pink text-sm font-bold text-pink-ink">
                {i + 1}
              </span>
              <span className="flex flex-col">
                <span className="font-semibold">{t}</span>
                <span className="text-sm text-on-denim">{d}</span>
              </span>
            </li>
          ))}
        </ol>
      </div>
      <div className="mt-auto flex flex-col gap-4 pt-10">
        <InAppBrowserNotice />
        <SignInButton mode="redirect" forceRedirectUrl="/">
          <PrimaryButton>Continuar con Google</PrimaryButton>
        </SignInButton>
        <p className="text-center text-xs text-on-denim">
          Solo guardamos tu nombre y tu foto de Google para mostrarlos en el grupo.{" "}
          <Link href="/privacidad" className="underline">
            Privacidad
          </Link>
        </p>
      </div>
    </Screen>
  );
}

function MyGroups() {
  const groups = useQuery(api.groups.mine);
  return (
    <Screen>
      <header className="flex items-center justify-between">
        <span className="text-sm font-semibold text-on-denim">Amigo invisible</span>
        <SignOutButton>
          <button type="button" className="rounded-full px-3 py-2 text-sm font-semibold text-on-denim underline-offset-4 hover:underline">
            Salir
          </button>
        </SignOutButton>
      </header>
      <div className="mt-8">
        <Title>Tus grupos</Title>
      </div>
      <ul className="mt-8 flex flex-col gap-3">
        {groups === undefined && <li className="text-center text-on-denim">Cargando…</li>}
        {groups?.length === 0 && (
          <li className="flex flex-col items-center gap-4 text-center text-on-denim">
            <GiftPile className="w-48" />
            Todavía no estás en ningún grupo. Creá uno o pedí el link a quien organiza.
          </li>
        )}
        {groups?.map((g) => (
          <li key={g._id}>
            <Link
              href={`/grupo/${g._id}`}
              className="flex items-center justify-between rounded-[22px] bg-white p-4 text-ink"
            >
              <div>
                <p className="font-semibold">{g.name}</p>
                <p className="text-sm text-muted">
                  {money(g.budget)} · {longDate(g.exchangeDate)}
                  {g.isOwner ? " · Organizás" : ""}
                </p>
              </div>
              {g.unread > 0 ? (
                <span className="flex shrink-0 items-center gap-1 rounded-full bg-pink px-3 py-1 text-xs font-bold text-pink-ink tabular-nums">
                  <Icon.chat size={14} />
                  {g.unread}
                  <span className="sr-only">{g.unread === 1 ? " mensaje nuevo" : " mensajes nuevos"}</span>
                </span>
              ) : (
                <span className="rounded-full bg-pink-soft px-3 py-1 text-xs font-semibold text-[#B8336A]">
                  {g.status === "open" ? "Abierto" : g.revealed ? "Descubierto" : "¡Sorteado!"}
                </span>
              )}
            </Link>
          </li>
        ))}
      </ul>
      <div className="mt-auto pt-10">
        <PrimaryButton href="/nuevo" icon={<Icon.plus />}>
          Crear grupo
        </PrimaryButton>
      </div>
    </Screen>
  );
}
