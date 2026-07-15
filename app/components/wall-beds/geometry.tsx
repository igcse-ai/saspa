"use client";

import { useEffect, useMemo } from "react";
import * as THREE from "three";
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

type LongEdgeBeveledBoxGeometryProps = {
  args: BoxSize;
  radius: number;
  segments?: number;
};

export function LongEdgeBeveledBoxGeometry({
  args,
  radius,
  segments = 4,
}: LongEdgeBeveledBoxGeometryProps) {
  const [width, height, depth] = args;
  const geometry = useMemo(() => {
    const bevel = Math.min(radius, height / 2, depth / 2);
    const halfHeight = height / 2;
    const halfDepth = depth / 2;
    const shape = new THREE.Shape();

    shape.moveTo(-halfDepth + bevel, -halfHeight);
    shape.lineTo(halfDepth - bevel, -halfHeight);
    shape.absarc(
      halfDepth - bevel,
      -halfHeight + bevel,
      bevel,
      -Math.PI / 2,
      0,
      false,
    );
    shape.lineTo(halfDepth, halfHeight - bevel);
    shape.absarc(
      halfDepth - bevel,
      halfHeight - bevel,
      bevel,
      0,
      Math.PI / 2,
      false,
    );
    shape.lineTo(-halfDepth + bevel, halfHeight);
    shape.absarc(
      -halfDepth + bevel,
      halfHeight - bevel,
      bevel,
      Math.PI / 2,
      Math.PI,
      false,
    );
    shape.lineTo(-halfDepth, -halfHeight + bevel);
    shape.absarc(
      -halfDepth + bevel,
      -halfHeight + bevel,
      bevel,
      Math.PI,
      Math.PI * 1.5,
      false,
    );
    shape.closePath();

    const extrudedGeometry = new THREE.ExtrudeGeometry(shape, {
      bevelEnabled: false,
      curveSegments: segments,
      depth: width,
      steps: 1,
    });

    extrudedGeometry.rotateY(Math.PI / 2);
    extrudedGeometry.translate(-width / 2, 0, 0);
    extrudedGeometry.computeVertexNormals();

    return extrudedGeometry;
  }, [width, height, depth, radius, segments]);

  useEffect(() => () => geometry.dispose(), [geometry]);

  return <primitive attach="geometry" object={geometry} />;
}

type TopLongEdgeBeveledBoxGeometryProps = {
  args: BoxSize;
  radius: number;
  segments?: number;
};

export function TopLongEdgeBeveledBoxGeometry({
  args,
  radius,
  segments = 4,
}: TopLongEdgeBeveledBoxGeometryProps) {
  const [width, height, depth] = args;
  const geometry = useMemo(() => {
    const bevel = Math.min(radius, width / 2, height);
    const halfWidth = width / 2;
    const halfHeight = height / 2;
    const shape = new THREE.Shape();

    shape.moveTo(-halfWidth, -halfHeight);
    shape.lineTo(halfWidth, -halfHeight);
    shape.lineTo(halfWidth, halfHeight - bevel);
    shape.absarc(
      halfWidth - bevel,
      halfHeight - bevel,
      bevel,
      0,
      Math.PI / 2,
      false,
    );
    shape.lineTo(-halfWidth + bevel, halfHeight);
    shape.absarc(
      -halfWidth + bevel,
      halfHeight - bevel,
      bevel,
      Math.PI / 2,
      Math.PI,
      false,
    );
    shape.lineTo(-halfWidth, -halfHeight);
    shape.closePath();

    const extrudedGeometry = new THREE.ExtrudeGeometry(shape, {
      bevelEnabled: false,
      curveSegments: segments,
      depth,
      steps: 1,
    });

    extrudedGeometry.translate(0, 0, -depth / 2);
    extrudedGeometry.computeVertexNormals();

    return extrudedGeometry;
  }, [width, height, depth, radius, segments]);

  useEffect(() => () => geometry.dispose(), [geometry]);

  return <primitive attach="geometry" object={geometry} />;
}
