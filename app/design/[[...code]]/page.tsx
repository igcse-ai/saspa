import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { VerticalWallBedShowcase } from "../../components/wall-beds/vertical-wall-bed";

export const metadata: Metadata = {
  title: "Design Your Wall Bed",
  description: "Interactive wall bed configurator",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 0.9,
  viewportFit: "cover",
};

type DesignScenePageProps = {
  params: Promise<{ code?: string[] }>;
};

export default async function DesignScenePage({
  params,
}: DesignScenePageProps) {
  const { code } = await params;

  if (code && code.length > 1) {
    notFound();
  }

  return (
    <main className="relative h-dvh flex-1 overflow-hidden bg-background">
      <VerticalWallBedShowcase initialSceneCode={code?.[0]} />
    </main>
  );
}
