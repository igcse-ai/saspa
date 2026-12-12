import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import { MathUtils } from "three";

// A demand-driven canvas can sleep for minutes between interactions. Ignore
// that elapsed time on wake and request frames only until the hinge settles.
export function useOpenProgress(
  isOpen: boolean,
  speed: number,
  apply: (progress: number) => void,
) {
  const invalidate = useThree((state) => state.invalidate);
  const progress = useRef(isOpen ? 1 : 0);
  const previousTarget = useRef(isOpen);

  useEffect(() => invalidate(), [invalidate, isOpen]);

  useFrame((_, delta) => {
    const target = isOpen ? 1 : 0;
    const dt = previousTarget.current === isOpen ? delta : Math.min(delta, 1 / 60);
    previousTarget.current = isOpen;
    const value = MathUtils.damp(progress.current, target, speed, dt);
    progress.current = Math.abs(value - target) < 0.01 ? target : value;
    if (progress.current !== target) invalidate();

    const t = progress.current;
    apply(t < 0.5 ? 4 * t ** 3 : 1 - 4 * (1 - t) ** 3);
  });
}
