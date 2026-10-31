import { ROOM_DIMENSION_FIELDS, ROOM_DIMENSION_LABEL_CLASS, ROOM_DIMENSION_UNIT_FONT_RATIO, ROOM_DIMENSION_VALUE_MAX_FONT_SIZE_PX, ROOM_DIMENSION_VALUE_MIN_FONT_SIZE_PX, ROOM_DIMENSION_VALUE_UNIT_GAP_PX } from "../domain/constants";
import { type RoomDimensionId, type RoomDimensionInputValues, type RoomDimensionValidation } from "../domain/types";
import { useCallback, useLayoutEffect, useRef, useState } from "react";

export type RoomDimensionControlsProps = {
  inputValues: RoomDimensionInputValues;
  onInputCommit: (dimension: RoomDimensionId) => void;
  onInputChange: (dimension: RoomDimensionId, value: string) => void;
  validation: Record<RoomDimensionId, RoomDimensionValidation>;
};

export type AdaptiveRoomDimensionInputProps = {
  ariaDescribedBy: string;
  ariaLabel: string;
  isInvalid: boolean;
  onBlur: () => void;
  onChange: (value: string) => void;
  value: string;
};

export type RoomDimensionInputSizing = {
  gap: number;
  inputWidth: number;
  unitFontSize: number;
  valueFontSize: number;
};

export function AdaptiveRoomDimensionInput({
  ariaDescribedBy,
  ariaLabel,
  isInvalid,
  onBlur,
  onChange,
  value,
}: AdaptiveRoomDimensionInputProps) {
  const containerRef = useRef<HTMLSpanElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const unitRef = useRef<HTMLSpanElement>(null);
  const [sizing, setSizing] = useState<RoomDimensionInputSizing>({
    gap: ROOM_DIMENSION_VALUE_UNIT_GAP_PX,
    inputWidth: 32,
    unitFontSize:
      ROOM_DIMENSION_VALUE_MAX_FONT_SIZE_PX *
      ROOM_DIMENSION_UNIT_FONT_RATIO,
    valueFontSize: ROOM_DIMENSION_VALUE_MAX_FONT_SIZE_PX,
  });

  const updateSizing = useCallback(() => {
    const container = containerRef.current;
    const input = inputRef.current;
    const unit = unitRef.current;

    if (!container || !input || !unit) {
      return;
    }

    const availableWidth = Math.max(0, container.clientWidth - 2);

    if (availableWidth <= 0) {
      return;
    }

    const measuredValue = value.trim() || "0";
    const valueStyle = window.getComputedStyle(input);
    const unitStyle = window.getComputedStyle(unit);
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d");
    const maximumUnitFontSize =
      ROOM_DIMENSION_VALUE_MAX_FONT_SIZE_PX *
      ROOM_DIMENSION_UNIT_FONT_RATIO;
    let valueWidthAtMaximum =
      measuredValue.length * ROOM_DIMENSION_VALUE_MAX_FONT_SIZE_PX * 0.62;
    let unitWidthAtMaximum = maximumUnitFontSize * 1.25;

    if (context) {
      context.font = `${valueStyle.fontStyle} ${valueStyle.fontWeight} ${ROOM_DIMENSION_VALUE_MAX_FONT_SIZE_PX}px ${valueStyle.fontFamily}`;
      valueWidthAtMaximum = context.measureText(measuredValue).width + 2;
      context.font = `${unitStyle.fontStyle} ${unitStyle.fontWeight} ${maximumUnitFontSize}px ${unitStyle.fontFamily}`;
      unitWidthAtMaximum = context.measureText("cm").width + 1;
    }

    const requiredWidthAtMaximum =
      valueWidthAtMaximum +
      ROOM_DIMENSION_VALUE_UNIT_GAP_PX +
      unitWidthAtMaximum;
    const minimumScale =
      ROOM_DIMENSION_VALUE_MIN_FONT_SIZE_PX /
      ROOM_DIMENSION_VALUE_MAX_FONT_SIZE_PX;
    const scale = Math.max(
      minimumScale,
      Math.min(1, availableWidth / requiredWidthAtMaximum),
    );
    const valueFontSize =
      ROOM_DIMENSION_VALUE_MAX_FONT_SIZE_PX * scale;
    const unitFontSize = maximumUnitFontSize * scale;
    const gap = ROOM_DIMENSION_VALUE_UNIT_GAP_PX * scale;
    const scaledUnitWidth = unitWidthAtMaximum * scale;
    const maximumInputWidth = Math.max(
      8,
      availableWidth - scaledUnitWidth - gap,
    );
    const inputWidth = Math.max(
      8,
      Math.min(valueWidthAtMaximum * scale, maximumInputWidth),
    );
    const nextSizing = {
      gap,
      inputWidth,
      unitFontSize,
      valueFontSize,
    };

    setSizing((currentSizing) =>
      Object.keys(nextSizing).every(
        (key) =>
          Math.abs(
            currentSizing[key as keyof RoomDimensionInputSizing] -
              nextSizing[key as keyof RoomDimensionInputSizing],
          ) < 0.2,
      )
        ? currentSizing
        : nextSizing,
    );
  }, [value]);

  useLayoutEffect(() => {
    const container = containerRef.current;
    let animationFrameId: number | null = null;

    const scheduleSizingUpdate = () => {
      if (animationFrameId !== null) {
        cancelAnimationFrame(animationFrameId);
      }

      animationFrameId = requestAnimationFrame(() => {
        animationFrameId = null;
        updateSizing();
      });
    };
    const resizeObserver =
      typeof ResizeObserver === "undefined"
        ? null
        : new ResizeObserver(scheduleSizingUpdate);

    scheduleSizingUpdate();

    if (container) {
      resizeObserver?.observe(container);
    }

    window.addEventListener("resize", scheduleSizingUpdate);
    window.visualViewport?.addEventListener("resize", scheduleSizingUpdate);

    return () => {
      if (animationFrameId !== null) {
        cancelAnimationFrame(animationFrameId);
      }

      resizeObserver?.disconnect();
      window.removeEventListener("resize", scheduleSizingUpdate);
      window.visualViewport?.removeEventListener(
        "resize",
        scheduleSizingUpdate,
      );
    };
  }, [updateSizing]);

  return (
    <span
      ref={containerRef}
      className="flex w-full min-w-0 items-center justify-center overflow-hidden"
      style={{ columnGap: `${sizing.gap}px` }}
    >
      <input
        ref={inputRef}
        className="h-6 min-w-0 border-0 bg-transparent p-0 text-center font-sans font-semibold leading-none text-[#30483b] outline-none placeholder:text-[#98a491] sm:h-[1.65rem] desktop-landscape:h-7"
        inputMode="decimal"
        size={1}
        type="text"
        value={value}
        aria-describedby={ariaDescribedBy}
        aria-invalid={isInvalid}
        aria-label={ariaLabel}
        style={{
          fontSize: `${sizing.valueFontSize}px`,
          width: `${sizing.inputWidth}px`,
        }}
        onBlur={onBlur}
        onChange={(event) => onChange(event.currentTarget.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.preventDefault();
            onBlur();
          }
        }}
      />
      <span
        ref={unitRef}
        className="shrink-0 whitespace-nowrap font-sans font-semibold leading-none text-[#596d60]"
        style={{ fontSize: `${sizing.unitFontSize}px` }}
        aria-hidden="true"
      >
        cm
      </span>
    </span>
  );
}

export function RoomDimensionControls({
  inputValues,
  onInputCommit,
  onInputChange,
  validation,
}: RoomDimensionControlsProps) {
  const validationMessage = ROOM_DIMENSION_FIELDS.map(
    (field) => validation[field.id],
  ).find((fieldValidation) => !fieldValidation.isValid)?.message;

  return (
    <div
      className="min-w-0 flex-1"
      role="group"
      aria-label="Room measurements in centimeters"
    >
      <div className="grid w-full min-w-0 grid-cols-3 items-start gap-3 sm:gap-4">
        {ROOM_DIMENSION_FIELDS.map((field) => {
          const fieldValidation = validation[field.id];
          const isInvalid =
            !fieldValidation.isValid && !fieldValidation.isEmpty;
          const messageId = `room-${field.id}-message`;

          return (
            <label
              key={field.id}
              className={`grid min-w-0 grid-rows-[auto_auto] items-center justify-items-center ${
                isInvalid ? "[&_input]:!text-[#b86a5d]" : ""
              }`}
            >
              <span className={ROOM_DIMENSION_LABEL_CLASS}>
                {field.label}
              </span>
              <span
                data-setting-field
                className="row-start-2 inline-flex h-11 w-full min-w-0 cursor-text items-center justify-center rounded-full bg-[#fdfcf8] px-2"
                onClick={(event) => {
                  const input = event.currentTarget.querySelector("input");
                  if (!input || event.target === input) return;

                  // Prevent the wrapping label from forwarding another click and moving the caret.
                  event.preventDefault();
                  input.focus();
                  input.setSelectionRange(input.value.length, input.value.length);
                }}
              >
                <AdaptiveRoomDimensionInput
                  value={inputValues[field.id]}
                  ariaLabel={`${field.label} in centimeters`}
                  isInvalid={isInvalid}
                  ariaDescribedBy={messageId}
                  onBlur={() => onInputCommit(field.id)}
                  onChange={(value) =>
                    onInputChange(field.id, value)
                  }
                />
              </span>
              <span id={messageId} className="sr-only">
                {isInvalid ? fieldValidation.message : ""}
              </span>
            </label>
          );
        })}
      </div>

      {validationMessage ? (
        <p
          className="mt-1 font-sans text-[0.62rem] font-medium leading-tight text-[#9a463a]"
          aria-live="polite"
        >
          {validationMessage}
        </p>
      ) : null}
    </div>
  );
}

