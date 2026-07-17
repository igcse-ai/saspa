import { useEffect } from "react";
import { encodeSceneCode } from "../../scene-code";
import { createSceneCodeState } from "../domain/scene-state";
import type { ConfigurationMode, WallBedConfig } from "../domain/types";
import type { WallBedRoomDimensions } from "../../../WallBedScene";

type SceneUrlSyncOptions = {
  beds: WallBedConfig[];
  configurationMode: ConfigurationMode;
  roomDimensions: WallBedRoomDimensions;
  selectedBedTextureId: string;
};

const SCENE_URL_SYNC_DELAY_MS = 100;

export function getScenePathname(bedCount: number, sceneCode: string) {
  return bedCount === 0 ? "/build" : `/build/${sceneCode}`;
}

export function useSceneUrlSync({
  beds,
  configurationMode,
  roomDimensions,
  selectedBedTextureId,
}: SceneUrlSyncOptions) {
  useEffect(() => {
    const syncUrl = () => {
      const sceneCode =
        beds.length === 0
          ? ""
          : encodeSceneCode(
              createSceneCodeState(
                beds,
                configurationMode,
                roomDimensions,
                selectedBedTextureId,
              ),
            );
      const nextPathname = getScenePathname(beds.length, sceneCode);

      if (window.location.pathname === nextPathname) {
        return;
      }

      window.history.replaceState(
        null,
        "",
        `${nextPathname}${window.location.search}${window.location.hash}`,
      );
    };
    const timeoutId = window.setTimeout(syncUrl, SCENE_URL_SYNC_DELAY_MS);

    return () => window.clearTimeout(timeoutId);
  }, [beds, configurationMode, roomDimensions, selectedBedTextureId]);
}
