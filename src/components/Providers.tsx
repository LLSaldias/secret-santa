"use client";

import { RedirectToSignIn, useAuth, useUser } from "@clerk/nextjs";
import {
  AuthLoading,
  Authenticated,
  ConvexReactClient,
  Unauthenticated,
  useMutation,
} from "convex/react";
import { ConvexProviderWithClerk } from "convex/react-clerk";
import { useEffect, useState, type ReactNode } from "react";
import { api } from "../../convex/_generated/api";
import { Loading } from "./ui";

const convex = new ConvexReactClient(process.env.NEXT_PUBLIC_CONVEX_URL!);

export function Providers({ children }: { children: ReactNode }) {
  return (
    <ConvexProviderWithClerk client={convex} useAuth={useAuth}>
      {children}
    </ConvexProviderWithClerk>
  );
}

/** Upserts the user row once per session, then renders children. */
export function StoreUser({ children }: { children: ReactNode }) {
  const store = useMutation(api.users.store);
  const { user, isLoaded } = useUser();
  const [ready, setReady] = useState(false);
  const name = user?.fullName ?? user?.firstName ?? undefined;
  const imageUrl = user?.imageUrl;
  useEffect(() => {
    if (!isLoaded) return;
    store({ name, imageUrl }).finally(() => setReady(true));
  }, [store, isLoaded, name, imageUrl]);
  return ready ? children : <Loading />;
}

/** Content that needs a session: redirects to sign-in and back otherwise. */
export function SignedInOnly({ children }: { children: ReactNode }) {
  return (
    <>
      <AuthLoading>
        <Loading />
      </AuthLoading>
      <Unauthenticated>
        <RedirectToSignIn />
      </Unauthenticated>
      <Authenticated>
        <StoreUser>{children}</StoreUser>
      </Authenticated>
    </>
  );
}
