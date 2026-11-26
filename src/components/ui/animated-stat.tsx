"use client";

import React, { useEffect, useState } from "react";
import { useInView, useReducedMotion } from "motion/react";
import { useRef } from "react";
import { cn } from "@/lib/utils";

interface AnimatedStatProps {
  value: number | null | undefined;
  suffix?: string;
  prefix?: string;
  decimals?: number;
  fallback?: string;
  className?: string;
}

/**
 * Smooth monospaced tabular numerical readout respecting prefers-reduced-motion.
 */
export function AnimatedStat({
  value,
  suffix = "",
  prefix = "",
  decimals = 0,
  fallback = "—",
  className,
}: AnimatedStatProps) {
  const ref = useRef<HTMLSpanElement | null>(null);
  const inView = useInView(ref, { once: true, margin: "-20px" });
  const reduceMotion = useReducedMotion();
  const [displayValue, setDisplayValue] = useState<number>(
    value !== null && value !== undefined ? (reduceMotion ? value : 0) : 0
  );

  useEffect(() => {
    if (value === null || value === undefined || Number.isNaN(value)) return;
    if (reduceMotion) {
      setDisplayValue(value);
      return;
    }
    if (!inView) return;

    const duration = 520;
    const startTime = performance.now();
    const startVal = 0;
    let raf = 0;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / duration);
      // Cubic ease-out
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplayValue(startVal + (value - startVal) * eased);
      if (t < 1) {
        raf = requestAnimationFrame(tick);
      } else {
        setDisplayValue(value);
      }
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, inView, reduceMotion]);

  if (value === null || value === undefined || Number.isNaN(value)) {
    return <span className={cn("font-mono-data", className)}>{fallback}</span>;
  }

  const formatted =
    decimals > 0
      ? displayValue.toFixed(decimals)
      : Math.round(displayValue).toLocaleString("en-US");

  return (
    <span ref={ref} className={cn("font-mono-data tabular-nums", className)}>
      {prefix}
      {formatted}
      {suffix}
    </span>
  );
}

export interface StatItem {
  code?: string;
  label: string;
  value?: number | null;
  textValue?: string;
  fallback?: string;
  suffix?: string;
  prefix?: string;
  decimals?: number;
  sublabel?: string;
  tone?: "default" | "ocean" | "signal" | "muted";
}

/**
 * Open, cardless Swiss typography-led statistical ledger separated by crisp 1px hairlines.
 */
export function SwissStatStrip({
  items,
  columns = 6,
  className,
}: {
  items: StatItem[];
  columns?: 4 | 5 | 6;
  className?: string;
}) {
  const gridCols =
    columns === 4
      ? "grid-cols-2 lg:grid-cols-4"
      : columns === 5
      ? "grid-cols-2 sm:grid-cols-3 lg:grid-cols-5"
      : "grid-cols-2 sm:grid-cols-3 lg:grid-cols-6";

  return (
    <div
      className={cn(
        "grid border-y border-[#101D2C] divide-y divide-[#DFE2DE] sm:divide-y-0",
        gridCols,
        className
      )}
    >
      {items.map((item, idx) => {
        const valColor =
          item.tone === "ocean"
            ? "text-[#477D88]"
            : item.tone === "signal"
            ? "text-[#D6A65D]"
            : item.tone === "muted"
            ? "text-[#747C84]"
            : "text-[#101D2C]";

        return (
          <div
            key={item.label}
            className={cn(
              "flex flex-col justify-between py-5",
              idx > 0 && "lg:border-l lg:border-[#DFE2DE] lg:pl-5",
              idx < items.length - 1 && "pr-4"
            )}
          >
            <div className="flex items-center gap-1.5">
              {item.code && (
                <span className="font-mono-data text-[10px] text-[#477D88]">
                  {item.code}
                </span>
              )}
              <span className="font-mono-data text-[10px] font-medium uppercase tracking-[0.12em] text-[#747C84]">
                {item.label}
              </span>
            </div>

            <div className={cn("mt-2.5 text-2xl font-medium tracking-tight sm:text-[28px]", valColor)}>
              {item.textValue ? (
                <span className="font-mono-data">{item.textValue}</span>
              ) : (
                <AnimatedStat
                  value={item.value}
                  prefix={item.prefix}
                  suffix={item.suffix}
                  decimals={item.decimals ?? 0}
                  fallback={item.fallback}
                />
              )}
            </div>

            {item.sublabel && (
              <div className="mt-1.5 text-xs text-[#747C84] font-mono-data">
                {item.sublabel}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
