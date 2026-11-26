import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { ArrowUpRight } from "lucide-react";
import { atollsData, getIslandsByAtoll, REGIONS_ORDER } from "@/lib/data";
import { formatNum, formatPct } from "@/lib/utils";
import { PixelGlyph, SectionKicker } from "@/components/ui/pixel";

export const metadata: Metadata = {
  title: "20 Administrative Atolls & Islands Directory — Dhivehi Electoral Atlas",
  description:
    "Browse standardised electoral dossiers for all 20 administrative atolls and 196 canonical islands of the Maldives.",
};

export default function AtollsDirectoryPage() {
  return (
    <div className="mx-auto max-w-[1400px] px-4 py-10 sm:px-6 lg:py-12">
      {/* Page Header */}
      <div className="border-b border-[#101D2C] pb-6">
        <div className="flex items-center gap-2 font-mono-data text-[11px] font-medium uppercase tracking-[0.14em] text-[#477D88]">
          <PixelGlyph variant="north" color="#477D88" size={10} />
          <span>[GEOGRAPHICAL INDEX · 07°06′N TO 00°42′S]</span>
        </div>
        <h1 className="mt-3 text-4xl font-semibold tracking-tight text-[#101D2C] sm:text-5xl">
          Atolls &amp;{" "}
          <span className="font-editorial italic font-normal text-[#477D88]">
            Canonical Islands
          </span>
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#747C84]">
          Standardised electoral dossiers organised across seven geographic
          zones, twenty administrative atolls, and 196 canonical islands—pairing
          the April 2011 voters list with the 2007–2008 island electoral rolls.
        </p>
      </div>

      {/* 7 Geographic Regions */}
      <div className="mt-12 space-y-14">
        {REGIONS_ORDER.map((regionName, rIdx) => {
          const regionAtolls = atollsData.filter((a) => a.region === regionName);
          const regionVoters = regionAtolls.reduce(
            (acc, a) => acc + a.metrics2011.registeredVoters,
            0
          );

          return (
            <section key={regionName} className="space-y-5">
              <SectionKicker
                index={`ZONE 0${rIdx + 1}`}
                label={`${regionName} Region`}
                rightMeta={`${regionAtolls.length} ATOLLS · ${formatNum(regionVoters)} VOTERS (2011)`}
              />

              <div className="grid grid-cols-1 border-t border-l border-[#DFE2DE] bg-[#FFFFFF] md:grid-cols-2">
                {regionAtolls.map((atoll) => {
                  const islands = getIslandsByAtoll(atoll.code);
                  return (
                    <div
                      key={atoll.code}
                      className="flex flex-col justify-between border-r border-b border-[#DFE2DE] p-5 sm:p-6"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-4 border-b border-[#ECEDE8] pb-3.5">
                          <div>
                            <div className="flex items-baseline gap-2.5">
                              <span className="font-mono-data text-xs font-semibold text-[#477D88]">
                                [{atoll.code}]
                              </span>
                              <Link
                                href={`/atolls/${atoll.slug}`}
                                className="text-xl font-semibold tracking-tight text-[#101D2C] hover:text-[#477D88]"
                              >
                                {atoll.name}
                              </Link>
                              <span className="text-xs text-[#747C84]">
                                {atoll.officialName}
                              </span>
                            </div>
                            <div
                              className="mt-0.5 text-xs text-[#747C84]"
                              dir="rtl"
                            >
                              {atoll.dhivehiName}
                            </div>
                          </div>

                          <Link
                            href={`/atlas?atoll=${atoll.code}`}
                            className="inline-flex shrink-0 items-center gap-1.5 border border-[#DFE2DE] bg-[#F4F2EC] px-2.5 py-1 font-mono-data text-[10px] font-medium uppercase tracking-wider text-[#101D2C] transition-colors hover:border-[#477D88] hover:text-[#477D88]"
                          >
                            <PixelGlyph variant="reticle" color="#477D88" size={9} />
                            MAP
                          </Link>
                        </div>

                        {/* Open 4-Col Monospace Telemetry */}
                        <div className="mt-3.5 grid grid-cols-4 gap-2 border-b border-[#ECEDE8] pb-3.5 font-mono-data">
                          <div>
                            <div className="text-[9.5px] uppercase tracking-wider text-[#747C84]">
                              2011 VOTERS
                            </div>
                            <div className="mt-0.5 text-xs font-medium text-[#101D2C]">
                              {formatNum(atoll.metrics2011.registeredVoters)}
                            </div>
                          </div>
                          <div>
                            <div className="text-[9.5px] uppercase tracking-wider text-[#747C84]">
                              YOUTH ZH
                            </div>
                            <div className="mt-0.5 text-xs font-medium text-[#477D88]">
                              {formatPct(atoll.metrics2011.youthPct)}
                            </div>
                          </div>
                          <div>
                            <div className="text-[9.5px] uppercase tracking-wider text-[#747C84]">
                              HOME BOX
                            </div>
                            <div className="mt-0.5 text-xs font-medium text-[#101D2C]">
                              {formatPct(atoll.metrics2011.homeRetentionPct)}
                            </div>
                          </div>
                          <div>
                            <div className="text-[9.5px] uppercase tracking-wider text-[#747C84]">
                              2008 ROLL
                            </div>
                            <div className="mt-0.5 text-xs font-medium text-[#747C84]">
                              {formatNum(atoll.metrics2008.livingListed)}
                            </div>
                          </div>
                        </div>

                        {/* Island Nodes */}
                        <div className="mt-3.5">
                          <div className="mb-2 font-mono-data text-[10px] uppercase tracking-[0.12em] text-[#747C84]">
                            ISLANDS ({islands.length})
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {islands.map((isl) => (
                              <Link
                                key={isl.slug}
                                href={`/islands/${isl.slug}`}
                                className="border border-[#DFE2DE] bg-[#F4F2EC] px-2 py-0.5 text-[11px] text-[#101D2C] transition-colors hover:border-[#477D88] hover:bg-[#477D88] hover:text-[#FFFFFF]"
                              >
                                {isl.name}
                              </Link>
                            ))}
                          </div>
                        </div>
                      </div>

                      <div className="mt-5 flex items-center justify-between border-t border-[#DFE2DE] pt-3 font-mono-data text-[10.5px]">
                        <span className="text-[#747C84]">
                          CAP: <strong className="text-[#101D2C]">{atoll.capital}</strong> ·
                          SEATS: {atoll.constituencies.join(", ")}
                        </span>
                        <Link
                          href={`/atolls/${atoll.slug}`}
                          className="inline-flex items-center gap-1 font-medium uppercase tracking-wider text-[#477D88] hover:text-[#101D2C]"
                        >
                          OPEN ATOLL <ArrowUpRight className="h-3 w-3" />
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
