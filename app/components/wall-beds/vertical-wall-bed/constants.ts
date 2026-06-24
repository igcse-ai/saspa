const CABINET_WIDTH = 2.32;
const CABINET_HEIGHT = 3.34;
const CABINET_DEPTH = 0.58;
const FRAME_THICKNESS = 0.065;
const RAIL = FRAME_THICKNESS;
const BASE_HEIGHT = FRAME_THICKNESS;

const HINGE_Y = BASE_HEIGHT + 0.32;
const HINGE_Z = 0.19;
const LEG_WIDTH = 0.024;
const LEG_DEPTH = 0.105;
const BED_SIDE_CLEARANCE = 0.004;
const BED_WIDTH = CABINET_WIDTH - RAIL * 2 - LEG_WIDTH * 2 - BED_SIDE_CLEARANCE;
const BED_PIVOT_OFFSET_Y = HINGE_Y - BASE_HEIGHT;
const BED_LENGTH = CABINET_HEIGHT - BASE_HEIGHT - RAIL;

export const VERTICAL_WALL_BED_DIMENSIONS = {
  cabinet: {
    width: CABINET_WIDTH,
    height: CABINET_HEIGHT,
    depth: CABINET_DEPTH,
    rail: RAIL,
    baseHeight: BASE_HEIGHT,
    backPlankHeight: 0.32,
    backPlankDepth: 0.08,
    backPlankY: BASE_HEIGHT + 0.58,
  },
  hinge: {
    y: HINGE_Y,
    z: HINGE_Z,
  },
  bed: {
    width: BED_WIDTH,
    length: BED_LENGTH,
    pivotOffsetY: BED_PIVOT_OFFSET_Y,
    panelThickness: 0.16,
    supportThickness: 0.04,
    sideRailWidth: 0.055,
    footRailHeight: 0.055,
    mattressGap: 0.012,
    mattressThickness: 0.22,
    mattressDrop: 0.05,
  },
  leg: {
    width: LEG_WIDTH,
    depth: LEG_DEPTH,
    length: 0.42,
    yFromBedEnd: 0.48,
    mountOffsetZ: -0.04,
  },
  handle: {
    width: 0.42,
    height: 0.035,
    depth: 0.055,
    yFromBedEnd: 0.68,
  },
  bevel: {
    radius: 0.012,
    segments: 2,
  },
  model: {
    yOffset: 0.24,
    scale: 0.6,
  },
} as const;

export type VerticalWallBedDimensions = typeof VERTICAL_WALL_BED_DIMENSIONS;

export const VERTICAL_WALL_BED_COLORS = {
  cabinetFrame: "#d8d4cc",
  cabinetPlank: "#c9c4bb",
  bedFrame: "#d5d1c8",
  leg: "#bcb7ae",
  handle: "#aaa49a",
  mattressBase: "#ebe6dc",
} as const;

export const VERTICAL_WALL_BED_ASSETS = {
  mattressTextureUrl: "/textures/matress%20texture.png",
  mattressTextureRepeat: [0.9, 1.8] as const,
} as const;
