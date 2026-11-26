import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { AlertCircle, FileSpreadsheet, Info, Scale } from "lucide-react";
import {
  getAtollByCodeOrSlug,
  getIslandBySlug,
  getIslandsByAtoll,
  getPeerIslandsByScale,
  islandsData,
  nationalData,
} from "@/lib/data";
import { formatCoord, formatNum, formatPct } from "@/lib/utils";
import { IslandCharts } from "@/components/profiles/IslandCharts";
import { PixelGlyph, SectionKicker } from "@/components/ui/pixel";
import { SwissStatStrip } from "@/components/ui/animated-stat";
import { TechBadge } from "@/components/ui/primitives";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
  return islandsData.map((i) => ({ slug: i.slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const island = getIslandBySlug(slug);
  if (!island) return { title: "Island Not Found — Dhivehi Electoral Atlas" };
  return {
    title: `${island.fullLabel} (${island.atollName}) — Dhivehi Electoral Atlas`,
    description: `Standardised electoral statistics, registered voters, ballot re-registration mobility, demographic baseline, and source provenance for ${island.fullLabel}, Maldives.`,
  };
}

export default async function IslandProfilePage({ params }: PageProps) {
  const { slug } = await params;
  const island = getIslandBySlug(slug);
  if (!island) notFound();

  const parentAtoll = getAtollByCodeOrSlug(island.atollCode);
  const sisterIslands = getIslandsByAtoll(island.atollCode);
  const peerIslands = getPeerIslandsByScale(island, 5);

  const m11 = island.metrics2011;
  const m08 = island.metrics2008;

  return (
    <div className="mx-auto max-w-[1400px] px-4 py-8 sm:px-6 lg:py-11">
      {/* Breadcrumb */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DFE2DE] pb-3.5 font-mono-data text-[11px]">
        <div className="flex items-center gap-2 text-[#747C84]">
          <Link href="/" className="hover:text-[#101D2C]">
            OVERVIEW
          </Link>
          <span>/</span>
          <Link href="/atolls" className="hover:text-[#101D2C]">
            ATOLLS
          </Link>
          <span>/</span>
          <Link
            href={`/atolls/${island.atollCode.toLowerCase()}`}
            className="hover:text-[#101D2C]"
          >
            {island.atollCode} · {island.atollName.toUpperCase()}
          </Link>
          <span>/</span>
          <span className="font-medium text-[#101D2C]">
            {island.name.toUpperCase()}
          </span>
        </div>

        <div className="text-[#477D88]">
          WGS84 · {formatCoord(island.lat, island.lng)}
        </div>
      </div>

      {/* ISLAND SWISS HEADER */}
      <section className="py-8">
        <div className="flex flex-wrap items-start justify-between gap-6">
          <div>
            <div className="flex flex-wrap items-center gap-2 font-mono-data text-[11px] font-medium uppercase tracking-[0.14em] text-[#477D88]">
              <PixelGlyph variant="beacon" color="#D6A65D" size={9} />
              <span>
                {island.atollCode} · {island.atollName} ({island.atollOfficialName})
              </span>
              {island.constituencies.length > 0 && (
                <>
                  <span className="text-[#B8C9C5]">/</span>
                  <span>SEAT {island.constituencies.join(", ")}</span>
                </>
              )}
              {island.isAtollCapital && (
                <TechBadge tone="ocean">ATOLL CAPITAL</TechBadge>
              )}
              {island.isNationalCapital && (
                <TechBadge tone="signal">NATIONAL CAPITAL</TechBadge>
              )}
              {island.status === "resettled" && (
                <TechBadge tone="mist">HISTORICAL RESETTLED ROLL</TechBadge>
              )}
            </div>

            <div className="mt-3 flex flex-wrap items-baseline gap-4">
              <h1 className="text-4xl font-semibold tracking-tight text-[#101D2C] sm:text-5xl">
                {island.fullLabel}
              </h1>
              {island.dhivehiName && (
                <span className="text-2xl text-[#747C84]" dir="rtl">
                  {island.dhivehiName}
                </span>
              )}
            </div>

            {island.statusNote && (
              <div className="mt-3 inline-flex items-center gap-2 border-l-2 border-[#D6A65D] bg-[#ECEDE8] px-3 py-1.5 text-xs text-[#101D2C]">
                <AlertCircle className="h-3.5 w-3.5 text-[#477D88]" />
                <span>{island.statusNote}</span>
              </div>
            )}
          </div>

          <div className="flex flex-wrap gap-2.5">
            <Link
              href={`/atlas?island=${island.slug}`}
              className="inline-flex items-center gap-2 border border-[#477D88] bg-[#477D88] px-4 py-2.5 font-mono-data text-xs font-medium uppercase tracking-[0.12em] text-[#FFFFFF] transition-colors hover:border-[#101D2C] hover:bg-[#101D2C]"
            >
              <PixelGlyph variant="reticle" color="#FFFFFF" size={10} />
              <span>LOCATE ON ATLAS</span>
            </Link>
            <Link
              href={`/explorer?compare=${island.slug}`}
              className="inline-flex items-center gap-2 border border-[#101D2C] bg-[#FFFFFF] px-4 py-2.5 font-mono-data text-xs font-medium uppercase tracking-[0.12em] text-[#101D2C] transition-colors hover:border-[#477D88] hover:text-[#477D88]"
            >
              <Scale className="h-3.5 w-3.5 text-[#477D88]" />
              <span>PIN TO COMPARATOR</span>
            </Link>
          </div>
        </div>
      </section>

      {/* OPEN TYPOGRAPHY-LED STATISTICAL STRIP */}
      <SwissStatStrip
        items={[
          {
            code: "01",
            label: "2011 Voters",
            value: m11.available ? m11.registeredVoters : null,
            sublabel: island.nationalRank2011
              ? `Nat #${island.nationalRank2011} · ${island.atollCode} #${island.atollRank2011}`
              : "2008 Roll Only",
          },
          {
            code: "02",
            label: "Ballots Hosted",
            value: m11.available ? m11.ballotsHostedHere : null,
            tone: "ocean",
            sublabel:
              m11.inflowFromOtherIslands > 0
                ? `+${formatNum(m11.inflowFromOtherIslands)} non-native`
                : `Home ${formatPct(m11.homeRetentionPct)}`,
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
            label: "Youth (ZH)",
            value: m11.youthPct,
            decimals: 1,
            suffix: "%",
            tone: "ocean",
            sublabel: `${formatNum(m11.youthCount)} ZH · ${formatNum(m11.nationalCouncilCount)} CN`,
          },
          {
            code: "05",
            label: "Households",
            value: m11.available ? m11.householdsCount : null,
            sublabel: `Mean ${m11.avgVotersPerHousehold ?? "—"}/house`,
          },
          {
            code: "06",
            label: "2008 Living Roll",
            value: m08.available ? m08.livingListed : null,
            fallback: "UNLISTED",
            sublabel: m08.available
              ? `${formatNum(m08.eligible18Plus)} verified 18+`
              : "Absent in 2008 folder",
          },
        ]}
      />

      {/* CHARTS SECTION */}
      <section className="py-12">
        <IslandCharts island={island} sisterIslands={sisterIslands} />
      </section>

      {/* WARDS + 2008 BASELINE + BENCHMARKS + PROVENANCE */}
      <section className="grid grid-cols-1 gap-8 border-t border-[#DFE2DE] py-10 lg:grid-cols-12">
        <div className="space-y-8 lg:col-span-7">
          {m11.wards.length > 0 && (
            <div className="border border-[#DFE2DE] bg-[#FFFFFF] p-5 sm:p-6">
              <div className="font-mono-data text-[10px] uppercase tracking-[0.14em] text-[#477D88]">
                [SUB-ISLAND DISTRICTS / AVAH]
              </div>
              <h2 className="mt-1 text-lg font-semibold text-[#101D2C]">
                Ward Breakdown (2011 Registry)
              </h2>
              <div className="mt-4 space-y-3">
                {m11.wards.map((w) => (
                  <div key={w.name} className="text-xs">
                    <div className="flex justify-between pb-1">
                      <span className="font-medium text-[#101D2C]">{w.name}</span>
                      <span className="font-mono-data text-[#747C84]">
                        {formatNum(w.voters)} ({formatPct(w.pct)})
                      </span>
                    </div>
                    <div className="h-[6px] w-full bg-[#ECEDE8]">
                      <div
                        className="h-full bg-[#477D88]"
                        style={{ width: `${Math.min(100, w.pct)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 2007–2008 Baseline & Residency */}
          <div className="border border-[#DFE2DE] bg-[#FFFFFF] p-5 sm:p-6">
            <div className="font-mono-data text-[10px] uppercase tracking-[0.14em] text-[#477D88]">
              [HISTORICAL BASELINE · 2007–2008]
            </div>
            <h2 className="mt-1 text-lg font-semibold text-[#101D2C]">
              Island Electoral Roll &amp; Field Mobility
            </h2>

            {m08.available ? (
              <>
                <div className="mt-4 grid grid-cols-2 gap-4 border-y border-[#DFE2DE] py-4 sm:grid-cols-4 font-mono-data">
                  <div>
                    <div className="text-[9.5px] uppercase text-[#747C84]">
                      TOTAL LISTED
                    </div>
                    <div className="mt-1 text-base font-medium text-[#101D2C]">
                      {formatNum(m08.totalListed)}
                    </div>
                    <div className="text-[10px] text-[#747C84]">
                      -{formatNum(m08.deceasedExcluded)} deceased
                    </div>
                  </div>
                  <div className="sm:border-l sm:border-[#DFE2DE] sm:pl-3">
                    <div className="text-[9.5px] uppercase text-[#747C84]">
                      VERIFIED 18+
                    </div>
                    <div className="mt-1 text-base font-medium text-[#477D88]">
                      {formatNum(m08.eligible18Plus)}
                    </div>
                    <div className="text-[10px] text-[#747C84]">
                      {formatNum(m08.dobKnownCount)} DOBs
                    </div>
                  </div>
                  <div className="sm:border-l sm:border-[#DFE2DE] sm:pl-3">
                    <div className="text-[9.5px] uppercase text-[#747C84]">
                      FIELD CHECKED
                    </div>
                    <div className="mt-1 text-base font-medium text-[#101D2C]">
                      {formatPct(m08.checkedPct)}
                    </div>
                    <div className="text-[10px] text-[#747C84]">
                      {formatNum(m08.checkedCount)} rows
                    </div>
                  </div>
                  <div className="sm:border-l sm:border-[#DFE2DE] sm:pl-3">
                    <div className="text-[9.5px] uppercase text-[#747C84]">
                      OFF-ISLAND %
                    </div>
                    <div className="mt-1 text-base font-medium text-[#D6A65D]">
                      {formatPct(m08.mobility?.offIslandPct)}
                    </div>
                    <div className="text-[10px] text-[#747C84]">
                      {formatNum(m08.mobility?.offIslandCount)} away
                    </div>
                  </div>
                </div>

                {m08.mobility && (
                  <div className="mt-4">
                    <div className="font-mono-data text-[10px] uppercase tracking-wider text-[#747C84]">
                      ENUMERATION RESIDENCY PARTITION
                    </div>
                    <div className="mt-2 grid grid-cols-5 border border-[#DFE2DE] bg-[#F4F2EC] divide-x divide-[#DFE2DE] text-center font-mono-data text-xs">
                      <div className="py-2.5 px-1">
                        <div className="text-[9.5px] text-[#747C84]">HOME</div>
                        <div className="mt-0.5 font-medium text-[#101D2C]">
                          {formatNum(m08.mobility.onIsland)}
                        </div>
                      </div>
                      <div className="py-2.5 px-1">
                        <div className="text-[9.5px] text-[#747C84]">MALÉ</div>
                        <div className="mt-0.5 font-medium text-[#101D2C]">
                          {formatNum(m08.mobility.inMale)}
                        </div>
                      </div>
                      <div className="py-2.5 px-1">
                        <div className="text-[9.5px] text-[#747C84]">RESORT</div>
                        <div className="mt-0.5 font-medium text-[#477D88]">
                          {formatNum(m08.mobility.inResort)}
                        </div>
                      </div>
                      <div className="py-2.5 px-1">
                        <div className="text-[9.5px] text-[#747C84]">OTHER</div>
                        <div className="mt-0.5 font-medium text-[#101D2C]">
                          {formatNum(m08.mobility.inOtherIsland)}
                        </div>
                      </div>
                      <div className="py-2.5 px-1">
                        <div className="text-[9.5px] text-[#747C84]">ABROAD</div>
                        <div className="mt-0.5 font-medium text-[#101D2C]">
                          {formatNum(m08.mobility.abroad)}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {m08.qualityNote && (
                  <div className="mt-4 border-l-2 border-[#D6A65D] bg-[#F4F2EC] p-2.5 text-[11px] text-[#747C84]">
                    <strong className="font-medium text-[#101D2C]">
                      Archival QA Log:
                    </strong>{" "}
                    {m08.qualityNote}
                  </div>
                )}
              </>
            ) : (
              <p className="mt-3 text-xs leading-relaxed text-[#747C84]">
                <strong className="text-[#101D2C]">2008 Status:</strong>{" "}
                {m08.unavailableReason} Reported explicitly as unavailable
                rather than zero-filled.
              </p>
            )}
          </div>
        </div>

        {/* Right Column: Benchmark Matrix + Non-Fabrication Status + Sources */}
        <div className="space-y-6 lg:col-span-5">
          {m11.available && parentAtoll && (
            <div className="border border-[#DFE2DE] bg-[#FFFFFF] p-5 sm:p-6">
              <div className="font-mono-data text-[10px] uppercase tracking-[0.14em] text-[#477D88]">
                [BENCHMARK RATIOS · 2011]
              </div>
              <h2 className="mt-1 text-lg font-semibold text-[#101D2C]">
                Island vs. Atoll &amp; National Mean
              </h2>
              <table className="mt-3 w-full text-xs">
                <thead>
                  <tr className="border-b border-[#101D2C] font-mono-data text-[10px] uppercase text-[#747C84]">
                    <th className="pb-2 text-left">Metric</th>
                    <th className="pb-2 text-right">{island.name}</th>
                    <th className="pb-2 text-right">{island.atollCode}</th>
                    <th className="pb-2 text-right">MV</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ECEDE8] font-mono-data">
                  <tr>
                    <td className="py-2 font-sans text-[#747C84]">Female Share</td>
                    <td className="py-2 text-right font-medium text-[#101D2C]">
                      {formatPct(m11.femalePct)}
                    </td>
                    <td className="py-2 text-right text-[#747C84]">
                      {formatPct(parentAtoll.metrics2011.femalePct)}
                    </td>
                    <td className="py-2 text-right text-[#747C84]">
                      {formatPct(nationalData.summary2011.femalePct)}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2 font-sans text-[#747C84]">Youth ZH %</td>
                    <td className="py-2 text-right font-medium text-[#477D88]">
                      {formatPct(m11.youthPct)}
                    </td>
                    <td className="py-2 text-right text-[#747C84]">
                      {formatPct(parentAtoll.metrics2011.youthPct)}
                    </td>
                    <td className="py-2 text-right text-[#747C84]">
                      {formatPct(nationalData.summary2011.youthPct)}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2 font-sans text-[#747C84]">Home Ballot %</td>
                    <td className="py-2 text-right font-medium text-[#101D2C]">
                      {formatPct(m11.homeRetentionPct)}
                    </td>
                    <td className="py-2 text-right text-[#747C84]">
                      {formatPct(parentAtoll.metrics2011.homeRetentionPct)}
                    </td>
                    <td className="py-2 text-right text-[#747C84]">
                      {formatPct(nationalData.summary2011.homeRetentionPct)}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2 font-sans text-[#747C84]">Voters / House</td>
                    <td className="py-2 text-right font-medium text-[#101D2C]">
                      {m11.avgVotersPerHousehold ?? "—"}
                    </td>
                    <td className="py-2 text-right text-[#747C84]">
                      {parentAtoll.metrics2011.avgVotersPerHousehold ?? "—"}
                    </td>
                    <td className="py-2 text-right text-[#747C84]">
                      {nationalData.summary2011.avgVotersPerHousehold}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          )}

          {/* Votes Cast / Turnout Status */}
          <div className="border border-[#DFE2DE] bg-[#ECEDE8] p-5">
            <div className="flex items-center gap-2 font-mono-data text-[10.5px] font-medium uppercase tracking-[0.12em] text-[#101D2C]">
              <Info className="h-3.5 w-3.5 text-[#477D88]" />
              <span>POST-BALLOT TALLIES &amp; TURNOUT</span>
            </div>
            <dl className="mt-3 grid grid-cols-3 gap-2 border-y border-[#DFE2DE] py-2.5 font-mono-data text-[11px]">
              <div>
                <dt className="text-[9.5px] text-[#747C84]">VOTES CAST</dt>
                <dd className="mt-0.5 text-[#101D2C]">N/A</dd>
              </div>
              <div>
                <dt className="text-[9.5px] text-[#747C84]">TURNOUT</dt>
                <dd className="mt-0.5 text-[#101D2C]">N/A</dd>
              </div>
              <div>
                <dt className="text-[9.5px] text-[#747C84]">CANDIDATES</dt>
                <dd className="mt-0.5 text-[#101D2C]">N/A</dd>
              </div>
            </dl>
            <p className="mt-2.5 text-[11px] leading-relaxed text-[#747C84]">
              {island.postBallotResults.note}
            </p>
          </div>

          {/* Source Citations */}
          <div className="border border-[#DFE2DE] bg-[#FFFFFF] p-5">
            <div className="flex items-center gap-2 font-mono-data text-[10.5px] font-medium uppercase tracking-[0.12em] text-[#101D2C]">
              <FileSpreadsheet className="h-3.5 w-3.5 text-[#477D88]" />
              <span>SOURCE WORKBOOKS &amp; CANONICALISATION</span>
            </div>
            <ul className="mt-3 space-y-1.5 font-mono-data text-[11px] text-[#101D2C]">
              {island.sources.map((src, i) => (
                <li key={i}>• {src}</li>
              ))}
            </ul>
            {m11.rawSpellingVariants.length > 1 && (
              <div className="mt-3 border-t border-[#ECEDE8] pt-2.5 font-mono-data text-[10.5px] text-[#747C84]">
                MERGED VARIANTS: {m11.rawSpellingVariants.join(" · ")}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* PEER ISLANDS STRIP */}
      {peerIslands.length > 0 && (
        <section className="py-6">
          <SectionKicker
            index="PEERS"
            label={`Comparable Electorate Scale · Nearest 5 Islands Nationwide`}
          />
          <div className="mt-4 grid grid-cols-1 border-t border-l border-[#DFE2DE] bg-[#FFFFFF] sm:grid-cols-5">
            {peerIslands.map((peer) => (
              <Link
                key={peer.slug}
                href={`/islands/${peer.slug}`}
                className="border-r border-b border-[#DFE2DE] p-4 transition-colors hover:bg-[#F4F2EC]"
              >
                <div className="text-xs font-semibold text-[#101D2C]">
                  {peer.fullLabel}
                </div>
                <div className="text-[11px] text-[#747C84]">{peer.atollName}</div>
                <div className="mt-2 font-mono-data text-lg font-medium text-[#477D88]">
                  {formatNum(peer.metrics2011.registeredVoters)}
                </div>
                <div className="mt-1 font-mono-data text-[10px] text-[#747C84]">
                  ZH {formatPct(peer.metrics2011.youthPct)} · HOME{" "}
                  {formatPct(peer.metrics2011.homeRetentionPct)}
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
