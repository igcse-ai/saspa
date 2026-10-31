import { VERTICAL_WALL_BED_ASSETS, VERTICAL_WALL_BED_SIZE_OPTIONS, type VerticalWallBedSize, WALL_BED_ORIENTATION_OPTIONS } from "@/app/components/wall-beds/vertical-wall-bed/constants";
import { WALL_BED_SCENE_DEFAULT_ROOM_DIMENSIONS, WALL_BED_SCENE_LAYOUT } from "@/app/components/wall-beds/wall-bed-scene/scene-config";
import { type BedOrientation, type BedTextureOption, type BedType, type RoomDimensionId, type WallId } from "./types";

export const SHOWCASE_SCENE_LAYOUT = WALL_BED_SCENE_LAYOUT;

export const SHOWCASE_DEFAULT_ROOM_DIMENSIONS =
  WALL_BED_SCENE_DEFAULT_ROOM_DIMENSIONS;

export const CABINET_ONE_HEIGHT = 2.14;

export const CABINET_TOP_LEVEL = 2.14;

export const VERTICAL_TOP_CABINET_HEIGHT = 0.5;

export const SIMPLE_OVERBED_SHELF_DESIGN = {
  shelfClearanceAboveBed: 0.3,
  shelfClearGap: 0.35,
  shelfCount: 3,
  shelfThickness: 0.02,
} as const;

export const SIMPLE_VERTICAL_SIDE_SHELF_WIDTH_RATIO = 1;

export const SIMPLE_VERTICAL_SIDE_SHELF_BED_GAP = 0.1;

export const SIMPLE_VERTICAL_WALL_HANGER_BED_GAP = 0.15;

export const SIMPLE_VERTICAL_WALL_HANGER_WIDTH = 0.4;

export const CABINET_BACK_WALL_GAP = SHOWCASE_SCENE_LAYOUT.floorRailDepth;

export const BED_WALL_END_CLEARANCE = SHOWCASE_SCENE_LAYOUT.floorRailDepth;

export const BED_ROOM_PROJECTION_CLEARANCE = 0.05;

export const OPEN_CLOSE_BUTTON_CLASS =
  "relative z-10 rounded-full text-center transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8ca084] focus-visible:ring-offset-2 focus-visible:ring-offset-background";

export const ROOM_DIMENSION_LABEL_CLASS =
  "row-start-1 mb-1 h-3.5 w-full whitespace-nowrap text-center font-sans text-[0.68rem] font-semibold leading-none text-[#596d60] desktop-landscape:h-4 desktop-landscape:text-[0.8rem]";

export const BED_CONTROL_FIELD_CLASS =
  "flex h-11 min-w-0 w-full items-center justify-between rounded-full border border-transparent bg-[#fdfcf8] px-2 font-sans text-[0.82rem] font-bold text-[#30483b] outline-none transition-colors hover:bg-[#f8faf5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8ca084] sm:px-3";

export const BED_PARAMETER_LABEL_CLASS =
  "block min-w-0 whitespace-nowrap text-center font-sans text-[clamp(0.58rem,3vw,0.72rem)] font-bold leading-tight text-[#596d60] sm:text-xs";

export const CABINET_CARD_TITLE_CLASS =
  "font-sans text-[0.9rem] font-bold leading-tight text-[#22352b]";

export const BED_CARD_TITLE_CLASS = CABINET_CARD_TITLE_CLASS;

// Flex label wrappers expose the text baselines so different font sizes align naturally.
export const FURNITURE_CARD_HEADER_CLASS =
  "grid min-h-9 items-baseline gap-1 transition-[margin-top,margin-bottom] duration-[260ms] ease-[ease] motion-reduce:transition-none desktop-landscape:-mx-[1.625rem] [&_[data-pill-label]]:flex";

// TEMPORARY: replace bed and wardrobe color dropdowns with an X inside each card header.
// Set this to false to restore both color dropdowns and their original outside X positions.
export const TEMPORARILY_HIDE_CARD_COLOR_PICKERS = true;

export const BED_CARD_TITLE_MAX_FONT_SIZE_PX = 15.2;

export const CABINET_CARD_TITLE_MAX_FONT_SIZE_PX = 14.4;

export const MOBILE_PRICE_VALUE_MAX_FONT_SIZE_PX = 20;

export const BED_OPTION_PALETTE_CLASS =
  "absolute top-[calc(100%+0.45rem)] z-[1100] max-h-[26rem] overflow-y-auto rounded-[1.35rem] border border-[#d8e2d4] bg-[#fdfcf8] p-3 [scrollbar-color:#b0b0b0_transparent] [scrollbar-width:thin]";

export const PILL_LABEL_MAX_FONT_SIZE_PX = 13.12;

export const PILL_LABEL_MIN_FONT_SIZE_PX = 8.5;

export const BED_TYPE_PILL_LABEL_MAX_FONT_SIZE_PX = 12;

export const MOBILE_OPEN_CLOSE_LABEL_MAX_FONT_SIZE_PX = 11.75;

export const COMPACT_OPEN_CLOSE_LABEL_MAX_FONT_SIZE_PX = 11.5;

export const OFFSET_INPUT_MAX_FONT_SIZE_PX = 16;

export const OFFSET_INPUT_MIN_FONT_SIZE_PX = 9;

export const ROOM_DIMENSION_VALUE_MAX_FONT_SIZE_PX = 16;

export const ROOM_DIMENSION_VALUE_MIN_FONT_SIZE_PX = 8;

export const ROOM_DIMENSION_UNIT_FONT_RATIO = 0.65;

export const ROOM_DIMENSION_VALUE_UNIT_GAP_PX = 4;

export const BED_ROOM_CLEARANCE = 0.12;

export const TOP_CABINET_CEILING_CLEARANCE = 0.05;

export const OPEN_BED_CAMERA_FOREGROUND_CLEARANCE = 0.22;

export const OPEN_BED_CAMERA_VERTICAL_CLEARANCE = 0.1;

export const BED_FOOTPRINT_CLEARANCE = 0.04;

export const SIDE_CABINET_DOOR_CLEARANCE = 0.05;

export const OFFSET_STEP_CM = 5;

export const CABINET_ONE_DEFAULT_WIDTH_CM = 30;

export const HANGER_CABINET_DEFAULT_WIDTH_CM = 50;

export const STANDALONE_CABINET_DEFAULT_WIDTH_CM = 100;

export const DEFAULT_ROOM_WIDTH_METERS = 3.2;

export const CABINET_ONE_WIDTH_OPTIONS_CM = [
  30, 40, 50, 60, 70, 80, 90, 100,
] as const;

export const HANGER_CABINET_WIDTH_OPTIONS_CM = [50, 100] as const;

export const TALL_SIDE_CABINET_COMPARTMENT_COUNT = 5;

export const STANDALONE_CABINET_DEPTH_METERS = 0.5;

export const STANDALONE_CABINET_NORMAL_HEIGHT_METERS = 2;

export const STANDALONE_CABINET_TALL_HEIGHT_METERS = 2.4;

export const SHORT_SIDE_CABINET_COMPARTMENT_COUNT_BY_SIZE = {
  single: 2,
  twin: 3,
  queen: 4,
  simple: 3,
} satisfies Record<VerticalWallBedSize, number>;

export const OFFSET_CENTER_PRECISION = 0.001;

export const BED_INTERVAL_EPSILON = 0.0001;

export const ROOM_DIMENSION_MAX_METERS = 10;

export const ROOM_LAYOUT_MAX_CENTER_CANDIDATES = 18;

export const ROOM_LAYOUT_CENTER_FRACTIONS = [
  0,
  0.125,
  0.25,
  0.375,
  0.5,
  0.625,
  0.75,
  0.875,
  1,
] as const;

export const FLOATING_DROPDOWN_VIEWPORT_PADDING_PX = 12;

export const OPEN_DROPDOWN_SCROLL_PADDING_PX = 12;

export const TEXTURE_PALETTE_PREFERRED_MAX_HEIGHT_PX = 352;

export const PARAMETER_DRAG_SCROLL_IGNORE_SELECTOR =
  'a, button, input, label, select, textarea, [contenteditable="true"], [role="button"], [role="option"]';

export const WALL_BED_BASE_PRICE_BY_SIZE_KWD = {
  single: 225,
  twin: 275,
  queen: 330,
  simple: 70,
} satisfies Record<VerticalWallBedSize, number>;

export const ROOM_DIMENSION_FIELDS = [
  { id: "width", label: "Room width" },
  { id: "depth", label: "Room depth" },
  { id: "height", label: "Room height" },
] as const satisfies ReadonlyArray<{
  id: RoomDimensionId;
  label: string;
}>;

export const WALL_OPTIONS = [
  { id: "wall-a", label: "Wall A" },
  { id: "wall-b", label: "Wall B" },
  { id: "wall-c", label: "Wall C" },
] as const satisfies ReadonlyArray<{
  id: WallId;
  label: string;
}>;

export const BED_TEXTURES_ENDPOINT = "/api/bed-textures";

export const WALL_BED_THUMBNAILS_ENDPOINT = "/api/wall-bed-thumbnails";

export const DEFAULT_BED_TEXTURE_OPTION = {
  id: "White wood.webp",
  name: "White wood.webp",
  url: VERTICAL_WALL_BED_ASSETS.whiteWoodTextureUrl,
} as const satisfies BedTextureOption;

export const BED_SIZE_SCORE_BY_SIZE = Object.fromEntries(
  VERTICAL_WALL_BED_SIZE_OPTIONS.map((option) => [option.id, option.widthCm]),
) as Record<VerticalWallBedSize, number>;

export const BED_SIZE_OPTION_INDEX_BY_SIZE = Object.fromEntries(
  VERTICAL_WALL_BED_SIZE_OPTIONS.map((option, index) => [option.id, index]),
) as Record<VerticalWallBedSize, number>;

export const BED_ORIENTATION_OPTION_INDEX_BY_ORIENTATION = Object.fromEntries(
  WALL_BED_ORIENTATION_OPTIONS.map((option, index) => [option.id, index]),
) as Record<BedOrientation, number>;

export const EMPTY_ROOM_MINIMUM_BED_TYPES = [
  { orientation: "vertical", size: "single" },
  { orientation: "horizontal", size: "single" },
] as const satisfies ReadonlyArray<BedType>;
