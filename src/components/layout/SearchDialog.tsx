"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { ArrowUpRight, Search, X } from "lucide-react";
import { atollsData, islandsData } from "@/lib/data";
import { formatNum } from "@/lib/utils";
import { TechBadge } from "@/components/ui/primitives";
import { PixelGlyph as Glyph } from "@/components/ui/pixel";

interface SearchDialogProps {
  open: boolean;
  onClose: () => void;
}

export function SearchDialog({ open, onClose }: SearchDialogProps) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      setQuery("");
      setTimeout(() => inputRef.current?.focus(), 30);
    }
  }, [open]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) {
      return {
        atolls: atollsData.slice(0, 6),
        islands: [...islandsData]
          .sort((a, b) => b.metrics2011.registeredVoters - a.metrics2011.registeredVoters)
          .slice(0, 8),
      };
    }
    const matchedAtolls = atollsData.filter(
      (a) =>
        a.code.toLowerCase().includes(q) ||
        a.name.toLowerCase().includes(q) ||
        a.officialName.toLowerCase().includes(q) ||
        a.capital.toLowerCase().includes(q)
    );
    const matchedIslands = islandsData
      .filter(
        (i) =>
          i.name.toLowerCase().includes(q) ||
          i.fullLabel.toLowerCase().includes(q) ||
          i.atollName.toLowerCase().includes(q) ||
          i.constituencies.some((c) => c.toLowerCase().includes(q))
      )
      .slice(0, 14);
    return { atolls: matchedAtolls.slice(0, 6), islands: matchedIslands };
  }, [query]);

  const go = (href: string) => {
    onClose();
    router.push(href);
  };

  return (
    <DialogPrimitive.Root open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-[#101D2C]/40 backdrop-blur-[1px]" />
        <DialogPrimitive.Content
          aria-describedby={undefined}
          className="fixed top-[9vh] left-1/2 z-50 w-[calc(100%-2rem)] max-w-2xl -translate-x-1/2 border border-[#101D2C] bg-[#FFFFFF] shadow-[6px_6px_0px_rgba(16,29,44,0.12)] focus:outline-none"
        >
          <DialogPrimitive.Title className="sr-only">
            Search Maldives Atolls, Islands, and Constituencies
          </DialogPrimitive.Title>

          {/* Search Input Header */}
          <div className="flex items-center gap-3 border-b border-[#DFE2DE] bg-[#F4F2EC] px-4 py-3.5">
            <Search className="h-4 w-4 shrink-0 text-[#477D88]" />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Jump to atoll, island, capital, or constituency (e.g. Hithadhoo, Baa, A04)..."
              className="w-full bg-transparent text-sm text-[#101D2C] placeholder:text-[#747C84] focus:outline-none"
            />
            <button
              onClick={onClose}
              className="border border-[#DFE2DE] bg-[#FFFFFF] px-2 py-0.5 font-mono-data text-[10px] uppercase tracking-wider text-[#747C84] hover:border-[#101D2C] hover:text-[#101D2C]"
            >
              ESC
            </button>
          </div>

          {/* Results Body */}
          <div className="max-h-[60vh] overflow-y-auto divide-y divide-[#DFE2DE]">
            {results.atolls.length > 0 && (
              <div className="p-3.5">
                <div className="mb-2 flex items-center gap-2 px-2 font-mono-data text-[10px] uppercase tracking-[0.14em] text-[#747C84]">
                  <Glyph variant="diamond" color="#477D88" size={9} />
                  <span>Administrative Atolls ({results.atolls.length})</span>
                </div>
                <div className="grid grid-cols-1 gap-1 sm:grid-cols-2">
                  {results.atolls.map((atoll) => (
                    <button
                      key={atoll.code}
                      onClick={() => go(`/atolls/${atoll.slug}`)}
                      className="group flex items-center justify-between border border-transparent px-2.5 py-2 text-left transition-colors hover:border-[#DFE2DE] hover:bg-[#F4F2EC]"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono-data text-xs font-semibold text-[#477D88]">
                            {atoll.code}
                          </span>
                          <span className="text-xs font-medium text-[#101D2C]">
                            {atoll.name}
                          </span>
                        </div>
                        <div className="text-[11px] text-[#747C84]">
                          {atoll.officialName}
                        </div>
                      </div>
                      <div className="text-right font-mono-data">
                        <div className="text-xs font-medium text-[#101D2C]">
                          {formatNum(atoll.metrics2011.registeredVoters)}
                        </div>
                        <div className="text-[10px] text-[#747C84]">
                          {atoll.islandCount} isl
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="p-3.5">
              <div className="mb-2 flex items-center gap-2 px-2 font-mono-data text-[10px] uppercase tracking-[0.14em] text-[#747C84]">
                <Glyph variant="reticle" color="#101D2C" size={9} />
                <span>Canonical Islands ({results.islands.length})</span>
              </div>
              {results.islands.length === 0 ? (
                <div className="px-2 py-8 text-center font-mono-data text-xs text-[#747C84]">
                  NO JURISDICTIONS MATCHING &ldquo;{query}&rdquo;
                </div>
              ) : (
                <div className="divide-y divide-[#ECEDE8]">
                  {results.islands.map((isl) => (
                    <button
                      key={isl.slug}
                      onClick={() => go(`/islands/${isl.slug}`)}
                      className="group flex w-full items-center justify-between px-2.5 py-2 text-left transition-colors hover:bg-[#F4F2EC]"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-medium text-[#101D2C]">
                            {isl.fullLabel}
                          </span>
                          {isl.dhivehiName && (
                            <span className="text-xs text-[#747C84]" dir="rtl">
                              {isl.dhivehiName}
                            </span>
                          )}
                          {isl.isAtollCapital && (
                            <TechBadge tone="ocean">CAP</TechBadge>
                          )}
                        </div>
                        <div className="font-mono-data text-[10.5px] text-[#747C84]">
                          {isl.atollName}
                          {isl.constituencies.length > 0
                            ? ` · SEAT ${isl.constituencies.join(",")}`
                            : ""}
                        </div>
                      </div>

                      <div className="flex items-center gap-3 font-mono-data">
                        <div className="text-right">
                          <div className="text-xs font-medium text-[#101D2C]">
                            {isl.metrics2011.available
                              ? formatNum(isl.metrics2011.registeredVoters)
                              : "2008 ONLY"}
                          </div>
                          <div className="text-[10px] text-[#747C84]">
                            {isl.lat.toFixed(2)}°, {isl.lng.toFixed(2)}°
                          </div>
                        </div>
                        <ArrowUpRight className="h-3.5 w-3.5 text-[#747C84] group-hover:text-[#477D88]" />
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Footer Bar */}
          <div className="flex items-center justify-between border-t border-[#DFE2DE] bg-[#ECEDE8] px-4 py-2 font-mono-data text-[10px] uppercase tracking-wider text-[#747C84]">
            <span>20 ATOLLS · 196 ISLANDS · WGS84 INDEX</span>
            <button
              onClick={onClose}
              className="inline-flex items-center gap-1 hover:text-[#101D2C]"
            >
              <X className="h-3 w-3" /> CLOSE
            </button>
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
