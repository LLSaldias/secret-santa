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

export const metadata: Metadata = {
  title: "Amigo invisible",
  description: "Organizá el amigo invisible de tu grupo sin que nadie vea a quién le tocó.",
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
