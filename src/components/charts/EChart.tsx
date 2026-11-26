"use client";

import React, { useEffect, useRef } from "react";
import * as echarts from "echarts";
import type { EChartsOption } from "echarts";
import { useReducedMotion } from "motion/react";

/**
 * Harmonised accessible data-journalism colour palette strictly bound to design tokens.
 */
export const ATLAS_CHART_PALETTE = {
  ink: "#101D2C",
  ocean: "#477D88",
  mist: "#B8C9C5",
  signal: "#D6A65D",
  muted: "#747C84",
  border: "#DFE2DE",
  subtle: "#ECEDE8",
  white: "#FFFFFF",
} as const;

export const MONO_FONT_STACK =
  '"IBM Plex Mono", ui-monospace, SFMono-Regular, Menlo, monospace';
export const SANS_FONT_STACK =
  'var(--font-geist-sans), system-ui, -apple-system, sans-serif';

interface EChartProps {
  option: EChartsOption;
  height?: number | string;
  className?: string;
  onChartClick?: (params: Record<string, unknown>) => void;
}

export function EChart({
  option,
  height = 320,
  className = "",
  onChartClick,
}: EChartProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const instanceRef = useRef<echarts.ECharts | null>(null);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const chart = echarts.init(el, undefined, { renderer: "svg" });
    instanceRef.current = chart;

    const ro = new ResizeObserver(() => {
      chart.resize();
    });
    ro.observe(el);

    return () => {
      ro.disconnect();
      chart.dispose();
      instanceRef.current = null;
    };
  }, []);

  useEffect(() => {
    const chart = instanceRef.current;
    if (!chart) return;

    const mergedOption: EChartsOption = {
      animation: !reduceMotion,
      animationDuration: reduceMotion ? 0 : 380,
      animationEasing: "cubicOut",
      backgroundColor: "transparent",
      textStyle: {
        fontFamily: SANS_FONT_STACK,
        color: ATLAS_CHART_PALETTE.ink,
      },
      tooltip: {
        backgroundColor: ATLAS_CHART_PALETTE.white,
        borderColor: ATLAS_CHART_PALETTE.ink,
        borderWidth: 1,
        padding: [9, 12],
        textStyle: {
          color: ATLAS_CHART_PALETTE.ink,
          fontSize: 12,
          fontFamily: SANS_FONT_STACK,
        },
        extraCssText:
          "border-radius: 0px; box-shadow: 4px 4px 0px rgba(16, 29, 44, 0.08);",
        ...(option.tooltip as object),
      },
      ...option,
    };

    chart.setOption(mergedOption, true);
  }, [option, reduceMotion]);

  useEffect(() => {
    const chart = instanceRef.current;
    if (!chart || !onChartClick) return;
    const handler = (params: unknown) => {
      onChartClick(params as Record<string, unknown>);
    };
    chart.on("click", handler);
    return () => {
      chart.off("click", handler);
    };
  }, [onChartClick]);

  return (
    <div
      ref={containerRef}
      style={{
        height: typeof height === "number" ? `${height}px` : height,
        width: "100%",
      }}
      className={className}
    />
  );
}
