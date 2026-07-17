"use client";

import { ShowcaseLayout } from "./showcase/components/ShowcaseLayout";
import { useShowcaseController } from "./showcase/hooks/useShowcaseController";

type VerticalWallBedShowcaseProps = {
  initialSceneCode?: string;
};

export function VerticalWallBedShowcase({
  initialSceneCode,
}: VerticalWallBedShowcaseProps = {}) {
  const controller = useShowcaseController(initialSceneCode);

  return <ShowcaseLayout controller={controller} />;
}
