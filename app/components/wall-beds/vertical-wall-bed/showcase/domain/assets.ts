import { VERTICAL_WALL_BED_ASSETS } from "@/app/components/wall-beds/vertical-wall-bed/constants";
import { type BedTextureOption, type ThumbnailUrlMap, type WallBedThumbnailGroups } from "./types";

export function formatTextureDisplayName(filename: string) {
  return filename.replace(/\.[^/.]+$/, "");
}

export function createBedTextureUrl(textureId: string) {
  return `${VERTICAL_WALL_BED_ASSETS.bedTextureFolderUrl}/${encodeURIComponent(
    textureId,
  )}`;
}

export function isBedTextureOption(value: unknown): value is BedTextureOption {
  if (!value || typeof value !== "object") {
    return false;
  }

  const texture = value as Record<string, unknown>;

  return (
    typeof texture.id === "string" &&
    typeof texture.name === "string" &&
    typeof texture.url === "string"
  );
}

export function parseBedTextureOptions(payload: unknown) {
  if (!payload || typeof payload !== "object") {
    return [];
  }

  const textures = (payload as { textures?: unknown }).textures;

  return Array.isArray(textures) ? textures.filter(isBedTextureOption) : [];
}

export function createEmptyWallBedThumbnailGroups(): WallBedThumbnailGroups {
  return {
    cabinets: {
      left: {},
      right: {},
      top: {},
    },
    types: {
      horizontal: {},
      vertical: {},
    },
  };
}

export function isThumbnailUrlMap(value: unknown): value is ThumbnailUrlMap {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return false;
  }

  return Object.values(value).every((url) => typeof url === "string");
}

export function parseWallBedThumbnailGroups(payload: unknown): WallBedThumbnailGroups {
  const emptyGroups = createEmptyWallBedThumbnailGroups();

  if (!payload || typeof payload !== "object") {
    return emptyGroups;
  }

  const thumbnailGroups = payload as {
    cabinets?: Record<string, unknown>;
    types?: Record<string, unknown>;
  };

  return {
    cabinets: {
      left: isThumbnailUrlMap(thumbnailGroups.cabinets?.left)
        ? thumbnailGroups.cabinets.left
        : {},
      right: isThumbnailUrlMap(thumbnailGroups.cabinets?.right)
        ? thumbnailGroups.cabinets.right
        : {},
      top: isThumbnailUrlMap(thumbnailGroups.cabinets?.top)
        ? thumbnailGroups.cabinets.top
        : {},
    },
    types: {
      horizontal: isThumbnailUrlMap(thumbnailGroups.types?.horizontal)
        ? thumbnailGroups.types.horizontal
        : {},
      vertical: isThumbnailUrlMap(thumbnailGroups.types?.vertical)
        ? thumbnailGroups.types.vertical
        : {},
    },
  };
}

