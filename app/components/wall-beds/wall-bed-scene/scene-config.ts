export type WallBedSceneFitBounds = {
  foregroundZ: number;
  maxY: number;
  minY: number;
  width: number;
};

export type WallBedRoomDimensions = {
  width: number;
  depth: number;
  height: number;
};

export type WallBedSceneOccupiedWalls = {
  wallA?: boolean;
  wallB?: boolean;
  wallC?: boolean;
};

export type WallBedSceneFocusWall = "wall-a" | "wall-b" | "wall-c" | null;

export type WallBedSceneWall = NonNullable<WallBedSceneFocusWall>;

export type CameraBounds = {
  maxWorldX: number;
  minWorldX: number;
  minWorldY: number;
  minWorldZ: number;
};

export const SCENE_SCALE = 0.6;
export const scaled = (value: number) => value * SCENE_SCALE;

export const DEFAULT_ROOM_WIDTH_METERS = 3;
export const DEFAULT_ROOM_HEIGHT_METERS = 2.7;
export const DEFAULT_ROOM_DEPTH_METERS = 3.5;
export const CAMERA_REFERENCE_ROOM_WIDTH = scaled(8.5);
export const CAMERA_REFERENCE_ROOM_HEIGHT = scaled(4);
export const ROOM_WIDTH = CAMERA_REFERENCE_ROOM_WIDTH;
export const ROOM_HEIGHT = CAMERA_REFERENCE_ROOM_HEIGHT;
export const WALL_SURFACE_Z = scaled(-0.35);
export const SCENE_CONTENT_Y_OFFSET = 0.24;
export const SCENE_CONTENT_SCALE = 1;
export const CAMERA_TARGET = [0, 1.24, 0.801] as const;
export const CAMERA_FOV_DEGREES = 38;
export const CAMERA_VIEW_ASPECT = 4 / 3;
export const CAMERA_MIN_DISTANCE = 3;
export const CAMERA_MAX_DISTANCE = 4.75;
export const CAMERA_RESET_DURATION_SECONDS = 0.76;
export const CAMERA_DEFAULT_SNAP_DISTANCE_RATIO = 0.25;
export const CAMERA_FLOOR_CLEARANCE = 0.14;
export const CAMERA_WALL_CLEARANCE = 0;
export const TOP_CORNER_CAMERA_CLEARANCE = 0.18;
export const TOP_CORNER_CAMERA_BACK_OFFSET = scaled(6.6);
export const TOP_CORNER_CAMERA_MIN_BACK_OFFSET = scaled(2.3);
export const TOP_EDGE_CENTER_CAMERA_BACK_SHIFT = scaled(2.8);
export const TOP_CORNER_CAMERA_MIN_POLAR_ANGLE = Math.PI * 0.18;
export const TOP_CORNER_CAMERA_MAX_POLAR_ANGLE = Math.PI * 0.92;
export const FLOOR_RAIL_HEIGHT = 0.05;
export const FLOOR_RAIL_DEPTH = 0.015;
export const CEILING_RAIL_HEIGHT = FLOOR_RAIL_HEIGHT;
export const CEILING_RAIL_DEPTH = FLOOR_RAIL_DEPTH;
export const FLOOR_WORLD_Y = SCENE_CONTENT_Y_OFFSET;
export const WALL_WORLD_Z = WALL_SURFACE_Z * SCENE_CONTENT_SCALE;
export const CAMERA_MIN_WORLD_Y = FLOOR_WORLD_Y + CAMERA_FLOOR_CLEARANCE;
export const CAMERA_MIN_WORLD_Z = WALL_WORLD_Z + CAMERA_WALL_CLEARANCE;
export const CAMERA_MIN_POLAR_ANGLE = Math.PI * 0.18;
export const CAMERA_BOUNDARY_EPSILON = 0.0001;
export const CEILING_RAIL_HIDE_CLEARANCE = scaled(0.18);
export const CEILING_RAIL_SHOW_CLEARANCE = scaled(0.32);
export const CAMERA_TARGET_WALL_HEIGHT_RATIO =
  (CAMERA_TARGET[1] - FLOOR_WORLD_Y) / ROOM_HEIGHT;
export const CAMERA_TARGET_TO_WALL_DISTANCE =
  CAMERA_TARGET[2] - WALL_SURFACE_Z;
export const CAMERA_DEFAULT_WALL_DISTANCE =
  CAMERA_MAX_DISTANCE + CAMERA_TARGET_TO_WALL_DISTANCE;
export const CAMERA_VERTICAL_FOV =
  CAMERA_FOV_DEGREES * (Math.PI / 180);
export const CAMERA_HORIZONTAL_FOV =
  2 * Math.atan(Math.tan(CAMERA_VERTICAL_FOV / 2) * CAMERA_VIEW_ASPECT);
export const CAMERA_WALL_FIT_PADDING =
  (CAMERA_DEFAULT_WALL_DISTANCE *
    2 *
    Math.tan(CAMERA_HORIZONTAL_FOV / 2)) /
  ROOM_WIDTH;
export const CAMERA_MIN_DISTANCE_RATIO =
  CAMERA_MIN_DISTANCE / CAMERA_MAX_DISTANCE;
export const MOBILE_CAMERA_MEDIA_QUERY =
  "(max-width: 63.999rem), (orientation: portrait)";
export const MOBILE_CAMERA_DEFAULT_DISTANCE_RATIO = 0.88;
export const ROOM_COLORS = {
  wall: "#ddd8d0",
  floor: "#d0cac1",
  ceiling: "#e8e4dc",
  sideWall: "#d8d3cb",
  frontWall: "#dfdad2",
  floorRail: "#e1dcd3",
  ceilingRail: "#e1dcd3",
} as const;
export const WALL_LIGHT_DIRECTIONAL_COLOR = "#fff4e6";
export const WALL_LIGHT_DIRECTIONAL_INTENSITY = 0.42;
export const WALL_LIGHT_DIRECTIONAL_SHADOW_RADIUS = 6.5;
export const WALL_LIGHT_SPOT_COLOR = "#fff7ed";
export const WALL_LIGHT_SPOT_INTENSITY = 1.25;
export const WALL_LIGHT_SPOT_ANGLE = 0.78;
export const WALL_LIGHT_SPOT_PENUMBRA = 0.95;
export const WALL_LIGHT_SPOT_SHADOW_RADIUS = 8;
export const WALL_LIGHT_DEPTH_DISTANCE = 2;
export const WALL_LIGHT_DEPTH_FILL_INTENSITY = 0.22;
export const WALL_LIGHT_DEPTH_LATERAL_OFFSET_RATIO = 0.25;
export const WALL_LIGHT_DEPTH_SHADOW_INTENSITY = 0.3;
export const WALL_LIGHT_DEPTH_SHADOW_RADIUS = 4.5;
export const WALL_LIGHT_DEPTH_TARGET_HEIGHT_RATIO = 0.45;
export const WALL_LIGHT_SHADOW_NORMAL_BIAS = 0.006;
export const SIDE_WALL_LIGHT_TARGET_INSET = -WALL_SURFACE_Z;
export const FLOOR_TEXTURE_REPEAT = [3.15, 3] as const;
export const FLOOR_TEXTURE_URL = "/textures/wood%20floor.jpg";
export const PLASTER_TEXTURE_URL = "/textures/plaster.png";

export const WALL_BED_SCENE_DEFAULT_OCCUPIED_WALLS = {
  wallA: false,
  wallB: false,
  wallC: false,
} as const satisfies WallBedSceneOccupiedWalls;

export const WALL_BED_SCENE_DEFAULT_ROOM_DIMENSIONS = {
  width: DEFAULT_ROOM_WIDTH_METERS,
  depth: DEFAULT_ROOM_DEPTH_METERS,
  height: DEFAULT_ROOM_HEIGHT_METERS,
} satisfies WallBedRoomDimensions;

export const WALL_BED_SCENE_LAYOUT = {
  contentScale: SCENE_CONTENT_SCALE,
  contentYOffset: SCENE_CONTENT_Y_OFFSET,
  floorWorldY: FLOOR_WORLD_Y,
  floorRailDepth: FLOOR_RAIL_DEPTH,
  wallRenderScale: 1,
  wallSurfaceZ: WALL_SURFACE_Z,
} as const;
