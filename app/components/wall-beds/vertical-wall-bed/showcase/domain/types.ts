import { type HorizontalWallBedDimensions } from "@/app/components/wall-beds/horizontal-wall-bed/constants";
import { type WallBedRoomDimensions } from "@/app/components/wall-beds/wall-bed-scene/scene-config";
import { type HorizontalOverbedCabinetType, type SimpleVerticalSideAccessoryType, type SimpleWallBedSize, type VerticalWallBedDimensions, type VerticalWallBedSize, WALL_BED_CABINET_OPTIONS, type WallBedCabinetPlacement, type WallBedOrientation } from "@/app/components/wall-beds/vertical-wall-bed/constants";

export type { WallBedRoomDimensions } from "@/app/components/wall-beds/wall-bed-scene/scene-config";

export type CabinetDoorStyle = "none" | "half" | "full";

export type CabinetVariant = "cabinet-1" | "cabinet-2" | "cabinet-3";

export type BedOrientation = WallBedOrientation;

export type WallBedDimensions =
  | HorizontalWallBedDimensions
  | VerticalWallBedDimensions;

export type BedMeasurementMode = "full" | "height" | "width";

export type RoomDimensionId = keyof WallBedRoomDimensions;

export type RoomDimensionInputValues = Record<RoomDimensionId, string>;

export type RoomDimensionMinimums = Record<RoomDimensionId, number>;

export type RoomDimensionWarningMessages = Record<RoomDimensionId, string>;

export type CabinetPlacement = WallBedCabinetPlacement;

export type SideCabinetPlacement = Exclude<CabinetPlacement, "top">;

export type CabinetCategory = "side" | "overbed";

export type CabinetOptionId = (typeof WALL_BED_CABINET_OPTIONS)[number]["id"];

export type SideCabinetHeight = "tall" | "short";

export type ConfigurationMode = "beds" | "cabinets" | null;

export type StandaloneCabinetHeight = "normal" | "tall";

export type StandaloneCabinetDetails = {
  doorStyle: CabinetDoorStyle;
  height: StandaloneCabinetHeight;
  type: CabinetOptionId;
  widthCm: number;
};

export type TopCabinetCompartmentCount = 1 | 2 | 3 | 4 | 6 | 7 | 9;

export type WallBedSideCabinetConfig = {
  doorStyle: CabinetDoorStyle;
  height: SideCabinetHeight;
  id: number;
  name: string;
  placement: SideCabinetPlacement;
  simpleAccessory?: SimpleVerticalSideAccessoryType;
  type: CabinetVariant;
  widthCm: number;
};

export type WallBedTopCabinetConfig = {
  compartmentCount: TopCabinetCompartmentCount;
  doorStyle: CabinetDoorStyle;
  id: number;
  name: string;
  placement: "top";
  type: HorizontalOverbedCabinetType;
};

export type WallBedCabinetConfig =
  | WallBedSideCabinetConfig
  | WallBedTopCabinetConfig;

export type WallId = "wall-a" | "wall-b" | "wall-c";

export type RoomDimensionValidation = {
  isValid: boolean;
  isEmpty: boolean;
  message: string;
  value: number;
};

export type WallBedConfig = {
  cabinets: WallBedCabinetConfig[];
  id: number;
  name: string;
  orientation: BedOrientation;
  simpleSize: SimpleWallBedSize;
  size: VerticalWallBedSize;
  standaloneCabinet?: StandaloneCabinetDetails;
  offsetCm: number;
  wallId: WallId;
};

export type BedType = {
  orientation: BedOrientation;
  size: VerticalWallBedSize;
};

export type OrderReviewChildItem = {
  id: string;
  label: string;
};

export type OrderReviewBedItem = {
  id: string;
  name: string;
  description: string;
  basePriceKwd: number;
  childItems: OrderReviewChildItem[];
  subtotalKwd: number;
};

export type OrderReviewSummary = {
  bedItems: OrderReviewBedItem[];
  totalKwd: number;
};

export type BedInterval = {
  center: number;
  left: number;
  right: number;
  width: number;
};

export type BedFootprint = {
  maxX: number;
  maxZ: number;
  minX: number;
  minZ: number;
};

export type BedFootprintPart = {
  centerOffset: number;
  clearance?: number;
  projection: number;
  width: number;
};

export type CenterRange = {
  max: number;
  min: number;
};

export type BedTypeUnavailabilityReason = "not-implemented" | "space";

export type BedTypeAvailability = {
  available: boolean;
  unavailableReason: BedTypeUnavailabilityReason | null;
};

export type BedSizeAvailability = Record<
  VerticalWallBedSize,
  BedTypeAvailability
>;

export type BedSizeAvailabilityByOrientation = Record<
  BedOrientation,
  BedSizeAvailability
>;

export type SimpleBedSizeAvailability = Record<SimpleWallBedSize, boolean>;

export type WallAvailability = Record<WallId, boolean>;

export type CabinetPlacementAvailability = Record<CabinetPlacement, boolean>;

export type SideCabinetPlacementAvailability = Record<
  SideCabinetPlacement,
  boolean
>;

export type CabinetPlacementAvailabilityByType = Record<
  CabinetOptionId,
  CabinetPlacementAvailability
>;

export type CabinetSwapAvailability = Record<CabinetOptionId, boolean>;

export type OverbedSwapAvailability = Record<HorizontalOverbedCabinetType, boolean>;

export type NewBedPlacement = {
  beds: WallBedConfig[];
};

export type FixedBedPlacement = {
  bed: WallBedConfig;
  beds: WallBedConfig[];
};

export type BedTextureOption = {
  id: string;
  name: string;
  url: string;
};

export type ThumbnailUrlMap = Record<string, string>;

export type WallBedThumbnailGroups = {
  cabinets: Record<CabinetPlacement, ThumbnailUrlMap>;
  types: Record<BedOrientation, ThumbnailUrlMap>;
};

export type ParameterDragScrollState = {
  pointerId: number;
  scrollTop: number;
  startY: number;
};

export type WallBedTransform = {
  position: [number, number, number];
  rotation: [number, number, number];
};
