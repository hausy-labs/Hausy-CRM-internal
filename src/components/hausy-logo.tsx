import React from "react";
import { cn } from "@/lib/utils";

interface HausyMarkProps {
  className?: string;
  variant?: "on-dark" | "on-light";
}

/**
 * Geometric Hausy H-in-frame mark with signal triangle.
 * Matches Brand Kit Page 04: equal 8-unit frame, H with angled top-left stem,
 * and signal triangle (Neon Lime on dark, Cobalt on light).
 */
export function HausyMark({
  className,
  variant = "on-dark",
}: HausyMarkProps) {
  const frameAndHColor = variant === "on-dark" ? "#FFFFFF" : "#1749C8";
  const triangleColor = variant === "on-dark" ? "#C6FF00" : "#1749C8";

  return (
    <svg
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn("shrink-0", className)}
      aria-label="Hausy System Technologies"
    >
      {/* Outer Frame */}
      <rect
        x="4"
        y="4"
        width="92"
        height="92"
        stroke={frameAndHColor}
        strokeWidth="8"
      />
      {/* Left vertical stem of H with angled top */}
      <path
        d="M22 28L38 18V82H22V28Z"
        fill={frameAndHColor}
      />
      {/* Crossbar of H */}
      <rect x="38" y="45" width="40" height="14" fill={frameAndHColor} />
      {/* Right lower stem of H */}
      <rect x="62" y="45" width="16" height="37" fill={frameAndHColor} />
      {/* Signal Triangle */}
      <path d="M60 20H80L70 37L60 20Z" fill={triangleColor} />
    </svg>
  );
}
