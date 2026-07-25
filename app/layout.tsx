import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import "./globals.css";

export async function generateMetadata(): Promise<Metadata> {
  const incoming = await headers();
  const host = incoming.get("host") ?? "localhost:3000";
  const protocol = incoming.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  const origin = `${protocol}://${host}`;
  return {
    metadataBase: new URL(origin),
    title: { default: "Momenza", template: "%s · Momenza" },
    description: "Momenza is a private browser photo playground for camera capture, Puzzle Rush, Remix Studio, and device-local memory stories.",
    applicationName: "Momenza",
    manifest: "/manifest.webmanifest",
    icons: { icon: "/brand/momenza-favicon-64.png", shortcut: "/brand/momenza-favicon-64.png", apple: "/brand/momenza-icon-192.png" },
    appleWebApp: { capable: true, statusBarStyle: "default", title: "Momenza" },
    openGraph: {
      title: "Momenza — Snap it. Play it. Keep it.",
      description: "A gesture-powered photo playground and Puzzle Rush studio that keeps every frame on your device.",
      type: "website",
      images: [{ url: `${origin}/og.png`, width: 1200, height: 630, alt: "Momenza — Snap it. Play it. Keep it." }],
    },
    twitter: {
      card: "summary_large_image",
      title: "Momenza",
      description: "Snap it. Play it. Keep it — privately in your browser.",
      images: [`${origin}/og.png`],
    },
  };
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#ffd84d",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
