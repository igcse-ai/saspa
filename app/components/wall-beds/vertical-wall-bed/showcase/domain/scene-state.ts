import { BED_INTERVAL_EPSILON, DEFAULT_BED_TEXTURE_OPTION, DEFAULT_ROOM_WIDTH_METERS, ROOM_DIMENSION_FIELDS, SHOWCASE_DEFAULT_ROOM_DIMENSIONS } from "./constants";
import { normalizeRoomDimensionMeters } from "./inputs";
import { createCabinetConfig, createDefaultBed, createSimpleVerticalSideAccessoryConfig, createStandaloneCabinetGroup, createTopCabinetConfig, isSideCabinet, isSimpleVerticalSideAccessory, renameBeds, renameStandaloneCabinetGroups } from "./model";
import { areBedPlacementsValid } from "./placement";
import { getRoomDimensionLowerBounds } from "./room-layout";
import { type CabinetOptionId, type ConfigurationMode, type WallBedCabinetConfig, type WallBedConfig, type WallBedRoomDimensions } from "./types";
import { decodeSceneCode, type SceneCodeAttachment, type SceneCodeBedGroup, type SceneCodeMode, type SceneCodeStandaloneCabinetGroup, type SceneCodeState } from "@/app/components/wall-beds/vertical-wall-bed/scene-code";

export function createSceneCodeAttachment(
  cabinet: WallBedCabinetConfig,
): SceneCodeAttachment {
  if (isSimpleVerticalSideAccessory(cabinet)) {
    return {
      kind: "simple-vertical-accessory",
      placement: cabinet.placement,
      variant: cabinet.simpleAccessory,
    };
  }

  if (isSideCabinet(cabinet)) {
    return {
      doorStyle: cabinet.doorStyle,
      height: cabinet.height,
      kind: "side-cabinet",
      placement: cabinet.placement,
      type: cabinet.type,
      widthCm: cabinet.widthCm,
    };
  }

  return {
    compartmentCount: cabinet.compartmentCount,
    doorStyle: cabinet.doorStyle === "full" ? "full" : "none",
    kind: "top",
    type: cabinet.type,
  };
}

export function createSceneCodeState(
  beds: WallBedConfig[],
  configurationMode: ConfigurationMode,
  roomDimensions: WallBedRoomDimensions,
  textureId: string,
): SceneCodeState {
  const mode: SceneCodeMode =
    beds.length === 0
      ? "empty"
      : configurationMode === "cabinets"
        ? "cabinets"
        : "beds";
  const groups = beds.map(
    (bed): SceneCodeBedGroup | SceneCodeStandaloneCabinetGroup => {
      const attachments = bed.cabinets.map(createSceneCodeAttachment);

      if (mode === "cabinets") {
        if (!bed.standaloneCabinet) {
          throw new Error("Cabinet scene contains a bed.");
        }

        return {
          attachments,
          doorStyle: bed.standaloneCabinet.doorStyle,
          height: bed.standaloneCabinet.height,
          kind: "standalone-cabinet",
          offsetCm: bed.offsetCm,
          type: bed.standaloneCabinet.type,
          wallId: bed.wallId,
          widthCm: bed.standaloneCabinet.widthCm,
        };
      }

      if (bed.standaloneCabinet) {
        throw new Error("Bed scene contains a standalone cabinet.");
      }

      return {
        attachments,
        kind: "bed",
        offsetCm: bed.offsetCm,
        orientation: bed.orientation,
        simpleSize: bed.simpleSize,
        size: bed.size,
        wallId: bed.wallId,
      };
    },
  );

  return {
    groups,
    mode,
    roomDimensions: {
      depth: normalizeRoomDimensionMeters(roomDimensions.depth),
      height: normalizeRoomDimensionMeters(roomDimensions.height),
      width: normalizeRoomDimensionMeters(roomDimensions.width),
    },
    textureId,
  };
}

export function createCabinetFromSceneCode(
  attachment: SceneCodeAttachment,
  id: number,
  bed: WallBedConfig,
): WallBedCabinetConfig {
  if (attachment.kind === "side-cabinet") {
    return {
      ...createCabinetConfig(
        id,
        attachment.type,
        attachment.placement,
        attachment.widthCm,
      ),
      doorStyle: attachment.doorStyle,
      height: attachment.height,
    };
  }

  if (attachment.kind === "simple-vertical-accessory") {
    const cabinetType: CabinetOptionId =
      attachment.variant === "three-side-shelves"
        ? "cabinet-1"
        : "cabinet-2";
    const cabinet = createSimpleVerticalSideAccessoryConfig(
      id,
      cabinetType,
      attachment.placement,
    );

    if (!cabinet) {
      throw new Error("Scene side accessory is invalid.");
    }

    return cabinet;
  }

  return {
    ...createTopCabinetConfig(id, bed, attachment.type),
    compartmentCount: attachment.compartmentCount,
    doorStyle: attachment.doorStyle,
  };
}

export function createBedsFromSceneCode(state: SceneCodeState) {
  let nextCabinetId = 1;
  const beds = state.groups.map((group, index): WallBedConfig => {
    const id = index + 1;
    let bed: WallBedConfig;

    if (group.kind === "bed") {
      bed = {
        ...createDefaultBed(id, group.offsetCm, group.size, group.wallId),
        orientation: group.orientation,
        simpleSize: group.simpleSize,
      };
    } else {
      bed = {
        ...createStandaloneCabinetGroup(
          id,
          group.type,
          group.offsetCm,
          group.wallId,
        ),
        standaloneCabinet: {
          doorStyle: group.doorStyle,
          height: group.height,
          type: group.type,
          widthCm: group.widthCm,
        },
      };
    }

    const cabinets = group.attachments.map((attachment) => {
      const cabinet = createCabinetFromSceneCode(
        attachment,
        nextCabinetId,
        bed,
      );
      nextCabinetId += 1;
      return cabinet;
    });

    return {
      ...bed,
      cabinets,
    };
  });

  return state.mode === "cabinets"
    ? renameStandaloneCabinetGroups(beds)
    : renameBeds(beds);
}

export type InitialBuildSceneState = {
  beds: WallBedConfig[];
  configurationMode: ConfigurationMode;
  roomDimensions: WallBedRoomDimensions;
  textureId: string;
};

export function createDefaultBuildSceneState(): InitialBuildSceneState {
  return {
    beds: [],
    configurationMode: null,
    roomDimensions: {
      ...SHOWCASE_DEFAULT_ROOM_DIMENSIONS,
      width: DEFAULT_ROOM_WIDTH_METERS,
    },
    textureId: DEFAULT_BED_TEXTURE_OPTION.id,
  };
}

export function createInitialBuildSceneState(
  initialSceneCode?: string,
): InitialBuildSceneState {
  if (!initialSceneCode) {
    return createDefaultBuildSceneState();
  }

  const scene = decodeSceneCode(initialSceneCode);

  if (!scene) {
    return createDefaultBuildSceneState();
  }

  try {
    const beds = createBedsFromSceneCode(scene);
    const roomDimensionMinimums = getRoomDimensionLowerBounds(beds);
    const roomIsLargeEnough = ROOM_DIMENSION_FIELDS.every(
      ({ id }) =>
        scene.roomDimensions[id] + BED_INTERVAL_EPSILON >=
        roomDimensionMinimums[id],
    );

    if (
      !roomIsLargeEnough ||
      (beds.length > 0 &&
        !areBedPlacementsValid(beds, scene.roomDimensions))
    ) {
      return createDefaultBuildSceneState();
    }

    return {
      beds,
      configurationMode:
        scene.mode === "beds"
          ? "beds"
          : scene.mode === "cabinets"
            ? "cabinets"
            : null,
      roomDimensions: scene.roomDimensions,
      textureId: scene.textureId,
    };
  } catch {
    return createDefaultBuildSceneState();
  }
}
