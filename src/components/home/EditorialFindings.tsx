"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { EChartsOption } from "echarts";
import { ArrowUpRight } from "lucide-react";
import {
  ATLAS_CHART_PALETTE as P,
  EChart,
  MONO_FONT_STACK,
} from "@/components/charts/EChart";
import { atollsData, nationalData, REGIONS_ORDER } from "@/lib/data";
import { formatNum, formatPct } from "@/lib/utils";
import { PixelGlyph, SectionKicker } from "@/components/ui/pixel";

export function EditorialFindings() {
  const router = useRouter();

  // FIG 01: Diverging Bar Chart — Outer-Atoll Outflow to Malé (%) vs Local Retention Deficit
  const divergingMigrationOption = useMemo<EChartsOption>(() => {
    const sorted = [...atollsData].sort(
      (a, b) => a.metrics2011.netBallotBalance - b.metrics2011.netBallotBalance
    );

    return {
      grid: { left: 12, right: 28, top: 16, bottom: 12, containLabel: true },
      xAxis: {
        type: "value",
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: {
          fontFamily: MONO_FONT_STACK,
          fontSize: 10,
          color: P.muted,
          formatter: (v: number) => (v > 0 ? `+${v}` : `${v}`),
        },
        splitLine: { lineStyle: { color: P.border, type: "dashed" } },
      },
      yAxis: {
        type: "category",
        data: sorted.map((a) => `${a.code} · ${a.name}`),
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
        axisPointer: { type: "shadow" },
        formatter: (params: unknown) => {
          const p = (params as { dataIndex: number }[])[0];
          const a = sorted[p.dataIndex];
          const net = a.metrics2011.netBallotBalance;
          const sign = net > 0 ? "+" : "";
          return `
            <div style="font-family:${MONO_FONT_STACK};font-size:11px;font-weight:600;margin-bottom:4px">${a.code} · ${a.name.toUpperCase()}</div>
            <div style="font-size:11.5px">Origin Electorate: <b style="font-family:${MONO_FONT_STACK}">${formatNum(a.metrics2011.registeredVoters)}</b></div>
            <div style="font-size:11.5px">Ballots Hosted: <b style="font-family:${MONO_FONT_STACK}">${formatNum(a.metrics2011.ballotsHostedHere)}</b></div>
            <div style="font-size:11.5px">Net Ballot Shift: <b style="font-family:${MONO_FONT_STACK};color:${net >= 0 ? P.signal : P.ocean}">${sign}${formatNum(net)}</b></div>
          `;
        },
      },
      series: [
        {
          type: "bar",
          barWidth: 11,
          data: sorted.map((a) => ({
            value: a.metrics2011.netBallotBalance,
            slug: a.slug,
            itemStyle: {
              color:
                a.metrics2011.netBallotBalance > 0
                  ? P.signal
                  : P.ocean,
            },
          })),
        },
      ],
    };
  }, []);

  // FIG 02: Connected Cleveland Dot Plot (Dumbbell) — Female % vs Youth (ZH) % by Atoll (N -> S)
  const clevelandDotOption = useMemo<EChartsOption>(() => {
    const northToSouth = [...atollsData].reverse();
    const categories = northToSouth.map((a) => `${a.code} · ${a.name}`);

    return {
      legend: {
        top: 0,
        left: 0,
        itemGap: 20,
        itemWidth: 9,
        itemHeight: 9,
        textStyle: {
          fontFamily: MONO_FONT_STACK,
          fontSize: 10.5,
          color: P.ink,
        },
      },
      grid: { left: 12, right: 20, top: 36, bottom: 12, containLabel: true },
      xAxis: {
        type: "value",
        min: 25,
        max: 65,
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: {
          formatter: "{value}%",
          fontFamily: MONO_FONT_STACK,
          fontSize: 10,
          color: P.muted,
        },
        splitLine: { lineStyle: { color: P.border, type: "dashed" } },
      },
      yAxis: {
        type: "category",
        data: categories,
        axisLine: { lineStyle: { color: P.border } },
        axisTick: { show: false },
        axisLabel: {
          fontFamily: MONO_FONT_STACK,
          fontSize: 10.5,
          color: P.ink,
        },
      },
      tooltip: {
        trigger: "axis",
        axisPointer: { type: "line", lineStyle: { color: P.mist, width: 1 } },
      },
      series: [
        {
          name: "Female Share (%)",
          type: "scatter",
          symbol: "rect",
          symbolSize: 8,
          itemStyle: { color: P.ink },
          data: northToSouth.map((a) => ({
            value: a.metrics2011.femalePct,
            slug: a.slug,
          })),
          markLine: {
            silent: true,
            symbol: "none",
            lineStyle: { color: P.signal, width: 1, type: "dashed" },
            label: {
              formatter: "50%",
              fontFamily: MONO_FONT_STACK,
              fontSize: 9.5,
              color: P.ink,
            },
            data: [{ xAxis: 50 }],
          },
        },
        {
          name: "Youth Cohort ZH (%)",
          type: "scatter",
          symbol: "diamond",
          symbolSize: 10,
          itemStyle: { color: P.ocean },
          data: northToSouth.map((a) => ({
            value: a.metrics2011.youthPct,
            slug: a.slug,
          })),
        },
      ],
    };
  }, []);

  // FIG 03: Geographical Cohort Heatmap — 20 Atolls (N->S) x 6 Adult Age Cohorts (% within atoll)
  const geoHeatmapOption = useMemo<EChartsOption>(() => {
    const cohortKeys = ["18-24", "25-34", "35-44", "45-54", "55-64", "65+"] as const;
    const northToSouth = [...atollsData].reverse();
    const heatData: [number, number, number][] = [];

    northToSouth.forEach((atoll, yIdx) => {
      const c = atoll.metrics2008.ageCohorts;
      if (!c) return;
      const tot = cohortKeys.reduce((acc, k) => acc + c[k], 0);
      if (tot === 0) return;
      cohortKeys.forEach((k, xIdx) => {
        const pct = Number(((c[k] * 100) / tot).toFixed(1));
        heatData.push([xIdx, yIdx, pct]);
      });
    });

    return {
      grid: { left: 12, right: 16, top: 28, bottom: 42, containLabel: true },
      xAxis: {
        type: "category",
        data: cohortKeys.map((k) => `${k} YRS`),
        position: "top",
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: {
          fontFamily: MONO_FONT_STACK,
          fontSize: 10,
          color: P.ink,
        },
      },
      yAxis: {
        type: "category",
        data: northToSouth.map((a) => `${a.code} · ${a.name}`),
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: {
          fontFamily: MONO_FONT_STACK,
          fontSize: 10,
          color: P.ink,
        },
      },
      visualMap: {
        min: 5,
        max: 34,
        calculable: false,
        orient: "horizontal",
        left: "center",
        bottom: 0,
        itemWidth: 12,
        itemHeight: 90,
        text: ["34%+", "5%"],
        textStyle: {
          fontFamily: MONO_FONT_STACK,
          fontSize: 9.5,
          color: P.muted,
        },
        inRange: {
          color: ["#ECEDE8", "#B8C9C5", "#477D88", "#101D2C"],
        },
      },
      tooltip: {
        position: "top",
        formatter: (params: unknown) => {
          const p = params as { value: [number, number, number] };
          const [xi, yi, val] = p.value;
          const atoll = northToSouth[yi];
          return `<div style="font-family:${MONO_FONT_STACK};font-size:11px"><b>${atoll.code} · ${atoll.name}</b><br/>Cohort ${cohortKeys[xi]}: <b>${val}%</b> of adult roll</div>`;
        },
      },
      series: [
        {
          type: "heatmap",
          data: heatData,
          itemStyle: {
            borderColor: "#FFFFFF",
            borderWidth: 1.5,
          },
          label: {
            show: true,
            fontFamily: MONO_FONT_STACK,
            fontSize: 9,
            formatter: (params: unknown) => {
              const v = (params as { value: [number, number, number] }).value[2];
              return `${Math.round(v)}%`;
            },
          },
        },
      ],
    };
  }, []);

  // FIG 04: Island Scale Distribution (Horizontal Bar + Voter Concentration)
  const scaleTiersOption = useMemo<EChartsOption>(() => {
    const buckets = nationalData.summary2011.islandSizeDistribution;
    return {
      legend: {
        top: 0,
        left: 0,
        itemGap: 20,
        itemWidth: 10,
        itemHeight: 8,
        textStyle: {
          fontFamily: MONO_FONT_STACK,
          fontSize: 10.5,
          color: P.ink,
        },
      },
      grid: { left: 48, right: 48, top: 38, bottom: 28 },
      xAxis: {
        type: "category",
        data: buckets.map((b) => b.label),
        axisLine: { lineStyle: { color: P.ink } },
        axisTick: { show: false },
        axisLabel: {
          fontFamily: MONO_FONT_STACK,
          fontSize: 10,
          color: P.ink,
        },
      },
      yAxis: [
        {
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
        {
          type: "value",
          axisLine: { show: false },
          axisTick: { show: false },
          axisLabel: {
            fontFamily: MONO_FONT_STACK,
            fontSize: 10,
            color: P.ocean,
          },
          splitLine: { show: false },
        },
      ],
      tooltip: { trigger: "axis" },
      series: [
        {
          name: "ISLAND COUNT",
          type: "bar",
          yAxisIndex: 0,
          barWidth: 22,
          data: buckets.map((b) => b.islands),
          itemStyle: { color: P.mist },
        },
        {
          name: "REGISTERED VOTERS",
          type: "line",
          yAxisIndex: 1,
          symbol: "rect",
          symbolSize: 7,
          lineStyle: { width: 2, color: P.ocean },
          itemStyle: { color: P.ocean },
          data: buckets.map((b) => b.voters),
        },
      ],
    };
  }, []);

  // Small Multiples Data: 7 Regions North -> South
  const regionalMultiples = useMemo(() => {
    return REGIONS_ORDER.map((region, idx) => {
      const subAtolls = atollsData.filter((a) => a.region === region);
      const voters = subAtolls.reduce(
        (acc, a) => acc + a.metrics2011.registeredVoters,
        0
      );
      const hosted = subAtolls.reduce(
        (acc, a) => acc + a.metrics2011.ballotsHostedHere,
        0
      );
      const youth = subAtolls.reduce(
        (acc, a) => acc + a.metrics2011.youthCount,
        0
      );
      const home = subAtolls.reduce(
        (acc, a) => acc + a.metrics2011.votingOnHomeIsland,
        0
      );
      return {
        index: `R0${idx + 1}`,
        region,
        atollCodes: subAtolls.map((a) => a.code).join(" · "),
        islandsCount: subAtolls.reduce((acc, a) => acc + a.islandCount, 0),
        voters,
        sharePct: (voters * 100) / nationalData.summary2011.registeredVoters,
        youthPct: (youth * 100) / voters,
        retentionPct: (home * 100) / voters,
        netBalance: hosted - voters,
        subAtolls,
      };
    });
  }, []);

  return (
    <div className="space-y-16">
      {/* CHAPTER I: DIVERGING BALLOT BALANCE & CLEVELAND DOT PLOT */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="flex flex-col justify-between lg:col-span-5">
          <div>
            <SectionKicker
              index="FIG. 01"
              label="Domestic Ballot Centralisation"
              accent="signal"
            />
            <h3 className="mt-4 text-2xl font-semibold tracking-tight text-[#101D2C] sm:text-3xl">
              One in Four National Ballots Concentrates in Malé
            </h3>
            <p className="mt-3 text-sm leading-relaxed text-[#747C84]">
              Cross-tabulating permanent home-island registration (
              <code className="bg-[#ECEDE8] px-1.5 py-0.5 font-mono-data text-xs text-[#101D2C]">
                ATL + ISLAND
              </code>
              ) against ballot box assignment (
              <code className="bg-[#ECEDE8] px-1.5 py-0.5 font-mono-data text-xs text-[#101D2C]">
                REGISTERED IN
              </code>
              ) reveals a stark centripetal pull.
            </p>
            <p className="mt-3 text-sm leading-relaxed text-[#747C84]">
              Every outer administrative atoll except Alifu Alifu records a net
              ballot deficit, transferring{" "}
              <strong className="font-mono-data font-medium text-[#101D2C]">
                +5,113 outer-island ballots
              </strong>{" "}
              into Kaafu / Malé City—lifting Malé&apos;s share from{" "}
              <span className="font-mono-data text-[#101D2C]">14.2%</span> of
              origin voters to{" "}
              <span className="font-mono-data font-semibold text-[#D6A65D]">
                25.1%
              </span>{" "}
              of hosted ballots.
            </p>
          </div>

          {/* Open Swiss Hairline Callout */}
          <div className="mt-6 grid grid-cols-2 border-y border-[#101D2C] py-4">
            <div className="pr-4">
              <div className="font-mono-data text-[10px] uppercase tracking-wider text-[#747C84]">
                ORIGIN SHARE · MALÉ
              </div>
              <div className="mt-1 font-mono-data text-2xl font-medium text-[#101D2C]">
                14.20%
              </div>
              <div className="mt-0.5 font-mono-data text-[11px] text-[#747C84]">
                6,549 NATIVE VOTERS
              </div>
            </div>
            <div className="border-l border-[#DFE2DE] pl-4">
              <div className="font-mono-data text-[10px] uppercase tracking-wider text-[#D6A65D]">
                BALLOT SHARE · MALÉ
              </div>
              <div className="mt-1 font-mono-data text-2xl font-semibold text-[#101D2C]">
                25.08%
              </div>
              <div className="mt-0.5 font-mono-data text-[11px] text-[#477D88]">
                11,563 HOSTED BALLOTS
              </div>
            </div>
          </div>
        </div>

        <div className="border border-[#DFE2DE] bg-[#FFFFFF] p-4 sm:p-6 lg:col-span-7">
          <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2 border-b border-[#ECEDE8] pb-2.5">
            <div className="flex items-center gap-2">
              <PixelGlyph variant="stairs" color="#D6A65D" size={10} />
              <h4 className="font-mono-data text-xs font-medium uppercase tracking-[0.1em] text-[#101D2C]">
                Diverging Net Ballot Balance (Hosted Minus Origin Voters, 2011)
              </h4>
            </div>
            <span className="font-mono-data text-[10px] text-[#747C84]">
              CLICK ATOLL TO INSPECT
            </span>
          </div>
          <EChart
            option={divergingMigrationOption}
            height={420}
            onChartClick={(p) => {
              const data = p.data as { slug?: string } | undefined;
              if (data?.slug) router.push(`/atolls/${data.slug}`);
            }}
          />
        </div>
      </div>

      {/* CHAPTER II: CLEVELAND DOT PLOT + GEOGRAPHICAL COHORT HEATMAP */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="border border-[#DFE2DE] bg-[#FFFFFF] p-4 sm:p-6 lg:col-span-6">
          <div className="mb-3 border-b border-[#ECEDE8] pb-2.5">
            <div className="font-mono-data text-[10px] uppercase tracking-[0.14em] text-[#477D88]">
              [FIG. 02 · DOT PLOT COMPARISON]
            </div>
            <h4 className="mt-1 text-base font-semibold text-[#101D2C]">
              Youth (ZH) vs. Female Representation by Atoll
            </h4>
            <p className="mt-0.5 text-xs text-[#747C84]">
              Ordered geographically North to South (HA → S). Dashed Signal line
              marks 50% parity.
            </p>
          </div>
          <EChart
            option={clevelandDotOption}
            height={460}
            onChartClick={(p) => {
              const data = p.data as { slug?: string } | undefined;
              if (data?.slug) router.push(`/atolls/${data.slug}`);
            }}
          />
        </div>

        <div className="border border-[#DFE2DE] bg-[#FFFFFF] p-4 sm:p-6 lg:col-span-6">
          <div className="mb-3 border-b border-[#ECEDE8] pb-2.5">
            <div className="font-mono-data text-[10px] uppercase tracking-[0.14em] text-[#477D88]">
              [FIG. 03 · GEOGRAPHICAL COHORT MATRIX]
            </div>
            <h4 className="mt-1 text-base font-semibold text-[#101D2C]">
              Adult Age Distribution Across the Meridian (2008 Roll)
            </h4>
            <p className="mt-0.5 text-xs text-[#747C84]">
              Share (%) of each atoll&apos;s verified 18+ roll across six age
              bands (n = 195,443 DOB records).
            </p>
          </div>
          <EChart option={geoHeatmapOption} height={460} />
        </div>
      </div>

      {/* CHAPTER III: SMALL MULTIPLES ACROSS 7 ARCHIPELAGIC REGIONS + SCALE DISTRIBUTION */}
      <div className="space-y-6">
        <SectionKicker
          index="FIG. 04"
          label="Regional Small Multiples & Island Scale Asymmetry"
          rightMeta="7 ZONES · 195 INHABITED ISLANDS (2011)"
        />

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Left: 7 Small Multiples Grid */}
          <div className="lg:col-span-7">
            <div className="mb-3 flex items-baseline justify-between">
              <h3 className="text-lg font-semibold text-[#101D2C]">
                Seven Geographic Zones Along the 860 km Chain
              </h3>
              <Link
                href="/atolls"
                className="inline-flex items-center gap-1 font-mono-data text-[11px] uppercase tracking-wider text-[#477D88] hover:text-[#101D2C]"
              >
                ALL ATOLLS <ArrowUpRight className="h-3 w-3" />
              </Link>
            </div>

            <div className="grid grid-cols-1 border-t border-l border-[#DFE2DE] bg-[#FFFFFF] sm:grid-cols-2">
              {regionalMultiples.map((rm) => (
                <div
                  key={rm.region}
                  className="flex flex-col justify-between border-r border-b border-[#DFE2DE] p-4"
                >
                  <div>
                    <div className="flex items-center justify-between font-mono-data text-[10px] text-[#747C84]">
                      <span className="text-[#477D88] font-medium">{rm.index}</span>
                      <span>{rm.atollCodes}</span>
                    </div>
                    <div className="mt-1 flex items-baseline justify-between">
                      <span className="text-sm font-semibold text-[#101D2C]">
                        {rm.region}
                      </span>
                      <span className="font-mono-data text-sm font-medium text-[#101D2C]">
                        {formatNum(rm.voters)}
                      </span>
                    </div>

                    {/* Mini Pixel-Step Sparkbars for constituent atolls */}
                    <div className="mt-3 space-y-1.5">
                      {rm.subAtolls.map((sa) => {
                        const wPct = Math.max(
                          4,
                          (sa.metrics2011.registeredVoters / 8200) * 100
                        );
                        return (
                          <Link
                            key={sa.code}
                            href={`/atolls/${sa.slug}`}
                            className="group flex items-center gap-2 font-mono-data text-[10.5px]"
                          >
                            <span className="w-7 text-[#747C84] group-hover:text-[#101D2C]">
                              {sa.code}
                            </span>
                            <div className="h-[6px] flex-1 bg-[#ECEDE8]">
                              <div
                                className="h-full bg-[#477D88] transition-colors group-hover:bg-[#101D2C]"
                                style={{ width: `${Math.min(100, wPct)}%` }}
                              />
                            </div>
                            <span className="w-11 text-right text-[#101D2C]">
                              {formatNum(sa.metrics2011.registeredVoters)}
                            </span>
                          </Link>
                        );
                      })}
                    </div>
                  </div>

                  <div className="mt-3 flex items-center justify-between border-t border-[#ECEDE8] pt-2 font-mono-data text-[10px] text-[#747C84]">
                    <span>YOUTH {formatPct(rm.youthPct)}</span>
                    <span>HOME {formatPct(rm.retentionPct)}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Right: Scale Distribution Chart */}
          <div className="flex flex-col justify-between border border-[#DFE2DE] bg-[#FFFFFF] p-4 sm:p-6 lg:col-span-5">
            <div>
              <div className="font-mono-data text-[10px] uppercase tracking-[0.14em] text-[#477D88]">
                [SCALE DISPERSION]
              </div>
              <h4 className="mt-1 text-base font-semibold text-[#101D2C]">
                154 of 195 Islands Hold Under 250 Voters
              </h4>
              <p className="mt-1 text-xs leading-relaxed text-[#747C84]">
                While small coral island communities dominate the map count,
                just four urban jurisdictions of 1,000+ voters account for{" "}
                <span className="font-mono-data text-[#101D2C]">26.4%</span> of
                the national registry.
              </p>
              <div className="mt-3">
                <EChart option={scaleTiersOption} height={275} />
              </div>
            </div>

            <div className="mt-4 grid grid-cols-4 border-t border-[#DFE2DE] pt-3 font-mono-data text-[10.5px]">
              <div>
                <div className="text-[#747C84]">IN MALÉ (08)</div>
                <div className="mt-0.5 font-semibold text-[#101D2C]">30,705</div>
              </div>
              <div>
                <div className="text-[#747C84]">OTHER ISL.</div>
                <div className="mt-0.5 font-semibold text-[#101D2C]">10,398</div>
              </div>
              <div>
                <div className="text-[#747C84]">RESORTS</div>
                <div className="mt-0.5 font-semibold text-[#477D88]">3,963</div>
              </div>
              <div>
                <div className="text-[#747C84]">ABROAD</div>
                <div className="mt-0.5 font-semibold text-[#101D2C]">1,383</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
