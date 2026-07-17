import { DEFAULT_SIMPLE_WALL_BED_SIZE, DEFAULT_VERTICAL_WALL_BED_SIZE, HORIZONTAL_OVERBED_CABINET_OPTIONS, type HorizontalOverbedCabinetType, isSimpleHorizontalOverbedShelfType, SIMPLE_HORIZONTAL_OVERBED_SHELF_OPTIONS, SIMPLE_VERTICAL_SIDE_ACCESSORY_OPTIONS, type SimpleVerticalSideAccessoryType, TOP_WALL_BED_CABINET_OPTION, VERTICAL_TOP_WALL_BED_CABINET_LABEL, VERTICAL_WALL_BED_DIMENSIONS_BY_SIZE, VERTICAL_WALL_BED_SIZE_OPTIONS, type VerticalWallBedSize, WALL_BED_CABINET_OPTIONS, WALL_BED_ORIENTATION_OPTIONS } from "@/app/components/wall-beds/vertical-wall-bed/constants";
import { BED_ORIENTATION_OPTION_INDEX_BY_ORIENTATION, BED_SIZE_OPTION_INDEX_BY_SIZE, BED_SIZE_SCORE_BY_SIZE, CABINET_ONE_DEFAULT_WIDTH_CM, CABINET_ONE_WIDTH_OPTIONS_CM, HANGER_CABINET_DEFAULT_WIDTH_CM, HANGER_CABINET_WIDTH_OPTIONS_CM, SIMPLE_VERTICAL_SIDE_SHELF_BED_GAP, SIMPLE_VERTICAL_SIDE_SHELF_WIDTH_RATIO, SIMPLE_VERTICAL_WALL_HANGER_BED_GAP, SIMPLE_VERTICAL_WALL_HANGER_WIDTH, STANDALONE_CABINET_DEFAULT_WIDTH_CM, WALL_OPTIONS } from "./constants";
import { roundOffsetCentimeters } from "./inputs";
import { type BedOrientation, type BedType, type CabinetOptionId, type SideCabinetPlacement, type StandaloneCabinetDetails, type TopCabinetCompartmentCount, type WallBedCabinetConfig, type WallBedConfig, type WallBedSideCabinetConfig, type WallBedTopCabinetConfig, type WallId } from "./types";

export function getOrientationLabel(orientation: BedOrientation) {
  return (
    WALL_BED_ORIENTATION_OPTIONS.find((option) => option.id === orientation)
      ?.label ?? orientation
  );
}

export function getSizeLabel(size: VerticalWallBedSize) {
  return (
    VERTICAL_WALL_BED_SIZE_OPTIONS.find((option) => option.id === size)
      ?.label ?? size
  );
}

export function getWallLabel(wallId: WallId) {
  return WALL_OPTIONS.find((option) => option.id === wallId)?.label ?? wallId;
}

export function createDefaultBed(
  id: number,
  offsetCm = 0,
  size: VerticalWallBedSize = DEFAULT_VERTICAL_WALL_BED_SIZE,
  wallId: WallId = "wall-a",
): WallBedConfig {
  return {
    cabinets: [],
    id,
    name: `Bed ${id}`,
    orientation: "vertical",
    simpleSize: DEFAULT_SIMPLE_WALL_BED_SIZE,
    size,
    offsetCm: roundOffsetCentimeters(offsetCm),
    wallId,
  };
}

export function createBedWithType(
  id: number,
  offsetCm: number,
  bedType: BedType,
  wallId: WallId,
): WallBedConfig {
  return {
    ...createDefaultBed(id, offsetCm, bedType.size, wallId),
    orientation: bedType.orientation,
  };
}

export function getBedType(bed: WallBedConfig): BedType {
  return {
    orientation: bed.orientation,
    size: bed.size,
  };
}

export function areBedTypesEqual(first: BedType, second: BedType) {
  return first.orientation === second.orientation && first.size === second.size;
}

export function getBedTypeSearchOrder(preferredType: BedType) {
  const bedTypes = WALL_BED_ORIENTATION_OPTIONS.flatMap((orientationOption) =>
    VERTICAL_WALL_BED_SIZE_OPTIONS.filter(
      (sizeOption) => sizeOption.id !== "simple",
    ).map((sizeOption) => ({
      orientation: orientationOption.id,
      size: sizeOption.id,
    })),
  ) satisfies BedType[];

  return [
    ...(preferredType.size === "simple" ? [] : [preferredType]),
    ...bedTypes
      .filter((bedType) => !areBedTypesEqual(bedType, preferredType))
      .sort((first, second) => {
        const sizeScoreDifference =
          BED_SIZE_SCORE_BY_SIZE[second.size] - BED_SIZE_SCORE_BY_SIZE[first.size];

        if (sizeScoreDifference !== 0) {
          return sizeScoreDifference;
        }

        if (first.orientation !== second.orientation) {
          if (first.orientation === preferredType.orientation) {
            return -1;
          }

          if (second.orientation === preferredType.orientation) {
            return 1;
          }

          return (
            BED_ORIENTATION_OPTION_INDEX_BY_ORIENTATION[first.orientation] -
            BED_ORIENTATION_OPTION_INDEX_BY_ORIENTATION[second.orientation]
          );
        }

        return (
          BED_SIZE_OPTION_INDEX_BY_SIZE[first.size] -
          BED_SIZE_OPTION_INDEX_BY_SIZE[second.size]
        );
      }),
  ];
}

export function getCabinetOption(cabinetType: CabinetOptionId) {
  return WALL_BED_CABINET_OPTIONS.find((option) => option.id === cabinetType);
}

export function getCabinetLabel(cabinetType: CabinetOptionId) {
  return getCabinetOption(cabinetType)?.label ?? "Cabinet";
}

export function getSimpleVerticalSideAccessoryOption(
  accessoryType: SimpleVerticalSideAccessoryType,
) {
  return SIMPLE_VERTICAL_SIDE_ACCESSORY_OPTIONS.find(
    (option) => option.id === accessoryType,
  );
}

export function getSimpleVerticalSideAccessoryOptionByCabinetType(
  cabinetType: CabinetOptionId,
) {
  return SIMPLE_VERTICAL_SIDE_ACCESSORY_OPTIONS.find(
    (option) => option.cabinetType === cabinetType,
  );
}

export function isSimpleVerticalSideAccessory(
  cabinet: WallBedCabinetConfig,
): cabinet is WallBedSideCabinetConfig & {
  simpleAccessory: SimpleVerticalSideAccessoryType;
} {
  return (
    cabinet.placement !== "top" && cabinet.simpleAccessory !== undefined
  );
}

export function hasSimpleVerticalSideAccessoryAtPlacement(
  bed: WallBedConfig,
  placement: SideCabinetPlacement,
  excludedCabinetId?: number,
) {
  return bed.cabinets.some(
    (cabinet) =>
      isSimpleVerticalSideAccessory(cabinet) &&
      cabinet.id !== excludedCabinetId &&
      cabinet.placement === placement,
  );
}

export function getOverbedOption(overbedType: HorizontalOverbedCabinetType) {
  return HORIZONTAL_OVERBED_CABINET_OPTIONS.find(
    (option) => option.id === overbedType,
  );
}

export function getOverbedLabel(
  overbedType: HorizontalOverbedCabinetType,
  bed: Pick<WallBedConfig, "orientation"> & {
    standaloneCabinet?: StandaloneCabinetDetails;
  },
) {
  if (
    bed.standaloneCabinet &&
    overbedType === TOP_WALL_BED_CABINET_OPTION.id
  ) {
    return VERTICAL_TOP_WALL_BED_CABINET_LABEL;
  }

  if (
    overbedType === TOP_WALL_BED_CABINET_OPTION.id &&
    bed.orientation === "vertical"
  ) {
    return VERTICAL_TOP_WALL_BED_CABINET_LABEL;
  }

  return getOverbedOption(overbedType)?.label ??
    TOP_WALL_BED_CABINET_OPTION.label;
}

export function getOverbedOptions(bed: WallBedConfig) {
  if (bed.standaloneCabinet) {
    return [TOP_WALL_BED_CABINET_OPTION];
  }

  if (bed.orientation === "horizontal" && bed.size === "simple") {
    return SIMPLE_HORIZONTAL_OVERBED_SHELF_OPTIONS;
  }

  return bed.orientation === "horizontal"
    ? HORIZONTAL_OVERBED_CABINET_OPTIONS.filter((option) =>
        isOverbedTypeAvailableForBed(bed, option.id),
      )
    : [TOP_WALL_BED_CABINET_OPTION];
}

export function isOverbedTypeAvailableForBed(
  bed: Pick<WallBedConfig, "orientation" | "size" | "standaloneCabinet">,
  overbedType: HorizontalOverbedCabinetType,
) {
  if (bed.standaloneCabinet) {
    return overbedType === TOP_WALL_BED_CABINET_OPTION.id;
  }

  if (bed.size === "simple") {
    return (
      bed.orientation === "horizontal" &&
      isSimpleHorizontalOverbedShelfType(overbedType)
    );
  }

  if (isSimpleHorizontalOverbedShelfType(overbedType)) {
    return false;
  }

  if (overbedType === TOP_WALL_BED_CABINET_OPTION.id) {
    return true;
  }

  if (bed.orientation !== "horizontal") {
    return false;
  }

  return (
    bed.size === "single" ||
    (overbedType === "bookshelf-overbed" && bed.size === "twin")
  );
}

export function getDefaultTopCabinetCompartmentCount(
  bed: Pick<WallBedConfig, "orientation" | "size" | "standaloneCabinet">,
  overbedType: HorizontalOverbedCabinetType,
): TopCabinetCompartmentCount {
  if (isSimpleHorizontalOverbedShelfType(overbedType)) {
    return 3;
  }

  if (overbedType === "bookshelf-overbed") {
    return 9;
  }

  if (overbedType === "bridge-overbed") {
    return 7;
  }

  if (overbedType === "split-overbed") {
    return 4;
  }

  if (bed.standaloneCabinet) {
    return bed.standaloneCabinet.widthCm >= 60 ? 2 : 1;
  }

  if (bed.orientation === "horizontal") {
    return bed.size === "queen" ? 3 : bed.size === "single" ? 6 : 4;
  }

  return bed.size === "queen"
    ? 4
    : bed.size === "single"
      ? 2
      : 3;
}

export function getCabinetDefaultWidthCm(cabinetType: CabinetOptionId) {
  return cabinetType === "cabinet-1"
    ? CABINET_ONE_DEFAULT_WIDTH_CM
    : HANGER_CABINET_DEFAULT_WIDTH_CM;
}

export function getCabinetWidthOptionsCm(cabinetType: CabinetOptionId) {
  return cabinetType === "cabinet-1"
    ? CABINET_ONE_WIDTH_OPTIONS_CM
    : HANGER_CABINET_WIDTH_OPTIONS_CM;
}

export function getStandaloneCabinetWidthOptionsCm() {
  return CABINET_ONE_WIDTH_OPTIONS_CM;
}

export function getCabinetSwapWidthCm(
  cabinet: WallBedSideCabinetConfig,
  cabinetType: CabinetOptionId,
  standalone = false,
) {
  const widthOptions = standalone
    ? getStandaloneCabinetWidthOptionsCm()
    : getCabinetWidthOptionsCm(cabinetType);

  return widthOptions.some((widthCm) => widthCm === cabinet.widthCm)
    ? cabinet.widthCm
    : standalone
      ? STANDALONE_CABINET_DEFAULT_WIDTH_CM
      : getCabinetDefaultWidthCm(cabinetType);
}

export function renameCabinets(beds: WallBedConfig[]) {
  const cabinetOrder = beds
    .flatMap((bed) => bed.cabinets)
    .filter(isSideCabinet)
    .slice()
    .sort((first, second) => first.id - second.id);
  const cabinetCountByType = new Map<CabinetOptionId, number>();
  const overbedCountByType = new Map<HorizontalOverbedCabinetType, number>();
  const cabinetNameById = new Map<number, string>();
  const overbedNameById = new Map<number, string>();

  cabinetOrder.forEach((cabinet) => {
    if (cabinet.simpleAccessory) {
      cabinetNameById.set(
        cabinet.id,
        getSimpleVerticalSideAccessoryOption(cabinet.simpleAccessory)?.label ??
          "Side shelf",
      );
      return;
    }

    const count = (cabinetCountByType.get(cabinet.type) ?? 0) + 1;
    const label = getCabinetLabel(cabinet.type);

    cabinetCountByType.set(cabinet.type, count);
    cabinetNameById.set(cabinet.id, `${label} ${count}`);
  });

  beds
    .flatMap((bed) =>
      bed.cabinets.filter(isTopCabinet).map((cabinet) => ({ bed, cabinet })),
    )
    .slice()
    .sort((first, second) => first.cabinet.id - second.cabinet.id)
    .forEach(({ bed, cabinet }) => {
      const count = (overbedCountByType.get(cabinet.type) ?? 0) + 1;

      overbedCountByType.set(cabinet.type, count);
      overbedNameById.set(
        cabinet.id,
        `${getOverbedLabel(cabinet.type, bed)} ${count}`,
      );
    });

  return beds.map((bed) => ({
    ...bed,
    cabinets: bed.cabinets.map((cabinet) => {
      if (cabinet.placement === "top") {
        return {
          ...cabinet,
          name:
            overbedNameById.get(cabinet.id) ??
            getOverbedLabel(cabinet.type, bed),
        };
      }

      return {
        ...cabinet,
        name: cabinetNameById.get(cabinet.id) ?? getCabinetLabel(cabinet.type),
      };
    }),
  }));
}

export function renameBeds(beds: WallBedConfig[]) {
  return renameCabinets(
    beds.map((bed, index) => ({
      ...bed,
      name: `Bed ${index + 1}`,
    })),
  );
}

export function renameStandaloneCabinetGroups(cabinets: WallBedConfig[]) {
  return renameCabinets(
    cabinets.map((cabinet, index) => ({
      ...cabinet,
      name: `Cabinet ${index + 1}`,
    })),
  );
}

export function removeRecordEntry<TValue>(
  record: Record<number, TValue>,
  key: number,
) {
  const nextRecord = { ...record };

  delete nextRecord[key];

  return nextRecord;
}

export function isSideCabinet(
  cabinet: WallBedCabinetConfig,
): cabinet is WallBedSideCabinetConfig {
  return cabinet.placement !== "top";
}

export function isTopCabinet(
  cabinet: WallBedCabinetConfig,
): cabinet is WallBedTopCabinetConfig {
  return cabinet.placement === "top";
}

export function createCabinetConfig(
  id: number,
  cabinetType: CabinetOptionId,
  placement: SideCabinetPlacement,
  widthCm = getCabinetDefaultWidthCm(cabinetType),
): WallBedSideCabinetConfig {
  return {
    doorStyle: "none",
    height: "tall",
    id,
    name: getCabinetLabel(cabinetType),
    placement,
    type: cabinetType,
    widthCm,
  };
}

export function createSimpleVerticalSideAccessoryConfig(
  id: number,
  cabinetType: CabinetOptionId,
  placement: SideCabinetPlacement,
): WallBedSideCabinetConfig | null {
  const option =
    getSimpleVerticalSideAccessoryOptionByCabinetType(cabinetType);

  if (!option) {
    return null;
  }

  const accessoryWidth =
    option.id === "three-side-shelves"
      ? VERTICAL_WALL_BED_DIMENSIONS_BY_SIZE.simple.cabinet.width *
        SIMPLE_VERTICAL_SIDE_SHELF_WIDTH_RATIO
      : SIMPLE_VERTICAL_WALL_HANGER_WIDTH;
  const accessoryGap =
    option.id === "three-side-shelves"
      ? SIMPLE_VERTICAL_SIDE_SHELF_BED_GAP
      : SIMPLE_VERTICAL_WALL_HANGER_BED_GAP;

  return {
    ...createCabinetConfig(
      id,
      cabinetType,
      placement,
      (accessoryWidth + accessoryGap) * 100,
    ),
    name: option.label,
    simpleAccessory: option.id,
  };
}

export function createStandaloneCabinetGroup(
  id: number,
  cabinetType: CabinetOptionId,
  offsetCm = 0,
  wallId: WallId = "wall-a",
): WallBedConfig {
  return {
    ...createDefaultBed(id, offsetCm, DEFAULT_VERTICAL_WALL_BED_SIZE, wallId),
    name: `Cabinet ${id}`,
    standaloneCabinet: {
      doorStyle: "none",
      height: "normal",
      type: cabinetType,
      widthCm: STANDALONE_CABINET_DEFAULT_WIDTH_CM,
    },
  };
}

export function createTopCabinetConfig(
  id: number,
  bed: Pick<
    WallBedConfig,
    "orientation" | "size" | "standaloneCabinet"
  >,
  overbedType: HorizontalOverbedCabinetType,
): WallBedTopCabinetConfig {
  return {
    compartmentCount: getDefaultTopCabinetCompartmentCount(
      bed,
      overbedType,
    ),
    doorStyle: "none",
    id,
    name: getOverbedLabel(overbedType, bed),
    placement: "top",
    type: overbedType,
  };
}
