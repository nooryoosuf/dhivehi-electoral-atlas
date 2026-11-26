"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, Search, X } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { atollsData } from "@/lib/data";
import { PixelGlyph } from "@/components/ui/pixel";
import { SearchDialog } from "./SearchDialog";

const NAV_ITEMS = [
  { href: "/", index: "01", label: "Overview" },
  { href: "/atlas", index: "02", label: "Digital Atlas" },
  { href: "/atolls", index: "03", label: "Atolls & Islands" },
  { href: "/explorer", index: "04", label: "Data Explorer" },
];

export function Masthead() {
  const pathname = usePathname();
  const reduceMotion = useReducedMotion();
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    if (href === "/atolls") {
      return pathname.startsWith("/atolls") || pathname.startsWith("/islands");
    }
    return pathname.startsWith(href);
  };

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-[#101D2C] bg-[#F4F2EC]/95 backdrop-blur-xs">
        {/* Top Swiss Technical Telemetry Strip */}
        <div className="hidden border-b border-[#DFE2DE] bg-[#ECEDE8] md:block">
          <div className="mx-auto flex max-w-[1400px] items-center justify-between px-6 py-1 font-mono-data text-[10px] uppercase tracking-[0.12em] text-[#747C84]">
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1.5 text-[#101D2C] font-medium">
                <PixelGlyph variant="beacon" color="#477D88" size={9} />
                MALDIVES ELECTORAL RESEARCH ARCHIVE
              </span>
              <span className="text-[#B8C9C5]">/</span>
              <span>MERIDIAN 07°06′N – 00°42′S</span>
            </div>
            <div className="flex items-center gap-3">
              <span>20 ATOLLS · 196 ISLANDS · 46,106 VOTERS (2011)</span>
              <span className="text-[#B8C9C5]">/</span>
              <span className="text-[#477D88] font-medium">ZERO-PII EDITION</span>
            </div>
          </div>
        </div>

        {/* Main Compact Publication Bar */}
        <div className="mx-auto flex max-w-[1400px] items-center justify-between px-4 py-3 sm:px-6">
          <Link href="/" className="group flex items-center gap-2.5">
            <span
              className="grid grid-cols-2 gap-[2px] p-1 border border-[#101D2C] bg-[#FFFFFF] transition-colors group-hover:border-[#477D88]"
              aria-hidden="true"
            >
              <span className="h-[4px] w-[4px] bg-[#101D2C]" />
              <span className="h-[4px] w-[4px] bg-[#477D88]" />
              <span className="h-[4px] w-[4px] bg-[#B8C9C5]" />
              <span className="h-[4px] w-[4px] bg-[#D6A65D]" />
            </span>
            <div className="flex items-baseline gap-2.5">
              <span className="text-base font-semibold tracking-tight text-[#101D2C] sm:text-lg">
                Dhivehi Electoral Atlas
              </span>
              <span
                className="hidden text-xs text-[#747C84] xl:inline-block"
                dir="rtl"
              >
                ދިވެހި އިންތިޚާބީ އެޓްލަސް
              </span>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden items-center gap-7 lg:flex" aria-label="Main Navigation">
            {NAV_ITEMS.map((item) => {
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`relative flex items-baseline gap-1.5 py-1 text-xs font-medium transition-colors ${
                    active
                      ? "text-[#101D2C]"
                      : "text-[#747C84] hover:text-[#101D2C]"
                  }`}
                >
                  <span className="font-mono-data text-[10px] text-[#477D88]">
                    {item.index}
                  </span>
                  <span className="uppercase tracking-[0.1em]">{item.label}</span>
                  {active && (
                    <motion.span
                      layoutId={reduceMotion ? undefined : "swiss-nav-indicator"}
                      transition={{ duration: 0.18, ease: "easeOut" }}
                      className="absolute right-0 -bottom-[13px] left-0 h-[2px] bg-[#477D88]"
                    />
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Search & Mobile Trigger */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => setSearchOpen(true)}
              className="inline-flex items-center gap-2.5 border border-[#DFE2DE] bg-[#FFFFFF] px-3 py-1.5 text-xs text-[#747C84] transition-colors hover:border-[#477D88] hover:text-[#101D2C]"
              aria-label="Search atolls and islands"
            >
              <Search className="h-3.5 w-3.5 text-[#477D88]" />
              <span className="hidden sm:inline">Jump to island...</span>
              <kbd className="hidden border border-[#DFE2DE] bg-[#F4F2EC] px-1.5 py-0.2 font-mono-data text-[10px] text-[#101D2C] sm:inline">
                CTRL K
              </kbd>
            </button>

            <button
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="inline-flex items-center justify-center border border-[#DFE2DE] bg-[#FFFFFF] p-1.5 text-[#101D2C] lg:hidden"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Mobile & Tablet Publication Drawer with Direct Atoll Quick-Index */}
        {mobileMenuOpen && (
          <div className="border-t border-[#DFE2DE] bg-[#F4F2EC] px-4 py-4 lg:hidden">
            <div className="flex flex-col divide-y divide-[#DFE2DE]">
              {NAV_ITEMS.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center justify-between py-2.5 text-xs uppercase tracking-[0.12em] ${
                    isActive(item.href)
                      ? "font-semibold text-[#477D88]"
                      : "font-medium text-[#101D2C]"
                  }`}
                >
                  <span>{item.label}</span>
                  <span className="font-mono-data text-[10px] text-[#747C84]">
                    [{item.index}]
                  </span>
                </Link>
              ))}
            </div>

            <div className="mt-4 border-t border-[#DFE2DE] pt-3">
              <div className="mb-2 font-mono-data text-[10px] uppercase tracking-[0.14em] text-[#747C84]">
                Quick Jump · 20 Administrative Atolls (N→S)
              </div>
              <div className="flex flex-wrap gap-1.5">
                {atollsData.map((a) => (
                  <Link
                    key={a.code}
                    href={`/atolls/${a.slug}`}
                    onClick={() => setMobileMenuOpen(false)}
                    className="border border-[#DFE2DE] bg-[#FFFFFF] px-2 py-1 font-mono-data text-[11px] font-medium text-[#101D2C] active:bg-[#477D88] active:text-[#FFFFFF]"
                  >
                    {a.code}
                  </Link>
                ))}
              </div>
            </div>
          </div>
        )}
      </header>

      <SearchDialog open={searchOpen} onClose={() => setSearchOpen(false)} />
    </>
  );
}
