import { AdaptivePillLabel } from "../components/ControlPrimitives";
import { MOBILE_PRICE_VALUE_MAX_FONT_SIZE_PX } from "../domain/constants";
import { createOrderReviewSummary, formatKwdPrice } from "../domain/pricing";
import { type ConfigurationMode, type WallBedConfig } from "../domain/types";
import { BuildReceiptOverlay, ReceiptIcon } from "./BuildReceiptOverlay";
import { type WallBedRoomDimensions } from "@/app/components/wall-beds/WallBedScene";
import { useEffect, useMemo, useRef, useState } from "react";

export type PricePaySectionProps = {
  beds: WallBedConfig[];
  configurationMode: ConfigurationMode;
  roomDimensions: WallBedRoomDimensions;
};

export function PricePaySection({
  beds,
  configurationMode,
  roomDimensions,
}: PricePaySectionProps) {
  const reviewRootRef = useRef<HTMLDivElement>(null);
  const reviewButtonRef = useRef<HTMLButtonElement>(null);
  const [isReviewOpen, setIsReviewOpen] = useState(false);
  const [isReceiptOpen, setIsReceiptOpen] = useState(false);
  const orderReview = useMemo(() => createOrderReviewSummary(beds), [beds]);

  useEffect(() => {
    if (!isReviewOpen) {
      return;
    }

    const closeIfOutside = (event: PointerEvent | FocusEvent) => {
      const target = event.target;

      if (
        target instanceof Node &&
        !reviewRootRef.current?.contains(target)
      ) {
        setIsReviewOpen(false);
      }
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsReviewOpen(false);
        reviewButtonRef.current?.focus();
      }
    };

    document.addEventListener("pointerdown", closeIfOutside);
    document.addEventListener("focusin", closeIfOutside);
    document.addEventListener("keydown", closeOnEscape);

    return () => {
      document.removeEventListener("pointerdown", closeIfOutside);
      document.removeEventListener("focusin", closeIfOutside);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [isReviewOpen]);

  return (
    <>
      <section
        className="w-full shrink-0 px-2 pt-3 sm:px-3 desktop-landscape:px-8"
        aria-label="Price and payment"
      >
        <div className="mx-auto flex w-full max-w-[32rem] flex-nowrap items-center justify-between gap-2 border-t border-[#d8e2d4] pt-4 sm:gap-4 desktop-landscape:max-w-[36rem]">
          <div className="flex min-w-0 flex-1 items-center desktop-landscape:flex-none desktop-landscape:shrink-0">
            <span className="flex w-full min-w-0 font-sans font-bold leading-none text-[#22352b] desktop-landscape:hidden">
              <AdaptivePillLabel
                align="left"
                maxFontSize={MOBILE_PRICE_VALUE_MAX_FONT_SIZE_PX}
                minFontSize={14}
                text={formatKwdPrice(orderReview.totalKwd)}
              />
            </span>
            <span className="hidden truncate font-sans text-2xl font-bold leading-none text-[#22352b] desktop-landscape:block">
              {formatKwdPrice(orderReview.totalKwd)}
            </span>
          </div>
          <div
            ref={reviewRootRef}
            className="relative ml-auto flex min-w-0 shrink-0 items-center justify-end gap-1 sm:gap-3"
          >
            <button
              className="flex h-10 cursor-pointer items-center whitespace-nowrap font-sans text-xs font-bold text-[#30483b] transition-colors hover:text-[#22352b] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8ca084] focus-visible:ring-offset-2 focus-visible:ring-offset-[#fdfcf8] sm:px-1 sm:text-sm"
              type="button"
              onClick={() => {
                setIsReviewOpen(false);
                setIsReceiptOpen(true);
              }}
            >
              <span className="desktop-landscape:hidden">Blueprint</span>
              <span className="hidden desktop-landscape:inline">
                Show blueprint
              </span>
            </button>

            <button
              ref={reviewButtonRef}
              className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full text-[#30483b] transition-colors hover:bg-[#eef3eb] hover:text-[#22352b] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8ca084] focus-visible:ring-offset-2 focus-visible:ring-offset-[#fdfcf8] sm:h-10 sm:w-10"
              type="button"
              aria-label="Review order"
              aria-controls={isReviewOpen ? "wall-bed-order-review" : undefined}
              aria-expanded={isReviewOpen}
              aria-haspopup="dialog"
              title="Review order"
              onClick={() => setIsReviewOpen((currentIsOpen) => !currentIsOpen)}
            >
              <ReceiptIcon />
            </button>

            {isReviewOpen ? (
              <div
                id="wall-bed-order-review"
                className="absolute bottom-[calc(100%+0.65rem)] right-0 z-[1200] w-[min(20rem,calc(100vw-2rem))] rounded-[1.15rem] border border-[#ccd9c8] bg-[#fdfcf8] p-3 shadow-[0_18px_42px_rgba(48,72,59,0.18)]"
                role="dialog"
                aria-label="Order review"
              >
                <div className="max-h-[min(18rem,55svh)] overflow-y-auto pr-1 [scrollbar-color:#b0b0b0_transparent] [scrollbar-width:thin]">
                  {orderReview.bedItems.length > 0 ? (
                    orderReview.bedItems.map((item) => (
                      <div
                        key={item.id}
                        className="border-t border-[#d8e2d4] px-1 py-2 first:border-t-0 first:pt-0"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <span className="min-w-0">
                            <span className="block truncate font-sans text-sm font-bold leading-tight text-[#22352b]">
                              {item.name}
                            </span>
                            <span className="mt-0.5 block truncate font-sans text-[0.72rem] font-semibold leading-tight text-[#6b7a6b]">
                              {item.description}
                            </span>
                          </span>
                          <span className="shrink-0 font-sans text-sm font-bold text-[#30483b]">
                            {formatKwdPrice(item.basePriceKwd)}
                          </span>
                        </div>

                        {item.childItems.length > 0 ? (
                          <div className="mt-2 space-y-1 border-l border-[#d8e2d4] pl-3">
                            {item.childItems.map((childItem) => (
                              <div
                                key={childItem.id}
                                className="font-sans text-xs font-semibold text-[#596d60]"
                              >
                                <span className="block truncate">
                                  {childItem.label}
                                </span>
                              </div>
                            ))}
                          </div>
                        ) : null}
                      </div>
                    ))
                  ) : (
                    <p className="px-1 py-3 font-sans text-sm font-semibold text-[#6b7a6b]">
                      No furniture selected
                    </p>
                  )}
                </div>

                <div className="mt-2 flex items-center justify-between gap-4 border-t border-[#d8e2d4] px-1 pt-3 font-sans text-sm font-bold text-[#22352b]">
                  <span>Total</span>
                  <span>{formatKwdPrice(orderReview.totalKwd)}</span>
                </div>
              </div>
            ) : null}

            <button
              className="h-10 shrink-0 cursor-pointer rounded-full bg-[#30483b] px-4 font-sans text-sm font-bold text-[#fdfcf8] transition-colors hover:bg-[#22352b] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8ca084] focus-visible:ring-offset-2 focus-visible:ring-offset-[#fdfcf8] sm:h-12 sm:px-8 sm:text-base"
              type="button"
              onClick={() => setIsReviewOpen(false)}
            >
              Continue
            </button>
          </div>
        </div>
      </section>

      {isReceiptOpen ? (
        <BuildReceiptOverlay
          beds={beds}
          configurationMode={configurationMode}
          roomDimensions={roomDimensions}
          onClose={() => setIsReceiptOpen(false)}
        />
      ) : null}
    </>
  );
}
