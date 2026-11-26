"use client";

import React, { useMemo } from "react";
import { useRouter } from "next/navigation";
import type { EChartsOption } from "echarts";
import {
  ATLAS_CHART_PALETTE as P,
  EChart,
  MONO_FONT_STACK,
} from "@/components/charts/EChart";
import type { AtollRecord, IslandRecord } from "@/lib/types";
import { formatNum } from "@/lib/utils";

interface AtollChartsProps {
  atoll: AtollRecord;
  islands: IslandRecord[];
}

export function AtollCharts({ atoll, islands }: AtollChartsProps) {
  const router = useRouter();

  const rankingOption = useMemo<EChartsOption>(() => {
    const sorted = [...islands]
      .filter((i) => i.metrics2011.registeredVoters > 0)
      .sort((a, b) => a.metrics2011.registeredVoters - b.metrics2011.registeredVoters);

    return {
      legend: {
        top: 0,
        left: 0,
        itemGap: 22,
        itemWidth: 10,
        itemHeight: 8,
        textStyle: {
          fontFamily: MONO_FONT_STACK,
          fontSize: 10.5,
          color: P.ink,
        },
      },
      grid: { left: 12, right: 28, top: 42, bottom: 12, containLabel: true },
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
      tooltip: { trigger: "axis", axisPointer: { type: "shadow" } },
      series: [
        {
          name: "ORIGIN VOTERS (2011)",
          type: "bar",
          data: sorted.map((i) => ({
            value: i.metrics2011.registeredVoters,
            slug: i.slug,
          })),
          barGap: "20%",
          barWidth: 9,
          itemStyle: { color: P.ink },
        },
        {
          name: "HOSTED BALLOTS",
          type: "bar",
          data: sorted.map((i) => ({
            value: i.metrics2011.ballotsHostedHere,
            slug: i.slug,
          })),
          barWidth: 9,
          itemStyle: { color: P.ocean },
        },
      ],
    };
  }, [islands]);

  const ageOption = useMemo<EChartsOption | null>(() => {
    const cohorts = atoll.metrics2008.ageCohorts;
    if (!cohorts) return null;
    const keys = Object.keys(cohorts) as (keyof typeof cohorts)[];
    return {
      grid: { left: 48, right: 16, top: 18, bottom: 28 },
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
      tooltip: {
        trigger: "axis",
        formatter: (params: unknown) => {
          const p = (params as { name: string; value: number }[])[0];
          return `<span style="font-family:${MONO_FONT_STACK}"><b>${p.name}</b>: ${formatNum(p.value)} citizens</span>`;
        },
      },
      series: [
        {
          type: "bar",
          barWidth: 20,
          data: keys.map((k, idx) => ({
            value: cohorts[k],
            itemStyle: { color: idx < 2 ? P.ocean : P.ink },
          })),
        },
      ],
    };
  }, [atoll]);

  const mobilityOption = useMemo<EChartsOption>(() => {
    const m = atoll.metrics2011;
    return {
      grid: { left: 112, right: 44, top: 12, bottom: 22 },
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
        data: ["Other Islands", "Malé Ballot Box", "Home Island Box"],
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
          barWidth: 14,
          data: [
            { value: m.votingOtherIsland, itemStyle: { color: P.mist } },
            { value: m.votingInMale, itemStyle: { color: P.signal } },
            { value: m.votingOnHomeIsland, itemStyle: { color: P.ocean } },
          ],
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
  }, [atoll]);

  const chartHeight = Math.max(260, islands.length * 32 + 64);

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <div className="border border-[#DFE2DE] bg-[#FFFFFF] p-4 sm:p-6 lg:col-span-7">
        <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2 border-b border-[#ECEDE8] pb-2.5">
          <h3 className="font-mono-data text-xs font-medium uppercase tracking-[0.12em] text-[#101D2C]">
            Island Ranking: Origin Voters vs. Hosted Ballots (2011)
          </h3>
          <span className="font-mono-data text-[10px] text-[#747C84]">
            SELECT BAR TO INSPECT
          </span>
        </div>
        <EChart
          option={rankingOption}
          height={chartHeight}
          onChartClick={(p) => {
            const d = p.data as { slug?: string } | undefined;
            if (d?.slug) router.push(`/islands/${d.slug}`);
          }}
        />
      </div>

      <div className="flex flex-col gap-6 lg:col-span-5">
        <div className="border border-[#DFE2DE] bg-[#FFFFFF] p-4 sm:p-6">
          <h3 className="font-mono-data text-xs font-medium uppercase tracking-[0.12em] text-[#101D2C]">
            2011 Ballot Box Partition ({atoll.code})
          </h3>
          <p className="mt-1 text-xs text-[#747C84]">
            Destination polling stations for{" "}
            <span className="font-mono-data text-[#101D2C]">
              {formatNum(atoll.metrics2011.registeredVoters)}
            </span>{" "}
            voters native to {atoll.name}.
          </p>
          <EChart option={mobilityOption} height={165} />
        </div>

        {ageOption && (
          <div className="border border-[#DFE2DE] bg-[#FFFFFF] p-4 sm:p-6">
            <div className="mb-1 flex items-baseline justify-between border-b border-[#ECEDE8] pb-2">
              <h3 className="font-mono-data text-xs font-medium uppercase tracking-[0.12em] text-[#101D2C]">
                2008 Adult Age Structure ({atoll.code})
              </h3>
              <span className="font-mono-data text-[10px] text-[#747C84]">
                {atoll.metrics2008.islandsCovered}/{atoll.metrics2008.islandsTotal} ISL
              </span>
            </div>
            <EChart option={ageOption} height={195} />
          </div>
        )}
      </div>
    </div>
  );
}
