import type { ShowcaseController } from "../hooks/useShowcaseController";
import { ShowcaseSidebar } from "./ShowcaseSidebar";
import { ShowcaseViewer } from "./ShowcaseViewer";

type ShowcaseLayoutProps = {
  controller: ShowcaseController;
};

export function ShowcaseLayout({ controller }: ShowcaseLayoutProps) {
  return (
    <div className="flex h-svh max-h-svh w-full flex-col gap-0 overflow-hidden p-4 sm:p-6 desktop-landscape:flex-row desktop-landscape:items-center desktop-landscape:gap-10 desktop-landscape:p-8 wide-desktop-landscape:p-10">
      <ShowcaseViewer controller={controller} />
      <ShowcaseSidebar controller={controller} />
    </div>
  );
}
