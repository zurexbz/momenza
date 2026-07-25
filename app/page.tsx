import type { Metadata } from "next";
import MemoryMosaicApp from "./MemoryMosaicApp";

export const metadata: Metadata = {
  title: "Momenza — Snap it. Play it. Keep it.",
  description: "A private, playful browser photo playground with Momenza Cam, Puzzle Rush, Remix Studio, and Moment Vault.",
};

export default function Home() {
  return <MemoryMosaicApp />;
}
