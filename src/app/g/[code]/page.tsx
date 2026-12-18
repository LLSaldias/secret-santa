"use client";

import { SummerSanta } from "@/components/art";
import { useParams, useRouter } from "next/navigation";
import { SignInButton } from "@clerk/nextjs";
import { Authenticated, Unauthenticated, useConvexAuth, useMutation, useQuery } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import { StoreUser } from "@/components/Providers";
import { useState } from "react";
import type { Id } from "../../../../convex/_generated/dataModel";
import {
  Chip,
  ErrorText,
  InAppBrowserNotice,
  Loading,
  Message,
  PrimaryButton,
  Screen,
  Title,
  longDate,
  money,
  useRun,
} from "@/components/ui";

export default function InvitePage() {
  const { code } = useParams<{ code: string }>();
  const { isLoading } = useConvexAuth();
  const invite = useQuery(api.groups.byInvite, isLoading ? "skip" : { code });
  const router = useRouter();
  const claim = useMutation(api.groups.claim);
  const { error, pending, run } = useRun();
  const [seatId, setSeatId] = useState<Id<"memberships"> | null>(null);

  if (invite === undefined) return <Loading />;
  if (invite === null) {
    return <Message title="Link inválido" body="Este link de invitación no existe. Pedile uno nuevo a quien organiza." />;
  }
  const free = invite.seats.filter((s) => !s.claimed);
  // Preselect the seat that matches your Google name until you pick one yourself.
  const chosen = seatId ?? invite.suggestedSeatId;
  const suggested = !seatId && !!invite.suggestedSeatId;

  const path = `/g/${code}`;
  return (
    <Screen>
      <div className="flex justify-center">
        <Chip selected>{invite.name}</Chip>
      </div>
      <SummerSanta className="mx-auto mt-4 w-48" />
      <div className="mt-2">
        <Title>Sumate al amigo invisible</Title>
      </div>
      <p className="mt-3 text-center text-on-denim">
        Organiza {invite.owner.split(" ")[0]} · {money(invite.budget)} · {longDate(invite.exchangeDate)}
      </p>
      <div className="mt-auto flex flex-col gap-4 pt-10">
        <Unauthenticated>
          <InAppBrowserNotice />
          <SignInButton mode="redirect" forceRedirectUrl={path} signUpForceRedirectUrl={path}>
            <PrimaryButton>Continuar con Google</PrimaryButton>
          </SignInButton>
          <p className="text-center text-xs text-on-denim">
            Solo se muestran tu nombre y tu foto. Nadie ve el sorteo completo.
          </p>
        </Unauthenticated>
        <Authenticated>
          <StoreUser>
            <ErrorText>{error}</ErrorText>
            {invite.isMember ? (
              <PrimaryButton href={`/grupo/${invite._id}`}>Ya estás adentro: ir al grupo</PrimaryButton>
            ) : free.length === 0 ? (
              <p className="text-center text-on-denim">
                Ya entraron todas las personas del grupo. Si falta tu nombre, avisale a quien organiza.
              </p>
            ) : (
              <>
                <fieldset className="flex flex-col gap-3">
                  <legend className="mb-3 w-full text-center text-lg font-semibold">¿Quién sos?</legend>
                  {suggested && (
                    <p className="-mt-2 text-center text-sm text-on-denim">
                      Lo elegimos por tu cuenta de Google. Si no sos vos, tocá tu nombre.
                    </p>
                  )}
                  <div className="flex flex-wrap justify-center gap-2">
                    {free.map((s, i) => (
                      <Chip key={s.id} index={i} selected={chosen === s.id} onClick={() => setSeatId(s.id)}>
                        {s.name}
                      </Chip>
                    ))}
                  </div>
                </fieldset>
                <PrimaryButton
                  disabled={!chosen || pending}
                  onClick={async () => {
                    if (!chosen) return;
                    const id = await run(() => claim({ code, seatId: chosen }));
                    if (id) router.push(`/grupo/${id}/ideas?paso=1`);
                  }}
                >
                  {pending
                    ? "Entrando…"
                    : chosen
                      ? `Soy ${invite.seats.find((s) => s.id === chosen)?.name}`
                      : "Elegí tu nombre"}
                </PrimaryButton>
              </>
            )}
          </StoreUser>
        </Authenticated>
      </div>
    </Screen>
  );
}
