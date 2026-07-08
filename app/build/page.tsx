import type { Metadata } from "next";
import { VerticalWallBedShowcase } from "../components/wall-beds/vertical-wall-bed";

export const metadata: Metadata = {
  title: "Build Your Wall Bed",
  description: "Interactive vertical wall bed configurator",
};

export default function BuildPage() {
  return (
    <main className="relative h-svh flex-1 overflow-hidden bg-background">
      <VerticalWallBedShowcase />
    </main>
  );
}
