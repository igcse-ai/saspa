import { useEffect, useMemo } from "react";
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

export function getScenePathname(bedCount: number, sceneCode: string) {
  return bedCount === 0 ? "/build" : `/build/${sceneCode}`;
}

export function useSceneUrlSync({
  beds,
  configurationMode,
  roomDimensions,
  selectedBedTextureId,
}: SceneUrlSyncOptions) {
  const sceneCode = useMemo(
    () =>
      encodeSceneCode(
        createSceneCodeState(
          beds,
          configurationMode,
          roomDimensions,
          selectedBedTextureId,
        ),
      ),
    [beds, configurationMode, roomDimensions, selectedBedTextureId],
  );

  useEffect(() => {
    const nextPathname = getScenePathname(beds.length, sceneCode);

    if (window.location.pathname === nextPathname) {
      return;
    }

    window.history.replaceState(
      null,
      "",
      `${nextPathname}${window.location.search}${window.location.hash}`,
    );
  }, [beds.length, sceneCode]);
}
