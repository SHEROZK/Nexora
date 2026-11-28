"use client";

import { useRef } from "react";
import { useTiltIn } from "./useTiltIn";

/** Wraps server-rendered content so its [data-tilt-in] and [data-rise] elements get their 3D entrances. */
export function TiltScope({ children, className }: { children: React.ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useTiltIn(ref);
  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
