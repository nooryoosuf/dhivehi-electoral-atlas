import nationalRaw from "@/data/processed/national.json";
import atollsRaw from "@/data/processed/atolls.json";
import islandsRaw from "@/data/processed/islands.json";
import flowsRaw from "@/data/processed/flows.json";
import constituenciesRaw from "@/data/processed/constituencies.json";
import atollPolygonsRaw from "@/data/processed/atoll_polygons.json";
import reefIsletsRaw from "@/data/processed/reef_islets.json";

import type {
  NationalSummary,
  AtollRecord,
  IslandRecord,
  MobilityFlow,
  ConstituencyRecord,
  AtollGeoCollection,
} from "./types";

export const nationalData = nationalRaw as NationalSummary;
export const atollsData = atollsRaw as AtollRecord[];
export const islandsData = islandsRaw as IslandRecord[];
export const flowsData = flowsRaw as MobilityFlow[];
export const constituenciesData = constituenciesRaw as ConstituencyRecord[];
export const atollPolygonsGeoJSON = atollPolygonsRaw as AtollGeoCollection;
export const reefIsletsGeoJSON = reefIsletsRaw as {
  type: "FeatureCollection";
  features: { type: "Feature"; properties: Record<string, never>; geometry: { type: "Point"; coordinates: [number, number] } }[];
};

export function getAtollByCodeOrSlug(codeOrSlug: string): AtollRecord | undefined {
  const q = codeOrSlug.toLowerCase();
  return atollsData.find(
    (a) => a.slug.toLowerCase() === q || a.code.toLowerCase() === q
  );
}

export function getIslandsByAtoll(atollCode: string): IslandRecord[] {
  return islandsData
    .filter((i) => i.atollCode.toLowerCase() === atollCode.toLowerCase())
    .sort((a, b) => b.metrics2011.registeredVoters - a.metrics2011.registeredVoters);
}

export function getIslandBySlug(slug: string): IslandRecord | undefined {
  const q = slug.toLowerCase();
  return islandsData.find((i) => i.slug.toLowerCase() === q);
}

export function getPeerIslandsByScale(island: IslandRecord, count = 5): IslandRecord[] {
  const target = island.metrics2011.registeredVoters;
  return islandsData
    .filter((i) => i.slug !== island.slug && i.metrics2011.registeredVoters > 0)
    .sort(
      (a, b) =>
        Math.abs(a.metrics2011.registeredVoters - target) -
        Math.abs(b.metrics2011.registeredVoters - target)
    )
    .slice(0, count);
}

export const REGIONS_ORDER = [
  "Upper North",
  "North",
  "North Central",
  "Central",
  "South Central",
  "Upper South",
  "South",
] as const;
