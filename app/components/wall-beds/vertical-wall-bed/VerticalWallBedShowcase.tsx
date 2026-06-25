"use client";

import { useState } from "react";
import {
  WallBedScene,
  WALL_BED_SCENE_LAYOUT,
} from "../WallBedScene";
import {
  DEFAULT_VERTICAL_WALL_BED_SIZE,
  VERTICAL_WALL_BED_DIMENSIONS_BY_SIZE,
  VERTICAL_WALL_BED_SIZE_OPTIONS,
  type VerticalWallBedSize,
} from "./constants";
import { useVerticalWallBedControls } from "./use-vertical-wall-bed";
import { VerticalWallBed } from "./VerticalWallBed";

const CABINET_BACK_WALL_GAP = 0.051;
const TOGGLE_BUTTON_CLASS =
  "relative z-10 rounded-full px-4 text-center transition-colors duration-200 hover:text-[#22352b] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8ca084] focus-visible:ring-offset-2 focus-visible:ring-offset-background sm:px-6";
const OPEN_CLOSE_BUTTON_CLASS =
  "relative z-10 rounded-full px-[clamp(0.5rem,1.5cqw,1rem)] text-center transition-colors duration-200 hover:text-[#22352b] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8ca084] focus-visible:ring-offset-2 focus-visible:ring-offset-background";

type BedOrientation = "vertical" | "horizontal";

type OpenCloseToggleProps = {
  isOpen: boolean;
  open: () => void;
  close: () => void;
};

function OpenCloseToggle({ isOpen, open, close }: OpenCloseToggleProps) {
  return (
    <div
      className="relative grid h-[clamp(2.15rem,6.5cqw,3.25rem)] w-full grid-cols-2 overflow-hidden rounded-full border border-[#d3ddd0] bg-[#fdfcf8] font-sans text-[clamp(0.68rem,1.8cqw,0.95rem)] font-semibold text-[#30483b] shadow-[0_14px_32px_rgba(48,72,59,0.13)]"
      role="group"
      aria-label="Bed position"
    >
      <span
        className={`absolute inset-y-[8%] left-[2%] w-[48%] rounded-full bg-[#dfe8dc] transition-transform duration-300 ease-out ${
          isOpen ? "translate-x-0" : "translate-x-full"
        }`}
        aria-hidden="true"
      />
      <button
        className={OPEN_CLOSE_BUTTON_CLASS}
        type="button"
        aria-pressed={isOpen}
        onClick={open}
      >
        Open bed
      </button>
      <button
        className={OPEN_CLOSE_BUTTON_CLASS}
        type="button"
        aria-pressed={!isOpen}
        onClick={close}
      >
        Close bed
      </button>
    </div>
  );
}

type OrientationToggleProps = {
  selectedOrientation: BedOrientation;
  onSelectOrientation: (orientation: BedOrientation) => void;
};

function OrientationToggle({
  selectedOrientation,
  onSelectOrientation,
}: OrientationToggleProps) {
  const isVertical = selectedOrientation === "vertical";

  return (
    <div
      className="relative grid h-14 w-full max-w-[26rem] grid-cols-2 overflow-hidden rounded-full border border-[#d3ddd0] bg-[#fdfcf8] p-1 font-sans text-sm font-semibold text-[#30483b] shadow-[0_16px_36px_rgba(48,72,59,0.14)]"
      role="group"
      aria-label="Bed orientation"
    >
      <span
        className={`absolute inset-y-1 left-1 w-[calc(50%-0.25rem)] rounded-full bg-[#dfe8dc] transition-transform duration-300 ease-out ${
          isVertical ? "translate-x-0" : "translate-x-full"
        }`}
        aria-hidden="true"
      />
      <button
        className={TOGGLE_BUTTON_CLASS}
        type="button"
        aria-pressed={isVertical}
        onClick={() => onSelectOrientation("vertical")}
      >
        Vertical
      </button>
      <button
        className={TOGGLE_BUTTON_CLASS}
        type="button"
        aria-pressed={!isVertical}
        onClick={() => onSelectOrientation("horizontal")}
      >
        Horizontal
      </button>
    </div>
  );
}

type BedSizeToggleProps = {
  selectedSize: VerticalWallBedSize;
  onSelectSize: (size: VerticalWallBedSize) => void;
};

const SIZE_TOGGLE_THUMB_TRANSLATE = {
  single: "translate-x-0",
  twin: "translate-x-full",
  queen: "translate-x-[200%]",
} satisfies Record<VerticalWallBedSize, string>;

function BedSizeToggle({
  selectedSize,
  onSelectSize,
}: BedSizeToggleProps) {
  return (
    <div
      className="relative grid h-14 w-full max-w-[26rem] grid-cols-3 overflow-hidden rounded-full border border-[#d3ddd0] bg-[#fdfcf8] p-1 font-sans text-sm font-semibold text-[#30483b] shadow-[0_16px_36px_rgba(48,72,59,0.14)]"
      role="group"
      aria-label="Bed size"
    >
      <span
        className={`absolute inset-y-1 left-1 w-[calc(33.333333%-0.25rem)] rounded-full bg-[#dfe8dc] transition-transform duration-300 ease-out ${
          SIZE_TOGGLE_THUMB_TRANSLATE[selectedSize]
        }`}
        aria-hidden="true"
      />

      {VERTICAL_WALL_BED_SIZE_OPTIONS.map((option) => (
        <button
          key={option.id}
          className={TOGGLE_BUTTON_CLASS}
          type="button"
          aria-pressed={selectedSize === option.id}
          onClick={() => onSelectSize(option.id)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

export function VerticalWallBedShowcase() {
  const { isOpen, open, close } = useVerticalWallBedControls();
  const [selectedOrientation, setSelectedOrientation] =
    useState<BedOrientation>("vertical");
  const [selectedSize, setSelectedSize] = useState<VerticalWallBedSize>(
    DEFAULT_VERTICAL_WALL_BED_SIZE,
  );
  const dimensions = VERTICAL_WALL_BED_DIMENSIONS_BY_SIZE[selectedSize];
  const { cabinet } = dimensions;
  const wallBedZ =
    WALL_BED_SCENE_LAYOUT.wallSurfaceZ +
    cabinet.depth / 2 +
    CABINET_BACK_WALL_GAP;

  return (
    <div className="flex min-h-svh w-full flex-col gap-6 p-4 sm:gap-8 sm:p-6 lg:flex-row lg:items-center lg:gap-10 lg:p-8 xl:p-10">
      <section
        className="relative mx-auto aspect-[4/3] w-full max-w-[calc(133.333svh-2.667rem)] overflow-hidden rounded-[28px] border border-white/80 bg-[#fbfaf7] shadow-[0_24px_70px_rgba(31,28,24,0.14),inset_0_1px_0_rgba(255,255,255,0.9),inset_0_-1px_0_rgba(99,87,69,0.08)] ring-1 ring-black/5 sm:max-w-[calc(133.333svh-4rem)] lg:mx-0 lg:w-[min(64vw,calc(133.333svh-5.333rem))] lg:max-w-none xl:w-[min(66vw,calc(133.333svh-6.667rem))]"
        aria-label="Interactive wall bed viewer"
      >
        <WallBedScene
          className="h-full min-h-0 bg-[#fbfaf7]"
          controlsClassName="inset-x-0 top-[2.5%] z-20 flex justify-center px-[4%]"
          controls={
            <div className="pointer-events-auto w-[clamp(9.75rem,27cqw,13.75rem)]">
              <OpenCloseToggle isOpen={isOpen} open={open} close={close} />
            </div>
          }
        >
          <group position={[0, 0, wallBedZ]}>
            <VerticalWallBed isOpen={isOpen} dimensions={dimensions} />
          </group>
        </WallBedScene>
      </section>

      <aside className="-mt-4.5 w-full min-w-0 sm:-mt-5.5 lg:mt-0 lg:flex lg:flex-1 lg:self-stretch lg:items-start lg:justify-center lg:pt-4">
        <div className="mx-auto flex max-h-[min(30rem,50svh)] w-full max-w-[34rem] flex-col items-center gap-5 overflow-y-auto overscroll-contain px-10 pb-16 pt-8 lg:mx-0 lg:max-h-[calc(100svh-8rem)]">
          <OrientationToggle
            selectedOrientation={selectedOrientation}
            onSelectOrientation={setSelectedOrientation}
          />
          <BedSizeToggle
            selectedSize={selectedSize}
            onSelectSize={setSelectedSize}
          />
        </div>
      </aside>
    </div>
  );
}
