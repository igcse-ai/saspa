"use client";

import { useEffect, useMemo } from "react";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { VERTICAL_WALL_BED_DIMENSIONS } from "./constants";

type BoxSize = readonly [number, number, number];

type BeveledBoxGeometryProps = {
  args: BoxSize;
  radius?: number;
};

export function BeveledBoxGeometry({
  args,
  radius = VERTICAL_WALL_BED_DIMENSIONS.bevel.radius,
}: BeveledBoxGeometryProps) {
  const [width, height, depth] = args;
  const geometry = useMemo(() => {
    const bevel = Math.min(radius, Math.min(width, height, depth) * 0.24);

    return new RoundedBoxGeometry(
      width,
      height,
      depth,
      VERTICAL_WALL_BED_DIMENSIONS.bevel.segments,
      bevel,
    );
  }, [width, height, depth, radius]);

  useEffect(() => () => geometry.dispose(), [geometry]);

  return <primitive attach="geometry" object={geometry} />;
}
