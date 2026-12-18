import { SignIn } from "@clerk/nextjs";

export default function SignInPage() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[440px] items-center justify-center bg-denim px-5">
      <SignIn
        appearance={{
          variables: {
            colorPrimary: "#F07DA8",
            colorForeground: "#2A2F45",
            colorMutedForeground: "#5F6680",
            fontFamily: "var(--font-inter-tight)",
            borderRadius: "22px",
          },
        }}
      />
    </main>
  );
}
