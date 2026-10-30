import { type BedOrientation, type BedSizeAvailabilityByOrientation, type BedTextureOption, type CabinetOptionId, type CabinetPlacement, type CabinetPlacementAvailabilityByType, type CabinetSwapAvailability, type OverbedSwapAvailability, type SideCabinetHeight, type SideCabinetPlacement, type SideCabinetPlacementAvailability, type SimpleBedSizeAvailability, type WallAvailability, type WallBedConfig, type WallBedThumbnailGroups, type WallId } from "../domain/types";
import { type CabinetDoorStyle } from "@/app/components/wall-beds/vertical-wall-bed/add-ons";
import { type HorizontalOverbedCabinetType, type SimpleWallBedSize, type VerticalWallBedSize } from "@/app/components/wall-beds/vertical-wall-bed/constants";
import type { CollapseControlProps } from "./CollapsibleControls";

export type BedControlCardProps = CollapseControlProps & {
  bed: WallBedConfig;
  bedTextures: BedTextureOption[];
  cabinetPlacementAvailabilityByCabinetId: ReadonlyMap<
    number,
    SideCabinetPlacementAvailability
  >;
  cabinetPlacementAvailabilityByType: CabinetPlacementAvailabilityByType;
  cabinetSwapAvailabilityByCabinetId: ReadonlyMap<
    number,
    CabinetSwapAvailability
  >;
  overbedAdditionAvailability: OverbedSwapAvailability;
  overbedSwapAvailabilityByCabinetId: ReadonlyMap<
    number,
    OverbedSwapAvailability
  >;
  offsetError: string;
  offsetInputValue: string;
  onAddCabinet: (
    bedId: number,
    cabinetType: CabinetOptionId,
    placement: CabinetPlacement,
    overbedType?: HorizontalOverbedCabinetType,
  ) => boolean;
  onCabinetDoorStyleChange: (
    bedId: number,
    cabinetId: number,
    doorStyle: CabinetDoorStyle,
  ) => void;
  onCabinetHeightChange: (
    bedId: number,
    cabinetId: number,
    height: SideCabinetHeight,
  ) => boolean;
  onCabinetPlacementChange: (
    bedId: number,
    cabinetId: number,
    placement: SideCabinetPlacement,
  ) => boolean;
  onCabinetRemove: (bedId: number, cabinetId: number) => void;
  onCabinetSwap: (
    bedId: number,
    cabinetId: number,
    cabinetType: CabinetOptionId,
  ) => boolean;
  onCabinetWidthChange: (
    bedId: number,
    cabinetId: number,
    widthCm: number,
  ) => boolean;
  onOffsetInputBlur: (bedId: number) => void;
  onOffsetInputChange: (bedId: number, value: string) => void;
  onOffsetStep: (bedId: number, direction: number) => void;
  onOverbedSwap: (
    bedId: number,
    cabinetId: number,
    overbedType: HorizontalOverbedCabinetType,
  ) => boolean;
  onRemove: (bedId: number) => void;
  onSimpleSizeChange: (
    bedId: number,
    simpleSize: SimpleWallBedSize,
  ) => boolean;
  onTypeChange: (
    bedId: number,
    orientation: BedOrientation,
    size: VerticalWallBedSize,
  ) => boolean;
  onTextureChange: (textureUrl: string) => void;
  onWallChange: (bedId: number, wallId: WallId) => void;
  selectedTextureUrl: string;
  sizeAvailabilityByOrientation: BedSizeAvailabilityByOrientation;
  simpleSizeAvailability: SimpleBedSizeAvailability;
  thumbnails: WallBedThumbnailGroups;
  useStackedLayout: boolean;
  wallAvailability: WallAvailability;
};
