import { DEFAULT_VERTICAL_WALL_BED_SIZE, HORIZONTAL_OVERBED_CABINET_OPTIONS, type HorizontalOverbedCabinetType, isSimpleHorizontalOverbedShelfType, SIMPLE_WALL_BED_SIZE_OPTIONS, type SimpleWallBedSize, TOP_WALL_BED_CABINET_OPTION, VERTICAL_WALL_BED_SIZE_OPTIONS, WALL_BED_CABINET_OPTIONS, WALL_BED_ORIENTATION_OPTIONS } from "@/app/components/wall-beds/vertical-wall-bed/constants";
import { BED_INTERVAL_EPSILON, STANDALONE_CABINET_DEFAULT_WIDTH_CM, WALL_OPTIONS } from "./constants";
import { getBedAssemblyMetrics, getBedInterval, getBedsForWall, getOccupiedBedWidth, getWallLength, isSideCabinetSplitDoorAvailable } from "./geometry";
import { roundOffsetCentimeters } from "./inputs";
import { createCabinetConfig, createSimpleVerticalSideAccessoryConfig, createStandaloneCabinetGroup, createTopCabinetConfig, getBedType, getBedTypeSearchOrder, getCabinetDefaultWidthCm, getCabinetSwapWidthCm, getDefaultTopCabinetCompartmentCount, getOverbedLabel, getStandaloneCabinetWidthOptionsCm, hasSimpleVerticalSideAccessoryAtPlacement, isOverbedTypeAvailableForBed, isSideCabinet, isSimpleVerticalSideAccessory, isTopCabinet } from "./model";
import { createFixedBedPlacement, findFixedNewBedPlacement, findLargestSpaceBedPlacement, getAllowedBedCenterRanges, getCabinetChangePreferredCenter, getClosestAllowedCenter, getSortedBedIntervals, getWallUsableBounds, replaceBedById } from "./placement";
import { findNextBedPlacementForWallAndType } from "./room-layout";
import { type BedSizeAvailability, type BedSizeAvailabilityByOrientation, type BedType, type BedTypeAvailability, type CabinetOptionId, type CabinetPlacement, type CabinetPlacementAvailability, type CabinetSwapAvailability, type CenterRange, type NewBedPlacement, type OverbedSwapAvailability, type SideCabinetPlacement, type SideCabinetPlacementAvailability, type StandaloneCabinetDetails, type WallAvailability, type WallBedCabinetConfig, type WallBedConfig, type WallBedRoomDimensions, type WallBedSideCabinetConfig, type WallBedTopCabinetConfig, type WallId } from "./types";

export function getStandaloneCabinetTypeWidthCm(
  cabinet: StandaloneCabinetDetails,
) {
  const widthOptions = getStandaloneCabinetWidthOptionsCm();

  return widthOptions.some((widthCm) => widthCm === cabinet.widthCm)
    ? cabinet.widthCm
    : STANDALONE_CABINET_DEFAULT_WIDTH_CM;
}

export function getStandaloneCabinetTypePlacement(
  cabinets: WallBedConfig[],
  targetCabinet: WallBedConfig,
  cabinetType: CabinetOptionId,
  roomDimensions: WallBedRoomDimensions,
) {
  if (!targetCabinet.standaloneCabinet) {
    return null;
  }

  const widthCm = getStandaloneCabinetTypeWidthCm(
    targetCabinet.standaloneCabinet,
  );

  const candidateCabinet = {
    ...targetCabinet,
    cabinets: targetCabinet.cabinets.map((cabinet) =>
      isTopCabinet(cabinet)
        ? {
            ...cabinet,
            compartmentCount: widthCm >= 60 ? (2 as const) : (1 as const),
          }
        : cabinet,
    ),
    standaloneCabinet: {
      ...targetCabinet.standaloneCabinet,
      type: cabinetType,
      widthCm,
    },
  };

  return findCabinetChangePlacement(
    cabinets,
    targetCabinet,
    candidateCabinet,
    roomDimensions,
  );
}

export function findCabinetChangePlacement(
  beds: WallBedConfig[],
  currentBed: WallBedConfig,
  candidateBed: WallBedConfig,
  roomDimensions: WallBedRoomDimensions,
) {
  const preferredCenter = getCabinetChangePreferredCenter(
    currentBed,
    candidateBed,
  );
  const preferredPlacement = createFixedBedPlacement(
    beds,
    candidateBed,
    roomDimensions,
    preferredCenter,
  );

  if (preferredPlacement) {
    return preferredPlacement;
  }

  const currentSpaceRange = getBedTypeChangeSpaceRange(
    beds,
    currentBed,
    candidateBed,
    roomDimensions,
  );

  if (!currentSpaceRange) {
    return null;
  }

  const candidateBeds = replaceBedById(beds, candidateBed);
  const allowedRanges = intersectCenterRanges(
    getAllowedBedCenterRanges(candidateBeds, candidateBed, roomDimensions),
    currentSpaceRange,
  );
  const center = getClosestAllowedCenter(
    candidateBeds,
    candidateBed,
    allowedRanges,
    preferredCenter,
    roomDimensions,
  );

  return center === undefined
    ? null
    : createFixedBedPlacement(beds, candidateBed, roomDimensions, center);
}

export function getCabinetAdditionPlacement(
  beds: WallBedConfig[],
  targetBed: WallBedConfig,
  cabinetType: CabinetOptionId,
  placement: CabinetPlacement,
  roomDimensions: WallBedRoomDimensions,
  cabinetId = -1,
  overbedType: HorizontalOverbedCabinetType =
    TOP_WALL_BED_CABINET_OPTION.id,
) {
  const simpleVerticalSideAccessory =
    targetBed.size === "simple" &&
    targetBed.orientation === "vertical" &&
    placement !== "top" &&
    !hasSimpleVerticalSideAccessoryAtPlacement(targetBed, placement)
      ? createSimpleVerticalSideAccessoryConfig(
          cabinetId,
          cabinetType,
          placement,
        )
      : null;

  if (
    targetBed.size === "simple" &&
    !(
      targetBed.orientation === "horizontal" &&
      placement === "top" &&
      isSimpleHorizontalOverbedShelfType(overbedType)
    ) &&
    !simpleVerticalSideAccessory
  ) {
    return null;
  }

  if (
    placement === "top" &&
    (targetBed.cabinets.some(isTopCabinet) ||
      !isOverbedTypeAvailableForBed(targetBed, overbedType))
  ) {
    return null;
  }

  const candidateBed = {
    ...targetBed,
    cabinets: [
      ...targetBed.cabinets,
      placement === "top"
        ? createTopCabinetConfig(cabinetId, targetBed, overbedType)
        : simpleVerticalSideAccessory ??
          {
            ...createCabinetConfig(
              cabinetId,
              cabinetType,
              placement,
              targetBed.standaloneCabinet
                ? STANDALONE_CABINET_DEFAULT_WIDTH_CM
                : getCabinetDefaultWidthCm(cabinetType),
            ),
            height: targetBed.standaloneCabinet
              ? ("short" as const)
              : ("tall" as const),
          },
    ],
  };

  return findCabinetChangePlacement(
    beds,
    targetBed,
    candidateBed,
    roomDimensions,
  );
}

export function getOverbedAdditionAvailability(
  beds: WallBedConfig[],
  targetBed: WallBedConfig,
  roomDimensions: WallBedRoomDimensions,
): OverbedSwapAvailability {
  return Object.fromEntries(
    HORIZONTAL_OVERBED_CABINET_OPTIONS.map((option) => [
      option.id,
      isOverbedTypeAvailableForBed(targetBed, option.id) &&
        Boolean(
          getCabinetAdditionPlacement(
            beds,
            targetBed,
            WALL_BED_CABINET_OPTIONS[0].id,
            "top",
            roomDimensions,
            -1,
            option.id,
          ),
        ),
    ]),
  ) as OverbedSwapAvailability;
}

export function getCabinetPlacementAvailability(
  beds: WallBedConfig[],
  targetBed: WallBedConfig,
  roomDimensions: WallBedRoomDimensions,
  cabinetType: CabinetOptionId,
): CabinetPlacementAvailability {
  return {
    left: Boolean(
      getCabinetAdditionPlacement(
        beds,
        targetBed,
        cabinetType,
        "left",
        roomDimensions,
      ),
    ),
    right: Boolean(
      getCabinetAdditionPlacement(
        beds,
        targetBed,
        cabinetType,
        "right",
        roomDimensions,
      ),
    ),
    top: Boolean(
      getCabinetAdditionPlacement(
        beds,
        targetBed,
        cabinetType,
        "top",
        roomDimensions,
      ),
    ),
  };
}

export function getCabinetWidthPlacement(
  beds: WallBedConfig[],
  targetBed: WallBedConfig,
  cabinetId: number,
  widthCm: number,
  roomDimensions: WallBedRoomDimensions,
) {
  const candidateBed = {
    ...targetBed,
    cabinets: targetBed.cabinets.map((cabinet) =>
      cabinet.id === cabinetId ? { ...cabinet, widthCm } : cabinet,
    ),
  };

  return findCabinetChangePlacement(
    beds,
    targetBed,
    candidateBed,
    roomDimensions,
  );
}

export function findSimpleBedSizeChangePlacement(
  beds: WallBedConfig[],
  targetBed: WallBedConfig,
  simpleSize: SimpleWallBedSize,
  roomDimensions: WallBedRoomDimensions,
) {
  if (targetBed.size !== "simple") {
    return null;
  }

  return findCabinetChangePlacement(
    beds,
    targetBed,
    { ...targetBed, simpleSize },
    roomDimensions,
  );
}

export function getSimpleBedSizeAvailability(
  beds: WallBedConfig[],
  targetBed: WallBedConfig,
  roomDimensions: WallBedRoomDimensions,
) {
  return Object.fromEntries(
    SIMPLE_WALL_BED_SIZE_OPTIONS.map((option) => [
      option.id,
      option.id === targetBed.simpleSize ||
        Boolean(
          findSimpleBedSizeChangePlacement(
            beds,
            targetBed,
            option.id,
            roomDimensions,
          ),
        ),
    ]),
  ) as Record<SimpleWallBedSize, boolean>;
}

export function getCabinetsForBedTypeChange(
  bed: WallBedConfig,
  bedType: BedType,
): WallBedCabinetConfig[] {
  if (
    bed.size === "simple" &&
    bedType.size === "simple" &&
    bed.orientation !== bedType.orientation
  ) {
    if (bed.cabinets.length === 0) {
      return [];
    }

    if (bedType.orientation === "vertical") {
      const cabinet = bed.cabinets.find(
        (candidateCabinet) =>
          isTopCabinet(candidateCabinet) &&
          candidateCabinet.type === "wall-shelf",
      );

      if (!cabinet || !isTopCabinet(cabinet)) {
        return [];
      }

      const wallShelf = createSimpleVerticalSideAccessoryConfig(
        cabinet.id,
        "cabinet-1",
        "left",
      );

      return wallShelf ? [wallShelf] : [];
    }

    const cabinet = bed.cabinets.find(
      (candidateCabinet) =>
        isSimpleVerticalSideAccessory(candidateCabinet) &&
        candidateCabinet.simpleAccessory === "three-side-shelves",
    );

    if (!cabinet) {
      return [];
    }

    return [createTopCabinetConfig(cabinet.id, bedType, "wall-shelf")];
  }

  if (bedType.size === "simple") {
    if (bedType.orientation === "vertical") {
      return bed.cabinets.filter(isSimpleVerticalSideAccessory);
    }

    return bed.cabinets.filter(
      (cabinet): cabinet is WallBedTopCabinetConfig =>
        isTopCabinet(cabinet) &&
        isSimpleHorizontalOverbedShelfType(cabinet.type),
    );
  }

  if (bed.size === "simple") {
    return [];
  }

  return bed.cabinets.filter(
    (cabinet) =>
      !isTopCabinet(cabinet) ||
      isOverbedTypeAvailableForBed(bedType, cabinet.type),
  );
}

export function getCabinetSidePlacement(
  beds: WallBedConfig[],
  targetBed: WallBedConfig,
  cabinet: WallBedSideCabinetConfig,
  placement: SideCabinetPlacement,
  roomDimensions: WallBedRoomDimensions,
) {
  if (
    cabinet.simpleAccessory &&
    hasSimpleVerticalSideAccessoryAtPlacement(
      targetBed,
      placement,
      cabinet.id,
    )
  ) {
    return null;
  }

  const candidateBed = {
    ...targetBed,
    cabinets: targetBed.cabinets.map((candidateCabinet) =>
      isSideCabinet(candidateCabinet) && candidateCabinet.id === cabinet.id
        ? { ...candidateCabinet, placement }
        : candidateCabinet,
    ),
  };

  return findCabinetChangePlacement(
    beds,
    targetBed,
    candidateBed,
    roomDimensions,
  );
}

export function getCabinetSidePlacementAvailability(
  beds: WallBedConfig[],
  targetBed: WallBedConfig,
  cabinet: WallBedSideCabinetConfig,
  roomDimensions: WallBedRoomDimensions,
): SideCabinetPlacementAvailability {
  return {
    left:
      cabinet.placement === "left" ||
      Boolean(
        getCabinetSidePlacement(
          beds,
          targetBed,
          cabinet,
          "left",
          roomDimensions,
        ),
      ),
    right:
      cabinet.placement === "right" ||
      Boolean(
        getCabinetSidePlacement(
          beds,
          targetBed,
          cabinet,
          "right",
          roomDimensions,
        ),
      ),
  };
}

export function getCabinetSwapPlacement(
  beds: WallBedConfig[],
  targetBed: WallBedConfig,
  cabinet: WallBedSideCabinetConfig,
  cabinetType: CabinetOptionId,
  roomDimensions: WallBedRoomDimensions,
) {
  const simpleVerticalSideAccessory = cabinet.simpleAccessory
    ? createSimpleVerticalSideAccessoryConfig(
        cabinet.id,
        cabinetType,
        cabinet.placement,
      )
    : null;

  if (cabinet.simpleAccessory && !simpleVerticalSideAccessory) {
    return null;
  }

  const candidateBed = {
    ...targetBed,
    cabinets: targetBed.cabinets.map((candidateCabinet) =>
      isSideCabinet(candidateCabinet) && candidateCabinet.id === cabinet.id
        ? simpleVerticalSideAccessory ?? {
            ...candidateCabinet,
            doorStyle:
              candidateCabinet.doorStyle === "half" &&
              (cabinetType === "cabinet-2" ||
                (targetBed.orientation === "horizontal" &&
                  cabinetType === "cabinet-1" &&
                  candidateCabinet.height === "short"))
                ? cabinetType === "cabinet-2"
                  ? "full"
                  : "none"
                : candidateCabinet.doorStyle,
            type: cabinetType,
            widthCm: getCabinetSwapWidthCm(
              cabinet,
              cabinetType,
              Boolean(targetBed.standaloneCabinet),
            ),
          }
        : candidateCabinet,
    ),
  };

  return findCabinetChangePlacement(
    beds,
    targetBed,
    candidateBed,
    roomDimensions,
  );
}

export function getCabinetSwapAvailability(
  beds: WallBedConfig[],
  targetBed: WallBedConfig,
  cabinet: WallBedSideCabinetConfig,
  roomDimensions: WallBedRoomDimensions,
): CabinetSwapAvailability {
  return Object.fromEntries(
    WALL_BED_CABINET_OPTIONS.map((option) => [
      option.id,
      option.id === cabinet.type ||
        Boolean(
          getCabinetSwapPlacement(
            beds,
            targetBed,
            cabinet,
            option.id,
            roomDimensions,
          ),
        ),
    ]),
  ) as CabinetSwapAvailability;
}

export function getOverbedSwapPlacement(
  beds: WallBedConfig[],
  targetBed: WallBedConfig,
  cabinet: WallBedTopCabinetConfig,
  overbedType: HorizontalOverbedCabinetType,
  roomDimensions: WallBedRoomDimensions,
) {
  if (!isOverbedTypeAvailableForBed(targetBed, overbedType)) {
    return null;
  }

  const candidateBed = {
    ...targetBed,
    cabinets: targetBed.cabinets.map((candidateCabinet) =>
      isTopCabinet(candidateCabinet) && candidateCabinet.id === cabinet.id
        ? {
            ...candidateCabinet,
            compartmentCount: getDefaultTopCabinetCompartmentCount(
              targetBed,
              overbedType,
            ),
            doorStyle:
              overbedType === "bookshelf-overbed" ||
              isSimpleHorizontalOverbedShelfType(overbedType)
                ? "none"
                : candidateCabinet.doorStyle,
            name: getOverbedLabel(overbedType, targetBed),
            type: overbedType,
          }
        : candidateCabinet,
    ),
  };

  return findCabinetChangePlacement(
    beds,
    targetBed,
    candidateBed,
    roomDimensions,
  );
}

export function getOverbedSwapAvailability(
  beds: WallBedConfig[],
  targetBed: WallBedConfig,
  cabinet: WallBedTopCabinetConfig,
  roomDimensions: WallBedRoomDimensions,
): OverbedSwapAvailability {
  return Object.fromEntries(
    HORIZONTAL_OVERBED_CABINET_OPTIONS.map((option) => [
      option.id,
      option.id === cabinet.type ||
        Boolean(
          getOverbedSwapPlacement(
            beds,
            targetBed,
            cabinet,
            option.id,
            roomDimensions,
          ),
        ),
    ]),
  ) as OverbedSwapAvailability;
}

export function canBedFitTypeChange(
  beds: WallBedConfig[],
  targetBed: WallBedConfig,
  bedType: BedType,
  roomDimensions: WallBedRoomDimensions,
) {
  return (
    findBedTypeChangePlacement(beds, targetBed, bedType, roomDimensions) !== null
  );
}

export function findBedWallPlacement(
  beds: WallBedConfig[],
  targetBed: WallBedConfig,
  wallId: WallId,
  roomDimensions: WallBedRoomDimensions,
) {
  return findLargestSpaceBedPlacement(
    beds,
    {
      ...targetBed,
      wallId,
    },
    roomDimensions,
  );
}

export function getBedTypeChangeClosestWallCenter(
  previousBed: WallBedConfig,
  nextBed: WallBedConfig,
  roomDimensions: WallBedRoomDimensions,
) {
  const wallLength = getWallLength(previousBed.wallId, roomDimensions);
  const { left: roomLeft, right: roomRight } =
    getWallUsableBounds(wallLength);
  const previousInterval = getBedInterval(previousBed);
  const nextWidth = getOccupiedBedWidth(nextBed);
  const leftDistance = Math.max(0, previousInterval.left - roomLeft);
  const rightDistance = Math.max(0, roomRight - previousInterval.right);

  if (Math.abs(leftDistance - rightDistance) <= BED_INTERVAL_EPSILON) {
    return previousInterval.center;
  }

  const leftDistanceCenter = roomLeft + leftDistance + nextWidth / 2;
  const rightDistanceCenter = roomRight - rightDistance - nextWidth / 2;

  return leftDistance < rightDistance
    ? leftDistanceCenter
    : rightDistanceCenter;
}

export function getBedTypeChangeSpaceRange(
  beds: WallBedConfig[],
  previousBed: WallBedConfig,
  nextBed: WallBedConfig,
  roomDimensions: WallBedRoomDimensions,
) {
  const wallLength = getWallLength(previousBed.wallId, roomDimensions);
  const { left: roomLeft, right: roomRight } =
    getWallUsableBounds(wallLength);
  const previousInterval = getBedInterval(previousBed);
  const nextWidth = getOccupiedBedWidth(nextBed);
  let spaceLeft = roomLeft;
  let spaceRight = roomRight;

  getSortedBedIntervals(
    getBedsForWall(beds, previousBed.wallId).filter(
      (bed) => bed.id !== previousBed.id,
    ),
  ).forEach(({ interval }) => {
    if (interval.right <= previousInterval.left + BED_INTERVAL_EPSILON) {
      spaceLeft = Math.max(spaceLeft, interval.right);

      return;
    }

    if (interval.left >= previousInterval.right - BED_INTERVAL_EPSILON) {
      spaceRight = Math.min(spaceRight, interval.left);
    }
  });

  const min = spaceLeft + nextWidth / 2;
  const max = spaceRight - nextWidth / 2;

  return max >= min - BED_INTERVAL_EPSILON ? { min, max } : null;
}

export function intersectCenterRanges(
  ranges: CenterRange[],
  clipRange: CenterRange,
) {
  return ranges
    .map((range) => ({
      min: Math.max(range.min, clipRange.min),
      max: Math.min(range.max, clipRange.max),
    }))
    .filter((range) => range.max >= range.min - BED_INTERVAL_EPSILON);
}

export function findBedTypeChangePlacement(
  beds: WallBedConfig[],
  targetBed: WallBedConfig,
  bedType: BedType,
  roomDimensions: WallBedRoomDimensions,
) {
  const compatibleCabinets = getCabinetsForBedTypeChange(
    targetBed,
    bedType,
  );

  const nextBedType = {
    ...targetBed,
    orientation: bedType.orientation,
    size: bedType.size,
  };
  const nextBed = {
    ...nextBedType,
    cabinets: compatibleCabinets.map((cabinet) => {
      if (isSideCabinet(cabinet)) {
        return cabinet.doorStyle === "half" &&
          !isSideCabinetSplitDoorAvailable(nextBedType, cabinet)
          ? { ...cabinet, doorStyle: "none" as const }
          : cabinet;
      }

      if (cabinet.type !== TOP_WALL_BED_CABINET_OPTION.id) {
        return cabinet;
      }

      const compartmentCount = getDefaultTopCabinetCompartmentCount(
        nextBedType,
        cabinet.type,
      );

      return cabinet.compartmentCount === compartmentCount
        ? cabinet
        : {
            ...cabinet,
            compartmentCount,
          };
    }),
  };
  const closestWallPlacement = createFixedBedPlacement(
    beds,
    nextBed,
    roomDimensions,
    getBedTypeChangeClosestWallCenter(
      targetBed,
      nextBed,
      roomDimensions,
    ),
  );

  if (closestWallPlacement) {
    return closestWallPlacement;
  }

  const currentSpaceRange = getBedTypeChangeSpaceRange(
    beds,
    targetBed,
    nextBed,
    roomDimensions,
  );

  if (!currentSpaceRange) {
    return null;
  }

  const candidateBeds = replaceBedById(beds, nextBed);
  const allowedRanges = intersectCenterRanges(
    getAllowedBedCenterRanges(candidateBeds, nextBed, roomDimensions),
    currentSpaceRange,
  );
  const center = getClosestAllowedCenter(
    candidateBeds,
    nextBed,
    allowedRanges,
    targetBed.offsetCm / 100,
    roomDimensions,
  );

  return center === undefined
    ? null
    : createFixedBedPlacement(beds, nextBed, roomDimensions, center);
}

export function canBedFitType(
  beds: WallBedConfig[],
  targetBed: WallBedConfig,
  bedType: BedType,
  roomDimensions: WallBedRoomDimensions,
) {
  return canBedFitTypeChange(
    beds,
    targetBed,
    bedType,
    roomDimensions,
  );
}

export function getBedTypeAvailability(
  beds: WallBedConfig[],
  targetBed: WallBedConfig,
  bedType: BedType,
  roomDimensions: WallBedRoomDimensions,
): BedTypeAvailability {
  const available = canBedFitType(
    beds,
    targetBed,
    bedType,
    roomDimensions,
  );

  return {
    available,
    unavailableReason: available ? null : "space",
  };
}

export function canBedFitWall(
  beds: WallBedConfig[],
  targetBed: WallBedConfig,
  wallId: WallId,
  roomDimensions: WallBedRoomDimensions,
) {
  if (targetBed.wallId === wallId) {
    return true;
  }

  return findBedWallPlacement(beds, targetBed, wallId, roomDimensions) !== null;
}

export function getBedOffsetFromPositionCentimeters(
  bed: WallBedConfig,
  positionCm: number,
  roomWidth: number,
) {
  const roomLeft = -roomWidth / 2;
  const bedLeft = roomLeft + positionCm / 100;
  const metrics = getBedAssemblyMetrics(bed);
  const bedCenter = bedLeft + metrics.bedWidth / 2;
  const assemblyCenter = bedCenter - metrics.bedCenterOffset;

  return roundOffsetCentimeters(assemblyCenter * 100);
}

export function getBedWallAvailability(
  beds: WallBedConfig[],
  targetBed: WallBedConfig,
  roomDimensions: WallBedRoomDimensions,
) {
  return Object.fromEntries(
    WALL_OPTIONS.map((option) => [
      option.id,
      canBedFitWall(beds, targetBed, option.id, roomDimensions),
    ]),
  ) as WallAvailability;
}

export function getBedSizeAvailabilityByOrientation(
  beds: WallBedConfig[],
  targetBed: WallBedConfig,
  roomDimensions: WallBedRoomDimensions,
) {
  return Object.fromEntries(
    WALL_BED_ORIENTATION_OPTIONS.map((orientationOption) => [
      orientationOption.id,
      Object.fromEntries(
        VERTICAL_WALL_BED_SIZE_OPTIONS.map((sizeOption) => [
          sizeOption.id,
          getBedTypeAvailability(
            beds,
            targetBed,
            {
              orientation: orientationOption.id,
              size: sizeOption.id,
            },
            roomDimensions,
          ),
        ]),
      ) as BedSizeAvailability,
    ]),
  ) as BedSizeAvailabilityByOrientation;
}

export function getWallSearchOrder(preferredWallId: WallId) {
  const preferredIndex = WALL_OPTIONS.findIndex(
    (wall) => wall.id === preferredWallId,
  );
  const startIndex = Math.max(0, preferredIndex);

  return [
    ...WALL_OPTIONS.slice(startIndex),
    ...WALL_OPTIONS.slice(0, startIndex),
  ].map((wall) => wall.id);
}

export function findNextBedPlacement(
  beds: WallBedConfig[],
  roomDimensions: WallBedRoomDimensions,
): NewBedPlacement | null {
  const preferredWallId =
    beds.length > 0 ? beds[beds.length - 1].wallId : WALL_OPTIONS[0].id;
  const preferredType: BedType =
    beds.length > 0
      ? getBedType(beds[beds.length - 1])
      : {
          orientation: "vertical",
          size: DEFAULT_VERTICAL_WALL_BED_SIZE,
        };
  const wallSearchOrder = getWallSearchOrder(preferredWallId);
  const bedTypeSearchOrder = getBedTypeSearchOrder(preferredType);

  for (const wallId of wallSearchOrder) {
    for (const bedType of bedTypeSearchOrder) {
      const placement = findNextBedPlacementForWallAndType(
        beds,
        roomDimensions,
        wallId,
        bedType,
      );

      if (placement) {
        return placement;
      }
    }
  }

  return null;
}

export function findNextStandaloneCabinetPlacement(
  cabinets: WallBedConfig[],
  cabinetType: CabinetOptionId,
  roomDimensions: WallBedRoomDimensions,
): NewBedPlacement | null {
  const preferredWallId =
    cabinets.length > 0
      ? cabinets[cabinets.length - 1].wallId
      : WALL_OPTIONS[0].id;

  for (const wallId of getWallSearchOrder(preferredWallId)) {
    const candidateCabinet = createStandaloneCabinetGroup(
      -1,
      cabinetType,
      0,
      wallId,
    );
    const placement = findFixedNewBedPlacement(
      cabinets,
      candidateCabinet,
      roomDimensions,
    );

    if (placement) {
      return { beds: placement.beds };
    }
  }

  return null;
}
