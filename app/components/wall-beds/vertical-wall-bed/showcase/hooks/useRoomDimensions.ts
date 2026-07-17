import type { Dispatch, SetStateAction } from "react";
import { useMemo, useState } from "react";
import type { WallBedRoomDimensions } from "../../../WallBedScene";
import { ROOM_DIMENSION_MAX_METERS } from "../domain/constants";
import {
  createRoomDimensionMaximumMessage,
  createRoomDimensionMinimumMessage,
  evaluateArithmeticExpression,
  formatRoomDimensionInputValue,
  normalizeRoomDimensionMeters,
  parseRoomDimensionInput,
} from "../domain/inputs";
import { findValidBedLayout, getRoomDimensionMinimums } from "../domain/room-layout";
import type {
  RoomDimensionId,
  RoomDimensionInputValues,
  RoomDimensionValidation,
  RoomDimensionWarningMessages,
  WallBedConfig,
  WallId,
} from "../domain/types";

type RoomDimensionsOptions = {
  beds: WallBedConfig[];
  initialRoomDimensions: WallBedRoomDimensions;
  setBeds: Dispatch<SetStateAction<WallBedConfig[]>>;
  setOffsetInputErrors: Dispatch<SetStateAction<Record<number, string>>>;
  setOffsetInputValues: Dispatch<SetStateAction<Record<number, string>>>;
};

export function useRoomDimensions({
  beds,
  initialRoomDimensions,
  setBeds,
  setOffsetInputErrors,
  setOffsetInputValues,
}: RoomDimensionsOptions) {
  const [roomDimensionInputs, setRoomDimensionInputs] =
        useState<RoomDimensionInputValues>({
          width: formatRoomDimensionInputValue(
            initialRoomDimensions.width,
          ),
          depth: formatRoomDimensionInputValue(
            initialRoomDimensions.depth,
          ),
          height: formatRoomDimensionInputValue(
            initialRoomDimensions.height,
          ),
        });

  const [roomDimensionWarnings, setRoomDimensionWarnings] =
        useState<RoomDimensionWarningMessages>({
          width: "",
          depth: "",
          height: "",
        });

  const [roomDimensions, setRoomDimensions] =
        useState<WallBedRoomDimensions>(initialRoomDimensions);

  const roomDimensionMinimums = useMemo(
        () => getRoomDimensionMinimums(beds, roomDimensions),
        [beds, roomDimensions],
      );

  const safeRoomDimensions = roomDimensions;

  const roomDimensionValidation = {
        width: {
          ...parseRoomDimensionInput(
            roomDimensionInputs.width,
            roomDimensionMinimums.width,
          ),
          ...(roomDimensionWarnings.width
            ? {
                isValid: false,
                isEmpty: false,
                message: roomDimensionWarnings.width,
              }
            : {}),
        },
        height: {
          ...parseRoomDimensionInput(
            roomDimensionInputs.height,
            roomDimensionMinimums.height,
          ),
          ...(roomDimensionWarnings.height
            ? {
                isValid: false,
                isEmpty: false,
                message: roomDimensionWarnings.height,
              }
            : {}),
        },
        depth: {
          ...parseRoomDimensionInput(
            roomDimensionInputs.depth,
            roomDimensionMinimums.depth,
          ),
          ...(roomDimensionWarnings.depth
            ? {
                isValid: false,
                isEmpty: false,
                message: roomDimensionWarnings.depth,
              }
            : {}),
        },
      } satisfies Record<RoomDimensionId, RoomDimensionValidation>;

  const applyRoomDimensionValue = (
        dimension: RoomDimensionId,
        value: number,
      ) => {
        const normalizedValue = normalizeRoomDimensionMeters(value);
        const nextRoomDimensions = {
          ...safeRoomDimensions,
          [dimension]: normalizedValue,
        };
        const wallOrder: WallId[] =
          dimension === "depth"
            ? ["wall-b", "wall-c", "wall-a"]
            : ["wall-a", "wall-b", "wall-c"];
        const nextBeds = findValidBedLayout(
          beds,
          nextRoomDimensions,
          dimension === "width" || dimension === "depth" ? wallOrder : undefined,
        );

        if (nextBeds === null) {
          return false;
        }

        setRoomDimensions((currentDimensions) => ({
          ...currentDimensions,
          [dimension]: normalizedValue,
        }));

        if (dimension === "width" || dimension === "depth") {
          setBeds(nextBeds);
          setOffsetInputErrors({});
          setOffsetInputValues({});
        }

        return true;
      };

  const updateRoomDimensionInput = (
        dimension: RoomDimensionId,
        value: string,
      ) => {
        setRoomDimensionWarnings((currentWarnings) => ({
          ...currentWarnings,
          [dimension]: "",
        }));
        setRoomDimensionInputs((currentInputs) => ({
          ...currentInputs,
          [dimension]: value,
        }));
      };

  const commitRoomDimensionInput = (dimension: RoomDimensionId) => {
        const minimumValue = roomDimensionMinimums[dimension];
        const inputValue = roomDimensionInputs[dimension];
        const normalizedValue = inputValue.trim();
        const rawCentimeters = normalizedValue
          ? evaluateArithmeticExpression(normalizedValue)
          : null;
        const rawValue =
          rawCentimeters === null || !Number.isFinite(rawCentimeters)
            ? null
            : rawCentimeters / 100;

        if (rawValue !== null && rawValue > ROOM_DIMENSION_MAX_METERS) {
          if (!applyRoomDimensionValue(dimension, ROOM_DIMENSION_MAX_METERS)) {
            return;
          }

          setRoomDimensionInputs((currentInputs) => ({
            ...currentInputs,
            [dimension]: formatRoomDimensionInputValue(ROOM_DIMENSION_MAX_METERS),
          }));
          setRoomDimensionWarnings((currentWarnings) => ({
            ...currentWarnings,
            [dimension]: createRoomDimensionMaximumMessage(
              ROOM_DIMENSION_MAX_METERS,
            ),
          }));

          return;
        }

        if (
          !normalizedValue ||
          (rawValue !== null && rawValue > 0 && rawValue < minimumValue)
        ) {
          if (!applyRoomDimensionValue(dimension, minimumValue)) {
            return;
          }

          setRoomDimensionInputs((currentInputs) => ({
            ...currentInputs,
            [dimension]: formatRoomDimensionInputValue(minimumValue),
          }));
          setRoomDimensionWarnings((currentWarnings) => ({
            ...currentWarnings,
            [dimension]: createRoomDimensionMinimumMessage(minimumValue),
          }));

          return;
        }

        const parsedValue = parseRoomDimensionInput(
          inputValue,
          minimumValue,
        );

        if (!parsedValue.isValid) {
          return;
        }

        if (!applyRoomDimensionValue(dimension, parsedValue.value)) {
          return;
        }

        setRoomDimensionWarnings((currentWarnings) => ({
          ...currentWarnings,
          [dimension]: "",
        }));
        setRoomDimensionInputs((currentInputs) => ({
          ...currentInputs,
          [dimension]: formatRoomDimensionInputValue(
            normalizeRoomDimensionMeters(parsedValue.value),
          ),
        }));
      };

  return {
    commitRoomDimensionInput,
    roomDimensionInputs,
    roomDimensionValidation,
    roomDimensions,
    safeRoomDimensions,
    updateRoomDimensionInput,
  };
}


