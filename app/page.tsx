import type { Metadata } from "next";
import MemoryMosaicApp from "./MemoryMosaicApp";

export const metadata: Metadata = {
  title: "Momenza — SNAP IT. PLAY IT. KEEP IT.",
  description: "A playful browser photo playground with device-local Solo Mode and private, temporary Momenza Together rooms.",
};

export default function Home() {
  return <MemoryMosaicApp />;
}
