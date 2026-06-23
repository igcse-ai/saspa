"use client";

import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { VERTICAL_WALL_BED_DIMENSIONS } from "./constants";

type BoxSize = readonly [number, number, number];
type Point3 = readonly [number, number, number];

type BeveledBoxGeometryProps = {
  args: BoxSize;
  radius?: number;
};

type TrayGeometryProps = {
  width: number;
  length: number;
  depth: number;
  sideRailWidth: number;
  endRailWidth: number;
  supportThickness: number;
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

export function TrayGeometry({
  width,
  length,
  depth,
  sideRailWidth,
  endRailWidth,
  supportThickness,
}: TrayGeometryProps) {
  const geometry = useMemo(() => {
    const halfWidth = width / 2;
    const halfLength = length / 2;
    const halfDepth = depth / 2;
    const sideRail = Math.min(sideRailWidth, width * 0.45);
    const endRail = Math.min(endRailWidth, length * 0.45);
    const baseThickness = Math.min(supportThickness, depth);

    const x0 = -halfWidth;
    const x1 = halfWidth;
    const y0 = -halfLength;
    const y1 = halfLength;
    const z0 = -halfDepth;
    const z1 = halfDepth;
    const ix0 = x0 + sideRail;
    const ix1 = x1 - sideRail;
    const iy0 = y0 + endRail;
    const iy1 = y1 - endRail;
    const floorZ = z1 - baseThickness;

    const positions: number[] = [];
    const normals: number[] = [];

    function addQuad(
      a: Point3,
      b: Point3,
      c: Point3,
      d: Point3,
      normal: Point3,
    ) {
      positions.push(...a, ...b, ...c, ...a, ...c, ...d);

      for (let vertex = 0; vertex < 6; vertex += 1) {
        normals.push(...normal);
      }
    }

    addQuad(
      [x0, y0, z1],
      [x1, y0, z1],
      [x1, y1, z1],
      [x0, y1, z1],
      [0, 0, 1],
    );
    addQuad(
      [x0, y1, z0],
      [ix0, y1, z0],
      [ix0, y0, z0],
      [x0, y0, z0],
      [0, 0, -1],
    );
    addQuad(
      [ix1, y1, z0],
      [x1, y1, z0],
      [x1, y0, z0],
      [ix1, y0, z0],
      [0, 0, -1],
    );
    addQuad(
      [ix0, iy0, z0],
      [ix1, iy0, z0],
      [ix1, y0, z0],
      [ix0, y0, z0],
      [0, 0, -1],
    );
    addQuad(
      [ix0, y1, z0],
      [ix1, y1, z0],
      [ix1, iy1, z0],
      [ix0, iy1, z0],
      [0, 0, -1],
    );
    addQuad(
      [x0, y0, z0],
      [x0, y0, z1],
      [x0, y1, z1],
      [x0, y1, z0],
      [-1, 0, 0],
    );
    addQuad(
      [x1, y1, z0],
      [x1, y1, z1],
      [x1, y0, z1],
      [x1, y0, z0],
      [1, 0, 0],
    );
    addQuad(
      [x1, y0, z0],
      [x1, y0, z1],
      [x0, y0, z1],
      [x0, y0, z0],
      [0, -1, 0],
    );
    addQuad(
      [x0, y1, z0],
      [x0, y1, z1],
      [x1, y1, z1],
      [x1, y1, z0],
      [0, 1, 0],
    );

    addQuad(
      [ix0, iy0, floorZ],
      [ix1, iy0, floorZ],
      [ix1, iy1, floorZ],
      [ix0, iy1, floorZ],
      [0, 0, -1],
    );
    addQuad(
      [ix0, iy1, z0],
      [ix0, iy1, floorZ],
      [ix0, iy0, floorZ],
      [ix0, iy0, z0],
      [1, 0, 0],
    );
    addQuad(
      [ix1, iy0, z0],
      [ix1, iy0, floorZ],
      [ix1, iy1, floorZ],
      [ix1, iy1, z0],
      [-1, 0, 0],
    );
    addQuad(
      [ix0, iy0, z0],
      [ix0, iy0, floorZ],
      [ix1, iy0, floorZ],
      [ix1, iy0, z0],
      [0, 1, 0],
    );
    addQuad(
      [ix1, iy1, z0],
      [ix1, iy1, floorZ],
      [ix0, iy1, floorZ],
      [ix0, iy1, z0],
      [0, -1, 0],
    );

    const trayGeometry = new THREE.BufferGeometry();

    trayGeometry.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(positions, 3),
    );
    trayGeometry.setAttribute(
      "normal",
      new THREE.Float32BufferAttribute(normals, 3),
    );
    trayGeometry.computeBoundingBox();
    trayGeometry.computeBoundingSphere();

    return trayGeometry;
  }, [width, length, depth, sideRailWidth, endRailWidth, supportThickness]);

  useEffect(() => () => geometry.dispose(), [geometry]);

  return <primitive attach="geometry" object={geometry} />;
}
