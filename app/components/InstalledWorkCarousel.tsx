"use client";

import { useState } from "react";

const projects = [
  {
    room: "Master bedroom",
    label: "installed Queen Vertical wall bed with two Shelves",
    products: ["Queen Vertical Wall Bed", "2 Shelves"],
  },
  {
    room: "Kids' bedroom",
    label: "installed Twin Horizontal wall bed with Upper cabinet",
    products: ["Twin Horizontal Wall Bed", "Upper cabinet"],
  },
  {
    room: "Staff bedroom",
    label: "staff room with an installed Horizontal Simple wall bed and Shelf",
    products: ["Horizontal Simple Wall Bed", "1 Shelf"],
  },
  {
    room: "Guest bedroom",
    label:
      "hybrid installation with a Queen Vertical wall bed and Twin Horizontal wall bed",
    products: [
      "Queen Vertical Wall Bed",
      "Twin Horizontal Wall Bed",
      "Upper cabinet",
    ],
  },
  {
    room: "Staff bedroom",
    label: "installed Single Horizontal wall bed with one Wardrobe",
    products: ["Single Horizontal Wall Bed", "1 Wardrobe"],
  },
  {
    room: "Spare bedroom",
    label: "installed Twin Vertical wall bed with two Wardrobes",
    products: ["Twin Vertical Wall Bed", "2 Wardrobes"],
  },
  {
    room: "Master bedroom",
    label:
      "installed Queen Horizontal wall bed with Upper cabinet and one Wardrobe",
    products: [
      "Queen Horizontal Wall Bed",
      "Upper cabinet",
      "1 Wardrobe",
    ],
  },
  {
    room: "Spare bedroom",
    label: "installed Vertical Simple wall bed with three Shelves",
    products: ["Vertical Simple Wall Bed", "3 Shelves"],
  },
  {
    room: "Kids' bedroom",
    label: "two installed Twin Horizontal wall beds with one shared Wardrobe",
    products: ["2 Twin Horizontal Wall Beds", "1 Wardrobe"],
  },
  {
    room: "Guest bedroom",
    label: "installed Single Vertical wall bed with one Wardrobe and one Shelf",
    products: ["Single Vertical Wall Bed", "1 Wardrobe", "1 Shelf"],
  },
];

function slideNumber(index: number) {
  return String(index + 1).padStart(2, "0");
}

export default function InstalledWorkCarousel() {
  const [activeIndex, setActiveIndex] = useState(0);
  const project = projects[activeIndex];

  function showProject(index: number) {
    setActiveIndex(Math.min(Math.max(index, 0), projects.length - 1));
  }

  return (
    <div className="mx-auto grid max-w-[1440px] gap-10 md:grid-cols-12 md:items-stretch lg:gap-16">
      <div
        id="installed-work-panel"
        role="tabpanel"
        aria-label={project.label}
        className="landing-image-placeholder aspect-[4/3] w-full md:col-span-7 lg:col-span-7"
      />

      <div className="flex flex-col md:col-span-5 lg:col-span-5">
        <p className="text-xs font-semibold tracking-[0.2em] text-[#415a4e] uppercase sm:text-sm">
          Our work
        </p>
        <h2
          id="gallery-heading"
          className="mt-5 max-w-[560px] text-4xl leading-[1.06] font-medium text-balance sm:text-5xl lg:text-6xl"
        >
          Our recent installations.
        </h2>

        <div
          aria-live="polite"
          aria-atomic="true"
          className="mt-8 grid grid-cols-[3rem_1fr] gap-3 border-t border-[#163328]/30 pt-5 sm:grid-cols-[3.5rem_1fr]"
        >
          <span className="text-xs tracking-[0.16em] text-[#415a4e]">
            {slideNumber(activeIndex)}
          </span>
          <div>
            <h3 className="text-lg font-medium sm:text-xl">
              {project.room}
            </h3>
            <ul className="mt-4 list-disc space-y-2 pl-5 text-base leading-7 text-[#415a4e] sm:text-lg sm:leading-8">
              {project.products.map((product) => (
                <li key={product}>{product}</li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between md:mt-auto md:pt-10">
          <button
            type="button"
            className="order-2 inline-flex min-h-12 w-fit items-center rounded-full bg-[#163328] px-6 py-3 text-sm font-semibold text-[#f7f1e8] transition-colors hover:bg-[#2a4a3e] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#163328] focus-visible:ring-offset-4 focus-visible:ring-offset-[#b6c3ad] sm:order-1"
          >
            View our gallery
          </button>

          <div className="order-1 flex w-full items-center justify-between gap-3 sm:order-2 sm:w-auto sm:justify-start">
            <span className="mr-1 text-xs tracking-[0.16em] text-[#415a4e]">
              {slideNumber(activeIndex)} / {slideNumber(projects.length - 1)}
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                aria-label="Previous installation"
                aria-controls="installed-work-panel"
                disabled={activeIndex === 0}
                onClick={() => showProject(activeIndex - 1)}
                className="inline-flex h-12 w-12 items-center justify-center rounded-full border border-[#163328]/70 bg-[#f7f1e8]/20 text-xl transition-colors hover:border-[#163328] hover:bg-[#163328] hover:text-[#f7f1e8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#163328] focus-visible:ring-offset-3 focus-visible:ring-offset-[#b6c3ad] disabled:pointer-events-none disabled:opacity-50"
              >
                <span aria-hidden="true">&larr;</span>
              </button>
              <button
                type="button"
                aria-label="Next installation"
                aria-controls="installed-work-panel"
                disabled={activeIndex === projects.length - 1}
                onClick={() => showProject(activeIndex + 1)}
                className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-[#163328] text-xl text-[#f7f1e8] transition-colors hover:bg-[#2a4a3e] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#163328] focus-visible:ring-offset-3 focus-visible:ring-offset-[#b6c3ad] disabled:pointer-events-none disabled:opacity-35"
              >
                <span aria-hidden="true">&rarr;</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
