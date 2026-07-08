"use client";

import { useEffect, useRef, useState } from "react";
import type { MouseEvent } from "react";

const WALL_BEDS_TARGET_ID = "wall-beds";
const SCROLL_ANIMATION_DURATION_MS = 650;

type NavSection = "home" | "wall-beds";

function getWallBedsTop() {
  const target = document.getElementById(WALL_BEDS_TARGET_ID);

  return target ? target.getBoundingClientRect().top + window.scrollY : null;
}

function easeInOutCubic(progress: number) {
  return progress < 0.5
    ? 4 * progress * progress * progress
    : 1 - Math.pow(-2 * progress + 2, 3) / 2;
}

export function LandingNav() {
  const [activeSection, setActiveSection] = useState<NavSection>("home");
  const animationFrameRef = useRef<number | null>(null);
  const isProgrammaticScrollRef = useRef(false);

  function scrollToPosition(top: number) {
    if (animationFrameRef.current !== null) {
      cancelAnimationFrame(animationFrameRef.current);
    }

    isProgrammaticScrollRef.current = true;

    const startTop = window.scrollY;
    const distance = top - startTop;
    const startedAt = performance.now();

    function animateScroll(currentTime: number) {
      const elapsed = currentTime - startedAt;
      const progress = Math.min(elapsed / SCROLL_ANIMATION_DURATION_MS, 1);

      window.scrollTo(0, startTop + distance * easeInOutCubic(progress));

      if (progress < 1) {
        animationFrameRef.current = requestAnimationFrame(animateScroll);
        return;
      }

      window.scrollTo(0, top);
      animationFrameRef.current = null;
      isProgrammaticScrollRef.current = false;
    }

    animationFrameRef.current = requestAnimationFrame(animateScroll);
  }

  useEffect(() => {
    function updateActiveSection() {
      if (isProgrammaticScrollRef.current) {
        return;
      }

      const wallBedsTop = getWallBedsTop();

      if (wallBedsTop === null || window.scrollY < wallBedsTop - 2) {
        setActiveSection("home");
        return;
      }

      setActiveSection("wall-beds");
    }

    updateActiveSection();
    window.addEventListener("scroll", updateActiveSection, { passive: true });
    window.addEventListener("resize", updateActiveSection);

    return () => {
      window.removeEventListener("scroll", updateActiveSection);
      window.removeEventListener("resize", updateActiveSection);

      if (animationFrameRef.current !== null) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, []);

  function scrollToHome(event: MouseEvent<HTMLAnchorElement>) {
    event.preventDefault();
    setActiveSection("home");
    scrollToPosition(0);
  }

  function scrollToWallBeds(event: MouseEvent<HTMLAnchorElement>) {
    event.preventDefault();
    const wallBedsTop = getWallBedsTop();

    if (wallBedsTop === null) {
      return;
    }

    setActiveSection("wall-beds");
    scrollToPosition(wallBedsTop);
  }

  const activeIndex = activeSection === "wall-beds" ? 1 : 0;

  return (
    <nav
      aria-label="Landing sections"
      className="fixed left-1/2 top-5 z-50 hidden h-11 w-[min(18rem,calc(100vw-7rem))] -translate-x-1/2 grid-cols-3 overflow-hidden rounded-full bg-[#fdfcf8] font-sans text-[0.72rem] font-semibold text-[#30483b] sm:top-7 sm:grid sm:h-12 sm:w-[19.5rem] sm:text-[0.84rem] lg:top-8"
    >
      <span
        className="absolute inset-y-1 w-[31.4%] rounded-full bg-[#dfe8dc] transition-[left] duration-300 ease-out"
        style={{ left: `calc(${activeIndex * 33.333333}% + 1.4%)` }}
        aria-hidden="true"
      />
      <a
        href="#home"
        aria-current={activeSection === "home" ? "page" : undefined}
        onClick={scrollToHome}
        className="relative z-10 flex h-full min-w-0 items-center justify-center rounded-full px-1 text-center leading-[1.05] transition-colors duration-200 hover:text-[#22352b] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8ca084] focus-visible:ring-offset-2 focus-visible:ring-offset-background sm:px-2"
      >
        Home
      </a>
      <a
        href="#wall-beds"
        aria-current={activeSection === "wall-beds" ? "page" : undefined}
        onClick={scrollToWallBeds}
        className="relative z-10 flex h-full min-w-0 items-center justify-center rounded-full px-1 text-center text-[0.66rem] leading-[1.05] transition-colors duration-200 hover:text-[#22352b] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8ca084] focus-visible:ring-offset-2 focus-visible:ring-offset-background sm:px-2 sm:text-[0.78rem]"
      >
        Wall beds
      </a>
      <a
        href="#faq"
        className="relative z-10 flex h-full min-w-0 items-center justify-center rounded-full px-1 text-center leading-[1.05] transition-colors duration-200 hover:text-[#22352b] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8ca084] focus-visible:ring-offset-2 focus-visible:ring-offset-background sm:px-2"
      >
        FAQ
      </a>
    </nav>
  );
}
