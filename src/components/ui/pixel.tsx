"use client";

import React from "react";
import { motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

type GlyphVariant = "reticle" | "beacon" | "diamond" | "stairs" | "north" | "cross";

interface PixelGlyphProps {
  variant?: GlyphVariant;
  color?: string;
  size?: number;
  className?: string;
}

/**
 * Subtle 9x9 crisp-edge technical pixel micro-icons (20% pixel character).
 */
export function PixelGlyph({
  variant = "reticle",
  color = "currentColor",
  size = 11,
  className,
}: PixelGlyphProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 9 9"
      fill="none"
      className={cn("pixel-crisp shrink-0", className)}
      aria-hidden="true"
    >
      {variant === "reticle" && (
        <>
          <rect x="0" y="0" width="2" height="1" fill={color} />
          <rect x="0" y="1" width="1" height="1" fill={color} />
          <rect x="7" y="0" width="2" height="1" fill={color} />
          <rect x="8" y="1" width="1" height="1" fill={color} />
          <rect x="0" y="8" width="2" height="1" fill={color} />
          <rect x="0" y="7" width="1" height="1" fill={color} />
          <rect x="7" y="8" width="2" height="1" fill={color} />
          <rect x="8" y="7" width="1" height="1" fill={color} />
          <rect x="4" y="4" width="1" height="1" fill={color} />
        </>
      )}
      {variant === "beacon" && (
        <>
          <rect x="3" y="3" width="3" height="3" fill={color} />
          <rect x="4" y="0" width="1" height="2" fill={color} />
          <rect x="4" y="7" width="1" height="2" fill={color} />
          <rect x="0" y="4" width="2" height="1" fill={color} />
          <rect x="7" y="4" width="2" height="1" fill={color} />
        </>
      )}
      {variant === "diamond" && (
        <>
          <rect x="4" y="1" width="1" height="1" fill={color} />
          <rect x="3" y="2" width="3" height="1" fill={color} />
          <rect x="2" y="3" width="5" height="3" fill={color} />
          <rect x="3" y="6" width="3" height="1" fill={color} />
          <rect x="4" y="7" width="1" height="1" fill={color} />
        </>
      )}
      {variant === "stairs" && (
        <>
          <rect x="0" y="6" width="3" height="3" fill={color} />
          <rect x="3" y="3" width="3" height="6" fill={color} />
          <rect x="6" y="0" width="3" height="9" fill={color} />
        </>
      )}
      {variant === "north" && (
        <>
          <rect x="4" y="0" width="1" height="2" fill={color} />
          <rect x="3" y="2" width="3" height="2" fill={color} />
          <rect x="2" y="4" width="2" height="2" fill={color} />
          <rect x="5" y="4" width="2" height="2" fill={color} />
          <rect x="1" y="6" width="2" height="2" fill={color} />
          <rect x="6" y="6" width="2" height="2" fill={color} />
        </>
      )}
      {variant === "cross" && (
        <>
          <rect x="4" y="1" width="1" height="7" fill={color} />
          <rect x="1" y="4" width="7" height="1" fill={color} />
        </>
      )}
    </svg>
  );
}

/**
 * Swiss Editorial Section Identifier with subtle pixel index node.
 */
export function SectionKicker({
  index,
  label,
  rightMeta,
  accent = "ocean",
  className,
}: {
  index?: string;
  label: string;
  rightMeta?: string;
  accent?: "ocean" | "signal" | "ink";
  className?: string;
}) {
  const dotColor =
    accent === "signal"
      ? "bg-[#D6A65D]"
      : accent === "ink"
      ? "bg-[#101D2C]"
      : "bg-[#477D88]";

  return (
    <div
      className={cn(
        "flex flex-wrap items-center justify-between gap-2 border-b border-[#DFE2DE] pb-2.5",
        className
      )}
    >
      <div className="flex items-center gap-2.5">
        <span className="inline-flex items-center gap-[2px]" aria-hidden="true">
          <span className={cn("h-[5px] w-[5px]", dotColor)} />
          <span className="h-[5px] w-[5px] bg-[#B8C9C5]" />
        </span>
        {index && (
          <span className="font-mono-data text-[11px] font-medium tracking-[0.08em] text-[#477D88]">
            [{index}]
          </span>
        )}
        <span className="font-mono-data text-[11px] font-medium uppercase tracking-[0.14em] text-[#101D2C]">
          {label}
        </span>
      </div>
      {rightMeta && (
        <span className="font-mono-data text-[11px] text-[#747C84]">
          {rightMeta}
        </span>
      )}
    </div>
  );
}

/**
 * Geometric section divider combining a Swiss hairline with subtle 4px pixel registration ticks.
 */
export function PixelDivider({ className }: { className?: string }) {
  return (
    <div className={cn("relative flex items-center py-2", className)} aria-hidden="true">
      <div className="h-[1px] w-full bg-[#DFE2DE]" />
      <div className="absolute left-0 flex items-center gap-[3px] bg-[#F4F2EC] pr-2">
        <span className="h-[4px] w-[4px] bg-[#101D2C]" />
        <span className="h-[4px] w-[4px] bg-[#477D88]" />
        <span className="h-[4px] w-[4px] bg-[#B8C9C5]" />
      </div>
      <div className="absolute right-0 bg-[#F4F2EC] pl-2">
        <span className="block h-[4px] w-[4px] bg-[#DFE2DE]" />
      </div>
    </div>
  );
}

/**
 * Minimal corner registration ticks for primary cartographic & visualisation plates.
 */
export function CornerTicks({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("relative border border-[#DFE2DE] bg-[#FFFFFF]", className)}>
      <span className="pointer-events-none absolute -top-[1px] -left-[1px] h-2 w-2 border-t-2 border-l-2 border-[#101D2C]" />
      <span className="pointer-events-none absolute -top-[1px] -right-[1px] h-2 w-2 border-t-2 border-r-2 border-[#101D2C]" />
      <span className="pointer-events-none absolute -bottom-[1px] -left-[1px] h-2 w-2 border-b-2 border-l-2 border-[#101D2C]" />
      <span className="pointer-events-none absolute -bottom-[1px] -right-[1px] h-2 w-2 border-b-2 border-r-2 border-[#101D2C]" />
      {children}
    </div>
  );
}

/**
 * Subtle 3x3 pixel-matrix loading state.
 */
export function PixelLoader({ label = "LOADING ARCHIVE" }: { label?: string }) {
  const shouldReduce = useReducedMotion();
  const cells = [0, 1, 2, 3, 4, 5, 6, 7, 8];
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-12">
      <div className="grid grid-cols-3 gap-[3px]">
        {cells.map((idx) => (
          <motion.span
            key={idx}
            className="block h-[5px] w-[5px] bg-[#477D88]"
            animate={
              shouldReduce
                ? { opacity: 0.7 }
                : {
                    opacity: [0.2, 1, 0.2],
                    backgroundColor: ["#B8C9C5", "#477D88", "#101D2C"],
                  }
            }
            transition={{
              duration: 1.1,
              repeat: Infinity,
              delay: (idx % 3) * 0.12 + Math.floor(idx / 3) * 0.12,
              ease: "easeInOut",
            }}
          />
        ))}
      </div>
      <span className="font-mono-data text-[11px] uppercase tracking-[0.16em] text-[#747C84]">
        {label}
      </span>
    </div>
  );
}
