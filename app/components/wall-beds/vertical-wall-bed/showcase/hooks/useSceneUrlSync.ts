import { useEffect } from "react";
import { encodeSceneCode } from "../../scene-code";
import { createSceneCodeState } from "../domain/scene-state";
import type { ConfigurationMode, WallBedConfig } from "../domain/types";
import type { WallBedRoomDimensions } from "../../../WallBedScene";

type SceneUrlSyncOptions = {
  beds: WallBedConfig[];
  configurationMode: ConfigurationMode;
  enabled: boolean;
  roomDimensions: WallBedRoomDimensions;
  selectedBedTextureId: string;
};

export function getScenePathname(bedCount: number, sceneCode: string) {
  return bedCount === 0 ? "/design" : `/design/${sceneCode}`;
}

export function useSceneUrlSync({
  beds,
  configurationMode,
  enabled,
  roomDimensions,
  selectedBedTextureId,
}: SceneUrlSyncOptions) {
  useEffect(() => {
    if (!enabled) {
      return;
    }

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
    let timeoutId: number | undefined;
    const frameId = window.requestAnimationFrame(() => {
      timeoutId = window.setTimeout(syncUrl, 0);
    });

    return () => {
      window.cancelAnimationFrame(frameId);

      if (timeoutId !== undefined) {
        window.clearTimeout(timeoutId);
      }
    };
  }, [beds, configurationMode, enabled, roomDimensions, selectedBedTextureId]);
}
