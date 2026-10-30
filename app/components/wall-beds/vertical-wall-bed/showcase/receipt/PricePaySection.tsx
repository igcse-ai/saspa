import { AdaptivePillLabel, CloseIcon } from "../components/ControlPrimitives";
import { createOrderReviewSummary, formatKwdPrice } from "../domain/pricing";
import { type ConfigurationMode, type WallBedConfig } from "../domain/types";
import { BlueprintIcon, BuildReceiptOverlay, ReceiptIcon } from "./BuildReceiptOverlay";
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
  const [isBlueprintOpen, setIsBlueprintOpen] = useState(false);
  const reviewCloseRef = useRef<HTMLButtonElement>(null);
  const orderReview = useMemo(() => createOrderReviewSummary(beds), [beds]);

  useEffect(() => {
    if (!isReviewOpen) {
      return;
    }

    reviewCloseRef.current?.focus();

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
        data-showcase-actions
        className="w-full shrink-0 px-3 pt-4 sm:px-5"
        aria-label="Design actions"
      >
        <div ref={reviewRootRef} className="relative mx-auto flex w-full max-w-[32rem] items-center justify-between gap-2 border-t border-[#d8e2d4] pt-[var(--payment-controls-gap,1rem)] desktop-landscape:max-w-[36rem]">
          <div className="grid h-12 min-w-0 max-w-[14rem] flex-1 grid-cols-2 rounded-full bg-[#fdfcf8] p-0.5 font-sans text-xs font-semibold text-[#30483b] sm:max-w-none sm:p-1 sm:text-sm">
            <button
              ref={reviewButtonRef}
              className="flex min-w-0 items-center justify-center gap-1 rounded-l-full px-1 hover:bg-[#eef3eb] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8ca084] [&_svg]:h-4 [&_svg]:w-4 sm:gap-2 sm:[&_svg]:h-5 sm:[&_svg]:w-5"
              type="button"
              aria-controls="wall-bed-order-review"
              aria-expanded={isReviewOpen}
              aria-haspopup="dialog"
              onClick={() => setIsReviewOpen((value) => !value)}
            >
              <span className="inline-flex min-w-0 max-w-full items-center gap-1 [&_svg]:shrink-0 sm:gap-2">
                <ReceiptIcon />
                <AdaptivePillLabel text="Receipt" />
              </span>
            </button>
            <button
              className="flex min-w-0 items-center justify-center gap-1 rounded-r-full border-l border-[#d8e2d4] px-1 hover:bg-[#eef3eb] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8ca084] [&_svg]:h-4 [&_svg]:w-4 sm:gap-2 sm:[&_svg]:h-5 sm:[&_svg]:w-5"
              type="button"
              aria-haspopup="dialog"
              onClick={() => {
                setIsReviewOpen(false);
                setIsBlueprintOpen(true);
              }}
            >
              <span className="inline-flex min-w-0 max-w-full items-center gap-1 [&_svg]:shrink-0 sm:gap-2">
                <BlueprintIcon />
                <AdaptivePillLabel text="Blueprint" />
              </span>
            </button>
          </div>
          <button
            className="h-12 shrink-0 rounded-full bg-[#30483b] px-4 font-sans text-sm font-bold text-[#fdfcf8] transition-colors hover:bg-[#22352b] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8ca084] focus-visible:ring-offset-2 focus-visible:ring-offset-[#fdfcf8] sm:px-5"
            type="button"
            onClick={() => setIsReviewOpen(false)}
          >
            <AdaptivePillLabel text="Continue" />
          </button>

          {isReviewOpen ? (
            <div
              id="wall-bed-order-review"
              className="absolute bottom-[calc(100%+0.65rem)] right-0 z-[1200] flex max-h-[calc(100dvh_-_7rem)] w-full flex-col rounded-[1.15rem] border border-[#ccd9c8] bg-[#fdfcf8] p-3 shadow-[0_18px_42px_rgba(48,72,59,0.18)]"
              role="dialog"
              aria-label="Order receipt"
            >
              <div className="mb-2 flex shrink-0 items-center justify-between gap-3 px-1">
                <h2 className="font-sans text-sm font-bold text-[#22352b]">Order receipt</h2>
                <button ref={reviewCloseRef} className="flex h-9 w-9 items-center justify-center rounded-full text-[#405a49] hover:bg-[#eef3eb] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8ca084]" type="button" aria-label="Close receipt" onClick={() => { setIsReviewOpen(false); reviewButtonRef.current?.focus(); }}>
                  <CloseIcon />
                </button>
              </div>
              <div className="max-h-[min(18rem,45dvh)] min-h-0 overflow-y-auto pr-1 [scrollbar-color:#b0b0b0_transparent] [scrollbar-width:thin]">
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

              <div className="mt-2 flex shrink-0 items-center justify-between gap-4 border-t border-[#d8e2d4] px-1 pt-3 font-sans text-sm font-bold text-[#22352b]">
                <span>Total</span>
                <span>{formatKwdPrice(orderReview.totalKwd)}</span>
              </div>
            </div>
          ) : null}
        </div>
      </section>

      {isBlueprintOpen ? (
        <BuildReceiptOverlay
          beds={beds}
          configurationMode={configurationMode}
          roomDimensions={roomDimensions}
          onClose={() => setIsBlueprintOpen(false)}
        />
      ) : null}
    </>
  );
}
