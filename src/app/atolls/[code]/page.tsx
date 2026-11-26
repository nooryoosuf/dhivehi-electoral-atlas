import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ArrowLeft, ArrowRight, Info } from "lucide-react";
import {
  atollsData,
  atollPolygonsGeoJSON,
  constituenciesData,
  getAtollByCodeOrSlug,
  getIslandsByAtoll,
  nationalData,
} from "@/lib/data";
import { formatCoord, formatNum, formatPct, formatSignedNum } from "@/lib/utils";
import { AtollCharts } from "@/components/profiles/AtollCharts";
import { CornerTicks, PixelGlyph, SectionKicker } from "@/components/ui/pixel";
import { SwissStatStrip } from "@/components/ui/animated-stat";
import { TechBadge } from "@/components/ui/primitives";

interface PageProps {
  params: Promise<{ code: string }>;
}

export async function generateStaticParams() {
  return atollsData.map((a) => ({ code: a.slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { code } = await params;
  const atoll = getAtollByCodeOrSlug(code);
  if (!atoll) return { title: "Atoll Not Found — Dhivehi Electoral Atlas" };
  return {
    title: `${atoll.code} · ${atoll.name} (${atoll.officialName}) — Dhivehi Electoral Atlas`,
    description: `Electoral profile, island rankings, voter mobility, and demographic baseline for ${atoll.name} Atoll (${atoll.officialName}), Maldives.`,
  };
}

export default async function AtollProfilePage({ params }: PageProps) {
  const { code } = await params;
  const atoll = getAtollByCodeOrSlug(code);
  if (!atoll) notFound();

  const islands = getIslandsByAtoll(atoll.code);
  const constituencies = constituenciesData.filter(
    (c) => c.atollCode === atoll.code
  );

  const prevAtoll = atollsData.find((a) => a.order === atoll.order - 1);
  const nextAtoll = atollsData.find((a) => a.order === atoll.order + 1);

  const polyFeat = atollPolygonsGeoJSON.features.find(
    (f) => f.properties.code === atoll.code
  );
  const [minLng, minLat, maxLng, maxLat] = atoll.bbox;
  const spanLng = Math.max(0.08, maxLng - minLng);
  const spanLat = Math.max(0.08, maxLat - minLat);
  const locW = 250;
  const locH = 210;
  const projLoc = (lng: number, lat: number): [number, number] => {
    const scale = Math.min((locW - 40) / spanLng, (locH - 36) / spanLat);
    const usedW = spanLng * scale;
    const usedH = spanLat * scale;
    const ox = (locW - usedW) / 2;
    const oy = (locH - usedH) / 2;
    return [
      Math.round(ox + (lng - minLng) * scale),
      Math.round(oy + (maxLat - lat) * scale),
    ];
  };
  const polyPath = polyFeat
    ? polyFeat.geometry.coordinates[0]
        .map(([lng, lat], i) => {
          const [x, y] = projLoc(lng, lat);
          return `${i === 0 ? "M" : "L"}${x},${y}`;
        })
        .join(" ") + " Z"
    : "";

  const m11 = atoll.metrics2011;
  const m08 = atoll.metrics2008;

  return (
    <div className="mx-auto max-w-[1400px] px-4 py-8 sm:px-6 lg:py-11">
      {/* Breadcrumb & Meridian Prev/Next */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#DFE2DE] pb-3.5 font-mono-data text-[11px]">
        <div className="flex items-center gap-2 text-[#747C84]">
          <Link href="/" className="hover:text-[#101D2C]">
            OVERVIEW
          </Link>
          <span>/</span>
          <Link href="/atolls" className="hover:text-[#101D2C]">
            ATOLLS
          </Link>
          <span>/</span>
          <span className="font-medium text-[#101D2C]">
            {atoll.code} · {atoll.name.toUpperCase()}
          </span>
        </div>

        <div className="flex items-center gap-4">
          {prevAtoll && (
            <Link
              href={`/atolls/${prevAtoll.slug}`}
              className="inline-flex items-center gap-1 text-[#747C84] hover:text-[#477D88]"
            >
              <ArrowLeft className="h-3 w-3" />
              <span>
                {prevAtoll.code} {prevAtoll.name.toUpperCase()}
              </span>
            </Link>
          )}
          {nextAtoll && (
            <Link
              href={`/atolls/${nextAtoll.slug}`}
              className="inline-flex items-center gap-1 text-[#747C84] hover:text-[#477D88]"
            >
              <span>
                {nextAtoll.code} {nextAtoll.name.toUpperCase()}
              </span>
              <ArrowRight className="h-3 w-3" />
            </Link>
          )}
        </div>
      </div>

      {/* ATOLL EDITORIAL HEADER + PIXEL CARTOGRAPHIC LOCATOR */}
      <section className="grid grid-cols-1 gap-8 py-8 lg:grid-cols-12">
        <div className="flex flex-col justify-between lg:col-span-8">
          <div>
            <div className="flex flex-wrap items-center gap-2 font-mono-data text-[11px] font-medium uppercase tracking-[0.14em] text-[#477D88]">
              <PixelGlyph variant="diamond" color="#D6A65D" size={9} />
              <span>MERIDIAN #{String(atoll.order).padStart(2, "0")}/20</span>
              <span className="text-[#B8C9C5]">/</span>
              <span>{atoll.region}</span>
              <span className="text-[#B8C9C5]">/</span>
              <span>RANK #{atoll.rank2011} BY VOTERS</span>
            </div>

            <div className="mt-3 flex flex-wrap items-baseline gap-4">
              <h1 className="text-4xl font-semibold tracking-tight text-[#101D2C] sm:text-5xl">
                {atoll.name} Atoll
              </h1>
              <span className="font-editorial italic text-2xl text-[#747C84] sm:text-3xl">
                {atoll.officialName}
              </span>
            </div>

            <div className="mt-2.5 flex flex-wrap items-center gap-4 text-xs text-[#747C84]">
              <span dir="rtl" className="text-sm text-[#101D2C]">
                {atoll.dhivehiName}
              </span>
              <span>·</span>
              <span className="font-mono-data">
                {formatCoord(atoll.center[1], atoll.center[0])}
              </span>
              <span>·</span>
              <span className="font-mono-data">
                CAPITAL: <strong className="text-[#101D2C]">{atoll.capital}</strong>
              </span>
            </div>

            <p className="mt-4 max-w-2xl text-sm leading-relaxed text-[#747C84]">
              {atoll.name} ({atoll.officialName}) encompasses{" "}
              <strong className="font-mono-data font-medium text-[#101D2C]">
                {atoll.islandCount}
              </strong>{" "}
              canonical islands across constituencies{" "}
              <strong className="font-mono-data font-medium text-[#101D2C]">
                {atoll.constituencies.join(", ")}
              </strong>
              . In the April 2011 registry, {atoll.name} records{" "}
              <strong className="font-mono-data font-medium text-[#101D2C]">
                {formatNum(m11.registeredVoters)}
              </strong>{" "}
              registered voters ({formatPct(m11.nationalSharePct)} of the
              national roll), with {formatPct(m11.homeRetentionPct)} casting
              ballots within their home island.
            </p>
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href={`/atlas?atoll=${atoll.code}`}
              className="inline-flex items-center gap-2 border border-[#477D88] bg-[#477D88] px-4 py-2.5 font-mono-data text-xs font-medium uppercase tracking-[0.12em] text-[#FFFFFF] transition-colors hover:border-[#101D2C] hover:bg-[#101D2C]"
            >
              <PixelGlyph variant="reticle" color="#FFFFFF" size={10} />
              <span>LOCATE {atoll.code} IN ATLAS</span>
            </Link>
            <Link
              href={`/explorer?atoll=${atoll.code}`}
              className="inline-flex items-center gap-2 border border-[#101D2C] bg-[#FFFFFF] px-4 py-2.5 font-mono-data text-xs font-medium uppercase tracking-[0.12em] text-[#101D2C] transition-colors hover:border-[#477D88] hover:text-[#477D88]"
            >
              <span>FILTER IN DATA EXPLORER</span>
            </Link>
          </div>
        </div>

        {/* Pixel-Quantized SVG Atoll Locator */}
        <CornerTicks className="flex flex-col lg:col-span-4">
          <div className="flex items-center justify-between border-b border-[#DFE2DE] bg-[#FFFFFF] px-3.5 py-2 font-mono-data text-[10px] uppercase tracking-[0.14em] text-[#747C84]">
            <span className="text-[#101D2C] font-medium">
              GEOMETRY · {atoll.code}
            </span>
            <span>{atoll.islandCount} NODES</span>
          </div>
          <div className="flex flex-1 items-center justify-center bg-[#ECEDE8] bg-pixel-matrix p-2">
            <svg viewBox={`0 0 ${locW} ${locH}`} className="h-[195px] w-full max-w-[250px]">
              {polyPath && (
                <path
                  d={polyPath}
                  fill="rgba(255, 255, 255, 0.8)"
                  stroke="#B8C9C5"
                  strokeWidth={1.1}
                />
              )}
              {(() => {
                const placedYs: number[] = [];
                return islands
                  .slice()
                  .sort((a, b) => b.lat - a.lat)
                  .map((isl) => {
                    const [cx, cy] = projLoc(isl.lng, isl.lat);
                    const sz = isl.isAtollCapital ? 7 : 5;
                    const half = Math.floor(sz / 2);
                    const canPlaceLabel = placedYs.every(
                      (py) => Math.abs(py - cy) >= 11
                    );
                    if (canPlaceLabel || isl.isAtollCapital) {
                      placedYs.push(cy);
                    }
                    return (
                      <g key={isl.slug} shapeRendering="crispEdges">
                        {isl.isAtollCapital && (
                          <rect
                            x={cx - half - 3}
                            y={cy - half - 3}
                            width={sz + 6}
                            height={sz + 6}
                            fill="none"
                            stroke="#D6A65D"
                            strokeWidth={1.2}
                          />
                        )}
                        <rect
                          x={cx - half}
                          y={cy - half}
                          width={sz}
                          height={sz}
                          fill={isl.isAtollCapital ? "#477D88" : "#101D2C"}
                        />
                        {(canPlaceLabel || isl.isAtollCapital) && (
                          <text
                            x={cx + half + 4}
                            y={cy + 3}
                            fontSize={8}
                            fill="#101D2C"
                            fontWeight={isl.isAtollCapital ? 600 : 400}
                            style={{ fontFamily: "var(--font-mono-tech)" }}
                          >
                            {isl.name}
                          </text>
                        )}
                      </g>
                    );
                  });
              })()}
            </svg>
          </div>
        </CornerTicks>
      </section>

      {/* OPEN TYPOGRAPHY-LED STATISTICAL STRIP */}
      <SwissStatStrip
        items={[
          {
            code: "01",
            label: "2011 Registered",
            value: m11.registeredVoters,
            sublabel: `${formatPct(m11.nationalSharePct)} of national roll`,
          },
          {
            code: "02",
            label: "Ballots Hosted",
            value: m11.ballotsHostedHere,
            tone: "ocean",
            sublabel: `Net shift ${formatSignedNum(m11.netBallotBalance)}`,
          },
          {
            code: "03",
            label: "Female Share",
            value: m11.femalePct,
            decimals: 1,
            suffix: "%",
            sublabel: `${formatNum(m11.female)} F / ${formatNum(m11.male)} M`,
          },
          {
            code: "04",
            label: "Youth Cohort ZH",
            value: m11.youthPct,
            decimals: 1,
            suffix: "%",
            tone: "ocean",
            sublabel: `Nat avg ${formatPct(nationalData.summary2011.youthPct)}`,
          },
          {
            code: "05",
            label: "2008 Living Roll",
            value: m08.livingListed,
            sublabel: `${m08.islandsCovered}/${m08.islandsTotal} islands (${m08.coveragePct}%)`,
          },
          {
            code: "06",
            label: "Votes / Turnout",
            textValue: "REGISTRY ONLY",
            tone: "muted",
            sublabel: "Post-ballot tallies absent",
          },
        ]}
      />

      {/* CHARTS SUITE */}
      <section className="py-12">
        <AtollCharts atoll={atoll} islands={islands} />
      </section>

      {/* CONSTITUENCY STRIP */}
      {constituencies.length > 0 && (
        <section className="py-6">
          <SectionKicker
            index="SEATS"
            label={`Constituency Breakdown · ${atoll.code}`}
            rightMeta={`${constituencies.length} CONSTITUENCIES`}
          />
          <div className="mt-5 grid grid-cols-1 border-t border-l border-[#DFE2DE] bg-[#FFFFFF] sm:grid-cols-2 lg:grid-cols-4">
            {constituencies.map((c) => (
              <div
                key={c.code}
                className="border-r border-b border-[#DFE2DE] p-4"
              >
                <div className="flex items-baseline justify-between border-b border-[#ECEDE8] pb-2 font-mono-data">
                  <span className="text-xs font-semibold text-[#477D88]">
                    SEAT {c.code}
                  </span>
                  <span className="text-xs font-medium text-[#101D2C]">
                    {formatNum(c.voters)}
                  </span>
                </div>
                <div className="mt-2 flex justify-between font-mono-data text-[10.5px] text-[#747C84]">
                  <span>F: {formatPct(c.femalePct)}</span>
                  <span>ZH: {formatPct(c.youthPct)}</span>
                </div>
                <div className="mt-2 text-[11px] text-[#747C84]">
                  {c.islands
                    .map((i) => i.name.replace(`${atoll.code}. `, ""))
                    .join(", ")}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* COMPLETE ISLAND TABLE */}
      <section className="py-8">
        <SectionKicker
          index="TABLE"
          label={`Complete Island Electoral Ledger · ${atoll.name}`}
          rightMeta={`${islands.length} CANONICAL ISLANDS`}
        />

        <div className="mt-5 overflow-x-auto border border-[#DFE2DE] bg-[#FFFFFF]">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[#101D2C] bg-[#ECEDE8] font-mono-data text-[10px] font-medium uppercase tracking-[0.12em] text-[#747C84]">
                <th className="py-3 pl-4 pr-2">#</th>
                <th className="sticky left-0 bg-[#ECEDE8] px-3 py-3">Island</th>
                <th className="px-3 py-3">Seat</th>
                <th className="px-3 py-3 text-right">2011 Voters</th>
                <th className="px-3 py-3 text-right">Houses</th>
                <th className="px-3 py-3 text-right">Hosted</th>
                <th className="px-3 py-3 text-right">Home %</th>
                <th className="px-3 py-3 text-right">Malé %</th>
                <th className="px-3 py-3 text-right">Youth ZH</th>
                <th className="px-3 py-3 text-right">Female</th>
                <th className="py-3 pl-3 pr-4 text-right">2008 Roll</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ECEDE8]">
              {islands.map((isl, idx) => (
                <tr key={isl.slug} className="group hover:bg-[#F4F2EC]">
                  <td className="py-2.5 pl-4 pr-2 font-mono-data text-[11px] text-[#747C84]">
                    {String(idx + 1).padStart(2, "0")}
                  </td>
                  <td className="sticky left-0 bg-[#FFFFFF] px-3 py-2.5 group-hover:bg-[#F4F2EC]">
                    <div className="flex items-center gap-2">
                      <Link
                        href={`/islands/${isl.slug}`}
                        className="font-medium text-[#101D2C] hover:text-[#477D88] hover:underline"
                      >
                        {isl.name}
                      </Link>
                      {isl.isAtollCapital && (
                        <TechBadge tone="ocean">CAP</TechBadge>
                      )}
                      {isl.status === "resettled" && (
                        <TechBadge tone="signal">RESETTLED</TechBadge>
                      )}
                    </div>
                  </td>
                  <td className="px-3 py-2.5 font-mono-data text-[11px] text-[#747C84]">
                    {isl.constituencies.join(", ") || "—"}
                  </td>
                  <td className="px-3 py-2.5 text-right font-mono-data font-medium text-[#101D2C]">
                    {isl.metrics2011.available
                      ? formatNum(isl.metrics2011.registeredVoters)
                      : "—"}
                  </td>
                  <td className="px-3 py-2.5 text-right font-mono-data text-[#747C84]">
                    {isl.metrics2011.available
                      ? formatNum(isl.metrics2011.householdsCount)
                      : "—"}
                  </td>
                  <td className="px-3 py-2.5 text-right font-mono-data text-[#477D88]">
                    {isl.metrics2011.available
                      ? formatNum(isl.metrics2011.ballotsHostedHere)
                      : "—"}
                  </td>
                  <td className="px-3 py-2.5 text-right font-mono-data text-[#101D2C]">
                    {formatPct(isl.metrics2011.homeRetentionPct)}
                  </td>
                  <td className="px-3 py-2.5 text-right font-mono-data text-[#101D2C]">
                    {isl.isNationalCapital
                      ? "—"
                      : formatPct(isl.metrics2011.maleOutflowPct)}
                  </td>
                  <td className="px-3 py-2.5 text-right font-mono-data text-[#477D88]">
                    {formatPct(isl.metrics2011.youthPct)}
                  </td>
                  <td className="px-3 py-2.5 text-right font-mono-data text-[#747C84]">
                    {formatPct(isl.metrics2011.femalePct)}
                  </td>
                  <td className="py-2.5 pl-3 pr-4 text-right font-mono-data text-[#747C84]">
                    {isl.metrics2008.available
                      ? formatNum(isl.metrics2008.livingListed)
                      : "UNLISTED"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-5 flex items-start gap-2.5 border-l-2 border-[#477D88] bg-[#ECEDE8] p-3.5 text-xs text-[#747C84]">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#477D88]" />
          <div>
            <strong className="font-medium text-[#101D2C]">
              Source Provenance:
            </strong>{" "}
            Aggregated directly from{" "}
            <code className="font-mono-data text-[11px] text-[#101D2C]">
              voters.list.10apr.reg.260411.xlsx
            </code>{" "}
            and the {atoll.name} 2007–2008 island registry workbooks. Islands
            absent from the 2008 folder are marked{" "}
            <span className="font-mono-data">UNLISTED</span> rather than
            assumed zero.
          </div>
        </div>
      </section>
    </div>
  );
}
