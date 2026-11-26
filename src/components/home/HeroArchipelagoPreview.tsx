"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowUpRight } from "lucide-react";
import { atollsData, atollPolygonsGeoJSON, islandsData } from "@/lib/data";
import type { IslandRecord } from "@/lib/types";
import { formatCoord, formatNum, formatPct } from "@/lib/utils";
import { CornerTicks, PixelGlyph } from "@/components/ui/pixel";

const MIN_LAT = -0.82;
const MAX_LAT = 7.22;
const MIN_LNG = 72.55;
const MAX_LNG = 73.88;

const SVG_W = 304;
const SVG_H = 600;

function project(lng: number, lat: number): [number, number] {
  const x = ((lng - MIN_LNG) / (MAX_LNG - MIN_LNG)) * (SVG_W - 72) + 36;
  const y = ((MAX_LAT - lat) / (MAX_LAT - MIN_LAT)) * (SVG_H - 36) + 18;
  return [Math.round(x), Math.round(y)];
}

export function HeroArchipelagoPreview() {
  const router = useRouter();
  const defaultIsland = useMemo(
    () => islandsData.find((i) => i.slug === "k-male-city") || islandsData[0],
    []
  );
  const [hoveredIsland, setHoveredIsland] = useState<IslandRecord>(defaultIsland);
  const [hoveredAtollCode, setHoveredAtollCode] = useState<string | null>(null);

  const polygonPaths = useMemo(() => {
    return atollPolygonsGeoJSON.features.map((feat) => {
      const ring = feat.geometry.coordinates[0];
      const d =
        ring
          .map(([lng, lat], idx) => {
            const [x, y] = project(lng, lat);
            return `${idx === 0 ? "M" : "L"}${x},${y}`;
          })
          .join(" ") + " Z";
      return {
        code: feat.properties.code,
        slug: feat.properties.slug,
        d,
      };
    });
  }, []);

  const equatorY = project(73.0, 0)[1];

  const labeledAtolls = useMemo(() => {
    const pick = new Set(["HA", "HDh", "R", "B", "Lh", "K", "ADh", "L", "GDh", "Gn", "S"]);
    return atollsData
      .filter((a) => pick.has(a.code))
      .map((a) => {
        const [cx, cy] = project(a.center[0], a.center[1]);
        const alignRight = a.center[0] >= 73.18;
        return { ...a, cx, cy, alignRight };
      });
  }, []);

  return (
    <CornerTicks className="flex flex-col">
      {/* Technical Plate Header */}
      <div className="flex items-center justify-between border-b border-[#DFE2DE] bg-[#FFFFFF] px-4 py-2.5">
        <div className="flex items-center gap-2">
          <PixelGlyph variant="reticle" color="#477D88" size={11} />
          <div>
            <div className="font-mono-data text-[10px] font-medium uppercase tracking-[0.14em] text-[#477D88]">
              PLATE 01 · MERIDIAN PROJECTION
            </div>
            <div className="text-xs text-[#747C84]">
              Interactive index · Hover node or select to inspect
            </div>
          </div>
        </div>
        <Link
          href="/atlas"
          className="inline-flex items-center gap-1 border border-[#101D2C] bg-[#101D2C] px-2.5 py-1 font-mono-data text-[10px] font-medium uppercase tracking-wider text-[#FFFFFF] transition-colors hover:border-[#477D88] hover:bg-[#477D88]"
        >
          OPEN ATLAS <ArrowUpRight className="h-3 w-3" />
        </Link>
      </div>

      {/* Cartographic Canvas + Live Telemetry Panel */}
      <div className="grid grid-cols-1 sm:grid-cols-12">
        <div className="relative flex items-center justify-center bg-[#ECEDE8] bg-pixel-matrix py-3 sm:col-span-7 sm:border-r sm:border-[#DFE2DE]">
          <svg
            viewBox={`0 0 ${SVG_W} ${SVG_H}`}
            className="h-[440px] w-full max-w-[296px] select-none sm:h-[500px]"
            role="img"
            aria-label="Interactive pixel-cartographic map of the 20 Maldives atolls and 196 islands"
          >
            {/* Latitude Graticules */}
            {[7, 5, 3, 1, -0.5].map((lat) => {
              const [, gy] = project(73, lat);
              return (
                <g key={lat}>
                  <line
                    x1={8}
                    y1={gy}
                    x2={SVG_W - 8}
                    y2={gy}
                    stroke="#DFE2DE"
                    strokeWidth={1}
                    shapeRendering="crispEdges"
                  />
                  <text
                    x={10}
                    y={gy - 4}
                    fontSize={7.5}
                    fill="#747C84"
                    style={{ fontFamily: "var(--font-mono-tech)" }}
                  >
                    {lat > 0 ? `0${lat}°N` : `0.5°S`}
                  </text>
                </g>
              );
            })}

            {/* Equator Signal Line */}
            <line
              x1={8}
              y1={equatorY}
              x2={SVG_W - 8}
              y2={equatorY}
              stroke="#D6A65D"
              strokeWidth={1}
              strokeDasharray="3,3"
              shapeRendering="crispEdges"
            />
            <text
              x={SVG_W - 10}
              y={equatorY - 4}
              textAnchor="end"
              fontSize={7.5}
              fontWeight={600}
              fill="#101D2C"
              style={{ fontFamily: "var(--font-mono-tech)" }}
            >
              EQ 00°00′
            </text>

            {/* Atoll Lagoon Envelopes */}
            {polygonPaths.map((poly) => {
              const isHighlighted =
                hoveredAtollCode === poly.code ||
                hoveredIsland?.atollCode === poly.code;
              return (
                <path
                  key={poly.code}
                  d={poly.d}
                  fill={
                    isHighlighted
                      ? "rgba(71, 125, 136, 0.18)"
                      : "rgba(255, 255, 255, 0.72)"
                  }
                  stroke={isHighlighted ? "#477D88" : "#B8C9C5"}
                  strokeWidth={isHighlighted ? 1.2 : 0.9}
                  className="cursor-pointer transition-colors duration-150"
                  onMouseEnter={() => setHoveredAtollCode(poly.code)}
                  onMouseLeave={() => setHoveredAtollCode(null)}
                  onClick={() => router.push(`/atolls/${poly.slug}`)}
                />
              );
            })}

            {/* Monospaced Atoll Callouts */}
            {labeledAtolls.map((a) => (
              <text
                key={a.code}
                x={a.alignRight ? Math.min(SVG_W - 12, a.cx + 22) : Math.max(28, a.cx - 22)}
                y={a.cy + 3}
                textAnchor={a.alignRight ? "start" : "end"}
                fontSize={8}
                fontWeight={600}
                fill={hoveredIsland?.atollCode === a.code ? "#101D2C" : "#747C84"}
                style={{ fontFamily: "var(--font-mono-tech)" }}
                className="pointer-events-none"
              >
                {a.code}
              </text>
            ))}

            {/* 196 Canonical Islands as Crisp Pixel-Quantized Nodes */}
            {islandsData.map((isl) => {
              const [cx, cy] = project(isl.lng, isl.lat);
              const voters = isl.metrics2011.registeredVoters;
              const size =
                voters >= 2000
                  ? 7
                  : voters >= 700
                  ? 5
                  : voters >= 250
                  ? 4
                  : 3;
              const half = Math.floor(size / 2);
              const isSelected = hoveredIsland?.slug === isl.slug;

              return (
                <g key={isl.slug}>
                  {/* Subtle Pixel Target Reticle on Active Island */}
                  {isSelected && (
                    <g shapeRendering="crispEdges">
                      <rect
                        x={cx - half - 4}
                        y={cy - half - 4}
                        width={size + 8}
                        height={size + 8}
                        fill="none"
                        stroke="#D6A65D"
                        strokeWidth={1.5}
                      />
                    </g>
                  )}
                  <rect
                    x={cx - half}
                    y={cy - half}
                    width={size}
                    height={size}
                    shapeRendering="crispEdges"
                    fill={
                      isSelected
                        ? "#D6A65D"
                        : isl.isNationalCapital
                        ? "#D6A65D"
                        : isl.isAtollCapital
                        ? "#477D88"
                        : "#101D2C"
                    }
                    className="cursor-pointer"
                    onMouseEnter={() => setHoveredIsland(isl)}
                    onClick={() => router.push(`/islands/${isl.slug}`)}
                  />
                </g>
              );
            })}
          </svg>
        </div>

        {/* Right Telemetry Column */}
        <div className="flex flex-col justify-between bg-[#FFFFFF] p-4 sm:col-span-5">
          <div>
            <div className="flex items-center justify-between font-mono-data text-[10px] uppercase tracking-[0.12em] text-[#747C84]">
              <span>ACTIVE NODE</span>
              <span className="text-[#477D88]">
                {hoveredIsland.nationalRank2011
                  ? `#${String(hoveredIsland.nationalRank2011).padStart(3, "0")}/195`
                  : "2008 ROLL"}
              </span>
            </div>

            <div className="mt-2.5 border-b border-[#DFE2DE] pb-3">
              <div className="flex items-baseline justify-between gap-2">
                <h3 className="text-lg font-semibold tracking-tight text-[#101D2C]">
                  {hoveredIsland.fullLabel}
                </h3>
                {hoveredIsland.dhivehiName && (
                  <span className="text-sm text-[#747C84]" dir="rtl">
                    {hoveredIsland.dhivehiName}
                  </span>
                )}
              </div>
              <div className="mt-0.5 text-xs text-[#747C84]">
                {hoveredIsland.atollName} · {hoveredIsland.atollOfficialName}
              </div>
              <div className="mt-1.5 font-mono-data text-[10.5px] text-[#477D88]">
                {formatCoord(hoveredIsland.lat, hoveredIsland.lng)}
              </div>
            </div>

            <dl className="mt-3 space-y-2 text-xs">
              <div className="flex items-baseline justify-between border-b border-[#ECEDE8] pb-1.5">
                <dt className="text-[#747C84]">2011 Voters</dt>
                <dd className="font-mono-data font-medium text-[#101D2C]">
                  {hoveredIsland.metrics2011.available
                    ? formatNum(hoveredIsland.metrics2011.registeredVoters)
                    : "—"}
                </dd>
              </div>
              <div className="flex items-baseline justify-between border-b border-[#ECEDE8] pb-1.5">
                <dt className="text-[#747C84]">2008 Living Roll</dt>
                <dd className="font-mono-data font-medium text-[#101D2C]">
                  {hoveredIsland.metrics2008.available
                    ? formatNum(hoveredIsland.metrics2008.livingListed)
                    : "UNLISTED"}
                </dd>
              </div>
              <div className="flex items-baseline justify-between border-b border-[#ECEDE8] pb-1.5">
                <dt className="text-[#747C84]">Youth (ZH)</dt>
                <dd className="font-mono-data font-medium text-[#477D88]">
                  {formatPct(hoveredIsland.metrics2011.youthPct)}
                </dd>
              </div>
              <div className="flex items-baseline justify-between border-b border-[#ECEDE8] pb-1.5">
                <dt className="text-[#747C84]">Female Share</dt>
                <dd className="font-mono-data font-medium text-[#101D2C]">
                  {formatPct(hoveredIsland.metrics2011.femalePct)}
                </dd>
              </div>
              <div className="flex items-baseline justify-between border-b border-[#ECEDE8] pb-1.5">
                <dt className="text-[#747C84]">Hosted Ballots</dt>
                <dd className="font-mono-data font-medium text-[#101D2C]">
                  {formatNum(hoveredIsland.metrics2011.ballotsHostedHere)}
                </dd>
              </div>
              <div className="flex items-baseline justify-between">
                <dt className="text-[#747C84]">Home Ballot %</dt>
                <dd className="font-mono-data font-medium text-[#101D2C]">
                  {formatPct(hoveredIsland.metrics2011.homeRetentionPct)}
                </dd>
              </div>
            </dl>
          </div>

          <div className="mt-5 space-y-1.5 border-t border-[#DFE2DE] pt-3">
            <Link
              href={`/islands/${hoveredIsland.slug}`}
              className="flex w-full items-center justify-between border border-[#101D2C] bg-[#F4F2EC] px-3 py-2 font-mono-data text-[11px] font-medium uppercase tracking-wider text-[#101D2C] transition-colors hover:border-[#477D88] hover:bg-[#477D88] hover:text-[#FFFFFF]"
            >
              <span>INSPECT {hoveredIsland.name}</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
            <Link
              href={`/atolls/${hoveredIsland.atollCode.toLowerCase()}`}
              className="flex w-full items-center justify-between border border-[#DFE2DE] bg-[#FFFFFF] px-3 py-1.5 font-mono-data text-[10.5px] text-[#747C84] transition-colors hover:border-[#101D2C] hover:text-[#101D2C]"
            >
              <span>ATOLL DOSSIER</span>
              <span>[{hoveredIsland.atollCode}]</span>
            </Link>
          </div>
        </div>
      </div>
    </CornerTicks>
  );
}
