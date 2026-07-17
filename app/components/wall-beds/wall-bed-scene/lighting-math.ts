import {
  WALL_LIGHT_DEPTH_DISTANCE,
  WALL_LIGHT_DEPTH_TARGET_HEIGHT_RATIO,
  scaled,
  type WallBedSceneOccupiedWalls,
  type WallBedSceneWall,
} from "./scene-config";

export function getWallLightWalls(
  occupiedWalls: WallBedSceneOccupiedWalls,
): WallBedSceneWall[] {
  const lightWalls: WallBedSceneWall[] = [];

  if (occupiedWalls.wallA) {
    lightWalls.push("wall-a");
  }

  if (occupiedWalls.wallB) {
    lightWalls.push("wall-b");
  }

  if (occupiedWalls.wallC) {
    lightWalls.push("wall-c");
  }

  return lightWalls.length > 0 ? lightWalls : ["wall-a"];
}

export function getAngledLightWallNormalOffset(
  lateralOffset: number,
  roomHeight: number,
) {
  const heightOffset =
    roomHeight * (0.9 - WALL_LIGHT_DEPTH_TARGET_HEIGHT_RATIO);
  const minimumNormalOffset = scaled(0.4);
  const remainingDistanceSquared =
    WALL_LIGHT_DEPTH_DISTANCE ** 2 -
    heightOffset ** 2 -
    lateralOffset ** 2;

  return Math.sqrt(
    Math.max(minimumNormalOffset ** 2, remainingDistanceSquared),
  );
}
