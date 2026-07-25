import type { Metadata } from "next";
import MemoryMosaicApp from "./MemoryMosaicApp";

export const metadata: Metadata = {
  title: "Memory Mosaic — Snap it. Solve it. Keep it.",
  description: "A private, playful browser photo booth with gesture capture, adaptive puzzles, creative editing, and local-only storage.",
};

export default function Home() {
  return <MemoryMosaicApp />;
}
