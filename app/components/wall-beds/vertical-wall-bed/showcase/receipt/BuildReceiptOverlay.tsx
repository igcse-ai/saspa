import { type ConfigurationMode, type WallBedConfig } from "../domain/types";
import { BUILD_RECEIPT_EXPORT_SCALE, type BuildReceiptBedPosition, type BuildReceiptSvg, createBuildReceiptSvg } from "./receipt-model";
import { type WallBedRoomDimensions } from "@/app/components/wall-beds/WallBedScene";
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AdaptivePillLabel, CloseIcon } from "../components/ControlPrimitives";

export type BuildReceiptOverlayProps = {
  beds: WallBedConfig[];
  configurationMode: ConfigurationMode;
  onClose: () => void;
  roomDimensions: WallBedRoomDimensions;
};

export function BlueprintIcon() {
  return (
    <svg className="h-5 w-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 4h16v16H4zM4 10h9V4M13 10v10M13 15h7" />
      <path d="M7 7h3M16 7h1M7 14v3" />
    </svg>
  );
}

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
  image.onerror = () => URL.revokeObjectURL(objectUrl);
  image.src = objectUrl;
}

export function BuildReceiptOverlay({
  beds,
  configurationMode,
  onClose,
  roomDimensions,
}: BuildReceiptOverlayProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [bedPosition, setBedPosition] = useState<BuildReceiptBedPosition>("open");
  const isWardrobe = configurationMode === "cabinets";
  const position = isWardrobe ? "closed" : bedPosition;
  const receipt = useMemo(
    () => createBuildReceiptSvg(beds, roomDimensions, position, configurationMode),
    [beds, configurationMode, position, roomDimensions],
  );
  const filename = isWardrobe ? "wardrobe-blueprint.png" : `wall-bed-blueprint-${position}.png`;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  if (typeof document === "undefined") return null;

  return createPortal(
    <dialog
      ref={dialogRef}
      className="m-auto max-h-[calc(100dvh_-_2rem)] w-[calc(100%_-_1.5rem)] max-w-[48rem] overflow-hidden rounded-3xl border border-[#d8e2d4] bg-[#f6f3ed] p-0 text-[#22352b] shadow-2xl backdrop:bg-black/65 sm:max-h-[calc(100dvh_-_3rem)] desktop-landscape:max-w-[28rem]"
      aria-labelledby="room-blueprint-title"
      onCancel={(event) => { event.preventDefault(); onClose(); }}
      onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}
    >
      <div className="flex max-h-[calc(100dvh_-_2rem)] flex-col sm:max-h-[calc(100dvh_-_3rem)]">
        <header className="flex shrink-0 items-center justify-between gap-4 px-4 pt-3 sm:px-6 sm:pt-4">
          <h2 id="room-blueprint-title" className="font-sans text-base font-bold sm:text-lg">Room blueprint</h2>
          <button className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full hover:bg-[#e8ede3] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8ca084]" type="button" aria-label="Close blueprint" onClick={onClose}>
            <CloseIcon />
          </button>
        </header>
        <div className="flex min-w-0 shrink-0 items-center justify-between gap-2 px-3 pb-4 pt-2 sm:px-6">
          {!isWardrobe ? (
            <div className="relative grid h-11 min-w-0 max-w-[14rem] flex-1 grid-cols-2 overflow-hidden rounded-full border border-[#ccd9c8] bg-[#fdfcf8] p-1 font-sans text-xs font-semibold sm:text-sm" role="group" aria-label="Blueprint bed position">
              <span aria-hidden="true" className={`absolute inset-y-1 left-1 w-[calc(50%_-_0.25rem)] rounded-full bg-[#30483b] transition-transform duration-300 ease-out motion-reduce:transition-none ${bedPosition === "closed" ? "translate-x-full" : "translate-x-0"}`} />
              {(["open", "closed"] as const).map((value) => (
                <button key={value} type="button" aria-pressed={bedPosition === value} onClick={() => setBedPosition(value)} className={`relative z-10 min-w-0 whitespace-nowrap rounded-full px-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8ca084] sm:px-4 ${bedPosition === value ? "text-[#fdfcf8]" : "text-[#30483b] hover:text-[#22352b]"}`}>
                  <AdaptivePillLabel text={value === "open" ? "Opened" : "Closed"} />
                </button>
              ))}
            </div>
          ) : <span className="font-sans text-sm font-semibold text-[#596d60]">Wardrobe plan</span>}
          <button className="ml-auto flex h-11 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-[#30483b] px-3 font-sans text-xs font-semibold text-[#fdfcf8] hover:bg-[#22352b] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8ca084] focus-visible:ring-offset-2 sm:gap-2 sm:px-4 sm:text-sm" type="button" onClick={() => downloadBuildReceiptImage(receipt, filename)}>
            <DownloadIcon />
            <AdaptivePillLabel text="Download PNG" />
          </button>
        </div>
        <div className="min-h-0 overflow-auto overscroll-contain border-t border-[#d8e2d4] bg-[#e8e9e2] p-2 sm:p-4">
          {/* Generated SVG uses a data URL and retains its native proportions. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="mx-auto block h-auto w-full rounded-xl bg-[#fdfcf8] shadow-sm" src={receipt.dataUrl} width={receipt.width} height={receipt.height} alt={`${isWardrobe ? "Wardrobe" : position === "open" ? "Opened wall bed" : "Closed wall bed"} room blueprint with room measurements and furniture dimensions`} draggable={false} />
        </div>
      </div>
    </dialog>,
    document.body,
  );
}
