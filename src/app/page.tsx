import React from "react";
import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { atollsData, nationalData } from "@/lib/data";
import { formatNum, formatPct } from "@/lib/utils";
import { HeroArchipelagoPreview } from "@/components/home/HeroArchipelagoPreview";
import { EditorialFindings } from "@/components/home/EditorialFindings";
import { PixelDivider, PixelGlyph, SectionKicker } from "@/components/ui/pixel";
import { SwissStatStrip } from "@/components/ui/animated-stat";
import { PixelSpotlightSurface } from "@/components/ui/primitives";

export default function HomePage() {
  const s11 = nationalData.summary2011;
  const s08 = nationalData.summary2008;

  return (
    <div className="mx-auto max-w-[1400px] px-4 sm:px-6">
      {/* ASYMMETRIC SWISS EDITORIAL HERO */}
      <section className="grid grid-cols-1 gap-10 py-10 lg:grid-cols-12 lg:py-14">
        <PixelSpotlightSurface className="flex flex-col justify-between lg:col-span-7 lg:pr-4">
          <div>
            <div className="inline-flex items-center gap-2 border-b border-[#101D2C] pb-1.5 font-mono-data text-[11px] font-medium uppercase tracking-[0.14em] text-[#477D88]">
              <PixelGlyph variant="diamond" color="#D6A65D" size={9} />
              <span>NATIONAL ELECTORAL GEOGRAPHY &amp; RESEARCH ATLAS</span>
            </div>

            <h1 className="mt-6 text-4xl font-semibold leading-[1.06] tracking-tight text-[#101D2C] sm:text-5xl lg:text-[56px]">
              Voter Registration &amp; Mobility Across the{" "}
              <span className="font-editorial italic font-normal text-[1.08em] text-[#477D88]">
                Maldives Archipelago
              </span>
              .
            </h1>

            <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 text-sm leading-relaxed text-[#747C84]">
              <p>
                Spanning 860 kilometres of Indian Ocean coral reef—from{" "}
                <Link
                  href="/islands/ha-thuraakunu"
                  className="border-b border-[#477D88] font-medium text-[#101D2C] hover:text-[#477D88]"
                >
                  HA. Thuraakunu
                </Link>{" "}
                at 7°06′N to{" "}
                <Link
                  href="/islands/s-feydhoo"
                  className="border-b border-[#477D88] font-medium text-[#101D2C] hover:text-[#477D88]"
                >
                  S. Feydhoo
                </Link>{" "}
                south of the Equator—electoral statistics in the Maldives are
                shaped by island dispersion and migration toward Malé.
              </p>
              <p>
                Synthesised from{" "}
                <strong className="font-mono-data font-medium text-[#101D2C]">
                  215
                </strong>{" "}
                archival Excel workbooks across all{" "}
                <strong className="font-mono-data font-medium text-[#101D2C]">
                  20
                </strong>{" "}
                atolls and{" "}
                <strong className="font-mono-data font-medium text-[#101D2C]">
                  196
                </strong>{" "}
                canonical islands, this platform unifies naming variants while
                preserving strict voter privacy.
              </p>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                href="/atlas"
                className="inline-flex items-center gap-2.5 border border-[#477D88] bg-[#477D88] px-5 py-3 font-mono-data text-xs font-medium uppercase tracking-[0.12em] text-[#FFFFFF] transition-colors hover:border-[#101D2C] hover:bg-[#101D2C]"
              >
                <PixelGlyph variant="reticle" color="#FFFFFF" size={11} />
                <span>Launch Digital Atlas</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>

              <Link
                href="/explorer"
                className="inline-flex items-center gap-2.5 border border-[#101D2C] bg-[#FFFFFF] px-5 py-3 font-mono-data text-xs font-medium uppercase tracking-[0.12em] text-[#101D2C] transition-colors hover:border-[#477D88] hover:text-[#477D88]"
              >
                <span>Open Data Library</span>
                <ArrowUpRight className="h-3.5 w-3.5 text-[#477D88]" />
              </Link>
            </div>
          </div>

          {/* Open 3-Column Technical Specification Strip (Zero Cards) */}
          <div className="mt-12 grid grid-cols-1 gap-6 border-t border-[#DFE2DE] pt-6 sm:grid-cols-3">
            <div>
              <div className="font-mono-data text-[10px] font-medium uppercase tracking-[0.12em] text-[#477D88]">
                [01 / DUAL ERAS]
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-[#747C84]">
                Pairs the April 2011 voters list (46,106 voters) with the
                2007–2008 national island electoral rolls (278,702 living
                listed citizens).
              </p>
            </div>
            <div className="sm:border-l sm:border-[#DFE2DE] sm:pl-5">
              <div className="font-mono-data text-[10px] font-medium uppercase tracking-[0.12em] text-[#477D88]">
                [02 / CANONICAL WGS84]
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-[#747C84]">
                Reconciles 304 raw spelling strings, duplicate subfolders, and
                post-tsunami resettlements into verified island coordinates.
              </p>
            </div>
            <div className="sm:border-l sm:border-[#DFE2DE] sm:pl-5">
              <div className="font-mono-data text-[10px] font-medium uppercase tracking-[0.12em] text-[#477D88]">
                [03 / ZERO FABRICATION]
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-[#747C84]">
                Reports exact calculable registry metrics while explicitly
                flagging absent post-ballot tallies rather than assuming zero.
              </p>
            </div>
          </div>
        </PixelSpotlightSurface>

        <div className="lg:col-span-5">
          <HeroArchipelagoPreview />
        </div>
      </section>

      {/* SECTION 01: TYPOGRAPHY-LED NATIONAL LEDGER (OPEN SWISS STRIP) */}
      <section className="py-4">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2 font-mono-data text-[10.5px] uppercase tracking-[0.12em] text-[#747C84]">
          <span className="text-[#101D2C] font-medium">
            [01 · NATIONAL STATISTICAL TELEMETRY]
          </span>
          <span>RECONCILED SOURCE TOTALS · TABULAR MONOSPACE</span>
        </div>

        <SwissStatStrip
          items={[
            {
              code: "A1",
              label: "2011 Voters List",
              value: s11.registeredVoters,
              sublabel: `${s11.canonicalIslandsCount} islands · ${s11.constituenciesCount} seats`,
            },
            {
              code: "A2",
              label: "2008 Living Roll",
              value: s08.livingUniqueListed,
              sublabel: `${s08.islandsCovered}/${s08.islandsTotal} islands (${s08.coveragePct}%)`,
            },
            {
              code: "A3",
              label: "Female Share",
              value: s11.femalePct,
              decimals: 1,
              suffix: "%",
              sublabel: `${formatNum(s11.female)} F / ${formatNum(s11.male)} M`,
            },
            {
              code: "A4",
              label: "Youth Cohort (ZH)",
              value: s11.youthPct,
              decimals: 1,
              suffix: "%",
              tone: "ocean",
              sublabel: `${formatNum(s11.youthCount)} youth-eligible`,
            },
            {
              code: "A5",
              label: "Malé Ballot Share",
              value: s11.maleBallotsHostedPct,
              decimals: 1,
              suffix: "%",
              tone: "signal",
              sublabel: `${formatNum(s11.maleBallotsHosted)} hosted (+${formatNum(s11.maleNetInflowVoters)})`,
            },
            {
              code: "A6",
              label: "Registered Houses",
              value: s11.householdsCount,
              sublabel: `Mean ${s11.avgVotersPerHousehold} voters/house`,
            },
          ]}
        />
      </section>

      {/* SECTION 02: DATA JOURNALISM & VISUAL RESEARCH */}
      <section className="py-14">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="font-mono-data text-[11px] font-medium uppercase tracking-[0.14em] text-[#477D88]">
              [02 · VISUAL RESEARCH &amp; CARTOGRAPHIC ANALYSIS]
            </div>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight text-[#101D2C] sm:text-4xl">
              Structural Patterns Across the Electoral Roll
            </h2>
          </div>
          <Link
            href="/explorer"
            className="inline-flex items-center gap-1.5 font-mono-data text-xs font-medium uppercase tracking-wider text-[#477D88] hover:text-[#101D2C]"
          >
            <span>COMPARE &amp; EXPORT CSV</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <EditorialFindings />
      </section>

      <PixelDivider />

      {/* SECTION 03: NORTH-TO-SOUTH GEOGRAPHICAL ATOLL LEDGER */}
      <section className="py-12">
        <SectionKicker
          index="03"
          label="North-to-South Meridian Ledger · 20 Administrative Atolls"
          rightMeta="ORDERED 07°06′N → 00°42′S"
        />

        <div className="mt-6 mb-6 flex flex-wrap items-end justify-between gap-4">
          <p className="max-w-2xl text-sm leading-relaxed text-[#747C84]">
            Every administrative atoll ordered along the geographic meridian
            from Haa Alifu (Thiladhunmathi Uthuruburi) to Seenu (Addu Atholhu).
            Select any row to open its full island table and constituency
            breakdown.
          </p>
          <Link
            href="/atolls"
            className="inline-flex items-center gap-2 border border-[#101D2C] bg-[#FFFFFF] px-4 py-2 font-mono-data text-xs font-medium uppercase tracking-wider text-[#101D2C] transition-colors hover:border-[#477D88] hover:text-[#477D88]"
          >
            <span>ATOLL &amp; ISLAND DIRECTORY</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="overflow-x-auto border border-[#DFE2DE] bg-[#FFFFFF]">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[#101D2C] bg-[#ECEDE8] font-mono-data text-[10px] font-medium uppercase tracking-[0.12em] text-[#747C84]">
                <th className="py-3 pl-4 pr-2">N→S</th>
                <th className="px-3 py-3">Atoll &amp; Traditional Name</th>
                <th className="hidden px-3 py-3 sm:table-cell">Zone</th>
                <th className="px-3 py-3 text-right">Isl.</th>
                <th className="px-3 py-3 text-right">2011 Voters</th>
                <th className="hidden px-3 py-3 md:table-cell">National Share</th>
                <th className="px-3 py-3 text-right">Youth ZH</th>
                <th className="hidden px-3 py-3 text-right sm:table-cell">Female</th>
                <th className="px-3 py-3 text-right">Home %</th>
                <th className="py-3 pl-3 pr-4 text-right">2008 Roll</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ECEDE8]">
              {atollsData.map((atoll) => (
                <tr
                  key={atoll.code}
                  className="group transition-colors hover:bg-[#F4F2EC]"
                >
                  <td className="py-2.5 pl-4 pr-2 font-mono-data text-[11px] text-[#747C84]">
                    {String(atoll.order).padStart(2, "0")}
                  </td>
                  <td className="px-3 py-2.5">
                    <Link
                      href={`/atolls/${atoll.slug}`}
                      className="flex items-baseline gap-2.5 font-medium text-[#101D2C] group-hover:text-[#477D88]"
                    >
                      <span className="inline-block w-8 font-mono-data text-xs font-semibold text-[#477D88]">
                        {atoll.code}
                      </span>
                      <span>{atoll.name}</span>
                      <span className="hidden text-[#747C84] xl:inline">
                        · {atoll.officialName}
                      </span>
                    </Link>
                  </td>
                  <td className="hidden px-3 py-2.5 text-[#747C84] sm:table-cell">
                    {atoll.region}
                  </td>
                  <td className="px-3 py-2.5 text-right font-mono-data text-[#101D2C]">
                    {atoll.islandCount}
                  </td>
                  <td className="px-3 py-2.5 text-right font-mono-data font-medium text-[#101D2C]">
                    {formatNum(atoll.metrics2011.registeredVoters)}
                  </td>
                  <td className="hidden px-3 py-2.5 md:table-cell">
                    <div className="flex items-center gap-2">
                      <div className="h-[5px] w-24 bg-[#ECEDE8]">
                        <div
                          className="h-full bg-[#477D88]"
                          style={{
                            width: `${Math.min(
                              100,
                              (atoll.metrics2011.nationalSharePct / 18) * 100
                            )}%`,
                          }}
                        />
                      </div>
                      <span className="font-mono-data text-[11px] text-[#747C84]">
                        {formatPct(atoll.metrics2011.nationalSharePct)}
                      </span>
                    </div>
                  </td>
                  <td className="px-3 py-2.5 text-right font-mono-data text-[#477D88]">
                    {formatPct(atoll.metrics2011.youthPct)}
                  </td>
                  <td className="hidden px-3 py-2.5 text-right font-mono-data text-[#747C84] sm:table-cell">
                    {formatPct(atoll.metrics2011.femalePct)}
                  </td>
                  <td className="px-3 py-2.5 text-right font-mono-data">
                    <span
                      className={
                        atoll.metrics2011.homeRetentionPct < 80
                          ? "font-semibold text-[#D6A65D]"
                          : "text-[#101D2C]"
                      }
                    >
                      {formatPct(atoll.metrics2011.homeRetentionPct)}
                    </span>
                  </td>
                  <td className="py-2.5 pl-3 pr-4 text-right font-mono-data text-[#747C84]">
                    {formatNum(atoll.metrics2008.livingListed)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* SECTION 04: RESEARCH ARCHIVE CALLOUT */}
      <section className="mb-16 border-y border-[#101D2C] bg-[#FFFFFF] px-6 py-8 sm:px-8">
        <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <div className="flex items-center gap-2 font-mono-data text-[10.5px] font-medium uppercase tracking-[0.14em] text-[#477D88]">
              <PixelGlyph variant="beacon" color="#D6A65D" size={10} />
              <span>[04 · OPEN RESEARCH WORKBENCH &amp; DATA INTEGRITY]</span>
            </div>
            <h3 className="mt-2 text-2xl font-semibold tracking-tight text-[#101D2C]">
              Query, Benchmark &amp; Export Canonical Datasets
            </h3>
            <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-[#747C84]">
              Filter all 196 islands by region or constituency, pin up to four
              jurisdictions for side-by-side indicator comparison, inspect the
              source workbook hygiene log, and export clean CSV or JSON tables.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 lg:col-span-4 lg:justify-end">
            <Link
              href="/explorer"
              className="inline-flex items-center gap-2.5 border border-[#477D88] bg-[#477D88] px-5 py-3 font-mono-data text-xs font-medium uppercase tracking-[0.12em] text-[#FFFFFF] transition-colors hover:border-[#101D2C] hover:bg-[#101D2C]"
            >
              <span>OPEN DATA EXPLORER</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
