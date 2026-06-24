const MODEL_SCALE = 0.6;
const scaled = (value: number) => value * MODEL_SCALE;

const CABINET_WIDTH = scaled(2.32);
const CABINET_HEIGHT = scaled(3.34);
const CABINET_DEPTH = scaled(0.58);
const FRAME_THICKNESS = scaled(0.065);
const RAIL = FRAME_THICKNESS;
const BASE_HEIGHT = FRAME_THICKNESS;

const HINGE_Y = BASE_HEIGHT + scaled(0.24);
const HINGE_Z = scaled(0.19);
const LEG_WIDTH = scaled(0.024);
const LEG_DEPTH = scaled(0.105);
const BED_SIDE_CLEARANCE = scaled(0.004);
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
    backPlankHeight: scaled(0.42),
    backPlankDepth: scaled(0.08),
    backPlankY: BASE_HEIGHT + scaled(0.83),
  },
  hinge: {
    y: HINGE_Y,
    z: HINGE_Z,
  },
  bed: {
    width: BED_WIDTH,
    length: BED_LENGTH,
    pivotOffsetY: BED_PIVOT_OFFSET_Y,
    panelThickness: scaled(0.16),
    supportThickness: scaled(0.04),
    sideRailWidth: scaled(0.055),
    footRailHeight: scaled(0.055),
    mattressGap: scaled(0.012),
    mattressThickness: scaled(0.22),
    mattressDrop: scaled(0.05),
  },
  leg: {
    width: LEG_WIDTH,
    depth: LEG_DEPTH,
    length: scaled(0.34),
    yFromBedEnd: scaled(0.48),
    mountOffsetZ: scaled(-0.04),
  },
  handle: {
    width: scaled(0.44),
    height: scaled(0.035),
    depth: scaled(0.045),
    barRadius: scaled(0.016),
    postRadius: scaled(0.01),
    postInsetX: scaled(0.08),
    yFromBedEnd: scaled(0.68),
  },
} as const;

export type VerticalWallBedDimensions = typeof VERTICAL_WALL_BED_DIMENSIONS;

export const VERTICAL_WALL_BED_COLORS = {
  cabinetFrame: "#ded8cd",
  cabinetPlank: "#cfc8bc",
  bedFrame: "#eee9df",
  leg: "#c4beb3",
  handle: "#d6d1c8",
  mattressBase: "#f3f0e9",
} as const;

export const VERTICAL_WALL_BED_ASSETS = {
  mattressTextureUrl: "/textures/matress%20texture.png",
  mattressTextureRepeat: [0.9, 1.8] as const,
  whiteWoodTextureUrl: "/textures/white%20wood.png",
  whiteWoodTextureRepeat: [0.24, 0.38] as const,
} as const;
