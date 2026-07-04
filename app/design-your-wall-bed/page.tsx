import type { Metadata } from "next";
import { VerticalWallBedShowcase } from "../components/wall-beds/vertical-wall-bed";

export const metadata: Metadata = {
  title: "Design Your Wall Bed",
  description: "Interactive vertical wall bed configurator",
};

export default function DesignYourWallBedPage() {
  return (
    <main className="h-svh flex-1 overflow-hidden bg-background">
      <VerticalWallBedShowcase />
    </main>
  );
}
