import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Header from "@/components/Header";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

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
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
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
