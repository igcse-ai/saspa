const MODEL_SCALE = 1;
const scaled = (value: number) => value * MODEL_SCALE;

const CABINET_HEIGHT = scaled(2.14);
const CABINET_DEPTH = scaled(0.38);
const WALL_PROJECTION = scaled(2.16);
const FRAME_THICKNESS = scaled(0.023);
const RAIL = FRAME_THICKNESS;
const BASE_HEIGHT = FRAME_THICKNESS;
export const WALL_BED_CABINET_EDGE_RADIUS = scaled(0.004);

// The recess and its floor fit within the original panel thickness.
export const WALL_BED_TRAY = {
  railWidth: scaled(0.016),
  mattressGap: scaled(0.003),
  baseThickness: scaled(0.006),
};

// The open board spans 140–180 mm above the floor. Keep the folding
// leg pivots 10 mm below its upper edge.
export const OPEN_FRAME_FLOOR_CLEARANCE = scaled(0.14);
export const WALL_BED_LEG_LENGTH = scaled(0.17);
export const WALL_BED_LEG_THICKNESS = scaled(0.01);
export const WALL_BED_LEG_DEPTH = scaled(0.045);
export const WALL_BED_LEG_FRAME_EDGE_INSET = scaled(0.06);
const BED_SIDE_CLEARANCE = scaled(0.004);
const ORIGINAL_HINGE_Y = BASE_HEIGHT + scaled(0.25);
const ORIGINAL_HINGE_Z = scaled(0.13);
const HINGE_LAYOUT_PANEL_THICKNESS = scaled(0.096);
const BED_PANEL_THICKNESS = scaled(0.04);
const BED_SUPPORT_THICKNESS = scaled(0.024);
const HINGE_LAYOUT_PANEL_CENTER_Z =
  (HINGE_LAYOUT_PANEL_THICKNESS - BED_PANEL_THICKNESS) / 2;
const OPEN_FRAME_CLEARANCE_ADJUSTMENT =
  ORIGINAL_HINGE_Y -
  (HINGE_LAYOUT_PANEL_CENTER_Z + BED_PANEL_THICKNESS / 2) -
  OPEN_FRAME_FLOOR_CLEARANCE;
const HINGE_Y = ORIGINAL_HINGE_Y - OPEN_FRAME_CLEARANCE_ADJUSTMENT / 2;
const HINGE_Z = ORIGINAL_HINGE_Z - OPEN_FRAME_CLEARANCE_ADJUSTMENT / 2;
const BED_PANEL_CENTER_Z =
  HINGE_LAYOUT_PANEL_CENTER_Z + OPEN_FRAME_CLEARANCE_ADJUSTMENT / 2;
const BED_PIVOT_OFFSET_Y = HINGE_Y - BASE_HEIGHT;
const BED_LENGTH =
  WALL_PROJECTION - CABINET_DEPTH / 2 - HINGE_Z + BED_PIVOT_OFFSET_Y;

export type WallBedBackPlankOrientation = "horizontal" | "vertical";

export const VERTICAL_WALL_BED_SIZE_OPTIONS = [
  { id: "single", label: "Single", widthCm: 104 },
  { id: "twin", label: "Twin", widthCm: 134 },
  { id: "queen", label: "Queen", widthCm: 174 },
  { id: "simple", label: "Simple", widthCm: 90 },
] as const;

export type VerticalWallBedSize =
  (typeof VERTICAL_WALL_BED_SIZE_OPTIONS)[number]["id"];

export const DEFAULT_VERTICAL_WALL_BED_SIZE: VerticalWallBedSize = "single";

export const WALL_BED_ORIENTATION_OPTIONS = [
  { id: "vertical", label: "Vertical" },
  { id: "horizontal", label: "Horizontal" },
] as const;

export type WallBedOrientation =
  (typeof WALL_BED_ORIENTATION_OPTIONS)[number]["id"];

export const WALL_BED_CABINET_PLACEMENT_OPTIONS = [
  { id: "left", label: "Left side" },
  { id: "top", label: "Top" },
  { id: "right", label: "Right side" },
] as const;

export type WallBedCabinetPlacement =
  (typeof WALL_BED_CABINET_PLACEMENT_OPTIONS)[number]["id"];

export const WALL_BED_CABINET_OPTIONS = [
  { id: "cabinet-1", label: "Shelf" },
  { id: "cabinet-2", label: "Wardrobe" },
  { id: "cabinet-3", label: "Split wardrobe" },
] as const;

export const TOP_WALL_BED_CABINET_OPTION = {
  id: "top-cabinet",
  label: "Overbed cabinet",
} as const;

export const VERTICAL_TOP_WALL_BED_CABINET_LABEL = "Upper cabinet";

export const SIMPLE_HORIZONTAL_OVERBED_SHELF_OPTIONS = [
  { id: "wall-shelf", label: "Wall shelf" },
  { id: "split-wall-shelf", label: "Split wall shelf" },
] as const;

export const HORIZONTAL_OVERBED_CABINET_OPTIONS = [
  TOP_WALL_BED_CABINET_OPTION,
  { id: "bookshelf-overbed", label: "Bookshelf" },
  { id: "split-overbed", label: "Split Cabinet" },
  { id: "bridge-overbed", label: "Grid cabinet" },
  ...SIMPLE_HORIZONTAL_OVERBED_SHELF_OPTIONS,
] as const;

export type HorizontalOverbedCabinetType =
  (typeof HORIZONTAL_OVERBED_CABINET_OPTIONS)[number]["id"];

export type SimpleHorizontalOverbedShelfType =
  (typeof SIMPLE_HORIZONTAL_OVERBED_SHELF_OPTIONS)[number]["id"];

export function isSimpleHorizontalOverbedShelfType(
  type: HorizontalOverbedCabinetType,
): type is SimpleHorizontalOverbedShelfType {
  return SIMPLE_HORIZONTAL_OVERBED_SHELF_OPTIONS.some(
    (option) => option.id === type,
  );
}

export const SIMPLE_VERTICAL_SIDE_ACCESSORY_OPTIONS = [
  { id: "three-side-shelves", label: "Wall shelf", cabinetType: "cabinet-1" },
  { id: "single-side-hanger", label: "Wall hanger", cabinetType: "cabinet-2" },
] as const;

export type SimpleVerticalSideAccessoryType =
  (typeof SIMPLE_VERTICAL_SIDE_ACCESSORY_OPTIONS)[number]["id"];

export const SIMPLE_WALL_BED_SIZE_OPTIONS = [
  { id: "80x180", widthCm: 80, lengthCm: 180 },
] as const;

export type SimpleWallBedSize =
  (typeof SIMPLE_WALL_BED_SIZE_OPTIONS)[number]["id"];

export const DEFAULT_SIMPLE_WALL_BED_SIZE: SimpleWallBedSize = "80x180";

function createVerticalWallBedDimensions(widthCm: number) {
  const cabinetWidth = scaled(widthCm / 100);
  const bedWidth =
    cabinetWidth - (RAIL + WALL_BED_LEG_THICKNESS) * 2 - BED_SIDE_CLEARANCE;

  return {
    cabinet: {
      width: cabinetWidth,
      height: CABINET_HEIGHT,
      depth: CABINET_DEPTH,
      rail: RAIL,
      baseHeight: BASE_HEIGHT,
      backPlankHeight: scaled(0.3),
      backPlankDepth: RAIL,
      backPlankOrientation: "horizontal" as WallBedBackPlankOrientation,
      backPlankY: BASE_HEIGHT + scaled(0.62),
    },
    hinge: {
      y: HINGE_Y,
      z: HINGE_Z,
    },
    bed: {
      width: bedWidth,
      length: BED_LENGTH,
      pivotOffsetY: BED_PIVOT_OFFSET_Y,
      panelThickness: BED_PANEL_THICKNESS,
      panelCenterZ: BED_PANEL_CENTER_Z,
      supportThickness: BED_SUPPORT_THICKNESS,
      ...WALL_BED_TRAY,
      mattressThickness: scaled(0.2),
    },
    leg: {
      width: WALL_BED_LEG_THICKNESS,
      depth: WALL_BED_LEG_DEPTH,
      length: WALL_BED_LEG_LENGTH,
      frameEdgeInset: WALL_BED_LEG_FRAME_EDGE_INSET,
      mountOffsetZ: HINGE_Y - WALL_BED_LEG_LENGTH,
    },
    handle: {
      width: scaled(0.22),
      height: scaled(0.016),
      depth: scaled(0.022),
      barRadius: scaled(0.0075),
      postRadius: scaled(0.005),
      postInsetX: scaled(0.038),
      yFromBedEnd: scaled(0.56),
    },
  };
}

type StandardVerticalWallBedDimensions = ReturnType<
  typeof createVerticalWallBedDimensions
>;

export type VerticalWallBedDimensions = Omit<
  StandardVerticalWallBedDimensions,
  "cabinet" | "leg"
> & {
  cabinet: StandardVerticalWallBedDimensions["cabinet"] & {
    wallOffset?: number;
  };
  leg: StandardVerticalWallBedDimensions["leg"] & {
    additionalMountYs?: readonly number[];
  };
};

export const SIMPLE_VERTICAL_WALL_BED_DESIGN = {
  pivotBoard: {
    height: OPEN_FRAME_FLOOR_CLEARANCE,
    thickness: scaled(0.02),
    wallGap: scaled(0.27),
  },
  bedBoard: {
    thickness: scaled(0.02),
    overlapBelowPivot: scaled(0.05),
  },
  footLeg: {
    length: OPEN_FRAME_FLOOR_CLEARANCE,
    thickness: scaled(0.02),
    insetFromBedEnd: scaled(0.15),
  },
  mattressThickness: scaled(0.2),
} as const;

export function createSimpleVerticalWallBedDimensions(
  simpleSize: SimpleWallBedSize = DEFAULT_SIMPLE_WALL_BED_SIZE,
): VerticalWallBedDimensions {
  const { bedBoard, footLeg, mattressThickness, pivotBoard } =
    SIMPLE_VERTICAL_WALL_BED_DESIGN;
  const size = SIMPLE_WALL_BED_SIZE_OPTIONS.find(
    (option) => option.id === simpleSize,
  )!;
  const bedWidth = scaled(size.widthCm / 100);
  const bedLength = scaled(size.lengthCm / 100);
  const pivotAxisY = pivotBoard.height;
  const pivotAxisZ = -pivotBoard.thickness / 2;
  const topLegMountY =
    bedLength - bedBoard.overlapBelowPivot - footLeg.insetFromBedEnd;

  return {
    cabinet: {
      width: bedWidth,
      height:
        pivotAxisY + bedLength - bedBoard.overlapBelowPivot,
      depth: pivotBoard.thickness,
      rail: pivotBoard.thickness,
      baseHeight: pivotBoard.height,
      backPlankHeight: pivotBoard.height,
      backPlankDepth: pivotBoard.thickness,
      backPlankOrientation: "horizontal",
      backPlankY: pivotBoard.height / 2,
      wallOffset: pivotBoard.wallGap + pivotBoard.thickness / 2,
    },
    hinge: {
      y: pivotAxisY,
      z: pivotAxisZ,
    },
    bed: {
      width: bedWidth,
      length: bedLength,
      pivotOffsetY: bedBoard.overlapBelowPivot,
      panelThickness: bedBoard.thickness,
      panelCenterZ: -bedBoard.thickness / 2,
      supportThickness: footLeg.thickness,
      ...WALL_BED_TRAY,
      mattressThickness,
    },
    leg: {
      width: bedWidth - scaled(0.1),
      depth: footLeg.thickness,
      length: footLeg.length,
      frameEdgeInset: footLeg.insetFromBedEnd,
      mountOffsetZ: footLeg.length / 2,
      additionalMountYs: [topLegMountY / 2],
    },
    handle: {
      width: 0,
      height: 0,
      depth: 0,
      barRadius: 0,
      postRadius: 0,
      postInsetX: 0,
      yFromBedEnd: 0,
    },
  };
}

export const SIMPLE_VERTICAL_WALL_BED_DIMENSIONS_BY_SIZE =
  Object.fromEntries(
    SIMPLE_WALL_BED_SIZE_OPTIONS.map((option) => [
      option.id,
      createSimpleVerticalWallBedDimensions(option.id),
    ]),
  ) as Record<SimpleWallBedSize, VerticalWallBedDimensions>;

export const SIMPLE_VERTICAL_WALL_BED_DIMENSIONS =
  SIMPLE_VERTICAL_WALL_BED_DIMENSIONS_BY_SIZE[DEFAULT_SIMPLE_WALL_BED_SIZE];

export const VERTICAL_WALL_BED_DIMENSIONS_BY_SIZE = {
  single: createVerticalWallBedDimensions(104),
  twin: createVerticalWallBedDimensions(134),
  queen: createVerticalWallBedDimensions(174),
  simple: SIMPLE_VERTICAL_WALL_BED_DIMENSIONS,
} satisfies Record<VerticalWallBedSize, VerticalWallBedDimensions>;

export const VERTICAL_WALL_BED_DIMENSIONS =
  VERTICAL_WALL_BED_DIMENSIONS_BY_SIZE[DEFAULT_VERTICAL_WALL_BED_SIZE];

export const VERTICAL_WALL_BED_COLORS = {
  cabinetFrame: "#ded8cd",
  cabinetPlank: "#cfc8bc",
  bedFrame: "#eee9df",
  leg: "#c4beb3",
  handle: "#d6d1c8",
  mattressBase: "#f3f0e9",
  mattressTape: "#e6dfd3",
} as const;

export const VERTICAL_WALL_BED_ASSETS = {
  bedTextureFolderUrl: "/textures/bed",
  cabinetThumbnailFolderUrl: "/thumbnails/cabinets",
  mattressTextureUrl: "/textures/matress%20texture.webp",
  typeThumbnailFolderUrl: "/thumbnails/types",
  whiteWoodTextureUrl: "/textures/bed/White%20wood.webp",
} as const;
