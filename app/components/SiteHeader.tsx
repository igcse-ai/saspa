"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type FocusEvent } from "react";
import logoImage from "../../public/logo/logo-new.png";

const shopGroups = [
  {
    title: "Wall beds",
  },
  {
    title: "Cabinetry",
  },
  {
    title: "Mattresses",
  },
];

function ChevronDown({ open = false }: { open?: boolean }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      fill="none"
      className={`h-4 w-4 shrink-0 transition-transform duration-200 motion-reduce:transition-none ${
        open ? "rotate-180" : ""
      }`}
    >
      <path
        d="m3.5 6 4.5 4 4.5-4"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function ArrowRight() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      fill="none"
      className="h-4 w-4 shrink-0"
    >
      <path
        d="M3 8h10m-3.5-3.5L13 8l-3.5 3.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function KuwaitFlag() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 16"
      className="h-2.5 w-[0.9375rem] shrink-0 overflow-hidden rounded-[1px] border border-[#163328]/15 sm:h-3 sm:w-[1.125rem]"
    >
      <rect width="24" height="5.34" fill="#007A3D" />
      <rect y="5.33" width="24" height="5.34" fill="#fff" />
      <rect y="10.66" width="24" height="5.34" fill="#CE1126" />
      <path d="M0 0 6 5.33v5.34L0 16Z" fill="#000" />
    </svg>
  );
}

function ShopPreview({
  imageSrc,
  title,
}: {
  imageSrc: string | null;
  title: string;
}) {
  return (
    <div
      role="img"
      aria-label={imageSrc ? title : `Image placeholder for ${title}`}
      className="relative aspect-[4/3] w-full overflow-hidden rounded-none border-0 bg-white shadow-none"
    >
      {imageSrc ? (
        <Image
          src={imageSrc}
          alt={title}
          fill
          sizes="(max-width: 639px) 30vw, 18rem"
          className="object-cover"
        />
      ) : null}
    </div>
  );
}

export default function SiteHeader({
  shopPreviewImageSrcs,
}: {
  shopPreviewImageSrcs: Array<string | null>;
}) {
  const [shopMenuOpen, setShopMenuOpen] = useState(false);
  const [headerCollapsed, setHeaderCollapsed] = useState(false);
  const shopMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!shopMenuOpen) return;

    function closeOnOutsidePress(event: PointerEvent) {
      if (!shopMenuRef.current?.contains(event.target as Node)) {
        setShopMenuOpen(false);
      }
    }

    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") setShopMenuOpen(false);
    }

    document.addEventListener("pointerdown", closeOnOutsidePress);
    window.addEventListener("keydown", closeOnEscape);

    return () => {
      document.removeEventListener("pointerdown", closeOnOutsidePress);
      window.removeEventListener("keydown", closeOnEscape);
    };
  }, [shopMenuOpen]);

  useEffect(() => {
    const collapseBoundary = document.getElementById("lifestyle-scenes");

    if (!collapseBoundary) return;
    const boundary = collapseBoundary;

    function updateHeaderVisibility() {
      const shouldCollapse = window.scrollY + 100 >= boundary.offsetTop;

      setHeaderCollapsed(shouldCollapse);
      if (shouldCollapse) setShopMenuOpen(false);
    }

    updateHeaderVisibility();
    window.addEventListener("scroll", updateHeaderVisibility, { passive: true });
    window.addEventListener("resize", updateHeaderVisibility);

    return () => {
      window.removeEventListener("scroll", updateHeaderVisibility);
      window.removeEventListener("resize", updateHeaderVisibility);
    };
  }, []);

  function handleShopBlur(event: FocusEvent<HTMLDivElement>) {
    if (!event.currentTarget.contains(event.relatedTarget)) {
      setShopMenuOpen(false);
    }
  }

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 h-[6.25rem] border-b border-[#163328]/15 bg-white text-[#163328] shadow-[0_1px_8px_rgba(22,51,40,0.06)] transition-transform duration-300 ease-out motion-reduce:transition-none ${
        headerCollapsed ? "-translate-y-full" : "translate-y-0"
      }`}
    >
      <div className="flex h-9 items-center justify-center bg-[#163328] px-5 text-center text-xs font-medium tracking-[0.01em] text-[#f7f1e8] sm:px-8">
        Free delivery &amp; installation on all orders
      </div>

      <div className="mx-auto flex h-16 w-full max-w-[1440px] items-center justify-center gap-2 px-5 min-[23rem]:justify-between sm:gap-4 sm:px-8 lg:px-10 wide-desktop-landscape:px-14">
        <a
          href="#home"
          aria-label="wallbeds.kw home"
          onClick={() => setShopMenuOpen(false)}
          className="hidden shrink-0 items-center gap-2 min-[23rem]:flex"
        >
          <Image
            src={logoImage}
            alt=""
            width={22}
            height={22}
            className="h-[1.375rem] w-[1.375rem] shrink-0"
            preload
          />
          <span className="hidden text-[0.95rem] font-semibold tracking-[-0.02em] sm:inline lg:text-base">
            wallbeds.kw
          </span>
        </a>

        <nav
          aria-label="Primary navigation"
          className="flex h-full min-w-0 items-center gap-1.5 text-[0.625rem] leading-tight font-medium sm:gap-3 sm:text-sm wide-desktop-landscape:gap-4"
        >
          <div
            ref={shopMenuRef}
            className="flex h-full items-center"
            onPointerEnter={(event) => {
              if (event.pointerType === "mouse") setShopMenuOpen(true);
            }}
            onPointerLeave={(event) => {
              if (event.pointerType === "mouse") setShopMenuOpen(false);
            }}
            onBlurCapture={handleShopBlur}
            onKeyDown={(event) => {
              if (event.key === "Escape") setShopMenuOpen(false);
            }}
          >
            <button
              type="button"
              aria-haspopup="true"
              aria-expanded={shopMenuOpen}
              aria-controls="shop-mega-menu"
              onClick={() => setShopMenuOpen((isOpen) => !isOpen)}
              className="flex h-full items-center gap-1 whitespace-nowrap border-b-2 border-transparent transition-colors hover:border-[#8fa27f] focus-visible:border-[#8fa27f] focus-visible:outline-none sm:gap-1.5"
            >
              Shop
              <ChevronDown open={shopMenuOpen} />
            </button>

            <div
              id="shop-mega-menu"
              className={`absolute inset-x-0 top-full px-2 pt-2 pb-3 transition-[opacity,transform,visibility] duration-200 motion-reduce:transition-none sm:px-4 sm:pt-3 sm:pb-4 ${
                shopMenuOpen
                  ? "visible translate-y-0 opacity-100"
                  : "pointer-events-none invisible -translate-y-1 opacity-0"
              }`}
            >
              <div className="mx-auto max-w-[1080px] overflow-hidden rounded-2xl border border-[#163328]/12 bg-white text-left shadow-[0_24px_60px_rgba(22,51,40,0.16)]">
                <div className="flex items-center justify-between border-b border-[#163328]/12 px-4 py-3 sm:px-7 sm:py-4 xl:px-9">
                  <p className="text-base font-semibold tracking-[-0.025em] sm:text-xl xl:text-2xl">
                    Shop
                  </p>
                  <button
                    type="button"
                    className="flex items-center gap-1.5 text-xs font-semibold underline decoration-[#8fa27f] decoration-2 underline-offset-4 sm:gap-2 sm:text-sm"
                  >
                    View all
                    <ArrowRight />
                  </button>
                </div>

                <div className="grid grid-cols-3 divide-x divide-[#163328]/12 px-1 py-3 sm:px-3 sm:py-5 xl:px-5 xl:py-6">
                  {shopGroups.map((group, index) => (
                    <article
                      key={group.title}
                      className="min-w-0 px-2 sm:px-4 xl:px-5"
                    >
                      <button type="button" className="w-full text-left">
                        <ShopPreview
                          title={group.title}
                          imageSrc={shopPreviewImageSrcs[index] ?? null}
                        />
                        <div className="mt-2 flex items-center justify-between gap-1 sm:mt-4 sm:gap-4">
                          <p className="min-w-0 text-[0.7rem] font-semibold tracking-[-0.02em] sm:text-xl xl:text-2xl">
                            {group.title}
                          </p>
                          <span className="hidden text-[#68736c] sm:block">
                            <ArrowRight />
                          </span>
                        </div>
                      </button>
                    </article>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <span
            aria-hidden="true"
            className="h-5 w-px shrink-0 bg-[#163328]/20"
          />

          <a
            href="#gallery"
            className="hidden h-full items-center whitespace-nowrap border-b-2 border-transparent transition-colors hover:border-[#8fa27f] focus-visible:border-[#8fa27f] focus-visible:outline-none wide-desktop-landscape:flex"
          >
            Our work
          </a>

          <span
            aria-hidden="true"
            className="hidden h-5 w-px shrink-0 bg-[#163328]/20 wide-desktop-landscape:block"
          />

          <button
            type="button"
            className="flex h-full items-center whitespace-nowrap border-b-2 border-transparent transition-colors hover:border-[#8fa27f] focus-visible:border-[#8fa27f] focus-visible:outline-none"
          >
            Book a measurement
          </button>

          <span
            aria-hidden="true"
            className="h-5 w-px shrink-0 bg-[#163328]/20"
          />

          <a
            href="tel:+96596923300"
            className="flex h-full items-center gap-1 whitespace-nowrap border-b-2 border-transparent transition-colors hover:border-[#8fa27f] focus-visible:border-[#8fa27f] focus-visible:outline-none sm:gap-1.5"
          >
            <KuwaitFlag />
            +965 9692 3300
          </a>
        </nav>
      </div>
    </header>
  );
}
