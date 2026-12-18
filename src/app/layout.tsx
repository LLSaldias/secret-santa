import type { Metadata, Viewport } from "next";
import { ClerkProvider } from "@clerk/nextjs";
import { Inter_Tight } from "next/font/google";
import { Providers } from "@/components/Providers";
import "./globals.css";

const interTight = Inter_Tight({
  variable: "--font-inter-tight",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
});

const description =
  "Armá el amigo invisible de tu grupo en un minuto: cada uno pide ideas de regalo y gira la ruleta. Nadie ve a quién le tocó a los demás.";

export const metadata: Metadata = {
  metadataBase: new URL("https://amigo-invisible.lsstudio.com.ar"),
  title: { default: "Amigo invisible", template: "%s · Amigo invisible" },
  description,
  applicationName: "Amigo invisible",
  keywords: ["amigo invisible", "amigo secreto", "sorteo", "regalos", "navidad", "fin de año"],
  openGraph: {
    type: "website",
    locale: "es_AR",
    siteName: "Amigo invisible",
    title: "Amigo invisible sin papelitos",
    description,
    url: "/",
  },
  twitter: { card: "summary_large_image", title: "Amigo invisible sin papelitos", description },
  appleWebApp: { title: "Amigo invisible", capable: true, statusBarStyle: "default" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = { themeColor: "#475985" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es-AR" className={`${interTight.variable} h-full antialiased`}>
      <body className="min-h-full font-sans">
        <ClerkProvider>
          <Providers>{children}</Providers>
        </ClerkProvider>
      </body>
    </html>
  );
}
