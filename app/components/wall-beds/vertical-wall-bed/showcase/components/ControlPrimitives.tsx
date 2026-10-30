import { OFFSET_INPUT_MAX_FONT_SIZE_PX, PILL_LABEL_MAX_FONT_SIZE_PX } from "../domain/constants";
import { type CSSProperties, type ReactNode, useCallback, useLayoutEffect, useRef, useState } from "react";

export type ArrowIconProps = {
  direction: "left" | "right";
};

export function ArrowIcon({ direction }: ArrowIconProps) {
  return (
    <svg
      className="h-4 w-4"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {direction === "left" ? (
        <>
          <path d="M15 18l-6-6 6-6" />
          <path d="M9 12h11" />
        </>
      ) : (
        <>
          <path d="M9 18l6-6-6-6" />
          <path d="M4 12h11" />
        </>
      )}
    </svg>
  );
}

export type ChevronIconProps = {
  className?: string;
  direction?: "down" | "right" | "up";
  isOpen?: boolean;
};

export function ChevronIcon({
  className = "",
  direction = "down",
  isOpen = false,
}: ChevronIconProps) {
  const effectiveDirection = isOpen ? "up" : direction;
  const rotationClass =
    effectiveDirection === "right"
      ? "rotate-[270deg]"
      : effectiveDirection === "up"
        ? "rotate-180"
        : "rotate-0";

  return (
    <svg
      className={`h-4 w-4 transition-transform duration-200 ease-out ${rotationClass} ${className}`}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M6 9l6 6 6-6" />
    </svg>
  );
}

export function CloseIcon() {
  return (
    <svg
      className="h-4 w-4"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M18 6 6 18" />
      <path d="m6 6 12 12" />
    </svg>
  );
}

export type AdaptivePillLabelProps = {
  align?: "center" | "left";
  maxFontSize?: number;
  text: string;
};

export function AdaptivePillLabel({ align = "center", maxFontSize, text }: AdaptivePillLabelProps) {
  const containerRef = useRef<HTMLSpanElement>(null);
  const textRef = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const container = containerRef.current;
    const textElement = textRef.current;
    if (!container || !textElement) return;
    let frame: number | null = null;
    let cancelled = false;
    const fit = () => {
      const maximum = maxFontSize ?? (parseFloat(getComputedStyle(container).fontSize) || PILL_LABEL_MAX_FONT_SIZE_PX);
      textElement.style.fontSize = maximum + "px";
      // Measure the rendered font, including its weight and letter spacing.
      const naturalWidth = textElement.getBoundingClientRect().width;
      // Preserve the natural width in buttons that size themselves to their
      // labels. Fitting the text must not make those buttons shrink repeatedly.
      container.style.width = Math.ceil(naturalWidth + 1) + "px";
      const availableWidth = container.getBoundingClientRect().width;
      if (availableWidth <= 0) return;
      const size = Math.min(maximum, maximum * Math.max(0, availableWidth - 1) / Math.max(1, naturalWidth));
      textElement.style.fontSize = Math.max(1, Math.floor(size * 100) / 100) + "px";
    };
    const scheduleFit = () => {
      if (frame !== null) cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => { frame = null; fit(); });
    };
    const observer = new ResizeObserver(scheduleFit);
    observer.observe(container);
    fit();
    document.fonts.ready.then(() => { if (!cancelled) scheduleFit(); });
    document.fonts.addEventListener("loadingdone", scheduleFit);
    window.addEventListener("resize", scheduleFit);
    window.visualViewport?.addEventListener("resize", scheduleFit);
    return () => {
      cancelled = true;
      if (frame !== null) cancelAnimationFrame(frame);
      observer.disconnect();
      document.fonts.removeEventListener("loadingdone", scheduleFit);
      window.removeEventListener("resize", scheduleFit);
      window.visualViewport?.removeEventListener("resize", scheduleFit);
    };
  }, [maxFontSize, text]);

  return (
    <span ref={containerRef} data-pill-label className={`mx-auto block min-w-0 max-w-full flex-auto overflow-hidden ${align === "left" ? "text-left" : "text-center"}`}>
      <span ref={textRef} data-pill-text className="inline-block whitespace-nowrap align-middle leading-[1.2]" style={{ fontSize: maxFontSize }}>
        {text}
      </span>
    </span>
  );
}

export type AdaptiveOffsetInputProps = {
  ariaDescribedBy?: string;
  ariaLabel: string;
  id: string;
  isInvalid: boolean;
  onBlur: () => void;
  onChange: (value: string) => void;
  value: string;
};

export function AdaptiveOffsetInput({
  ariaDescribedBy,
  ariaLabel,
  id,
  isInvalid,
  onBlur,
  onChange,
  value,
}: AdaptiveOffsetInputProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [fontSize, setFontSize] = useState(OFFSET_INPUT_MAX_FONT_SIZE_PX);

  const updateFontSize = useCallback(() => {
    const input = inputRef.current;

    if (!input) {
      return;
    }

    const availableWidth = input.clientWidth;

    if (availableWidth <= 0) {
      return;
    }

    const measuredText = value.trim() || "0";
    const computedStyle = window.getComputedStyle(input);
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d");
    let textWidthAtMaxFontSize = input.scrollWidth;

    if (context) {
      context.font = `${computedStyle.fontStyle} ${computedStyle.fontWeight} ${OFFSET_INPUT_MAX_FONT_SIZE_PX}px ${computedStyle.fontFamily}`;
      textWidthAtMaxFontSize = context.measureText(measuredText).width + 1;
    }

    const nextFontSize =
      textWidthAtMaxFontSize <= availableWidth
        ? OFFSET_INPUT_MAX_FONT_SIZE_PX
        : Math.max(
            1,
            Math.min(
              OFFSET_INPUT_MAX_FONT_SIZE_PX,
              (availableWidth / textWidthAtMaxFontSize) *
                OFFSET_INPUT_MAX_FONT_SIZE_PX,
            ),
          );

    setFontSize((currentFontSize) =>
      Math.abs(currentFontSize - nextFontSize) < 0.2
        ? currentFontSize
        : nextFontSize,
    );
  }, [value]);

  useLayoutEffect(() => {
    const input = inputRef.current;
    let animationFrameId: number | null = null;

    const scheduleFontSizeUpdate = () => {
      if (animationFrameId !== null) {
        cancelAnimationFrame(animationFrameId);
      }

      animationFrameId = requestAnimationFrame(() => {
        animationFrameId = null;
        updateFontSize();
      });
    };
    const resizeObserver =
      typeof ResizeObserver === "undefined"
        ? null
        : new ResizeObserver(scheduleFontSizeUpdate);

    scheduleFontSizeUpdate();

    if (input) {
      resizeObserver?.observe(input);
    }

    window.addEventListener("resize", scheduleFontSizeUpdate);
    window.visualViewport?.addEventListener("resize", scheduleFontSizeUpdate);

    return () => {
      if (animationFrameId !== null) {
        cancelAnimationFrame(animationFrameId);
      }

      resizeObserver?.disconnect();
      window.removeEventListener("resize", scheduleFontSizeUpdate);
      window.visualViewport?.removeEventListener(
        "resize",
        scheduleFontSizeUpdate,
      );
    };
  }, [updateFontSize]);

  return (
    <input
      ref={inputRef}
      id={id}
      className="min-w-0 flex-1 bg-transparent text-center font-sans font-semibold leading-none text-[#30483b] outline-none"
      inputMode="text"
      type="text"
      value={value}
      aria-describedby={ariaDescribedBy}
      aria-invalid={isInvalid}
      aria-label={ariaLabel}
      style={{ fontSize: `${fontSize}px` }}
      onBlur={onBlur}
      onChange={(event) => onChange(event.currentTarget.value)}
      onKeyDown={(event) => {
        if (event.key === "Enter") {
          event.preventDefault();
          onBlur();
        }
      }}
    />
  );
}

export function createThumbnailPreviewStyle(thumbnailUrl?: string) {
  return thumbnailUrl
    ? ({
        backgroundImage: `url("${thumbnailUrl}")`,
        backgroundPosition: "center",
        backgroundSize: "cover",
      } satisfies CSSProperties)
    : undefined;
}

export type PaletteSegmentedToggleProps<TValue extends string | number> = {
  ariaLabel: string;
  compact?: boolean;
  hasError?: boolean;
  onChange: (value: TValue) => void;
  options: ReadonlyArray<{
    disabled?: boolean;
    disabledDescription?: string;
    icon?: ReactNode;
    id: TValue;
    label: string;
  }>;
  value: TValue | null;
};

export function PaletteSegmentedToggle<TValue extends string | number>({
  ariaLabel,
  compact = false,
  hasError = false,
  onChange,
  options,
  value,
}: PaletteSegmentedToggleProps<TValue>) {
  const selectedIndex = options.findIndex((option) => option.id === value);
  const optionWidth = 100 / options.length;
  const sliderStyle = {
    left: `calc(${selectedIndex * optionWidth}% + 0.25rem)`,
    width: `calc(${optionWidth}% - 0.5rem)`,
  } satisfies CSSProperties;
  const gridStyle = {
    gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))`,
  } satisfies CSSProperties;

  return (
    <div
      className={`relative grid w-full overflow-hidden rounded-full border bg-[#fdfcf8] font-sans text-[0.72rem] font-semibold text-[#30483b] sm:text-[0.84rem] ${
        hasError ? "border-[#b86a5d]" : "border-[#d3ddd0]"
      } ${
        compact ? "h-11" : "h-12"
      }`}
      style={gridStyle}
      role="group"
      aria-label={ariaLabel}
      aria-invalid={hasError || undefined}
    >
      {selectedIndex >= 0 ? (
        <span
          className="absolute inset-y-1 rounded-full bg-[#dfe8dc] transition-[left] duration-300 ease-out"
          style={sliderStyle}
          aria-hidden="true"
        />
      ) : null}
      {options.map((option) => {
        const isSelected = option.id === value;

        return (
          <button
            key={option.id}
            className={`relative z-10 flex h-full min-w-0 items-center justify-center rounded-full px-1 text-center leading-[1.05] transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8ca084] focus-visible:ring-offset-2 focus-visible:ring-offset-background sm:px-2 ${
              option.disabled
                ? "cursor-not-allowed text-[#9aa394] opacity-65"
                : "hover:text-[#22352b]"
            }`}
            type="button"
            aria-disabled={option.disabled || undefined}
            aria-label={
              option.disabled && option.disabledDescription
                ? `${option.label}, ${option.disabledDescription}`
                : undefined
            }
            aria-pressed={isSelected}
            disabled={option.disabled}
            title={option.disabled ? option.disabledDescription : undefined}
            onClick={() => onChange(option.id)}
          >
            <span className="flex w-full min-w-0 items-center justify-center gap-1.5">
              <AdaptivePillLabel text={option.label} />
              {option.icon ? (
                <span className="shrink-0" aria-hidden="true">
                  {option.icon}
                </span>
              ) : null}
            </span>
          </button>
        );
      })}
    </div>
  );
}

export function SwapIcon() {
  return (
    <svg
      className="h-3.5 w-3.5"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="m17 3 4 4-4 4" />
      <path d="M3 7h18" />
      <path d="m7 21-4-4 4-4" />
      <path d="M21 17H3" />
    </svg>
  );
}
