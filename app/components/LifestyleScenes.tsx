"use client";

import { useState } from "react";

const scenes = [
  {
    title: "Home gym",
    imageLabel: "home gym with the wall bed folded away",
  },
  {
    title: "Gathering",
    imageLabel:
      "small gathering space with low seating and the wall bed folded away",
  },
  {
    title: "Movie night",
    imageLabel:
      "dark room with friends on bean bags watching television and the wall bed folded away",
  },
  {
    title: "Walk-in wardrobe",
    imageLabel:
      "open wardrobes filled with clothes and a woman choosing an outfit",
  },
  {
    title: "Staff room",
    imageLabel: "compact staff room with the wall bed folded away",
  },
];

export default function LifestyleScenes() {
  const [activeScene, setActiveScene] = useState(0);
  const scene = scenes[activeScene];

  return (
    <section
      aria-labelledby="lifestyle-scenes-heading"
      className="px-5 pt-8 pb-24 sm:px-8 sm:pt-12 sm:pb-32 lg:px-14 lg:pt-12 lg:pb-36"
    >
      <div className="mx-auto grid max-w-[1440px] gap-10 md:grid-cols-12 md:items-stretch lg:gap-16">
        <div
          id="lifestyle-scene-panel"
          role="tabpanel"
          aria-label={scene.imageLabel}
          className="landing-image-placeholder aspect-[4/3] w-full md:col-span-7 lg:col-span-8"
        />

        <div className="flex flex-col md:col-span-5 lg:col-span-4">
          <p className="text-xs font-semibold tracking-[0.2em] text-[#7a563b] uppercase sm:text-sm">
            One room, many ways
          </p>
          <h2
            id="lifestyle-scenes-heading"
            className="mt-6 max-w-[560px] text-4xl leading-[1.06] font-medium text-balance sm:text-5xl lg:text-6xl"
          >
            See what your room can become.
          </h2>

          <div
            role="tablist"
            aria-label="Room possibilities"
            className="relative mt-10 border-t border-[#7a563b]/35 md:mt-auto"
          >
            {scenes.map((item, index) => {
              const isActive = activeScene === index;

              return (
                <button
                  key={item.title}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  aria-controls="lifestyle-scene-panel"
                  onClick={() => setActiveScene(index)}
                  className={`grid w-full grid-cols-[3rem_1fr_auto] items-center gap-3 border-b border-[#7a563b]/35 py-4 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#163328] sm:grid-cols-[3.5rem_1fr_auto] ${
                    isActive
                      ? "text-[#163328]"
                      : "text-[#6f7667] hover:text-[#163328]"
                  }`}
                >
                  <span className="text-xs tracking-[0.16em] text-[#8fa27f]">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <span className="text-sm font-medium sm:text-base">
                    {item.title}
                  </span>
                  <span aria-hidden="true" className="h-2 w-2" />
                </button>
              );
            })}

            <span
              aria-hidden="true"
              className="pointer-events-none absolute right-0 h-2 w-2 -translate-y-1/2 rounded-full bg-[#163328] transition-[top] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
              style={{
                top: `${((activeScene + 0.5) / scenes.length) * 100}%`,
              }}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
