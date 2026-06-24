"use client";

import {
  WallBedScene,
  WALL_BED_SCENE_LAYOUT,
} from "../WallBedScene";
import {
  VERTICAL_WALL_BED_DIMENSIONS,
} from "./constants";
import { useVerticalWallBedControls } from "./use-vertical-wall-bed";
import { VerticalWallBed } from "./VerticalWallBed";

const CABINET_BACK_WALL_GAP = 0.051;

export function VerticalWallBedShowcase() {
  const { isOpen, open, close } = useVerticalWallBedControls();
  const { cabinet } = VERTICAL_WALL_BED_DIMENSIONS;
  const wallBedZ =
    WALL_BED_SCENE_LAYOUT.wallSurfaceZ +
    cabinet.depth / 2 +
    CABINET_BACK_WALL_GAP;

  return (
    <div className="flex min-h-screen w-full flex-col gap-8 p-4 sm:p-6 lg:flex-row lg:items-center lg:gap-10 lg:p-8 xl:p-10">
      <section
        className="relative mx-auto aspect-[4/3] w-full max-w-[calc(133.333vh-2.667rem)] overflow-hidden rounded-[28px] border border-white/80 bg-[#fbfaf7] shadow-[0_24px_70px_rgba(31,28,24,0.14),inset_0_1px_0_rgba(255,255,255,0.9),inset_0_-1px_0_rgba(99,87,69,0.08)] ring-1 ring-black/5 sm:max-w-[calc(133.333vh-4rem)] lg:mx-0 lg:w-[min(64vw,calc(133.333vh-5.333rem))] lg:max-w-none xl:w-[min(66vw,calc(133.333vh-6.667rem))]"
        aria-label="Interactive wall bed viewer"
      >
        <WallBedScene className="h-full min-h-0 bg-[#fbfaf7]">
          <group position={[0, 0, wallBedZ]}>
            <VerticalWallBed isOpen={isOpen} />
          </group>
        </WallBedScene>
      </section>

      <aside className="flex flex-1 items-center justify-center lg:-translate-y-60">
        <div
          className="relative grid h-14 w-full max-w-[26rem] grid-cols-2 overflow-hidden rounded-full border border-[#d3ddd0] bg-[#fdfcf8] p-1 font-sans text-sm font-semibold text-[#30483b] shadow-[0_16px_36px_rgba(48,72,59,0.14)]"
          role="group"
          aria-label="Bed position"
        >
          <span
            className={`absolute inset-y-1 left-1 w-[calc(50%-0.25rem)] rounded-full bg-[#dfe8dc] shadow-[0_8px_22px_rgba(48,72,59,0.16)] transition-transform duration-300 ease-out ${
              isOpen ? "translate-x-0" : "translate-x-full"
            }`}
            aria-hidden="true"
          />
          <button
            className="relative z-10 rounded-full px-6 transition-colors duration-200 hover:text-[#22352b] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8ca084] focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            type="button"
            aria-pressed={isOpen}
            onClick={open}
          >
            Open bed
          </button>
          <button
            className="relative z-10 rounded-full px-6 transition-colors duration-200 hover:text-[#22352b] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8ca084] focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            type="button"
            aria-pressed={!isOpen}
            onClick={close}
          >
            Closed bed
          </button>
        </div>
      </aside>
    </div>
  );
}
