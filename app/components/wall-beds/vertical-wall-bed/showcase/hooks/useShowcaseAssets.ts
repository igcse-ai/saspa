import {
  type Dispatch,
  type SetStateAction,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useLoader } from "@react-three/fiber";
import * as THREE from "three";
import { VERTICAL_WALL_BED_ASSETS } from "../../constants";
import {
  createBedTextureUrl,
  createEmptyWallBedThumbnailGroups,
  parseBedTextureOptions,
  parseWallBedThumbnailGroups,
} from "../domain/assets";
import {
  BED_TEXTURES_ENDPOINT,
  DEFAULT_BED_TEXTURE_OPTION,
  WALL_BED_THUMBNAILS_ENDPOINT,
} from "../domain/constants";
import type { BedTextureOption, WallBedThumbnailGroups } from "../domain/types";

export function useShowcaseAssetState(initialTextureId: string) {
  const [bedTextures, setBedTextures] = useState<BedTextureOption[]>([
    DEFAULT_BED_TEXTURE_OPTION,
  ]);
  const [selectedBedTextureId, setSelectedBedTextureId] =
    useState(initialTextureId);
  const [wallBedThumbnails, setWallBedThumbnails] =
    useState<WallBedThumbnailGroups>(() => createEmptyWallBedThumbnailGroups());
  const selectedBedTextureUrl = useMemo(
    () =>
      bedTextures.find((texture) => texture.id === selectedBedTextureId)?.url ??
      createBedTextureUrl(selectedBedTextureId),
    [bedTextures, selectedBedTextureId],
  );
  const updateBedTexture = (textureUrl: string) => {
    const texture = bedTextures.find((option) => option.url === textureUrl);

    if (!texture) {
      return;
    }

    setSelectedBedTextureId(texture.id);
  };

  return {
    bedTextures,
    selectedBedTextureId,
    selectedBedTextureUrl,
    setBedTextures,
    setWallBedThumbnails,
    updateBedTexture,
    wallBedThumbnails,
  };
}

type ShowcaseAssetLoadingOptions = {
  selectedBedTextureUrl: string;
  setBedTextures: Dispatch<SetStateAction<BedTextureOption[]>>;
  setWallBedThumbnails: Dispatch<SetStateAction<WallBedThumbnailGroups>>;
};

export function useShowcaseAssetLoading({
  selectedBedTextureUrl,
  setBedTextures,
  setWallBedThumbnails,
}: ShowcaseAssetLoadingOptions) {
  useEffect(() => {
    useLoader.preload(THREE.TextureLoader, selectedBedTextureUrl);
    useLoader.preload(
      THREE.TextureLoader,
      VERTICAL_WALL_BED_ASSETS.mattressTextureUrl,
    );
  }, [selectedBedTextureUrl]);

  useEffect(() => {
    let isMounted = true;

    async function loadWallBedThumbnails() {
      try {
        const response = await fetch(WALL_BED_THUMBNAILS_ENDPOINT, {
          cache: "no-store",
        });

        if (!response.ok) {
          return;
        }

        const thumbnails = parseWallBedThumbnailGroups(await response.json());

        if (isMounted) {
          setWallBedThumbnails(thumbnails);
        }
      } catch {
        // Placeholder swatches stay white when thumbnail discovery fails.
      }
    }

    void loadWallBedThumbnails();

    return () => {
      isMounted = false;
    };
  }, [setWallBedThumbnails]);

  useEffect(() => {
    let isMounted = true;

    async function loadBedTextures() {
      try {
        const response = await fetch(BED_TEXTURES_ENDPOINT, {
          cache: "no-store",
        });

        if (!response.ok) {
          return;
        }

        const textures = parseBedTextureOptions(await response.json());

        if (isMounted && textures.length > 0) {
          setBedTextures(textures);
        }
      } catch {
        // The default texture remains available when the folder route fails.
      }
    }

    void loadBedTextures();

    return () => {
      isMounted = false;
    };
  }, [setBedTextures]);
}
