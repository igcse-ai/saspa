import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { VerticalWallBedShowcase } from "../../components/wall-beds/vertical-wall-bed";

export const metadata: Metadata = {
  title: "Build Your Wall Bed",
  description: "Interactive wall bed configurator",
};

type BuildScenePageProps = {
  params: Promise<{ code?: string[] }>;
};

export default async function BuildScenePage({ params }: BuildScenePageProps) {
  const { code } = await params;

  if (code && code.length > 1) {
    notFound();
  }

  return (
    <main className="relative h-svh flex-1 overflow-hidden bg-background">
      <VerticalWallBedShowcase initialSceneCode={code?.[0]} />
    </main>
  );
}
