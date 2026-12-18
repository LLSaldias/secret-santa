import type { Metadata } from "next";

// The invite page is a client component, so its link-preview metadata lives here.
// Generic on purpose: group details need a signed-in member.
export const metadata: Metadata = {
  title: "Te invitaron al amigo invisible",
  description: "Entrá con Google, elegí tu nombre y cargá tus ideas de regalo.",
  openGraph: {
    title: "🎁 Te invitaron al amigo invisible",
    description: "Entrá con Google, elegí tu nombre y cargá tus ideas de regalo.",
  },
  robots: { index: false },
};

export default function InviteLayout({ children }: LayoutProps<"/g/[code]">) {
  return children;
}
