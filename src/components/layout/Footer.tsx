import React from "react";
import Link from "next/link";
import { nationalData } from "@/lib/data";
import { PixelGlyph } from "@/components/ui/pixel";

export function Footer() {
  return (
    <footer className="border-t border-[#101D2C] bg-[#ECEDE8] text-[#101D2C]">
      <div className="mx-auto max-w-[1400px] px-4 py-12 sm:px-6">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          <div className="md:col-span-5">
            <div className="flex items-center gap-2">
              <PixelGlyph variant="beacon" color="#477D88" size={11} />
              <span className="text-base font-semibold tracking-tight text-[#101D2C]">
                Dhivehi Electoral Atlas
              </span>
            </div>
            <p className="mt-3 max-w-md text-xs leading-relaxed text-[#747C84]">
              An independent cartographic and statistical research publication
              documenting voter registration, demographic structure, and
              internal ballot mobility across the twenty administrative atolls
              of the Maldives.
            </p>
            <div className="mt-4 border-l-2 border-[#477D88] pl-3 text-[11px] leading-relaxed text-[#747C84]">
              <strong className="font-medium text-[#101D2C]">
                Privacy Guarantee:
              </strong>{" "}
              {nationalData.privacyGuarantee}
            </div>
          </div>

          <div className="md:col-span-3">
            <div className="font-mono-data text-[10px] font-medium uppercase tracking-[0.14em] text-[#747C84]">
              [INDEX / SECTIONS]
            </div>
            <ul className="mt-3 space-y-2 text-xs">
              <li>
                <Link
                  href="/"
                  className="inline-flex items-baseline gap-2 text-[#101D2C] hover:text-[#477D88]"
                >
                  <span className="font-mono-data text-[10px] text-[#747C84]">01</span>
                  <span>National Editorial Overview</span>
                </Link>
              </li>
              <li>
                <Link
                  href="/atlas"
                  className="inline-flex items-baseline gap-2 text-[#101D2C] hover:text-[#477D88]"
                >
                  <span className="font-mono-data text-[10px] text-[#747C84]">02</span>
                  <span>Interactive Digital Atlas</span>
                </Link>
              </li>
              <li>
                <Link
                  href="/atolls"
                  className="inline-flex items-baseline gap-2 text-[#101D2C] hover:text-[#477D88]"
                >
                  <span className="font-mono-data text-[10px] text-[#747C84]">03</span>
                  <span>20 Administrative Atolls</span>
                </Link>
              </li>
              <li>
                <Link
                  href="/explorer"
                  className="inline-flex items-baseline gap-2 text-[#101D2C] hover:text-[#477D88]"
                >
                  <span className="font-mono-data text-[10px] text-[#747C84]">04</span>
                  <span>Research Data Explorer</span>
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-4">
            <div className="font-mono-data text-[10px] font-medium uppercase tracking-[0.14em] text-[#747C84]">
              [METHODOLOGY &amp; SOURCE INTEGRITY]
            </div>
            <p className="mt-3 text-[11px] leading-relaxed text-[#747C84]">
              {nationalData.postBallotNotice}
            </p>
            <div className="mt-3 font-mono-data text-[10.5px] text-[#101D2C]">
              SOURCES: 215 WORKBOOKS · WGS84 OPENSTREETMAP GAZETTEER
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-2 border-t border-[#DFE2DE] pt-5 font-mono-data text-[10.5px] text-[#747C84] sm:flex-row sm:items-center">
          <span>DHIVEHI ELECTORAL ATLAS · SWISS DIGITAL ARCHIVE EDITION</span>
          <span>
            RECONCILED: 46,106 VOTERS (2011) · 278,702 LIVING ROLL (2007–2008)
          </span>
        </div>
      </div>
    </footer>
  );
}
