import type { Dispatch, SetStateAction } from "react";
import type { WallBedRoomDimensions } from "../../../WallBedScene";
import type { CabinetDoorStyle } from "../../add-ons";
import type { HorizontalOverbedCabinetType } from "../../constants";
import { TOP_WALL_BED_CABINET_OPTION } from "../../constants";
import { isSideCabinetHeightAdjustable, isSideCabinetSplitDoorAvailable } from "../domain/geometry";
import { getCabinetWidthOptionsCm, getStandaloneCabinetWidthOptionsCm, isSideCabinet, isTopCabinet, removeRecordEntry, renameCabinets, renameStandaloneCabinetGroups } from "../domain/model";
import { findCabinetChangePlacement, findNextStandaloneCabinetPlacement, getCabinetAdditionPlacement, getCabinetSidePlacement, getCabinetSwapPlacement, getCabinetWidthPlacement, getOverbedSwapPlacement, getStandaloneCabinetTypePlacement } from "../domain/transitions";
import type { CabinetOptionId, CabinetPlacement, ConfigurationMode, SideCabinetHeight, SideCabinetPlacement, StandaloneCabinetHeight, WallBedConfig } from "../domain/types";

type CabinetActionsOptions = {
  beds: WallBedConfig[];
  roomDimensions: WallBedRoomDimensions;
  setBeds: Dispatch<SetStateAction<WallBedConfig[]>>;
  setCameraZoomResetKey: Dispatch<SetStateAction<number>>;
  setConfigurationMode: Dispatch<SetStateAction<ConfigurationMode>>;
  setOffsetInputErrors: Dispatch<SetStateAction<Record<number, string>>>;
  setOffsetInputValues: Dispatch<SetStateAction<Record<number, string>>>;
};

export function useCabinetActions({
  beds,
  roomDimensions: safeRoomDimensions,
  setBeds,
  setCameraZoomResetKey,
  setConfigurationMode,
  setOffsetInputErrors,
  setOffsetInputValues,
}: CabinetActionsOptions) {
  const addCabinet = (
            bedId: number,
            cabinetType: CabinetOptionId,
            placement: CabinetPlacement,
            overbedType: HorizontalOverbedCabinetType =
              TOP_WALL_BED_CABINET_OPTION.id,
          ) => {
            const targetBed = beds.find((bed) => bed.id === bedId);

            if (!targetBed) {
              return false;
            }

            const cabinetIds = beds.flatMap((bed) =>
              bed.cabinets.map((cabinet) => cabinet.id),
            );
            const nextCabinetId =
              cabinetIds.length > 0 ? Math.max(...cabinetIds) + 1 : 1;
            const cabinetPlacement = getCabinetAdditionPlacement(
              beds,
              targetBed,
              cabinetType,
              placement,
              safeRoomDimensions,
              nextCabinetId,
              overbedType,
            );

            if (!cabinetPlacement) {
              return false;
            }

            setBeds(renameCabinets(cabinetPlacement.beds));
            setOffsetInputErrors((currentErrors) =>
              removeRecordEntry(currentErrors, bedId),
            );
            setOffsetInputValues((currentValues) =>
              removeRecordEntry(currentValues, bedId),
            );

            return true;
          };

  const updateCabinetWidth = (
            bedId: number,
            cabinetId: number,
            widthCm: number,
          ) => {
            const targetBed = beds.find((bed) => bed.id === bedId);
            const cabinet = targetBed?.cabinets.find(
              (candidateCabinet) => candidateCabinet.id === cabinetId,
            );

            if (
              !targetBed ||
              !cabinet ||
              !isSideCabinet(cabinet) ||
              !(targetBed.standaloneCabinet
                ? getStandaloneCabinetWidthOptionsCm()
                : getCabinetWidthOptionsCm(cabinet.type)
              ).some((option) => option === widthCm)
            ) {
              return false;
            }

            if (cabinet.widthCm === widthCm) {
              return true;
            }

            const cabinetPlacement = getCabinetWidthPlacement(
              beds,
              targetBed,
              cabinetId,
              widthCm,
              safeRoomDimensions,
            );

            if (!cabinetPlacement) {
              return false;
            }

            setBeds(renameCabinets(cabinetPlacement.beds));
            setOffsetInputErrors((currentErrors) =>
              removeRecordEntry(currentErrors, bedId),
            );
            setOffsetInputValues((currentValues) =>
              removeRecordEntry(currentValues, bedId),
            );

            return true;
          };

  const updateCabinetHeight = (
            bedId: number,
            cabinetId: number,
            height: SideCabinetHeight,
          ) => {
            const targetBed = beds.find((bed) => bed.id === bedId);
            const cabinet = targetBed?.cabinets.find(
              (candidateCabinet) => candidateCabinet.id === cabinetId,
            );

            if (
              !targetBed ||
              !cabinet ||
              !isSideCabinet(cabinet) ||
              !isSideCabinetHeightAdjustable(targetBed, cabinet)
            ) {
              return false;
            }

            if (cabinet.height === height) {
              return true;
            }

            const candidateBed = {
              ...targetBed,
              cabinets: targetBed.cabinets.map((candidateCabinet) =>
                candidateCabinet.id === cabinetId && isSideCabinet(candidateCabinet)
                  ? {
                      ...candidateCabinet,
                      doorStyle:
                        height === "short" &&
                        candidateCabinet.type === "cabinet-1" &&
                        candidateCabinet.doorStyle === "half"
                          ? "none"
                          : candidateCabinet.doorStyle,
                      height,
                    }
                  : candidateCabinet,
              ),
            };
            const cabinetPlacement = findCabinetChangePlacement(
              beds,
              targetBed,
              candidateBed,
              safeRoomDimensions,
            );

            if (!cabinetPlacement) {
              return false;
            }

            setBeds(renameCabinets(cabinetPlacement.beds));
            setOffsetInputErrors((currentErrors) =>
              removeRecordEntry(currentErrors, bedId),
            );
            setOffsetInputValues((currentValues) =>
              removeRecordEntry(currentValues, bedId),
            );

            return true;
          };

  const updateCabinetPlacement = (
            bedId: number,
            cabinetId: number,
            placement: SideCabinetPlacement,
          ) => {
            const targetBed = beds.find((bed) => bed.id === bedId);
            const cabinet = targetBed?.cabinets.find(
              (candidateCabinet) => candidateCabinet.id === cabinetId,
            );

            if (!targetBed || !cabinet || !isSideCabinet(cabinet)) {
              return false;
            }

            if (cabinet.placement === placement) {
              return true;
            }

            const cabinetPlacement = getCabinetSidePlacement(
              beds,
              targetBed,
              cabinet,
              placement,
              safeRoomDimensions,
            );

            if (!cabinetPlacement) {
              return false;
            }

            setBeds(renameCabinets(cabinetPlacement.beds));
            setOffsetInputErrors((currentErrors) =>
              removeRecordEntry(currentErrors, bedId),
            );
            setOffsetInputValues((currentValues) =>
              removeRecordEntry(currentValues, bedId),
            );

            return true;
          };

  const swapCabinet = (
            bedId: number,
            cabinetId: number,
            cabinetType: CabinetOptionId,
          ) => {
            const targetBed = beds.find((bed) => bed.id === bedId);
            const cabinet = targetBed?.cabinets.find(
              (candidateCabinet) => candidateCabinet.id === cabinetId,
            );

            if (!targetBed || !cabinet || !isSideCabinet(cabinet)) {
              return false;
            }

            if (cabinet.type === cabinetType) {
              return true;
            }

            const cabinetPlacement = getCabinetSwapPlacement(
              beds,
              targetBed,
              cabinet,
              cabinetType,
              safeRoomDimensions,
            );

            if (!cabinetPlacement) {
              return false;
            }

            setBeds(renameCabinets(cabinetPlacement.beds));
            setOffsetInputErrors((currentErrors) =>
              removeRecordEntry(currentErrors, bedId),
            );
            setOffsetInputValues((currentValues) =>
              removeRecordEntry(currentValues, bedId),
            );

            return true;
          };

  const swapOverbed = (
            bedId: number,
            cabinetId: number,
            overbedType: HorizontalOverbedCabinetType,
          ) => {
            const targetBed = beds.find((bed) => bed.id === bedId);
            const cabinet = targetBed?.cabinets.find(
              (candidateCabinet) => candidateCabinet.id === cabinetId,
            );

            if (!targetBed || !cabinet || !isTopCabinet(cabinet)) {
              return false;
            }

            if (cabinet.type === overbedType) {
              return true;
            }

            const cabinetPlacement = getOverbedSwapPlacement(
              beds,
              targetBed,
              cabinet,
              overbedType,
              safeRoomDimensions,
            );

            if (!cabinetPlacement) {
              return false;
            }

            setBeds(renameCabinets(cabinetPlacement.beds));
            setOffsetInputErrors((currentErrors) =>
              removeRecordEntry(currentErrors, bedId),
            );
            setOffsetInputValues((currentValues) =>
              removeRecordEntry(currentValues, bedId),
            );

            return true;
          };

  const updateCabinetDoorStyle = (
            bedId: number,
            cabinetId: number,
            doorStyle: CabinetDoorStyle,
          ) => {
            const targetBed = beds.find((bed) => bed.id === bedId);
            const targetCabinet = targetBed?.cabinets.find(
              (cabinet) => cabinet.id === cabinetId,
            );

            if (
              !targetBed ||
              !targetCabinet ||
              (isTopCabinet(targetCabinet) &&
                targetCabinet.type === "bookshelf-overbed" &&
                doorStyle !== "none") ||
              (doorStyle === "half" &&
                (!isSideCabinet(targetCabinet) ||
                  !isSideCabinetSplitDoorAvailable(targetBed, targetCabinet)))
            ) {
              return;
            }

            const candidateBed = {
              ...targetBed,
              cabinets: targetBed.cabinets.map((cabinet) =>
                cabinet.id === cabinetId ? { ...cabinet, doorStyle } : cabinet,
              ),
            };
            const cabinetPlacement = findCabinetChangePlacement(
              beds,
              targetBed,
              candidateBed,
              safeRoomDimensions,
            );

            if (!cabinetPlacement) {
              return;
            }

            setBeds(renameCabinets(cabinetPlacement.beds));
          };

  const removeCabinet = (bedId: number, cabinetId: number) => {
            const targetBed = beds.find((bed) => bed.id === bedId);

            if (!targetBed) {
              return;
            }

            const candidateBed = {
              ...targetBed,
              cabinets: targetBed.cabinets.filter(
                (cabinet) => cabinet.id !== cabinetId,
              ),
            };

            if (candidateBed.cabinets.length === targetBed.cabinets.length) {
              return;
            }

            const cabinetPlacement = findCabinetChangePlacement(
              beds,
              targetBed,
              candidateBed,
              safeRoomDimensions,
            );

            if (!cabinetPlacement) {
              return;
            }

            setBeds(renameCabinets(cabinetPlacement.beds));
            setOffsetInputErrors((currentErrors) =>
              removeRecordEntry(currentErrors, bedId),
            );
            setOffsetInputValues((currentValues) =>
              removeRecordEntry(currentValues, bedId),
            );
          };

  const updateStandaloneCabinetType = (
            cabinetId: number,
            cabinetType: CabinetOptionId,
          ) => {
            const targetCabinet = beds.find((bed) => bed.id === cabinetId);

            if (!targetCabinet?.standaloneCabinet) {
              return false;
            }

            if (targetCabinet.standaloneCabinet.type === cabinetType) {
              return true;
            }

            const placement = getStandaloneCabinetTypePlacement(
              beds,
              targetCabinet,
              cabinetType,
              safeRoomDimensions,
            );

            if (!placement) {
              return false;
            }

            setBeds(renameStandaloneCabinetGroups(placement.beds));
            setOffsetInputErrors((currentErrors) =>
              removeRecordEntry(currentErrors, cabinetId),
            );
            setOffsetInputValues((currentValues) =>
              removeRecordEntry(currentValues, cabinetId),
            );

            return true;
          };

  const updateStandaloneCabinetWidth = (
            cabinetId: number,
            widthCm: number,
          ) => {
            const targetCabinet = beds.find((bed) => bed.id === cabinetId);

            if (
              !targetCabinet?.standaloneCabinet ||
              !getStandaloneCabinetWidthOptionsCm().some(
                (option) => option === widthCm,
              )
            ) {
              return false;
            }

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
                widthCm,
              },
            };
            const placement = findCabinetChangePlacement(
              beds,
              targetCabinet,
              candidateCabinet,
              safeRoomDimensions,
            );

            if (!placement) {
              return false;
            }

            setBeds(renameStandaloneCabinetGroups(placement.beds));

            return true;
          };

  const updateStandaloneCabinetHeight = (
            cabinetId: number,
            height: StandaloneCabinetHeight,
          ) => {
            const targetCabinet = beds.find((bed) => bed.id === cabinetId);

            if (!targetCabinet?.standaloneCabinet) {
              return false;
            }

            const candidateCabinet = {
              ...targetCabinet,
              standaloneCabinet: {
                ...targetCabinet.standaloneCabinet,
                height,
              },
            };
            const placement = findCabinetChangePlacement(
              beds,
              targetCabinet,
              candidateCabinet,
              safeRoomDimensions,
            );

            if (!placement) {
              return false;
            }

            setBeds(renameStandaloneCabinetGroups(placement.beds));

            return true;
          };

  const updateStandaloneCabinetDoorStyle = (
            cabinetId: number,
            doorStyle: CabinetDoorStyle,
          ) => {
            const targetCabinet = beds.find((bed) => bed.id === cabinetId);

            if (
              !targetCabinet?.standaloneCabinet ||
              (doorStyle === "half" &&
                targetCabinet.standaloneCabinet.type === "cabinet-2")
            ) {
              return;
            }

            const candidateCabinet = {
              ...targetCabinet,
              standaloneCabinet: {
                ...targetCabinet.standaloneCabinet,
                doorStyle,
              },
            };
            const placement = findCabinetChangePlacement(
              beds,
              targetCabinet,
              candidateCabinet,
              safeRoomDimensions,
            );

            if (placement) {
              setBeds(renameStandaloneCabinetGroups(placement.beds));
            }
          };

  const addStandaloneCabinet = (cabinetType: CabinetOptionId) => {
            const placement = findNextStandaloneCabinetPlacement(
              beds,
              cabinetType,
              safeRoomDimensions,
            );

            if (!placement) {
              return false;
            }

            const nextId =
              beds.length > 0 ? Math.max(...beds.map((bed) => bed.id)) + 1 : 1;
            const nextCabinets = renameStandaloneCabinetGroups(
              placement.beds.map((cabinet) =>
                cabinet.id === -1
                  ? {
                      ...cabinet,
                      id: nextId,
                      name: `Cabinet ${nextId}`,
                    }
                  : cabinet,
              ),
            );

            setBeds(nextCabinets);
            setConfigurationMode("cabinets");
            setCameraZoomResetKey((currentKey) => currentKey + 1);

            return true;
          };

  return {
    addCabinet,
    addStandaloneCabinet,
    removeCabinet,
    swapCabinet,
    swapOverbed,
    updateCabinetDoorStyle,
    updateCabinetHeight,
    updateCabinetPlacement,
    updateCabinetWidth,
    updateStandaloneCabinetDoorStyle,
    updateStandaloneCabinetHeight,
    updateStandaloneCabinetType,
    updateStandaloneCabinetWidth,
  };
}


