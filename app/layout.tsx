import type { Metadata, Viewport } from "next";
import "./globals.css";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export const metadata: Metadata = {
    metadataBase: new URL(siteUrl),
    title: { default: "Momenza", template: "%s · Momenza" },
    description: "Momenza is a browser photo playground for device-local Solo Mode and private, temporary Momenza Together rooms.",
    applicationName: "Momenza",
    manifest: "/manifest.webmanifest",
    icons: { icon: "/brand/momenza-favicon-64.png", shortcut: "/brand/momenza-favicon-64.png", apple: "/brand/momenza-icon-192.png" },
    appleWebApp: { capable: true, statusBarStyle: "default", title: "Momenza" },
    openGraph: {
      title: "Momenza — SNAP IT. PLAY IT. KEEP IT.",
      description: "A gesture-powered photo playground with device-local Solo Mode and private 24-hour Together rooms.",
      type: "website",
      images: [{ url: "/og.png", width: 1200, height: 630, alt: "Momenza — SNAP IT. PLAY IT. KEEP IT." }],
    },
    twitter: {
      card: "summary_large_image",
      title: "Momenza",
      description: "SNAP IT. PLAY IT. KEEP IT. Choose device-local Solo Mode or a private Together room.",
      images: ["/og.png"],
    },
  };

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
