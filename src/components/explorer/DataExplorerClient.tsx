"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  getPaginationRowModel,
  flexRender,
  createColumnHelper,
  type SortingState,
} from "@tanstack/react-table";
import type { EChartsOption } from "echarts";
import {
  ArrowUpDown,
  Check,
  Download,
  Plus,
  Search,
  X,
} from "lucide-react";
import {
  atollsData,
  constituenciesData,
  islandsData,
  nationalData,
  REGIONS_ORDER,
} from "@/lib/data";
import type { IslandRecord } from "@/lib/types";
import { downloadTextFile, formatNum, formatPct } from "@/lib/utils";
import {
  ATLAS_CHART_PALETTE as P,
  EChart,
  MONO_FONT_STACK,
} from "@/components/charts/EChart";
import { PixelGlyph } from "@/components/ui/pixel";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  TechBadge,
} from "@/components/ui/primitives";

const colHelper = createColumnHelper<IslandRecord>();

export function DataExplorerClient() {
  const searchParams = useSearchParams();
  const initialAtoll = searchParams.get("atoll") || "ALL";
  const initialCompare = searchParams.get("compare");

  const [activeTab, setActiveTab] = useState<string>(
    initialCompare ? "compare" : "islands"
  );
  const [search, setSearch] = useState("");
  const [regionFilter, setRegionFilter] = useState("ALL");
  const [atollFilter, setAtollFilter] = useState(initialAtoll);
  const [onlyCapitals, setOnlyCapitals] = useState(false);
  const [sorting, setSorting] = useState<SortingState>([
    { id: "voters2011", desc: true },
  ]);

  const [compareSlugs, setCompareSlugs] = useState<string[]>(() => {
    const defaults = [
      "k-male-city",
      "s-hithadhoo",
      "gn-fuvahmulah",
      "gdh-thinadhoo",
    ];
    if (initialCompare && islandsData.some((i) => i.slug === initialCompare)) {
      if (defaults.includes(initialCompare)) return defaults;
      return [initialCompare, ...defaults.slice(0, 3)];
    }
    return defaults;
  });

  const toggleCompare = (slug: string) => {
    setCompareSlugs((prev) => {
      if (prev.includes(slug)) {
        return prev.length > 1 ? prev.filter((s) => s !== slug) : prev;
      }
      if (prev.length >= 4) {
        return [...prev.slice(1), slug];
      }
      return [...prev, slug];
    });
  };

  const filteredIslands = useMemo(() => {
    const q = search.trim().toLowerCase();
    return islandsData.filter((i) => {
      if (regionFilter !== "ALL" && i.region !== regionFilter) return false;
      if (
        atollFilter !== "ALL" &&
        i.atollCode.toLowerCase() !== atollFilter.toLowerCase()
      ) {
        return false;
      }
      if (onlyCapitals && !i.isAtollCapital && !i.isNationalCapital) {
        return false;
      }
      if (
        q &&
        !i.fullLabel.toLowerCase().includes(q) &&
        !i.atollName.toLowerCase().includes(q) &&
        !i.constituencies.some((c) => c.toLowerCase().includes(q))
      ) {
        return false;
      }
      return true;
    });
  }, [search, regionFilter, atollFilter, onlyCapitals]);

  const columns = useMemo(
    () => [
      colHelper.accessor("fullLabel", {
        id: "island",
        header: "Island",
        cell: (info) => {
          const r = info.row.original;
          return (
            <div className="flex items-center gap-2">
              <Link
                href={`/islands/${r.slug}`}
                className="font-medium text-[#101D2C] hover:text-[#477D88] hover:underline"
              >
                {r.fullLabel}
              </Link>
              {r.isAtollCapital && <TechBadge tone="ocean">CAP</TechBadge>}
            </div>
          );
        },
      }),
      colHelper.accessor("atollName", {
        id: "atoll",
        header: "Atoll",
        cell: (info) => {
          const r = info.row.original;
          return (
            <Link
              href={`/atolls/${r.atollCode.toLowerCase()}`}
              className="text-[#747C84] hover:text-[#101D2C]"
            >
              {r.atollName}
            </Link>
          );
        },
      }),
      colHelper.accessor((row) => row.constituencies.join(", "), {
        id: "seat",
        header: "Seat",
        cell: (info) => (
          <span className="font-mono-data text-[11px] text-[#747C84]">
            {info.getValue() || "—"}
          </span>
        ),
      }),
      colHelper.accessor((row) => row.metrics2011.registeredVoters, {
        id: "voters2011",
        header: "2011 Voters",
        cell: (info) => (
          <span className="font-mono-data font-medium text-[#101D2C]">
            {info.row.original.metrics2011.available
              ? formatNum(info.getValue())
              : "—"}
          </span>
        ),
      }),
      colHelper.accessor((row) => row.metrics2011.ballotsHostedHere, {
        id: "hosted2011",
        header: "Hosted",
        cell: (info) => (
          <span className="font-mono-data text-[#477D88]">
            {info.row.original.metrics2011.available
              ? formatNum(info.getValue())
              : "—"}
          </span>
        ),
      }),
      colHelper.accessor((row) => row.metrics2011.youthPct ?? -1, {
        id: "youthPct",
        header: "Youth ZH %",
        cell: (info) => (
          <span className="font-mono-data text-[#477D88]">
            {formatPct(info.row.original.metrics2011.youthPct)}
          </span>
        ),
      }),
      colHelper.accessor((row) => row.metrics2011.femalePct ?? -1, {
        id: "femalePct",
        header: "Female %",
        cell: (info) => (
          <span className="font-mono-data text-[#101D2C]">
            {formatPct(info.row.original.metrics2011.femalePct)}
          </span>
        ),
      }),
      colHelper.accessor((row) => row.metrics2011.homeRetentionPct ?? -1, {
        id: "retentionPct",
        header: "Home %",
        cell: (info) => (
          <span className="font-mono-data text-[#101D2C]">
            {formatPct(info.row.original.metrics2011.homeRetentionPct)}
          </span>
        ),
      }),
      colHelper.accessor((row) => row.metrics2011.maleOutflowPct ?? -1, {
        id: "maleOutflowPct",
        header: "Malé %",
        cell: (info) => (
          <span className="font-mono-data text-[#747C84]">
            {info.row.original.isNationalCapital
              ? "—"
              : formatPct(info.row.original.metrics2011.maleOutflowPct)}
          </span>
        ),
      }),
      colHelper.accessor((row) => row.metrics2008.livingListed ?? -1, {
        id: "roll2008",
        header: "2008 Roll",
        cell: (info) => (
          <span className="font-mono-data text-[#747C84]">
            {info.row.original.metrics2008.available
              ? formatNum(info.row.original.metrics2008.livingListed)
              : "UNLISTED"}
          </span>
        ),
      }),
      colHelper.display({
        id: "compareAction",
        header: "Pin",
        cell: (info) => {
          const slug = info.row.original.slug;
          const selected = compareSlugs.includes(slug);
          return (
            <button
              onClick={() => toggleCompare(slug)}
              className={`inline-flex items-center gap-1 border px-2 py-0.5 font-mono-data text-[10px] uppercase transition-colors ${
                selected
                  ? "border-[#477D88] bg-[#477D88] text-[#FFFFFF]"
                  : "border-[#DFE2DE] bg-[#F4F2EC] text-[#747C84] hover:border-[#101D2C] hover:text-[#101D2C]"
              }`}
            >
              {selected ? (
                <Check className="h-2.5 w-2.5" />
              ) : (
                <Plus className="h-2.5 w-2.5" />
              )}
              <span>{selected ? "PINNED" : "PIN"}</span>
            </button>
          );
        },
      }),
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [compareSlugs]
  );

  const table = useReactTable({
    data: filteredIslands,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: {
      pagination: { pageSize: 25 },
    },
  });

  const handleExportCSV = () => {
    const headers = [
      "slug",
      "atoll_code",
      "atoll_name",
      "island_name",
      "region",
      "constituencies",
      "lat",
      "lng",
      "voters_2011",
      "male_2011",
      "female_2011",
      "female_pct_2011",
      "youth_zh_2011",
      "youth_pct_2011",
      "households_2011",
      "ballots_hosted_2011",
      "home_retention_pct_2011",
      "male_outflow_pct_2011",
      "living_roll_2008",
      "eligible_18plus_2008",
      "off_island_pct_2008",
    ];
    const rows = filteredIslands.map((i) =>
      [
        i.slug,
        i.atollCode,
        `"${i.atollName}"`,
        `"${i.name}"`,
        `"${i.region}"`,
        `"${i.constituencies.join(";")}"`,
        i.lat,
        i.lng,
        i.metrics2011.registeredVoters,
        i.metrics2011.male,
        i.metrics2011.female,
        i.metrics2011.femalePct ?? "",
        i.metrics2011.youthCount,
        i.metrics2011.youthPct ?? "",
        i.metrics2011.householdsCount,
        i.metrics2011.ballotsHostedHere,
        i.metrics2011.homeRetentionPct ?? "",
        i.metrics2011.maleOutflowPct ?? "",
        i.metrics2008.livingListed ?? "",
        i.metrics2008.eligible18Plus ?? "",
        i.metrics2008.mobility?.offIslandPct ?? "",
      ].join(",")
    );
    downloadTextFile(
      "maldives_electoral_atlas_islands.csv",
      [headers.join(","), ...rows].join("\n"),
      "text/csv;charset=utf-8"
    );
  };

  const handleExportJSON = () => {
    downloadTextFile(
      "maldives_electoral_atlas_islands.json",
      JSON.stringify(filteredIslands, null, 2),
      "application/json"
    );
  };

  const comparedIslands = useMemo(
    () =>
      compareSlugs
        .map((s) => islandsData.find((i) => i.slug === s))
        .filter((x): x is IslandRecord => Boolean(x)),
    [compareSlugs]
  );

  // Strict palette: Ink Navy, Ocean, Signal, Mist
  const compareChartOption = useMemo<EChartsOption>(() => {
    const palette = [P.ink, P.ocean, P.signal, P.mist];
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
      grid: { left: 48, right: 24, top: 44, bottom: 30 },
      xAxis: {
        type: "category",
        data: [
          "FEMALE %",
          "YOUTH ZH %",
          "HOME BOX %",
          "MALÉ OUT %",
          "08 AWAY %",
        ],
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
        max: 100,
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
      tooltip: { trigger: "axis", axisPointer: { type: "shadow" } },
      series: comparedIslands.map((isl, idx) => ({
        name: isl.fullLabel.toUpperCase(),
        type: "bar" as const,
        barMaxWidth: 22,
        itemStyle: { color: palette[idx % palette.length] },
        data: [
          isl.metrics2011.femalePct ?? 0,
          isl.metrics2011.youthPct ?? 0,
          isl.metrics2011.homeRetentionPct ?? 0,
          isl.isNationalCapital ? 0 : isl.metrics2011.maleOutflowPct ?? 0,
          isl.metrics2008.mobility?.offIslandPct ?? 0,
        ],
      })),
    };
  }, [comparedIslands]);

  return (
    <div className="mx-auto max-w-[1400px] px-4 py-10 sm:px-6 lg:py-12">
      {/* HEADER */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#101D2C] pb-6">
        <div>
          <div className="flex items-center gap-2 font-mono-data text-[11px] font-medium uppercase tracking-[0.14em] text-[#477D88]">
            <PixelGlyph variant="stairs" color="#D6A65D" size={10} />
            <span>[STATISTICAL RESEARCH WORKBENCH]</span>
          </div>
          <h1 className="mt-3 text-4xl font-semibold tracking-tight text-[#101D2C] sm:text-5xl">
            Data Explorer &amp;{" "}
            <span className="font-editorial italic font-normal text-[#477D88]">
              Comparator
            </span>
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#747C84]">
            Query, sort, benchmark, and export verified aggregates across all
            196 canonical islands, 20 administrative atolls, and 78
            constituencies—with complete variable definitions and workbook
            hygiene notes.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={handleExportCSV}
            className="inline-flex items-center gap-2 border border-[#477D88] bg-[#477D88] px-4 py-2.5 font-mono-data text-xs font-medium uppercase tracking-wider text-[#FFFFFF] transition-colors hover:border-[#101D2C] hover:bg-[#101D2C]"
          >
            <Download className="h-3.5 w-3.5" />
            <span>CSV ({filteredIslands.length})</span>
          </button>
          <button
            onClick={handleExportJSON}
            className="inline-flex items-center gap-2 border border-[#101D2C] bg-[#FFFFFF] px-4 py-2.5 font-mono-data text-xs font-medium uppercase tracking-wider text-[#101D2C] transition-colors hover:border-[#477D88] hover:text-[#477D88]"
          >
            <Download className="h-3.5 w-3.5 text-[#477D88]" />
            <span>JSON</span>
          </button>
        </div>
      </div>

      {/* SHADCN/RADIX CUSTOMISED TABS */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="mt-4">
        <TabsList>
          <TabsTrigger value="islands">
            <span>01 · Island Ledger ({filteredIslands.length})</span>
          </TabsTrigger>
          <TabsTrigger value="compare">
            <span>02 · Side-by-Side Comparator ({compareSlugs.length}/4)</span>
          </TabsTrigger>
          <TabsTrigger value="dictionary">
            <span>03 · Definitions &amp; Audit Log</span>
          </TabsTrigger>
        </TabsList>

        {/* TAB 01: TANSTACK TABLE */}
        <TabsContent value="islands" className="space-y-5">
          <div className="grid grid-cols-1 gap-3 border border-[#DFE2DE] bg-[#ECEDE8] p-4 sm:grid-cols-2 lg:grid-cols-12">
            <div className="flex items-center gap-2 border border-[#DFE2DE] bg-[#FFFFFF] px-3 py-2 lg:col-span-5">
              <Search className="h-4 w-4 text-[#477D88]" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filter by island, atoll, or constituency code..."
                className="w-full bg-transparent text-xs text-[#101D2C] placeholder:text-[#747C84] focus:outline-none"
              />
              {search && (
                <button onClick={() => setSearch("")}>
                  <X className="h-3.5 w-3.5 text-[#747C84]" />
                </button>
              )}
            </div>

            <div className="lg:col-span-3">
              <select
                value={regionFilter}
                onChange={(e) => setRegionFilter(e.target.value)}
                aria-label="Filter by geographic region"
                className="w-full border border-[#DFE2DE] bg-[#FFFFFF] px-3 py-2 font-mono-data text-xs text-[#101D2C] focus:border-[#477D88] focus:outline-none"
              >
                <option value="ALL">ALL 7 ZONES</option>
                {REGIONS_ORDER.map((r) => (
                  <option key={r} value={r}>
                    {r.toUpperCase()}
                  </option>
                ))}
              </select>
            </div>

            <div className="lg:col-span-2">
              <select
                value={atollFilter}
                onChange={(e) => setAtollFilter(e.target.value)}
                aria-label="Filter by atoll"
                className="w-full border border-[#DFE2DE] bg-[#FFFFFF] px-3 py-2 font-mono-data text-xs text-[#101D2C] focus:border-[#477D88] focus:outline-none"
              >
                <option value="ALL">ALL 20 ATOLLS</option>
                {atollsData.map((a) => (
                  <option key={a.code} value={a.code}>
                    {a.code} · {a.name.toUpperCase()}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center justify-between gap-2 lg:col-span-2">
              <label className="flex cursor-pointer items-center gap-2 font-mono-data text-[11px] uppercase text-[#101D2C]">
                <input
                  type="checkbox"
                  checked={onlyCapitals}
                  onChange={(e) => setOnlyCapitals(e.target.checked)}
                  className="accent-[#477D88]"
                />
                <span>Capitals</span>
              </label>

              {(search ||
                regionFilter !== "ALL" ||
                atollFilter !== "ALL" ||
                onlyCapitals) && (
                <button
                  onClick={() => {
                    setSearch("");
                    setRegionFilter("ALL");
                    setAtollFilter("ALL");
                    setOnlyCapitals(false);
                  }}
                  className="font-mono-data text-[10.5px] uppercase text-[#477D88] hover:text-[#101D2C]"
                >
                  RESET
                </button>
              )}
            </div>
          </div>

          <div className="overflow-x-auto border border-[#DFE2DE] bg-[#FFFFFF]">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                {table.getHeaderGroups().map((hg) => (
                  <tr
                    key={hg.id}
                    className="border-b border-[#101D2C] bg-[#ECEDE8] font-mono-data text-[10px] font-medium uppercase tracking-[0.12em] text-[#747C84]"
                  >
                    {hg.headers.map((header, hIdx) => {
                      const canSort = header.column.getCanSort();
                      return (
                        <th
                          key={header.id}
                          onClick={
                            canSort
                              ? header.column.getToggleSortingHandler()
                              : undefined
                          }
                          className={`px-3 py-3 select-none ${
                            hIdx === 0 ? "sticky left-0 bg-[#ECEDE8]" : ""
                          } ${canSort ? "cursor-pointer hover:text-[#101D2C]" : ""}`}
                        >
                          <div className="inline-flex items-center gap-1">
                            {flexRender(
                              header.column.columnDef.header,
                              header.getContext()
                            )}
                            {canSort && (
                              <ArrowUpDown className="h-3 w-3 text-[#747C84]" />
                            )}
                          </div>
                        </th>
                      );
                    })}
                  </tr>
                ))}
              </thead>
              <tbody className="divide-y divide-[#ECEDE8]">
                {table.getRowModel().rows.map((row) => (
                  <tr key={row.id} className="group hover:bg-[#F4F2EC]">
                    {row.getVisibleCells().map((cell, cIdx) => (
                      <td
                        key={cell.id}
                        className={`px-3 py-2.5 ${
                          cIdx === 0
                            ? "sticky left-0 bg-[#FFFFFF] group-hover:bg-[#F4F2EC]"
                            : ""
                        }`}
                      >
                        {flexRender(
                          cell.column.columnDef.cell,
                          cell.getContext()
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border border-[#DFE2DE] bg-[#ECEDE8] px-4 py-2.5 font-mono-data text-[11px] text-[#747C84]">
            <span>
              DISPLAYING{" "}
              <strong className="text-[#101D2C]">
                {table.getRowModel().rows.length}
              </strong>{" "}
              OF{" "}
              <strong className="text-[#101D2C]">
                {filteredIslands.length}
              </strong>{" "}
              ISLANDS · PAGE {table.getState().pagination.pageIndex + 1}/
              {Math.max(1, table.getPageCount())}
            </span>

            <div className="flex items-center gap-2">
              <button
                onClick={() => table.previousPage()}
                disabled={!table.getCanPreviousPage()}
                className="border border-[#DFE2DE] bg-[#FFFFFF] px-3 py-1 text-[#101D2C] disabled:opacity-40"
              >
                PREV
              </button>
              <button
                onClick={() => table.nextPage()}
                disabled={!table.getCanNextPage()}
                className="border border-[#DFE2DE] bg-[#FFFFFF] px-3 py-1 text-[#101D2C] disabled:opacity-40"
              >
                NEXT
              </button>
            </div>
          </div>
        </TabsContent>

        {/* TAB 02: SIDE-BY-SIDE COMPARATOR */}
        <TabsContent value="compare" className="space-y-6">
          <div className="border border-[#DFE2DE] bg-[#ECEDE8] p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="font-mono-data text-xs font-medium uppercase tracking-wider text-[#101D2C]">
                  PINNED JURISDICTIONS (MAX 4)
                </div>
                <p className="mt-0.5 text-xs text-[#747C84]">
                  Select any canonical island below to benchmark demographic
                  cohorts and ballot retention ratios side by side.
                </p>
              </div>
              <select
                value=""
                onChange={(e) => {
                  if (e.target.value) toggleCompare(e.target.value);
                }}
                aria-label="Add island to comparator"
                className="border border-[#101D2C] bg-[#FFFFFF] px-3 py-1.5 font-mono-data text-xs text-[#101D2C] focus:outline-none"
              >
                <option value="">+ ADD / SWAP ISLAND...</option>
                {islandsData.map((i) => (
                  <option key={i.slug} value={i.slug}>
                    {i.fullLabel.toUpperCase()} ({formatNum(i.metrics2011.registeredVoters)})
                  </option>
                ))}
              </select>
            </div>

            <div className="mt-3 flex flex-wrap gap-2">
              {comparedIslands.map((isl) => (
                <span
                  key={isl.slug}
                  className="inline-flex items-center gap-2 border border-[#101D2C] bg-[#FFFFFF] px-3 py-1 font-mono-data text-xs font-medium text-[#101D2C]"
                >
                  <span>{isl.fullLabel}</span>
                  {comparedIslands.length > 1 && (
                    <button
                      onClick={() => toggleCompare(isl.slug)}
                      aria-label={`Remove ${isl.fullLabel}`}
                    >
                      <X className="h-3 w-3 text-[#747C84] hover:text-[#101D2C]" />
                    </button>
                  )}
                </span>
              ))}
            </div>
          </div>

          <div className="border border-[#DFE2DE] bg-[#FFFFFF] p-5 sm:p-6">
            <h3 className="mb-2 border-b border-[#ECEDE8] pb-2.5 font-mono-data text-xs font-medium uppercase tracking-[0.12em] text-[#101D2C]">
              Proportional Indicator Overlay (%)
            </h3>
            <EChart option={compareChartOption} height={320} />
          </div>

          <div className="overflow-x-auto border border-[#DFE2DE] bg-[#FFFFFF]">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#101D2C] bg-[#ECEDE8]">
                  <th className="p-3 font-mono-data text-[10px] font-medium uppercase tracking-wider text-[#747C84]">
                    Indicator
                  </th>
                  {comparedIslands.map((isl) => (
                    <th key={isl.slug} className="p-3 text-right">
                      <Link
                        href={`/islands/${isl.slug}`}
                        className="text-sm font-semibold text-[#101D2C] hover:text-[#477D88]"
                      >
                        {isl.fullLabel}
                      </Link>
                      <div className="font-mono-data text-[10px] font-normal text-[#747C84]">
                        {isl.atollName} · {isl.region}
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECEDE8] font-mono-data">
                <tr>
                  <td className="p-3 font-sans text-[#747C84]">
                    2011 Registered Voters
                  </td>
                  {comparedIslands.map((i) => (
                    <td key={i.slug} className="p-3 text-right font-medium text-[#101D2C]">
                      {formatNum(i.metrics2011.registeredVoters)}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-3 font-sans text-[#747C84]">National Rank</td>
                  {comparedIslands.map((i) => (
                    <td key={i.slug} className="p-3 text-right text-[#747C84]">
                      {i.nationalRank2011 ? `#${i.nationalRank2011}/195` : "—"}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-3 font-sans text-[#747C84]">
                    Ballots Hosted Locally
                  </td>
                  {comparedIslands.map((i) => (
                    <td key={i.slug} className="p-3 text-right font-medium text-[#477D88]">
                      {formatNum(i.metrics2011.ballotsHostedHere)}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-3 font-sans text-[#747C84]">
                    Registered Households
                  </td>
                  {comparedIslands.map((i) => (
                    <td key={i.slug} className="p-3 text-right text-[#101D2C]">
                      {formatNum(i.metrics2011.householdsCount)} (
                      {i.metrics2011.avgVotersPerHousehold ?? "—"})
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-3 font-sans text-[#747C84]">Female Share</td>
                  {comparedIslands.map((i) => (
                    <td key={i.slug} className="p-3 text-right text-[#101D2C]">
                      {formatPct(i.metrics2011.femalePct)}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-3 font-sans text-[#747C84]">Youth ZH Share</td>
                  {comparedIslands.map((i) => (
                    <td key={i.slug} className="p-3 text-right text-[#477D88]">
                      {formatPct(i.metrics2011.youthPct)}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-3 font-sans text-[#747C84]">Home Ballot %</td>
                  {comparedIslands.map((i) => (
                    <td key={i.slug} className="p-3 text-right text-[#101D2C]">
                      {formatPct(i.metrics2011.homeRetentionPct)}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-3 font-sans text-[#747C84]">
                    Outflow to Malé %
                  </td>
                  {comparedIslands.map((i) => (
                    <td key={i.slug} className="p-3 text-right text-[#747C84]">
                      {i.isNationalCapital
                        ? "—"
                        : formatPct(i.metrics2011.maleOutflowPct)}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-3 font-sans text-[#747C84]">2008 Living Roll</td>
                  {comparedIslands.map((i) => (
                    <td key={i.slug} className="p-3 text-right text-[#101D2C]">
                      {i.metrics2008.available
                        ? formatNum(i.metrics2008.livingListed)
                        : "UNLISTED"}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-3 font-sans text-[#747C84]">Constituency</td>
                  {comparedIslands.map((i) => (
                    <td key={i.slug} className="p-3 text-right text-[#747C84]">
                      {i.constituencies.join(", ") || "—"}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </TabsContent>

        {/* TAB 03: DICTIONARY & HYGIENE AUDIT */}
        <TabsContent value="dictionary">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            <div className="border border-[#DFE2DE] bg-[#FFFFFF] p-6 lg:col-span-7">
              <div className="font-mono-data text-[10px] uppercase tracking-[0.14em] text-[#477D88]">
                [SCHEMA REFERENCE]
              </div>
              <h2 className="mt-1 text-xl font-semibold text-[#101D2C]">
                Variable Definitions &amp; Field Dictionary
              </h2>
              <dl className="mt-4 divide-y divide-[#ECEDE8] text-xs">
                <div className="py-3.5">
                  <dt className="font-mono-data font-semibold text-[#101D2C]">
                    2011 REGISTERED VOTERS (ORIGIN ELECTORATE)
                  </dt>
                  <dd className="mt-1 leading-relaxed text-[#747C84]">
                    Count of registered voters whose permanent home island (
                    <code className="font-mono-data text-[#101D2C]">
                      ATL + ISLAND
                    </code>
                    ) in <code>voters.list.10apr.reg.260411.xlsx</code> maps to
                    the canonical island. Reconciles to 46,106 nationwide.
                  </dd>
                </div>
                <div className="py-3.5">
                  <dt className="font-mono-data font-semibold text-[#101D2C]">
                    BALLOTS HOSTED &amp; MALÉ OUTFLOW %
                  </dt>
                  <dd className="mt-1 leading-relaxed text-[#747C84]">
                    Derived from <code>REGISTERED IN</code>.{" "}
                    <em>Ballots Hosted</em> counts all voters nationwide
                    assigned to polling boxes on the island;{" "}
                    <em>Malé Outflow %</em> measures the share of an
                    outer-island&apos;s voters re-registered in Malé City.
                  </dd>
                </div>
                <div className="py-3.5">
                  <dt className="font-mono-data font-semibold text-[#101D2C]">
                    ELIGIBILITY VECTOR (GM · CN · PROV · SEAT · AR · ZH)
                  </dt>
                  <dd className="mt-1 leading-relaxed text-[#747C84]">
                    Six-segment vector encoding General Member (<code>GM</code>
                    ), National Council (<code>CN</code>), Decentralisation
                    Province/City, Constituency (<code>A01–U02</code>,{" "}
                    {constituenciesData.length} seats), Women&apos;s ballot (
                    <code>AR</code>), and Youth cohort (<code>ZH</code>).
                  </dd>
                </div>
                <div className="py-3.5">
                  <dt className="font-mono-data font-semibold text-[#101D2C]">
                    2007–2008 LIVING ROLL &amp; VERIFIED 18+ COHORT
                  </dt>
                  <dd className="mt-1 leading-relaxed text-[#747C84]">
                    Deduplicated individuals across the 2007–2008 island
                    subfolders and Malé DNR roll (excluding entries with a
                    recorded <code>Death Date</code>).
                  </dd>
                </div>
              </dl>
            </div>

            <div className="border border-[#DFE2DE] bg-[#ECEDE8] p-6 lg:col-span-5">
              <div className="font-mono-data text-[10px] uppercase tracking-[0.14em] text-[#477D88]">
                [AUDIT PROVENANCE]
              </div>
              <h2 className="mt-1 text-xl font-semibold text-[#101D2C]">
                Workbook Hygiene &amp; Canonicalisation Log
              </h2>
              <ul className="mt-4 space-y-3 text-xs leading-relaxed text-[#747C84]">
                <li>
                  <strong className="font-mono-data text-[#101D2C]">
                    FILES SCANNED:
                  </strong>{" "}
                  {nationalData.dataHygieneAudit.rawExcelFilesScanned} Excel
                  workbooks across 22 directories.
                </li>
                <li>
                  <strong className="font-mono-data text-[#101D2C]">
                    CANONICALISATION:
                  </strong>{" "}
                  {nationalData.dataHygieneAudit.rawCanonicalStrings2011} raw
                  spelling strings unified into{" "}
                  {nationalData.dataHygieneAudit.canonicalIslandsProduced}{" "}
                  canonical islands.
                </li>
                <li>
                  <strong className="font-mono-data text-[#101D2C]">
                    DEDUPLICATED FOLDER:
                  </strong>{" "}
                  {nationalData.dataHygieneAudit.deduplicatedMisplacedFolders.join(
                    "; "
                  )}
                </li>
                <li>
                  <strong className="font-mono-data text-[#101D2C]">
                    EXCLUDED CORRUPT / LOCKED:
                  </strong>{" "}
                  {nationalData.dataHygieneAudit.unreadableOrEmptyFiles.join(
                    "; "
                  )}
                </li>
                <li>
                  <strong className="font-mono-data text-[#101D2C]">
                    MERGED UNITS:
                  </strong>{" "}
                  {nationalData.dataHygieneAudit.mergedAdministrativeUnits.join(
                    "; "
                  )}
                </li>
              </ul>
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
