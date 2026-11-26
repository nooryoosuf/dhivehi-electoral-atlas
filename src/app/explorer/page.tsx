import React, { Suspense } from "react";
import type { Metadata } from "next";
import { DataExplorerClient } from "@/components/explorer/DataExplorerClient";
import { PixelLoader } from "@/components/ui/pixel";

export const metadata: Metadata = {
  title: "Research Data Explorer & Comparator — Dhivehi Electoral Atlas",
  description:
    "Search, filter, sort, compare, and download Maldives electoral registry statistics across 20 atolls and 196 canonical islands.",
};

export default function ExplorerPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-[1400px] px-6 py-16">
          <PixelLoader label="LOADING RESEARCH LIBRARY" />
        </div>
      }
    >
      <DataExplorerClient />
    </Suspense>
  );
}
