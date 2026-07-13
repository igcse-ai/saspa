import type {
  WallBedBackPlankOrientation,
  VerticalWallBedDimensions,
  VerticalWallBedSize,
} from "../vertical-wall-bed/constants";
import { WALL_BED_LEG_FRAME_EDGE_INSET } from "../vertical-wall-bed/constants";

const MODEL_SCALE = 1;
const PREVIOUS_MODEL_SCALE = 0.6;
const scaled = (value: number) => value * MODEL_SCALE;
const previousScaled = (value: number) => value * PREVIOUS_MODEL_SCALE;

const CABINET_WIDTH = scaled(2.14);
const CABINET_DEPTH = scaled(0.38);
const FRAME_THICKNESS = scaled(0.023);
const RAIL = FRAME_THICKNESS;
const BASE_HEIGHT = FRAME_THICKNESS;

const LEG_THICKNESS = scaled(0.01);
const LEG_FACE_WIDTH = scaled(0.05);
const BED_SIDE_CLEARANCE = scaled(0.004);
const ORIGINAL_HINGE_Y = BASE_HEIGHT + scaled(0.23);
const ORIGINAL_HINGE_Z = scaled(0.13);
const ORIGINAL_BED_PANEL_THICKNESS = previousScaled(0.16);
const BED_PANEL_THICKNESS = scaled(0.04);
const ORIGINAL_BED_PANEL_CENTER_Z =
  (ORIGINAL_BED_PANEL_THICKNESS - BED_PANEL_THICKNESS) / 2;
const OPEN_FRAME_FLOOR_CLEARANCE = scaled(0.15);
const OPEN_FRAME_CLEARANCE_ADJUSTMENT =
  ORIGINAL_HINGE_Y -
  (ORIGINAL_BED_PANEL_CENTER_Z + BED_PANEL_THICKNESS / 2) -
  OPEN_FRAME_FLOOR_CLEARANCE;
const HINGE_Y = ORIGINAL_HINGE_Y - OPEN_FRAME_CLEARANCE_ADJUSTMENT / 2;
const HINGE_Z = ORIGINAL_HINGE_Z - OPEN_FRAME_CLEARANCE_ADJUSTMENT / 2;
const BED_PANEL_CENTER_Z =
  ORIGINAL_BED_PANEL_CENTER_Z + OPEN_FRAME_CLEARANCE_ADJUSTMENT / 2;
const BED_PIVOT_OFFSET_Y = HINGE_Y - BASE_HEIGHT;

export type HorizontalWallBedDimensions = VerticalWallBedDimensions;

function createHorizontalWallBedDimensions(
  heightCm: number,
  projectionCm: number,
) {
  const cabinetHeight = scaled(heightCm / 100);
  const wallProjection = scaled(projectionCm / 100);
  const bedWidth =
    CABINET_WIDTH - RAIL * 2 - LEG_THICKNESS * 2 - BED_SIDE_CLEARANCE;
  const bedLength =
    wallProjection - CABINET_DEPTH / 2 - HINGE_Z + BED_PIVOT_OFFSET_Y;

  return {
    cabinet: {
      width: CABINET_WIDTH,
      height: cabinetHeight,
      depth: CABINET_DEPTH,
      rail: RAIL,
      baseHeight: BASE_HEIGHT,
      backPlankHeight: scaled(0.4),
      backPlankDepth: RAIL,
      backPlankOrientation: "vertical" as WallBedBackPlankOrientation,
      backPlankY: BASE_HEIGHT + scaled(0.62),
    },
    hinge: {
      y: HINGE_Y,
      z: HINGE_Z,
    },
    bed: {
      width: bedWidth,
      length: bedLength,
      pivotOffsetY: BED_PIVOT_OFFSET_Y,
      panelThickness: BED_PANEL_THICKNESS,
      panelCenterZ: BED_PANEL_CENTER_Z,
      supportThickness: previousScaled(0.04),
      sideRailWidth: scaled(0.015),
      footRailHeight: scaled(0.015),
      mattressGap: scaled(0.01),
      mattressThickness: scaled(0.2),
      mattressDrop: 0,
    },
    leg: {
      width: LEG_THICKNESS,
      depth: LEG_FACE_WIDTH,
      length: HINGE_Y - BED_PANEL_CENTER_Z,
      frameEdgeInset: WALL_BED_LEG_FRAME_EDGE_INSET,
      mountOffsetZ: BED_PANEL_CENTER_Z,
    },
    handle: {
      width: scaled(0.22),
      height: scaled(0.016),
      depth: scaled(0.022),
      barRadius: scaled(0.0075),
      postRadius: scaled(0.005),
      postInsetX: scaled(0.038),
      yFromBedEnd: scaled(0.32),
    },
  };
}

export const DEFAULT_HORIZONTAL_WALL_BED_SIZE: VerticalWallBedSize = "twin";

export const HORIZONTAL_WALL_BED_DIMENSIONS_BY_SIZE = {
  single: createHorizontalWallBedDimensions(104, 109),
  twin: createHorizontalWallBedDimensions(134, 139),
  queen: createHorizontalWallBedDimensions(174, 179),
  simple: createHorizontalWallBedDimensions(134, 139),
} satisfies Record<VerticalWallBedSize, HorizontalWallBedDimensions>;

export const HORIZONTAL_WALL_BED_DIMENSIONS =
  HORIZONTAL_WALL_BED_DIMENSIONS_BY_SIZE[DEFAULT_HORIZONTAL_WALL_BED_SIZE];
