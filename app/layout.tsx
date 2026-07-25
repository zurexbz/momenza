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
    title: { default: "Memory Mosaic", template: "%s · Memory Mosaic" },
    description: "A private browser photo booth that turns captures into puzzles and local memory stories.",
    applicationName: "Memory Mosaic",
    manifest: "/manifest.webmanifest",
    icons: { icon: "/favicon.svg", shortcut: "/favicon.svg" },
    appleWebApp: { capable: true, statusBarStyle: "default", title: "Memory Mosaic" },
    openGraph: {
      title: "Memory Mosaic — Snap it. Solve it. Keep it.",
      description: "A gesture-powered photo booth and puzzle studio that keeps every frame on your device.",
      type: "website",
      images: [{ url: `${origin}/og.png`, width: 1200, height: 630, alt: "Memory Mosaic — Snap it. Solve it. Keep it." }],
    },
    twitter: {
      card: "summary_large_image",
      title: "Memory Mosaic",
      description: "A private, playful photo booth inside your browser.",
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
