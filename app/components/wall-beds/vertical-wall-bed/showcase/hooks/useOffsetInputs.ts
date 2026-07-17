import type { Dispatch, SetStateAction } from "react";
import { useState } from "react";
import type { WallBedRoomDimensions } from "../../../WallBedScene";
import { formatOffsetCentimeters, parseOffsetInput, roundOffsetCentimeters } from "../domain/inputs";
import { removeRecordEntry } from "../domain/model";
import {
  createOffsetMaximumMessage,
  createOffsetMinimumMessage,
  getAllowedBedCenterRanges,
  getBedPositionBoundsCentimeters,
  getBedPositionCentimeters,
  getClosestAllowedCenter,
  isBedCenterAllowed,
} from "../domain/placement";
import { getBedOffsetFromPositionCentimeters } from "../domain/transitions";
import { getWallLength } from "../domain/geometry";
import type { WallBedConfig } from "../domain/types";

export function useOffsetInputState() {
  const [offsetInputErrors, setOffsetInputErrors] = useState<Record<number, string>>({});
  const [offsetInputValues, setOffsetInputValues] = useState<Record<number, string>>({});

  return {
    offsetInputErrors,
    offsetInputValues,
    setOffsetInputErrors,
    setOffsetInputValues,
  };
}

type OffsetInputActionsOptions = {
  beds: WallBedConfig[];
  offsetInputErrors: Record<number, string>;
  offsetInputValues: Record<number, string>;
  roomDimensions: WallBedRoomDimensions;
  setBeds: Dispatch<SetStateAction<WallBedConfig[]>>;
  setOffsetInputErrors: Dispatch<SetStateAction<Record<number, string>>>;
  setOffsetInputValues: Dispatch<SetStateAction<Record<number, string>>>;
};

export function useOffsetInputActions({
  beds,
  offsetInputErrors,
  offsetInputValues,
  roomDimensions: safeRoomDimensions,
  setBeds,
  setOffsetInputErrors,
  setOffsetInputValues,
}: OffsetInputActionsOptions) {
  const updateBedPosition = (bedId: number, positionCm: number) => {
          setBeds((currentBeds) => {
            const targetBed = currentBeds.find((bed) => bed.id === bedId);

            if (!targetBed) {
              return currentBeds;
            }

            const wallLength = getWallLength(targetBed.wallId, safeRoomDimensions);

            return currentBeds.map((bed) =>
              bed.id === bedId
                ? {
                    ...bed,
                    offsetCm: getBedOffsetFromPositionCentimeters(
                      targetBed,
                      positionCm,
                      wallLength,
                    ),
                  }
                : bed,
            );
          });
        };

  const getOffsetInputValue = (bed: WallBedConfig) =>
          offsetInputValues[bed.id] ??
          formatOffsetCentimeters(
            getBedPositionCentimeters(
              bed,
              getWallLength(bed.wallId, safeRoomDimensions),
            ),
          );

  const getOffsetError = (bedId: number) => offsetInputErrors[bedId] ?? "";

  const clearOffsetInputValue = (bedId: number) => {
          setOffsetInputValues((currentValues) =>
            removeRecordEntry(currentValues, bedId),
          );
        };

  const updateOffsetInput = (bedId: number, value: string) => {
          const targetBed = beds.find((bed) => bed.id === bedId);
          const parsedPosition = parseOffsetInput(value);

          setOffsetInputValues((currentValues) => ({
            ...currentValues,
            [bedId]:
              value.trim() !== "" && parsedPosition !== null
                ? formatOffsetCentimeters(parsedPosition)
                : value,
          }));

          if (!targetBed) {
            return;
          }

          const positionBounds = getBedPositionBoundsCentimeters(
            beds,
            targetBed,
            safeRoomDimensions,
          );

          if (!positionBounds) {
            return;
          }

          if (value.trim() === "") {
            setOffsetInputErrors((currentErrors) => ({
              ...currentErrors,
              [bedId]: createOffsetMinimumMessage(positionBounds.min),
            }));

            return;
          }

          if (parsedPosition === null) {
            setOffsetInputErrors((currentErrors) => ({
              ...currentErrors,
              [bedId]: "Enter a number.",
            }));

            return;
          }

          if (parsedPosition < positionBounds.min) {
            setOffsetInputErrors((currentErrors) => ({
              ...currentErrors,
              [bedId]: createOffsetMinimumMessage(positionBounds.min),
            }));

            return;
          }

          if (parsedPosition > positionBounds.max) {
            setOffsetInputErrors((currentErrors) => ({
              ...currentErrors,
              [bedId]: createOffsetMaximumMessage(positionBounds.max),
            }));

            return;
          }

          const wallLength = getWallLength(targetBed.wallId, safeRoomDimensions);
          const center =
            getBedOffsetFromPositionCentimeters(
              targetBed,
              parsedPosition,
              wallLength,
            ) / 100;
          const allowedRanges = getAllowedBedCenterRanges(
            beds,
            targetBed,
            safeRoomDimensions,
          );

          if (
            !isBedCenterAllowed(
              beds,
              targetBed,
              center,
              allowedRanges,
              safeRoomDimensions,
            )
          ) {
            setOffsetInputErrors((currentErrors) => ({
              ...currentErrors,
              [bedId]: "Insufficient space.",
            }));

            return;
          }

          setOffsetInputErrors((currentErrors) =>
            removeRecordEntry(currentErrors, bedId),
          );
          updateBedPosition(bedId, parsedPosition);
        };

  const commitOffsetInput = (bedId: number) => {
          const inputValue = offsetInputValues[bedId];

          if (inputValue === undefined) {
            return;
          }

          const targetBed = beds.find((bed) => bed.id === bedId);
          const parsedPosition = parseOffsetInput(inputValue);

          if (!targetBed) {
            return;
          }

          const positionBounds = getBedPositionBoundsCentimeters(
            beds,
            targetBed,
            safeRoomDimensions,
          );

          if (!positionBounds) {
            return;
          }

          let committedPosition = parsedPosition;

          if (
            inputValue.trim() === "" ||
            (parsedPosition !== null && parsedPosition < positionBounds.min)
          ) {
            committedPosition = positionBounds.min;
          } else if (
            parsedPosition !== null &&
            parsedPosition > positionBounds.max
          ) {
            committedPosition = positionBounds.max;
          }

          if (committedPosition === null) {
            return;
          }

          if (
            committedPosition === positionBounds.min ||
            committedPosition === positionBounds.max
          ) {
            updateBedPosition(bedId, committedPosition);
            setOffsetInputErrors((currentErrors) =>
              removeRecordEntry(currentErrors, bedId),
            );
            clearOffsetInputValue(bedId);

            return;
          }

          const wallLength = getWallLength(targetBed.wallId, safeRoomDimensions);
          const center =
            getBedOffsetFromPositionCentimeters(
              targetBed,
              committedPosition,
              wallLength,
            ) / 100;
          const allowedRanges = getAllowedBedCenterRanges(
            beds,
            targetBed,
            safeRoomDimensions,
          );

          if (
            !isBedCenterAllowed(
              beds,
              targetBed,
              center,
              allowedRanges,
              safeRoomDimensions,
            )
          ) {
            return;
          }

          setOffsetInputErrors((currentErrors) =>
            removeRecordEntry(currentErrors, bedId),
          );
          clearOffsetInputValue(bedId);
        };

  const stepOffsetInput = (bedId: number, direction: number) => {
          const targetBed = beds.find((bed) => bed.id === bedId);

          if (!targetBed) {
            return;
          }

          const wallLength = getWallLength(targetBed.wallId, safeRoomDimensions);
          const currentPosition = getBedPositionCentimeters(
            targetBed,
            wallLength,
          );
          const allowedRanges = getAllowedBedCenterRanges(
            beds,
            targetBed,
            safeRoomDimensions,
          );
          const nextCenter = getClosestAllowedCenter(
            beds,
            targetBed,
            allowedRanges,
            getBedOffsetFromPositionCentimeters(
              targetBed,
              currentPosition + direction,
              wallLength,
            ) / 100,
            safeRoomDimensions,
          );

          if (nextCenter === undefined) {
            return;
          }

          setOffsetInputErrors((currentErrors) =>
            removeRecordEntry(currentErrors, bedId),
          );
          clearOffsetInputValue(bedId);
          setBeds((currentBeds) =>
            currentBeds.map((bed) =>
              bed.id === bedId
                ? {
                    ...bed,
                    offsetCm: roundOffsetCentimeters(nextCenter * 100),
                  }
                : bed,
            ),
          );
        };

  return {
    commitOffsetInput,
    getOffsetError,
    getOffsetInputValue,
    stepOffsetInput,
    updateOffsetInput,
  };
}

