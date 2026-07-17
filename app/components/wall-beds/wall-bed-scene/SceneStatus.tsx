import { Component, useEffect, type ReactNode } from "react";

export function SceneReadyMarker({ onReady }: { onReady: () => void }) {
  useEffect(() => {
    const frame = window.requestAnimationFrame(onReady);

    return () => window.cancelAnimationFrame(frame);
  }, [onReady]);

  return null;
}

export function SceneLoadingOverlay() {
  return (
    <div
      className="absolute inset-0 z-10 flex items-center justify-center bg-[#fbfaf7]"
      role="status"
      aria-live="polite"
      aria-label="Loading scene"
    >
      <div className="h-10 w-10 animate-spin rounded-full border-2 border-neutral-200 border-t-neutral-950" />
      <span className="sr-only">Loading scene</span>
    </div>
  );
}

type SceneErrorBoundaryState = {
  hasError: boolean;
};

export class SceneErrorBoundary extends Component<
  { children: ReactNode },
  SceneErrorBoundaryState
> {
  state: SceneErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): SceneErrorBoundaryState {
    return { hasError: true };
  }

  private retry = () => {
    this.setState({ hasError: false });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div
          className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-4 bg-[#fbfaf7] px-6 text-center"
          role="alert"
        >
          <p className="font-sans text-sm font-semibold text-[#30483b]">
            The 3D viewer couldn&apos;t load.
          </p>
          <button
            className="rounded-full bg-[#30483b] px-5 py-2 font-sans text-sm font-bold text-[#fdfcf8] transition-colors hover:bg-[#22352b] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8ca084] focus-visible:ring-offset-2 focus-visible:ring-offset-[#fbfaf7]"
            type="button"
            onClick={this.retry}
          >
            Try again
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
