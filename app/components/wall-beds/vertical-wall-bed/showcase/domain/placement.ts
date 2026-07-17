import { BED_FOOTPRINT_CLEARANCE, BED_INTERVAL_EPSILON, BED_WALL_END_CLEARANCE, OFFSET_CENTER_PRECISION, SHOWCASE_SCENE_LAYOUT } from "./constants";
import { getBedAssemblyMetrics, getBedDimensions, getBedFootprintParts, getBedFootprints, getBedInterval, getBedRequiredHeight, getBedRequiredProjection, getBedsForWall, getOccupiedBedWidth, getPhysicalBedCenter, getWallLength, isCenterInRanges } from "./geometry";
import { formatOffsetCentimeters, roundOffsetCentimeters } from "./inputs";
import { type BedFootprint, type BedInterval, type CenterRange, type FixedBedPlacement, type WallBedConfig, type WallBedRoomDimensions } from "./types";

export function doFootprintsOverlap(
  firstFootprints: BedFootprint[],
  secondFootprints: BedFootprint[],
) {
  return firstFootprints.some((firstFootprint) =>
    secondFootprints.some(
      (secondFootprint) =>
        firstFootprint.minX <
          secondFootprint.maxX - BED_INTERVAL_EPSILON &&
        firstFootprint.maxX >
          secondFootprint.minX + BED_INTERVAL_EPSILON &&
        firstFootprint.minZ <
          secondFootprint.maxZ - BED_INTERVAL_EPSILON &&
        firstFootprint.maxZ >
          secondFootprint.minZ + BED_INTERVAL_EPSILON,
    ),
  );
}

export function getBedWithCenter(bed: WallBedConfig, center: number) {
  return {
    ...bed,
    offsetCm: roundOffsetCentimeters(center * 100),
  };
}

export function isBedCenterCollisionFree(
  beds: WallBedConfig[],
  targetBed: WallBedConfig,
  center: number,
  roomDimensions: WallBedRoomDimensions,
) {
  const candidateBed = getBedWithCenter(targetBed, center);
  const candidateFootprints = getBedFootprints(candidateBed, roomDimensions);

  return beds
    .filter((bed) => bed.id !== targetBed.id && bed.wallId !== targetBed.wallId)
    .every(
      (bed) =>
        !doFootprintsOverlap(
          candidateFootprints,
          getBedFootprints(bed, roomDimensions),
        ),
    );
}

export function isBedCenterAllowed(
  beds: WallBedConfig[],
  targetBed: WallBedConfig,
  center: number,
  ranges: CenterRange[],
  roomDimensions: WallBedRoomDimensions,
) {
  const roundedCenter = getRoundedBedCenter(center);

  return (
    isCenterInRanges(roundedCenter, ranges) &&
    isBedCenterCollisionFree(beds, targetBed, roundedCenter, roomDimensions)
  );
}

export function getRoundedBedCenter(center: number) {
  return roundOffsetCentimeters(center * 100) / 100;
}

export function getUniqueCenterCandidates(candidates: number[]) {
  return [...new Set(candidates.map(getRoundedBedCenter))];
}

export function getCenterCandidatesForRange(
  range: CenterRange,
  preferredCenter: number,
) {
  const width = range.max - range.min;
  const clampedPreferredCenter = Math.min(
    range.max,
    Math.max(range.min, preferredCenter),
  );

  return getUniqueCenterCandidates([
    clampedPreferredCenter,
    range.min,
    range.max,
    range.min + OFFSET_CENTER_PRECISION,
    range.max - OFFSET_CENTER_PRECISION,
    range.min + width * 0.25,
    range.min + width * 0.5,
    range.min + width * 0.75,
  ]).filter((center) => isCenterInRanges(center, [range]));
}

export function getAllowedCenterCandidates(
  beds: WallBedConfig[],
  targetBed: WallBedConfig,
  ranges: CenterRange[],
  preferredCenter: number,
  roomDimensions: WallBedRoomDimensions,
) {
  return ranges
    .flatMap((range) =>
      getCenterCandidatesForRange(range, preferredCenter).map((center) => ({
        center,
        distance: Math.abs(center - preferredCenter),
        width: range.max - range.min,
      })),
    )
    .filter(({ center }) =>
      isBedCenterAllowed(beds, targetBed, center, ranges, roomDimensions),
    );
}

export function getCenteredCandidatesForRange(range: CenterRange) {
  const center = range.min + (range.max - range.min) / 2;

  return getUniqueCenterCandidates([
    center,
    center + OFFSET_CENTER_PRECISION,
    center - OFFSET_CENTER_PRECISION,
    range.min,
    range.max,
  ])
    .filter((candidateCenter) => isCenterInRanges(candidateCenter, [range]))
    .sort((firstCenter, secondCenter) => {
      const distanceDifference =
        Math.abs(firstCenter - center) - Math.abs(secondCenter - center);

      return Math.abs(distanceDifference) <= BED_INTERVAL_EPSILON
        ? secondCenter - firstCenter
        : distanceDifference;
    });
}

export function getLargestAllowedSpaceCenter(
  beds: WallBedConfig[],
  targetBed: WallBedConfig,
  ranges: CenterRange[],
  roomDimensions: WallBedRoomDimensions,
) {
  const sortedRanges = [...ranges].sort((first, second) => {
    const firstWidth = first.max - first.min;
    const secondWidth = second.max - second.min;
    const widthDifference = secondWidth - firstWidth;

    if (Math.abs(widthDifference) > BED_INTERVAL_EPSILON) {
      return widthDifference;
    }

    const firstCenter = first.min + firstWidth / 2;
    const secondCenter = second.min + secondWidth / 2;

    return secondCenter - firstCenter;
  });

  for (const range of sortedRanges) {
    const center = getCenteredCandidatesForRange(range).find(
      (candidateCenter) =>
        isBedCenterAllowed(
          beds,
          targetBed,
          candidateCenter,
          ranges,
          roomDimensions,
        ),
    );

    if (center !== undefined) {
      return center;
    }
  }

  return undefined;
}

export function getClosestAllowedCenter(
  beds: WallBedConfig[],
  targetBed: WallBedConfig,
  ranges: CenterRange[],
  preferredCenter: number,
  roomDimensions: WallBedRoomDimensions,
) {
  return getAllowedCenterCandidates(
    beds,
    targetBed,
    ranges,
    preferredCenter,
    roomDimensions,
  ).sort((first, second) => {
    const distanceDifference = first.distance - second.distance;

    return Math.abs(distanceDifference) <= BED_INTERVAL_EPSILON
      ? second.width - first.width
      : distanceDifference;
  })[0]?.center;
}

export function getBedPositionCentimeters(bed: WallBedConfig, roomWidth: number) {
  const roomLeft = -roomWidth / 2;
  const bedLeft = getPhysicalBedCenter(bed) - getBedAssemblyMetrics(bed).bedWidth / 2;

  return roundOffsetCentimeters((bedLeft - roomLeft) * 100);
}

export function getBedPositionBoundsCentimeters(
  beds: WallBedConfig[],
  targetBed: WallBedConfig,
  roomDimensions: WallBedRoomDimensions,
) {
  const allowedRanges = getAllowedBedCenterRanges(
    beds,
    targetBed,
    roomDimensions,
  );

  if (allowedRanges.length === 0) {
    return null;
  }

  const minimumCenter = getClosestAllowedCenter(
    beds,
    targetBed,
    allowedRanges,
    Math.min(...allowedRanges.map((range) => range.min)),
    roomDimensions,
  );
  const maximumCenter = getClosestAllowedCenter(
    beds,
    targetBed,
    allowedRanges,
    Math.max(...allowedRanges.map((range) => range.max)),
    roomDimensions,
  );

  if (minimumCenter === undefined || maximumCenter === undefined) {
    return null;
  }

  const wallLength = getWallLength(targetBed.wallId, roomDimensions);
  const minimumPosition = getBedPositionCentimeters(
    getBedWithCenter(targetBed, minimumCenter),
    wallLength,
  );
  const maximumPosition = getBedPositionCentimeters(
    getBedWithCenter(targetBed, maximumCenter),
    wallLength,
  );

  const bounds = {
    max: Math.floor(maximumPosition + BED_INTERVAL_EPSILON * 100),
    min: Math.ceil(minimumPosition - BED_INTERVAL_EPSILON * 100),
  };

  return bounds.min <= bounds.max ? bounds : null;
}

export function createOffsetMinimumMessage(value: number) {
  return `At least ${formatOffsetCentimeters(value)} cm`;
}

export function createOffsetMaximumMessage(value: number) {
  return `Max ${formatOffsetCentimeters(value)} cm`;
}

export function getWallUsableBounds(wallLength: number) {
  return {
    left: -wallLength / 2 + BED_WALL_END_CLEARANCE,
    right: wallLength / 2 - BED_WALL_END_CLEARANCE,
  };
}

export function replaceBedById(beds: WallBedConfig[], targetBed: WallBedConfig) {
  let didReplaceBed = false;
  const nextBeds = beds.map((bed) => {
    if (bed.id !== targetBed.id) {
      return bed;
    }

    didReplaceBed = true;

    return targetBed;
  });

  return didReplaceBed ? nextBeds : [...beds, targetBed];
}

export function createFixedBedPlacement(
  beds: WallBedConfig[],
  targetBed: WallBedConfig,
  roomDimensions: WallBedRoomDimensions,
  center: number,
): FixedBedPlacement | null {
  const placedBed = getBedWithCenter(targetBed, center);
  const nextBeds = replaceBedById(beds, placedBed);

  return areBedPlacementsValid(nextBeds, roomDimensions)
    ? {
        bed: placedBed,
        beds: nextBeds,
      }
    : null;
}

export function findFixedBedPlacement(
  beds: WallBedConfig[],
  targetBed: WallBedConfig,
  roomDimensions: WallBedRoomDimensions,
  preferredCenter: number,
): FixedBedPlacement | null {
  const candidateBeds = replaceBedById(beds, targetBed);
  const ranges = getAllowedBedCenterRanges(
    candidateBeds,
    targetBed,
    roomDimensions,
  );
  const center = getClosestAllowedCenter(
    candidateBeds,
    targetBed,
    ranges,
    preferredCenter,
    roomDimensions,
  );

  return center === undefined
    ? null
    : createFixedBedPlacement(beds, targetBed, roomDimensions, center);
}

export function findLargestSpaceBedPlacement(
  beds: WallBedConfig[],
  targetBed: WallBedConfig,
  roomDimensions: WallBedRoomDimensions,
): FixedBedPlacement | null {
  const candidateBeds = replaceBedById(beds, targetBed);
  const ranges = getAllowedBedCenterRanges(
    candidateBeds,
    targetBed,
    roomDimensions,
  );
  const center = getLargestAllowedSpaceCenter(
    candidateBeds,
    targetBed,
    ranges,
    roomDimensions,
  );

  return center === undefined
    ? null
    : createFixedBedPlacement(beds, targetBed, roomDimensions, center);
}

export function findFixedNewBedPlacement(
  beds: WallBedConfig[],
  candidateBed: WallBedConfig,
  roomDimensions: WallBedRoomDimensions,
) {
  return findLargestSpaceBedPlacement(beds, candidateBed, roomDimensions);
}

export function getCabinetChangePreferredCenter(
  currentBed: WallBedConfig,
  candidateBed: WallBedConfig,
) {
  return (
    getPhysicalBedCenter(currentBed) -
    getBedAssemblyMetrics(candidateBed).bedCenterOffset
  );
}

export function doIntervalsOverlap(first: BedInterval, second: BedInterval) {
  return (
    first.left < second.right - BED_INTERVAL_EPSILON &&
    first.right > second.left + BED_INTERVAL_EPSILON
  );
}

export function isBedInsideRoom(
  bed: WallBedConfig,
  roomDimensions: WallBedRoomDimensions,
) {
  const dimensions = getBedDimensions(bed);
  const requiredProjection = getBedRequiredProjection(dimensions);
  const height = getBedRequiredHeight(bed);
  const wallLength = getWallLength(bed.wallId, roomDimensions);
  const interval = getBedInterval(bed);
  const bounds = getWallUsableBounds(wallLength);

  return (
    height <= roomDimensions.height + BED_INTERVAL_EPSILON &&
    requiredProjection <=
      (bed.wallId === "wall-a"
        ? roomDimensions.depth
        : roomDimensions.width) +
        BED_INTERVAL_EPSILON &&
    interval.left >= bounds.left - BED_INTERVAL_EPSILON &&
    interval.right <= bounds.right + BED_INTERVAL_EPSILON
  );
}

export function areBedPlacementsValid(
  beds: WallBedConfig[],
  roomDimensions: WallBedRoomDimensions,
) {
  if (!beds.every((bed) => isBedInsideRoom(bed, roomDimensions))) {
    return false;
  }

  for (let firstIndex = 0; firstIndex < beds.length; firstIndex += 1) {
    const firstBed = beds[firstIndex];

    for (
      let secondIndex = firstIndex + 1;
      secondIndex < beds.length;
      secondIndex += 1
    ) {
      const secondBed = beds[secondIndex];

      if (firstBed.wallId === secondBed.wallId) {
        if (
          doIntervalsOverlap(
            getBedInterval(firstBed),
            getBedInterval(secondBed),
          )
        ) {
          return false;
        }

        continue;
      }

      if (
        doFootprintsOverlap(
          getBedFootprints(firstBed, roomDimensions),
          getBedFootprints(secondBed, roomDimensions),
        )
      ) {
        return false;
      }
    }
  }

  return true;
}

export function getSortedBedIntervals(beds: WallBedConfig[]) {
  return beds
    .map((bed) => ({
      bed,
      interval: getBedInterval(bed),
    }))
    .sort((first, second) => {
      const offsetDifference = first.interval.left - second.interval.left;

      return offsetDifference === 0
        ? first.bed.id - second.bed.id
        : offsetDifference;
    });
}

export function subtractCenterRange(
  ranges: CenterRange[],
  forbiddenRange: CenterRange,
) {
  return ranges.flatMap((range) => {
    if (
      forbiddenRange.max <= range.min + BED_INTERVAL_EPSILON ||
      forbiddenRange.min >= range.max - BED_INTERVAL_EPSILON
    ) {
      return [range];
    }

    const nextRanges: CenterRange[] = [];

    if (forbiddenRange.min > range.min + BED_INTERVAL_EPSILON) {
      nextRanges.push({
        min: range.min,
        max: Math.min(forbiddenRange.min, range.max),
      });
    }

    if (forbiddenRange.max < range.max - BED_INTERVAL_EPSILON) {
      nextRanges.push({
        min: Math.max(forbiddenRange.max, range.min),
        max: range.max,
      });
    }

    return nextRanges;
  });
}

export function getSameWallCenterRanges(
  beds: WallBedConfig[],
  targetBed: WallBedConfig,
  wallLength: number,
) {
  const targetWidth = getOccupiedBedWidth(targetBed);
  const { left: roomLeft, right: roomRight } =
    getWallUsableBounds(wallLength);
  const ranges: CenterRange[] = [];
  let previousRight = roomLeft;

  getSortedBedIntervals(
    beds.filter((bed) => bed.id !== targetBed.id),
  ).forEach(({ interval }) => {
    const min = previousRight + targetWidth / 2;
    const max = interval.left - targetWidth / 2;

    if (max >= min - BED_INTERVAL_EPSILON) {
      ranges.push({ min, max });
    }

    previousRight = Math.max(previousRight, interval.right);
  });

  const min = previousRight + targetWidth / 2;
  const max = roomRight - targetWidth / 2;

  if (max >= min - BED_INTERVAL_EPSILON) {
    ranges.push({ min, max });
  }

  return ranges;
}

export function getForbiddenCenterRangesFromFootprints(
  targetBed: WallBedConfig,
  fixedFootprints: BedFootprint[],
  roomDimensions: WallBedRoomDimensions,
): CenterRange[] {
  const roomLeft = -roomDimensions.width / 2;
  const roomRight = roomDimensions.width / 2;
  const roomCenterZ =
    SHOWCASE_SCENE_LAYOUT.wallSurfaceZ + roomDimensions.depth / 2;

  return getBedFootprintParts(targetBed).flatMap((part) => {
    const clearance = part.clearance ?? BED_FOOTPRINT_CLEARANCE;
    const halfWidth = part.width / 2 + clearance;

    return fixedFootprints.flatMap((fixedFootprint) => {
      if (targetBed.wallId === "wall-a") {
        const footprintMinZ =
          SHOWCASE_SCENE_LAYOUT.wallSurfaceZ - clearance;
        const footprintMaxZ =
          SHOWCASE_SCENE_LAYOUT.wallSurfaceZ +
          part.projection +
          clearance;
        const canOverlapZ =
          footprintMinZ < fixedFootprint.maxZ - BED_INTERVAL_EPSILON &&
          footprintMaxZ > fixedFootprint.minZ + BED_INTERVAL_EPSILON;

        return canOverlapZ
          ? [
              {
                min:
                  fixedFootprint.minX - part.centerOffset - halfWidth,
                max:
                  fixedFootprint.maxX - part.centerOffset + halfWidth,
              },
            ]
          : [];
      }

      if (targetBed.wallId === "wall-b") {
        const footprintMinX =
          roomRight - part.projection - clearance;
        const footprintMaxX = roomRight + clearance;
        const canOverlapX =
          footprintMinX < fixedFootprint.maxX - BED_INTERVAL_EPSILON &&
          footprintMaxX > fixedFootprint.minX + BED_INTERVAL_EPSILON;

        return canOverlapX
          ? [
              {
                min:
                  fixedFootprint.minZ -
                  roomCenterZ -
                  part.centerOffset -
                  halfWidth,
                max:
                  fixedFootprint.maxZ -
                  roomCenterZ -
                  part.centerOffset +
                  halfWidth,
              },
            ]
          : [];
      }

      const footprintMinX = roomLeft - clearance;
      const footprintMaxX =
        roomLeft + part.projection + clearance;
      const canOverlapX =
        footprintMinX < fixedFootprint.maxX - BED_INTERVAL_EPSILON &&
        footprintMaxX > fixedFootprint.minX + BED_INTERVAL_EPSILON;

      return canOverlapX
        ? [
            {
              min:
                roomCenterZ -
                part.centerOffset -
                fixedFootprint.maxZ -
                halfWidth,
              max:
                roomCenterZ -
                part.centerOffset -
                fixedFootprint.minZ +
                halfWidth,
            },
          ]
        : [];
    });
  });
}

export function getAllowedBedCenterRanges(
  beds: WallBedConfig[],
  targetBed: WallBedConfig,
  roomDimensions: WallBedRoomDimensions,
) {
  const dimensions = getBedDimensions(targetBed);
  const requiredProjection = getBedRequiredProjection(dimensions);
  const height = getBedRequiredHeight(targetBed);

  if (
    height > roomDimensions.height + BED_INTERVAL_EPSILON ||
    (targetBed.wallId === "wall-a" &&
      requiredProjection > roomDimensions.depth + BED_INTERVAL_EPSILON) ||
    (targetBed.wallId !== "wall-a" &&
      requiredProjection > roomDimensions.width + BED_INTERVAL_EPSILON)
  ) {
    return [];
  }

  const wallLength = getWallLength(targetBed.wallId, roomDimensions);
  let ranges = getSameWallCenterRanges(
    getBedsForWall(beds, targetBed.wallId),
    targetBed,
    wallLength,
  );

  beds
    .filter((bed) => bed.id !== targetBed.id && bed.wallId !== targetBed.wallId)
    .forEach((bed) => {
      const forbiddenRanges = getForbiddenCenterRangesFromFootprints(
        targetBed,
        getBedFootprints(bed, roomDimensions),
        roomDimensions,
      );

      forbiddenRanges.forEach((forbiddenRange) => {
        ranges = subtractCenterRange(ranges, forbiddenRange);
      });
    });

  return ranges;
}
