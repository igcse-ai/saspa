import { describe, expect, it } from "vitest";
import * as THREE from "three";
import {
  createCameraBounds,
  createRoomLayout,
  getCameraPositionAtDistanceRatio,
  getConstrainedCameraPosition,
  getFacingWallFromCamera,
  getNearestAllowedAzimuthAngle,
  getNormalViewFocusWall,
  getTopCornerCameraPositionForWall,
  isCameraOutsideBounds,
} from "./camera-math";
import { getAngledLightWallNormalOffset, getWallLightWalls } from "./lighting-math";
import {
  CAMERA_MIN_WORLD_Y,
  CAMERA_MIN_WORLD_Z,
  TOP_CORNER_CAMERA_MAX_POLAR_ANGLE,
  TOP_CORNER_CAMERA_MIN_POLAR_ANGLE,
  WALL_BED_SCENE_DEFAULT_ROOM_DIMENSIONS,
  WALL_BED_SCENE_LAYOUT,
  type CameraBounds,
} from "./scene-config";

describe("scene wall selection", () => {
  it("focuses only a single occupied wall", () => {
    expect(getNormalViewFocusWall({})).toBeNull();
    expect(getNormalViewFocusWall({ wallA: true })).toBe("wall-a");
    expect(getNormalViewFocusWall({ wallB: true })).toBe("wall-b");
    expect(getNormalViewFocusWall({ wallC: true })).toBe("wall-c");
    expect(getNormalViewFocusWall({ wallA: true, wallB: true })).toBeNull();
  });

  it("orders occupied light walls and falls back to wall A", () => {
    expect(getWallLightWalls({})).toEqual(["wall-a"]);
    expect(getWallLightWalls({ wallC: true, wallA: true })).toEqual([
      "wall-a",
      "wall-c",
    ]);
    expect(getWallLightWalls({ wallA: true, wallB: true, wallC: true })).toEqual([
      "wall-a",
      "wall-b",
      "wall-c",
    ]);
  });
});

describe("room and camera layout", () => {
  it("preserves the default room layout and scene constants", () => {
    const layout = createRoomLayout(WALL_BED_SCENE_DEFAULT_ROOM_DIMENSIONS);

    expect(WALL_BED_SCENE_LAYOUT).toEqual({
      contentScale: 1,
      contentYOffset: 0.24,
      floorWorldY: 0.24,
      floorRailDepth: 0.015,
      wallRenderScale: 1,
      wallSurfaceZ: -0.21,
    });
    expect(layout.roomWidth).toBe(3);
    expect(layout.roomHeight).toBe(2.7);
    expect(layout.roomDepth).toBe(3.5);
    expect(layout.roomHalfWidth).toBe(1.5);
    expect(layout.roomCenterZ).toBeCloseTo(1.54, 12);
    expect(layout.roomFrontZ).toBeCloseTo(3.29, 12);
    expect(layout.ceilingWorldY).toBeCloseTo(2.94, 12);
    expect(layout.cameraTarget[0]).toBe(0);
    expect(layout.cameraTarget[1]).toBeCloseTo(1.365, 12);
    expect(layout.cameraTarget[2]).toBeCloseTo(0.801, 12);
    expect(layout.cameraInitialPosition[2] - layout.cameraTarget[2]).toBeCloseTo(
      layout.cameraMaxDistance,
      12,
    );
  });

  it("rotates the normal camera toward a single side wall", () => {
    const wallBLayout = createRoomLayout(
      WALL_BED_SCENE_DEFAULT_ROOM_DIMENSIONS,
      undefined,
      "wall-b",
    );
    const wallCLayout = createRoomLayout(
      WALL_BED_SCENE_DEFAULT_ROOM_DIMENSIONS,
      undefined,
      "wall-c",
    );

    expect(wallBLayout.cameraInitialPosition[0]).toBeLessThan(
      wallBLayout.cameraTarget[0],
    );
    expect(wallCLayout.cameraInitialPosition[0]).toBeGreaterThan(
      wallCLayout.cameraTarget[0],
    );
    expect(wallBLayout.cameraInitialPosition[2]).toBe(
      wallBLayout.cameraTarget[2],
    );
    expect(wallCLayout.cameraInitialPosition[2]).toBe(
      wallCLayout.cameraTarget[2],
    );
  });

  it("clamps invalid room dimensions and expands for fit bounds", () => {
    const baseline = createRoomLayout({ width: 0, depth: -1, height: 0 });
    const fitted = createRoomLayout(
      WALL_BED_SCENE_DEFAULT_ROOM_DIMENSIONS,
      { foregroundZ: 3, maxY: 3.4, minY: 0, width: 6 },
    );
    const defaultLayout = createRoomLayout(
      WALL_BED_SCENE_DEFAULT_ROOM_DIMENSIONS,
    );

    expect(baseline.roomWidth).toBe(0.1);
    expect(baseline.roomDepth).toBe(0.1);
    expect(baseline.roomHeight).toBe(0.1);
    expect(fitted.cameraMaxDistance).toBeGreaterThan(
      defaultLayout.cameraMaxDistance,
    );
  });

  it("scales camera distance without changing its target", () => {
    expect(
      getCameraPositionAtDistanceRatio([2, 3, 6], [1, 1, 2], 0.5),
    ).toEqual([1.5, 2, 4]);
  });
});

describe("camera wall orientation and bounds", () => {
  it("detects the wall faced by the camera", () => {
    const target = new THREE.Vector3(0, 0, 0);

    expect(getFacingWallFromCamera(new THREE.Vector3(0, 0, 2), target)).toBe(
      "wall-a",
    );
    expect(getFacingWallFromCamera(new THREE.Vector3(-2, 0, 0), target)).toBe(
      "wall-b",
    );
    expect(getFacingWallFromCamera(new THREE.Vector3(2, 0, 0), target)).toBe(
      "wall-c",
    );
  });

  it("rotates the top-corner position around its target", () => {
    const target = new THREE.Vector3(0, 0, 0);
    const position = new THREE.Vector3(0, 0, 1);

    expect(
      getTopCornerCameraPositionForWall(position, target, "wall-a").toArray(),
    ).toEqual([0, 0, 1]);
    expect(
      getTopCornerCameraPositionForWall(position, target, "wall-b").toArray(),
    ).toEqual([-1, 0, 2.220446049250313e-16]);
    expect(
      getTopCornerCameraPositionForWall(position, target, "wall-c").toArray(),
    ).toEqual([1, 0, 2.220446049250313e-16]);
  });

  it("builds bounds for same and opposing occupied walls", () => {
    expect(createCameraBounds(2, { wallA: true })).toEqual({
      maxWorldX: Number.POSITIVE_INFINITY,
      minWorldX: Number.NEGATIVE_INFINITY,
      minWorldY: CAMERA_MIN_WORLD_Y,
      minWorldZ: CAMERA_MIN_WORLD_Z,
    });
    expect(createCameraBounds(2, { wallB: true })).toMatchObject({
      maxWorldX: 2,
      minWorldX: Number.NEGATIVE_INFINITY,
      minWorldZ: Number.NEGATIVE_INFINITY,
    });
    expect(createCameraBounds(2, { wallC: true })).toMatchObject({
      maxWorldX: Number.POSITIVE_INFINITY,
      minWorldX: -2,
      minWorldZ: Number.NEGATIVE_INFINITY,
    });
    expect(createCameraBounds(2, { wallB: true, wallC: true })).toMatchObject({
      maxWorldX: Number.POSITIVE_INFINITY,
      minWorldX: Number.NEGATIVE_INFINITY,
      minWorldZ: Number.NEGATIVE_INFINITY,
    });
  });

  it("constrains a camera while preserving its orbit radius", () => {
    const target = new THREE.Vector3(0, 1, 0);
    const position = new THREE.Vector3(3, -1, -3);
    const bounds: CameraBounds = {
      maxWorldX: 1,
      minWorldX: -1,
      minWorldY: CAMERA_MIN_WORLD_Y,
      minWorldZ: CAMERA_MIN_WORLD_Z,
    };
    const constrained = getConstrainedCameraPosition(
      position,
      target,
      bounds,
      TOP_CORNER_CAMERA_MIN_POLAR_ANGLE,
      TOP_CORNER_CAMERA_MAX_POLAR_ANGLE,
    );

    expect(isCameraOutsideBounds(constrained, bounds)).toBe(false);
    expect(constrained.distanceTo(target)).toBeCloseTo(
      position.distanceTo(target),
      10,
    );
  });

  it("selects an allowed azimuth and keeps angled light distance stable", () => {
    const bounds: CameraBounds = {
      maxWorldX: 0.5,
      minWorldX: -0.5,
      minWorldY: CAMERA_MIN_WORLD_Y,
      minWorldZ: -0.5,
    };
    const target = new THREE.Vector3(0, 1, 0);
    const angle = getNearestAllowedAzimuthAngle(
      Math.PI / 2,
      2,
      target,
      bounds,
    );
    const worldX = target.x + 2 * Math.sin(angle);
    const worldZ = target.z + 2 * Math.cos(angle);

    expect(worldX).toBeLessThanOrEqual(bounds.maxWorldX + 0.0001);
    expect(worldX).toBeGreaterThanOrEqual(bounds.minWorldX - 0.0001);
    expect(worldZ).toBeGreaterThanOrEqual(bounds.minWorldZ - 0.0001);
    expect(getAngledLightWallNormalOffset(0.5, 2.7)).toBeCloseTo(
      Math.sqrt(4 - 1.215 ** 2 - 0.5 ** 2),
      12,
    );
  });
});
