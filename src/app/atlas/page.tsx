import React, { Suspense } from "react";
import type { Metadata } from "next";
import { MaldivesAtlasMap } from "@/components/atlas/MaldivesAtlasMap";
import { PixelLoader } from "@/components/ui/pixel";

export const metadata: Metadata = {
  title: "Digital Maldives Atlas — Dhivehi Electoral Atlas",
  description:
    "Interactive cartographic atlas exploring voter registration, youth shares, gender parity, and domestic ballot migration flows across all 20 atolls and 196 islands of the Maldives.",
};

export default function AtlasPage() {
  return (
    <Suspense
      fallback={
        <div className="flex h-[80vh] items-center justify-center bg-[#F4F2EC]">
          <PixelLoader label="LOADING DIGITAL CARTOGRAPHY" />
        </div>
      }
    >
      <MaldivesAtlasMap />
    </Suspense>
  );
}
