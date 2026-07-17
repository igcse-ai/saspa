import { type ConfigurationMode, type WallBedConfig } from "../domain/types";
import { BUILD_RECEIPT_BEVEL_STYLE, BUILD_RECEIPT_EXPORT_SCALE, type BuildReceiptSvg, createBuildReceiptSvg } from "./receipt-model";
import { type WallBedRoomDimensions } from "@/app/components/wall-beds/WallBedScene";
import { type CSSProperties, useEffect, useMemo } from "react";
import { createPortal } from "react-dom";

export type BuildReceiptOverlayProps = {
  beds: WallBedConfig[];
  configurationMode: ConfigurationMode;
  onClose: () => void;
  roomDimensions: WallBedRoomDimensions;
};

export function ReceiptIcon() {
  return (
    <svg
      className="h-5 w-5"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M6 3h12v18l-2-1.2L14 21l-2-1.2L10 21l-2-1.2L6 21V3Z" />
      <path d="M9 7h6" />
      <path d="M9 11h6" />
      <path d="M9 15h4" />
    </svg>
  );
}

export function DownloadIcon() {
  return (
    <svg
      className="h-4 w-4"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12 3v12" />
      <path d="m7 10 5 5 5-5" />
      <path d="M5 21h14" />
    </svg>
  );
}

export function downloadBuildReceiptImage(receipt: BuildReceiptSvg, filename: string) {
  const image = new Image();
  const svgBlob = new Blob([receipt.markup], {
    type: "image/svg+xml;charset=utf-8",
  });
  const objectUrl = URL.createObjectURL(svgBlob);

  image.onload = () => {
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d");

    canvas.width = Math.ceil(receipt.width * BUILD_RECEIPT_EXPORT_SCALE);
    canvas.height = Math.ceil(receipt.height * BUILD_RECEIPT_EXPORT_SCALE);

    if (!context) {
      URL.revokeObjectURL(objectUrl);

      return;
    }

    context.fillStyle = "#fdfcf8";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    URL.revokeObjectURL(objectUrl);
    canvas.toBlob((blob) => {
      if (!blob) {
        return;
      }

      const downloadUrl = URL.createObjectURL(blob);
      const link = document.createElement("a");

      link.href = downloadUrl;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(downloadUrl);
    }, "image/png");
  };
  image.src = objectUrl;
}

export function BuildReceiptOverlay({
  beds,
  configurationMode,
  onClose,
  roomDimensions,
}: BuildReceiptOverlayProps) {
  const receipts = useMemo(
    () =>
      configurationMode === "cabinets"
        ? [
            {
              alt: "Wardrobe room blueprint with room dimensions and furniture table",
              filename: "wardrobe-blueprint.png",
              label: "wardrobe",
              receipt: createBuildReceiptSvg(
                beds,
                roomDimensions,
                "closed",
                configurationMode,
              ),
            },
          ]
        : [
            {
              alt: "Open wall bed room blueprint with room dimensions and bed cabinet table",
              filename: "wall-bed-blueprint-open.png",
              label: "open",
              receipt: createBuildReceiptSvg(
                beds,
                roomDimensions,
                "open",
                configurationMode,
              ),
            },
            {
              alt: "Closed wall bed room blueprint with room dimensions and bed cabinet table",
              filename: "wall-bed-blueprint-closed.png",
              label: "closed",
              receipt: createBuildReceiptSvg(
                beds,
                roomDimensions,
                "closed",
                configurationMode,
              ),
            },
          ],
    [beds, configurationMode, roomDimensions],
  );
  const panelStyle = {
    ...BUILD_RECEIPT_BEVEL_STYLE,
    aspectRatio: `${receipts[0].receipt.width} / ${receipts[0].receipt.height}`,
  } satisfies CSSProperties;

  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };

    document.addEventListener("keydown", closeOnEscape);

    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [onClose]);

  if (typeof document === "undefined") {
    return null;
  }

  return createPortal(
    <div
      className="fixed inset-0 z-[2500] overflow-y-auto bg-black/75 px-4 py-6"
      role="dialog"
      aria-modal="true"
      aria-label="Room blueprint receipt"
      onClick={onClose}
    >
      <div
        className="relative z-10 flex min-h-[calc(100svh-3rem)] w-full flex-col items-center justify-center gap-4 py-12"
      >
        <div
          className={`grid w-full grid-cols-1 items-start gap-x-4 gap-y-20 ${
            receipts.length === 1
              ? "max-w-[34rem]"
              : "max-w-[34rem] wide-desktop-landscape:max-w-[70rem] wide-desktop-landscape:grid-cols-2 wide-desktop-landscape:gap-y-4"
          }`}
        >
          {receipts.map((receiptItem) => (
            <div
              key={`receipt-${receiptItem.label}`}
              className="relative min-w-0"
              onClick={(event) => event.stopPropagation()}
            >
              <button
                className="absolute bottom-[calc(100%+0.5rem)] left-1/2 z-10 flex h-10 -translate-x-1/2 items-center gap-2 whitespace-nowrap rounded-full border border-white/25 bg-[#fdfcf8] px-4 font-sans text-sm font-bold capitalize text-[#22352b] shadow-[0_12px_34px_rgba(0,0,0,0.24)] transition-colors hover:bg-[#eef3eb] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8ca084] focus-visible:ring-offset-2 focus-visible:ring-offset-black/60"
                type="button"
                onClick={() =>
                  downloadBuildReceiptImage(
                    receiptItem.receipt,
                    receiptItem.filename,
                  )
                }
              >
                <DownloadIcon />
                <span>Export {receiptItem.label}</span>
              </button>

              <div
                className="w-full overflow-hidden bg-[#fdfcf8] p-2 shadow-[0_28px_90px_rgba(0,0,0,0.38),inset_0_1px_0_rgba(255,255,255,0.9)] ring-1 ring-white/35"
                style={panelStyle}
              >
                <img
                  className="block h-full w-full select-none object-fill"
                  src={receiptItem.receipt.dataUrl}
                  alt={receiptItem.alt}
                  draggable={false}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>,
    document.body,
  );
}
