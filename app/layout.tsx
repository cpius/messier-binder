import type { Metadata } from "next";
import { Jost, Geist_Mono } from "next/font/google";
import Header from "@/components/Header";
import "./globals.css";

/**
 * Futura is a licensed typeface: not on Google Fonts, and not safe to serve
 * ourselves. macOS ships it, so anyone on a Mac gets the real thing from the
 * stack in globals.css. Everyone else gets Jost, an open revival drawn from
 * the same geometric skeleton - near-circular bowls, single-storey a, sharply
 * pointed apexes - so the page keeps its character on Windows and Android
 * rather than dropping to a generic grotesque.
 */
const jost = Jost({
  variable: "--font-jost",
  subsets: ["latin"],
});

// Kept for the catalogue numbers and counts: Futura and Jost have no
// monospace, and those columns need to line up.
const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Messier Binder",
  description:
    "A shared binder of astrophotography covering all 110 objects in the Messier catalogue.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${jost.variable} ${geistMono.variable} h-full antialiased`}
    >
      {/* The binder is sized to the viewport rather than scrolled, so the
          document itself must not scroll. */}
      <body className="flex h-full flex-col overflow-hidden">
        <Header />
        {children}
      </body>
    </html>
  );
}
