import type { Dispatch, SetStateAction } from "react";
import type { WallBedRoomDimensions } from "../../../WallBedScene";
import type { SimpleWallBedSize, VerticalWallBedSize } from "../../constants";
import { removeRecordEntry, renameBeds, renameCabinets, renameStandaloneCabinetGroups } from "../domain/model";
import { findBedTypeChangePlacement, findBedWallPlacement, findNextBedPlacement, findSimpleBedSizeChangePlacement } from "../domain/transitions";
import type { BedOrientation, ConfigurationMode, WallBedConfig, WallId } from "../domain/types";

type BedActionsOptions = {
  beds: WallBedConfig[];
  configurationMode: ConfigurationMode;
  roomDimensions: WallBedRoomDimensions;
  setBeds: Dispatch<SetStateAction<WallBedConfig[]>>;
  setCameraZoomResetKey: Dispatch<SetStateAction<number>>;
  setConfigurationMode: Dispatch<SetStateAction<ConfigurationMode>>;
  setOffsetInputErrors: Dispatch<SetStateAction<Record<number, string>>>;
  setOffsetInputValues: Dispatch<SetStateAction<Record<number, string>>>;
};

export function useBedActions({
  beds,
  configurationMode,
  roomDimensions: safeRoomDimensions,
  setBeds,
  setCameraZoomResetKey,
  setConfigurationMode,
  setOffsetInputErrors,
  setOffsetInputValues,
}: BedActionsOptions) {
  const updateBedType = (
            bedId: number,
            orientation: BedOrientation,
            size: VerticalWallBedSize,
          ) => {
            const targetBed = beds.find((bed) => bed.id === bedId);

            if (!targetBed) {
              return false;
            }

            if (
              targetBed.orientation === orientation &&
              targetBed.size === size
            ) {
              return true;
            }

            const placement = findBedTypeChangePlacement(
              beds,
              targetBed,
              {
                orientation,
                size,
              },
              safeRoomDimensions,
            );

            if (!placement) {
              setOffsetInputErrors((currentErrors) => ({
                ...currentErrors,
                [bedId]: "Insufficient space.",
              }));

              return false;
            }

            setBeds(renameCabinets(placement.beds));
            setCameraZoomResetKey((currentKey) => currentKey + 1);
            setOffsetInputErrors((currentErrors) =>
              removeRecordEntry(currentErrors, bedId),
            );
            setOffsetInputValues((currentValues) =>
              removeRecordEntry(currentValues, bedId),
            );

            return true;
          };

  const updateSimpleBedSize = (
    bedId: number,
    simpleSize: SimpleWallBedSize,
  ) => {
    const targetBed = beds.find((bed) => bed.id === bedId);

    if (!targetBed || targetBed.size !== "simple") {
      return false;
    }

    if (targetBed.simpleSize === simpleSize) {
      return true;
    }

    const placement = findSimpleBedSizeChangePlacement(
      beds,
      targetBed,
      simpleSize,
      safeRoomDimensions,
    );

    if (!placement) {
      setOffsetInputErrors((currentErrors) => ({
        ...currentErrors,
        [bedId]: "Insufficient space.",
      }));

      return false;
    }

    setBeds(placement.beds);
    setCameraZoomResetKey((currentKey) => currentKey + 1);
    setOffsetInputErrors((currentErrors) =>
      removeRecordEntry(currentErrors, bedId),
    );
    setOffsetInputValues((currentValues) =>
      removeRecordEntry(currentValues, bedId),
    );

    return true;
  };

  const updateBedWall = (bedId: number, wallId: WallId) => {
            const targetBed = beds.find((bed) => bed.id === bedId);

            if (!targetBed || targetBed.wallId === wallId) {
              return;
            }

            const placement = findBedWallPlacement(
              beds,
              targetBed,
              wallId,
              safeRoomDimensions,
            );

            if (!placement) {
              setOffsetInputErrors((currentErrors) => ({
                ...currentErrors,
                [bedId]: "Insufficient space.",
              }));

              return;
            }

            setBeds(placement.beds);
            setCameraZoomResetKey((currentKey) => currentKey + 1);
            setOffsetInputErrors((currentErrors) =>
              removeRecordEntry(currentErrors, bedId),
            );
            setOffsetInputValues((currentValues) =>
              removeRecordEntry(currentValues, bedId),
            );
          };

  const addBed = () => {
            const placement = findNextBedPlacement(
              beds,
              safeRoomDimensions,
            );

            if (placement === null) {
              return;
            }

            const nextId =
              beds.length > 0 ? Math.max(...beds.map((bed) => bed.id)) + 1 : 1;
            const nextBeds = renameBeds(
              placement.beds.map((bed) =>
                bed.id === -1
                  ? {
                      ...bed,
                      id: nextId,
                      name: `Bed ${nextId}`,
                    }
                  : bed,
              ),
            );

            setBeds(nextBeds);
            setConfigurationMode("beds");
            setCameraZoomResetKey((currentKey) => currentKey + 1);
          };

  const removeBed = (bedId: number) => {
            setBeds((currentBeds) => {
              const remainingBeds = currentBeds.filter((bed) => bed.id !== bedId);

              if (remainingBeds.length === 0) {
                setConfigurationMode(null);
              }

              return configurationMode === "cabinets"
                ? renameStandaloneCabinetGroups(remainingBeds)
                : renameBeds(remainingBeds);
            });
            setOffsetInputErrors((currentErrors) =>
              removeRecordEntry(currentErrors, bedId),
            );
            setOffsetInputValues((currentValues) =>
              removeRecordEntry(currentValues, bedId),
            );
          };

  return {
    addBed,
    removeBed,
    updateBedType,
    updateBedWall,
    updateSimpleBedSize,
  };
}


