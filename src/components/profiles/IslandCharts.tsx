"use client";

import React, { useMemo } from "react";
import { useRouter } from "next/navigation";
import type { EChartsOption } from "echarts";
import {
  ATLAS_CHART_PALETTE as P,
  EChart,
  MONO_FONT_STACK,
} from "@/components/charts/EChart";
import type { IslandRecord } from "@/lib/types";
import { formatNum } from "@/lib/utils";

interface IslandChartsProps {
  island: IslandRecord;
  sisterIslands: IslandRecord[];
}

export function IslandCharts({ island, sisterIslands }: IslandChartsProps) {
  const router = useRouter();

  const atollCompareOption = useMemo<EChartsOption>(() => {
    const sorted = [...sisterIslands]
      .filter((i) => i.metrics2011.registeredVoters > 0 || i.slug === island.slug)
      .sort((a, b) => a.metrics2011.registeredVoters - b.metrics2011.registeredVoters);

    return {
      grid: { left: 12, right: 40, top: 14, bottom: 12, containLabel: true },
      xAxis: {
        type: "value",
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: {
          fontFamily: MONO_FONT_STACK,
          fontSize: 10,
          color: P.muted,
        },
        splitLine: { lineStyle: { color: P.border, type: "dashed" } },
      },
      yAxis: {
        type: "category",
        data: sorted.map((i) => i.name),
        axisLine: { lineStyle: { color: P.ink } },
        axisTick: { show: false },
        axisLabel: {
          fontFamily: MONO_FONT_STACK,
          fontSize: 10.5,
          color: P.ink,
        },
      },
      tooltip: { trigger: "axis" },
      series: [
        {
          type: "bar",
          barWidth: 12,
          data: sorted.map((i) => ({
            value: i.metrics2011.registeredVoters,
            slug: i.slug,
            itemStyle: {
              color: i.slug === island.slug ? P.signal : P.ocean,
            },
          })),
          label: {
            show: true,
            position: "right",
            fontFamily: MONO_FONT_STACK,
            fontSize: 10,
            color: P.ink,
          },
        },
      ],
    };
  }, [island.slug, sisterIslands]);

  const destinationsOption = useMemo<EChartsOption | null>(() => {
    const dests = island.metrics2011.topDestinations;
    if (!dests || dests.length === 0) return null;
    const rev = [...dests].reverse();
    return {
      grid: { left: 12, right: 42, top: 12, bottom: 12, containLabel: true },
      xAxis: {
        type: "value",
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: {
          fontFamily: MONO_FONT_STACK,
          fontSize: 10,
          color: P.muted,
        },
        splitLine: { lineStyle: { color: P.border, type: "dashed" } },
      },
      yAxis: {
        type: "category",
        data: rev.map((d) => d.name),
        axisLine: { lineStyle: { color: P.ink } },
        axisTick: { show: false },
        axisLabel: {
          fontFamily: MONO_FONT_STACK,
          fontSize: 10.5,
          color: P.ink,
        },
      },
      tooltip: {
        trigger: "axis",
        formatter: (params: unknown) => {
          const p = (params as { dataIndex: number }[])[0];
          const d = rev[p.dataIndex];
          return `<div style="font-family:${MONO_FONT_STACK};font-size:11px"><b>${d.name}</b><br/>Ballots: <b>${formatNum(d.count)} (${d.pct}%)</b></div>`;
        },
      },
      series: [
        {
          type: "bar",
          barWidth: 13,
          data: rev.map((d) => ({
            value: d.count,
            slug: d.slug,
            itemStyle: { color: d.isHome ? P.ocean : P.signal },
          })),
          label: {
            show: true,
            position: "right",
            fontFamily: MONO_FONT_STACK,
            fontSize: 10,
            color: P.ink,
          },
        },
      ],
    };
  }, [island]);

  const ageOption = useMemo<EChartsOption | null>(() => {
    const c = island.metrics2008.ageCohorts;
    if (!c) return null;
    const keys = Object.keys(c) as (keyof typeof c)[];
    return {
      grid: { left: 44, right: 16, top: 16, bottom: 26 },
      xAxis: {
        type: "category",
        data: keys.map((k) => `${k}Y`),
        axisLine: { lineStyle: { color: P.ink } },
        axisTick: { show: false },
        axisLabel: {
          fontFamily: MONO_FONT_STACK,
          fontSize: 10,
          color: P.ink,
        },
      },
      yAxis: {
        type: "value",
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: {
          fontFamily: MONO_FONT_STACK,
          fontSize: 10,
          color: P.muted,
        },
        splitLine: { lineStyle: { color: P.border, type: "dashed" } },
      },
      tooltip: { trigger: "axis" },
      series: [
        {
          type: "bar",
          barWidth: 20,
          data: keys.map((k, idx) => ({
            value: c[k],
            itemStyle: { color: idx < 2 ? P.ocean : P.ink },
          })),
        },
      ],
    };
  }, [island]);

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <div className="border border-[#DFE2DE] bg-[#FFFFFF] p-4 sm:p-6 lg:col-span-6">
        <div className="mb-2 flex items-baseline justify-between border-b border-[#ECEDE8] pb-2.5">
          <h3 className="font-mono-data text-xs font-medium uppercase tracking-[0.12em] text-[#101D2C]">
            Scale Within {island.atollName} Atoll (2011)
          </h3>
          <span className="font-mono-data text-[10px] font-semibold text-[#D6A65D]">
            ACTIVE: {island.name.toUpperCase()}
          </span>
        </div>
        <EChart
          option={atollCompareOption}
          height={Math.max(230, sisterIslands.length * 26 + 46)}
          onChartClick={(p) => {
            const d = p.data as { slug?: string } | undefined;
            if (d?.slug) router.push(`/islands/${d.slug}`);
          }}
        />
      </div>

      <div className="flex flex-col gap-6 lg:col-span-6">
        {destinationsOption && (
          <div className="border border-[#DFE2DE] bg-[#FFFFFF] p-4 sm:p-6">
            <h3 className="font-mono-data text-xs font-medium uppercase tracking-[0.12em] text-[#101D2C]">
              Designated Ballot Box Locations ({island.name} Voters, 2011)
            </h3>
            <p className="mt-1 text-xs text-[#747C84]">
              Ocean indicates home-island ballot box; Signal indicates external
              re-registration hubs.
            </p>
            <EChart
              option={destinationsOption}
              height={Math.max(
                165,
                island.metrics2011.topDestinations.length * 28 + 38
              )}
              onChartClick={(p) => {
                const d = p.data as { slug?: string } | undefined;
                if (d?.slug) router.push(`/islands/${d.slug}`);
              }}
            />
          </div>
        )}

        {ageOption && (
          <div className="border border-[#DFE2DE] bg-[#FFFFFF] p-4 sm:p-6">
            <div className="mb-1 flex items-baseline justify-between border-b border-[#ECEDE8] pb-2">
              <h3 className="font-mono-data text-xs font-medium uppercase tracking-[0.12em] text-[#101D2C]">
                2008 Adult Age Structure ({island.name})
              </h3>
              <span className="font-mono-data text-[10px] text-[#747C84]">
                N = {formatNum(island.metrics2008.eligible18Plus)} ADULTS
              </span>
            </div>
            <EChart option={ageOption} height={185} />
          </div>
        )}
      </div>
    </div>
  );
}
