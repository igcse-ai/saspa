"use client";

import { useEffect, useMemo } from "react";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

type BoxSize = readonly [number, number, number];

const DEFAULT_BEVEL_RADIUS = 0.012;
const DEFAULT_BEVEL_SEGMENTS = 2;

type BeveledBoxGeometryProps = {
  args: BoxSize;
  radius?: number;
  segments?: number;
};

export function BeveledBoxGeometry({
  args,
  radius = DEFAULT_BEVEL_RADIUS,
  segments = DEFAULT_BEVEL_SEGMENTS,
}: BeveledBoxGeometryProps) {
  const [width, height, depth] = args;
  const geometry = useMemo(() => {
    const bevel = Math.min(radius, Math.min(width, height, depth) * 0.24);

    return new RoundedBoxGeometry(
      width,
      height,
      depth,
      segments,
      bevel,
    );
  }, [width, height, depth, radius, segments]);

  useEffect(() => () => geometry.dispose(), [geometry]);

  return <primitive attach="geometry" object={geometry} />;
}
