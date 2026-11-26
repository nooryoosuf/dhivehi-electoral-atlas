"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import maplibregl from "maplibre-gl";
import type { EChartsOption } from "echarts";
import {
  ArrowUpRight,
  GitBranch,
  RotateCcw,
  Search,
  X,
} from "lucide-react";
import {
  atollsData,
  atollPolygonsGeoJSON,
  flowsData,
  islandsData,
  reefIsletsGeoJSON,
} from "@/lib/data";
import type { AtollRecord, IslandRecord } from "@/lib/types";
import { formatCoord, formatNum, formatPct } from "@/lib/utils";
import {
  ATLAS_CHART_PALETTE as P,
  EChart,
  MONO_FONT_STACK,
} from "@/components/charts/EChart";
import { PixelGlyph, PixelLoader } from "@/components/ui/pixel";

type MetricId =
  | "voters2011"
  | "hosted2011"
  | "maleOutflowPct"
  | "youthPct"
  | "femalePct"
  | "roll2008";

type MobilePane = "map" | "list" | "dossier";

interface MetricConfig {
  id: MetricId;
  label: string;
  shortLabel: string;
  description: string;
  unit: "count" | "pct";
  stops: [number, string][];
  getValue: (isl: IslandRecord) => number | null;
  format: (v: number | null) => string;
}

// Strict token-bound accessible choropleth scales (#B8C9C5 Mist -> #477D88 Ocean -> #101D2C Ink, #D6A65D Signal for focal highlights)
const METRICS: MetricConfig[] = [
  {
    id: "voters2011",
    label: "2011 Registered Voters",
    shortLabel: "2011 VOTERS",
    description: "Registered voters by permanent home island in the April 2011 registry.",
    unit: "count",
    stops: [
      [1, "#B8C9C5"],
      [150, "#477D88"],
      [600, "#101D2C"],
      [2000, "#D6A65D"],
    ],
    getValue: (i) => (i.metrics2011.available ? i.metrics2011.registeredVoters : null),
    format: (v) => formatNum(v),
  },
  {
    id: "hosted2011",
    label: "Ballots Hosted Locally (2011)",
    shortLabel: "HOSTED BALLOTS",
    description: "Total voters scheduled to cast ballots at polling stations on this island.",
    unit: "count",
    stops: [
      [1, "#B8C9C5"],
      [180, "#477D88"],
      [700, "#101D2C"],
      [2500, "#D6A65D"],
    ],
    getValue: (i) => (i.metrics2011.available ? i.metrics2011.ballotsHostedHere : null),
    format: (v) => formatNum(v),
  },
  {
    id: "maleOutflowPct",
    label: "Outflow to Malé (%)",
    shortLabel: "MALÉ OUTFLOW %",
    description: "Share of home-island voters re-registered to cast ballots in Malé City.",
    unit: "pct",
    stops: [
      [0, "#DFE2DE"],
      [10, "#B8C9C5"],
      [20, "#477D88"],
      [32, "#D6A65D"],
    ],
    getValue: (i) =>
      i.metrics2011.available && !i.isNationalCapital
        ? i.metrics2011.maleOutflowPct
        : 0,
    format: (v) => formatPct(v),
  },
  {
    id: "youthPct",
    label: "Youth Cohort Share (ZH %)",
    shortLabel: "YOUTH ZH %",
    description: "Share of 2011 registered voters carrying youth-wing eligibility (ZH).",
    unit: "pct",
    stops: [
      [32, "#B8C9C5"],
      [48, "#477D88"],
      [60, "#101D2C"],
    ],
    getValue: (i) => i.metrics2011.youthPct,
    format: (v) => formatPct(v),
  },
  {
    id: "femalePct",
    label: "Female Electorate Share (%)",
    shortLabel: "FEMALE %",
    description: "Female voter representation across island registries (2011 list).",
    unit: "pct",
    stops: [
      [30, "#B8C9C5"],
      [42, "#477D88"],
      [52, "#101D2C"],
    ],
    getValue: (i) => i.metrics2011.femalePct,
    format: (v) => formatPct(v),
  },
  {
    id: "roll2008",
    label: "2007–2008 Living Electoral Roll",
    shortLabel: "2008 ROLL",
    description: "Deduplicated living citizens recorded on the 2007–2008 island electoral roll.",
    unit: "count",
    stops: [
      [100, "#B8C9C5"],
      [800, "#477D88"],
      [2500, "#101D2C"],
      [10000, "#D6A65D"],
    ],
    getValue: (i) => (i.metrics2008.available ? i.metrics2008.livingListed : null),
    format: (v) => (v === null ? "UNLISTED" : formatNum(v)),
  },
];

function buildCurvedArc(
  from: [number, number],
  to: [number, number],
  segments = 28
): [number, number][] {
  const [x1, y1] = from;
  const [x2, y2] = to;
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const cx = mx - dy * 0.16;
  const cy = my + dx * 0.16;
  const coords: [number, number][] = [];
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const u = 1 - t;
    const x = u * u * x1 + 2 * u * t * cx + t * t * x2;
    const y = u * u * y1 + 2 * u * t * cy + t * t * y2;
    coords.push([Number(x.toFixed(5)), Number(y.toFixed(5))]);
  }
  return coords;
}

/**
 * Generates a crisp 21x21 RGBA pixel-reticle bracket sprite for MapLibre selected island locking.
 */
function createPixelReticleSprite(): { width: number; height: number; data: Uint8Array } {
  const size = 21;
  const data = new Uint8Array(size * size * 4);
  const setPx = (x: number, y: number, r: number, g: number, b: number, a = 255) => {
    if (x < 0 || x >= size || y < 0 || y >= size) return;
    const idx = (y * size + x) * 4;
    data[idx] = r;
    data[idx + 1] = g;
    data[idx + 2] = b;
    data[idx + 3] = a;
  };
  // Signal (#D6A65D -> 214, 166, 93) corner L-brackets + Ink (#101D2C -> 16, 29, 44) outer 1px ticks
  const coords = [
    [0, 0], [1, 0], [2, 0], [3, 0], [4, 0], [0, 1], [0, 2], [0, 3], [0, 4],
    [16, 0], [17, 0], [18, 0], [19, 0], [20, 0], [20, 1], [20, 2], [20, 3], [20, 4],
    [0, 20], [1, 20], [2, 20], [3, 20], [4, 20], [0, 16], [0, 17], [0, 18], [0, 19],
    [16, 20], [17, 20], [18, 20], [19, 20], [20, 20], [20, 16], [20, 17], [20, 18], [20, 19],
  ];
  for (const [x, y] of coords) {
    setPx(x, y, 16, 29, 44, 255);
  }
  // Inner Signal corner dots
  setPx(2, 2, 214, 166, 93, 255);
  setPx(18, 2, 214, 166, 93, 255);
  setPx(2, 18, 214, 166, 93, 255);
  setPx(18, 18, 214, 166, 93, 255);

  return { width: size, height: size, data };
}

export function MaldivesAtlasMap() {
  const searchParams = useSearchParams();
  const initialAtollParam = searchParams.get("atoll");
  const initialIslandParam = searchParams.get("island");

  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const [mapLoaded, setMapLoaded] = useState(false);

  const [mobilePane, setMobilePane] = useState<MobilePane>("map");
  const [metricId, setMetricId] = useState<MetricId>("voters2011");
  const [showArcs, setShowArcs] = useState<boolean>(true);
  const [selectedAtollCode, setSelectedAtollCode] = useState<string>("ALL");
  const [searchFilter, setSearchFilter] = useState<string>("");
  const [selectedIsland, setSelectedIsland] = useState<IslandRecord | null>(() => {
    if (initialIslandParam) {
      return islandsData.find((i) => i.slug === initialIslandParam) || null;
    }
    return islandsData.find((i) => i.slug === "k-male-city") || null;
  });

  const activeMetric = useMemo(
    () => METRICS.find((m) => m.id === metricId) || METRICS[0],
    [metricId]
  );

  const islandsGeoJSON = useMemo(() => {
    return {
      type: "FeatureCollection" as const,
      features: islandsData.map((isl) => {
        const val = activeMetric.getValue(isl);
        const baseCount =
          metricId === "roll2008"
            ? isl.metrics2008.livingListed || 80
            : metricId === "hosted2011"
            ? isl.metrics2011.ballotsHostedHere || 30
            : isl.metrics2011.registeredVoters || 30;
        const radius = Math.max(
          4,
          Math.min(20, 3.0 + Math.sqrt(baseCount) * 0.21)
        );
        return {
          type: "Feature" as const,
          properties: {
            slug: isl.slug,
            name: isl.name,
            fullLabel: isl.fullLabel,
            atollCode: isl.atollCode,
            atollName: isl.atollName,
            isCapital: isl.isAtollCapital || isl.isNationalCapital,
            hasValue: val !== null,
            metricValue: val ?? -1,
            formattedValue: activeMetric.format(val),
            voters2011: isl.metrics2011.registeredVoters,
            hosted2011: isl.metrics2011.ballotsHostedHere,
            radius,
          },
          geometry: {
            type: "Point" as const,
            coordinates: [isl.lng, isl.lat],
          },
        };
      }),
    };
  }, [activeMetric, metricId]);

  const arcsGeoJSON = useMemo(() => {
    const filteredFlows = selectedIsland
      ? flowsData.filter(
          (f) =>
            f.fromSlug === selectedIsland.slug ||
            (selectedIsland.isNationalCapital &&
              f.toSlug === "k-male-city" &&
              f.voters >= 25)
        )
      : flowsData.filter((f) => f.voters >= 18).slice(0, 75);

    return {
      type: "FeatureCollection" as const,
      features: filteredFlows.map((fl) => ({
        type: "Feature" as const,
        properties: {
          weight: Math.max(0.8, Math.min(3.6, Math.log10(fl.voters) * 1.3)),
        },
        geometry: {
          type: "LineString" as const,
          coordinates: buildCurvedArc(fl.fromCoord, fl.toCoord),
        },
      })),
    };
  }, [selectedIsland]);

  const graticuleGeoJSON = useMemo(() => {
    const latLines = [7, 6, 5, 4, 3, 2, 1, 0, -0.5, -1].map((lat) => ({
      type: "Feature" as const,
      properties: { isEquator: lat === 0 },
      geometry: {
        type: "LineString" as const,
        coordinates: [
          [71.5, lat],
          [75.0, lat],
        ],
      },
    }));
    const lngLines = [72.5, 73.0, 73.5, 74.0].map((lng) => ({
      type: "Feature" as const,
      properties: { isEquator: false },
      geometry: {
        type: "LineString" as const,
        coordinates: [
          [lng, -1.2],
          [lng, 7.6],
        ],
      },
    }));
    return {
      type: "FeatureCollection" as const,
      features: [...latLines, ...lngLines],
    };
  }, []);

  const flyToAtoll = useCallback((atoll: AtollRecord) => {
    setSelectedAtollCode(atoll.code);
    setMobilePane("map");
    const map = mapRef.current;
    if (!map) return;
    map.fitBounds(
      [
        [atoll.bbox[0], atoll.bbox[1]],
        [atoll.bbox[2], atoll.bbox[3]],
      ],
      { padding: 60, maxZoom: 11.2, duration: 750 }
    );
  }, []);

  const resetArchipelagoView = useCallback(() => {
    setSelectedAtollCode("ALL");
    const map = mapRef.current;
    if (!map) return;
    map.fitBounds(
      [
        [72.45, -0.82],
        [73.95, 7.22],
      ],
      { padding: 36, duration: 750 }
    );
  }, []);

  const focusIsland = useCallback((isl: IslandRecord, zoomIn = true) => {
    setSelectedIsland(isl);
    setMobilePane("map");
    const map = mapRef.current;
    if (!map || !zoomIn) return;
    setTimeout(() => {
      map.resize();
      map.flyTo({
        center: [isl.lng, isl.lat],
        zoom: Math.max(map.getZoom(), 9.8),
        duration: 750,
      });
    }, 30);
  }, []);

  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    const map = new maplibregl.Map({
      container: mapContainerRef.current,
      style: {
        version: 8,
        sources: {},
        layers: [
          {
            id: "ocean-background",
            type: "background",
            paint: {
              "background-color": "#ECEDE8",
            },
          },
        ],
      },
      bounds: [
        [72.45, -0.82],
        [73.95, 7.22],
      ],
      fitBoundsOptions: { padding: 36 },
      minZoom: 5.2,
      maxZoom: 15,
      attributionControl: false,
    });

    map.addControl(
      new maplibregl.NavigationControl({ showCompass: false }),
      "bottom-right"
    );
    map.addControl(
      new maplibregl.AttributionControl({
        compact: true,
        customAttribution: "Maldives Gazetteer & Reef Geometry © OpenStreetMap",
      }),
      "bottom-left"
    );

    const popup = new maplibregl.Popup({
      closeButton: false,
      closeOnClick: false,
      offset: 12,
    });

    map.on("load", () => {
      // Register pixel reticle sprite
      map.addImage("pixel-reticle", createPixelReticleSprite(), { pixelRatio: 1 });

      // 1. Graticules & Equator
      map.addSource("graticules", {
        type: "geojson",
        data: graticuleGeoJSON,
      });
      map.addLayer({
        id: "graticule-lines",
        type: "line",
        source: "graticules",
        paint: {
          "line-color": [
            "case",
            ["get", "isEquator"],
            "#D6A65D",
            "#DFE2DE",
          ],
          "line-width": ["case", ["get", "isEquator"], 1.3, 0.85],
          "line-dasharray": [3, 3],
        },
      });

      // 2. Atoll Lagoon Envelopes
      map.addSource("atolls", {
        type: "geojson",
        data: atollPolygonsGeoJSON as unknown as GeoJSON.FeatureCollection,
      });
      map.addLayer({
        id: "atoll-fill",
        type: "fill",
        source: "atolls",
        paint: {
          "fill-color": "#FFFFFF",
          "fill-opacity": 0.8,
        },
      });
      map.addLayer({
        id: "atoll-outline",
        type: "line",
        source: "atolls",
        paint: {
          "line-color": "#B8C9C5",
          "line-width": 1.15,
        },
      });

      // 2b. Uninhabited Reef Cays
      map.addSource("reef-islets", {
        type: "geojson",
        data: reefIsletsGeoJSON as unknown as GeoJSON.FeatureCollection,
      });
      map.addLayer({
        id: "reef-islets-dots",
        type: "circle",
        source: "reef-islets",
        paint: {
          "circle-radius": [
            "interpolate",
            ["linear"],
            ["zoom"],
            5.5,
            1.1,
            9,
            2.2,
            12,
            3.8,
          ],
          "circle-color": "#B8C9C5",
          "circle-opacity": 0.65,
        },
      });

      // 3. Migration Flow Arcs
      map.addSource("migration-arcs", {
        type: "geojson",
        data: arcsGeoJSON,
      });
      map.addLayer({
        id: "migration-arcs-layer",
        type: "line",
        source: "migration-arcs",
        paint: {
          "line-color": "#D6A65D",
          "line-width": ["get", "weight"],
          "line-opacity": 0.48,
        },
      });

      // 4. Canonical Islands
      map.addSource("islands", {
        type: "geojson",
        data: islandsGeoJSON,
      });

      map.addLayer({
        id: "islands-circles",
        type: "circle",
        source: "islands",
        paint: {
          "circle-radius": [
            "interpolate",
            ["linear"],
            ["zoom"],
            5.5,
            ["*", ["get", "radius"], 0.72],
            9,
            ["*", ["get", "radius"], 1.15],
            12,
            ["*", ["get", "radius"], 1.5],
          ],
          "circle-color": "#477D88",
          "circle-opacity": ["case", ["get", "hasValue"], 0.92, 0.35],
          "circle-stroke-color": "#FFFFFF",
          "circle-stroke-width": ["case", ["get", "isCapital"], 1.6, 0.9],
        },
      });

      // Pixel Target Reticle Symbol Layer on Active Island
      map.addLayer({
        id: "island-pixel-reticle",
        type: "symbol",
        source: "islands",
        filter: ["==", ["get", "slug"], "k-male-city"],
        layout: {
          "icon-image": "pixel-reticle",
          "icon-size": 1.35,
          "icon-allow-overlap": true,
        },
      });

      map.on("mouseenter", "islands-circles", (e) => {
        map.getCanvas().style.cursor = "pointer";
        const feat = e.features?.[0];
        if (!feat || feat.geometry.type !== "Point") return;
        const p = feat.properties || {};
        const coords = feat.geometry.coordinates.slice() as [number, number];
        popup
          .setLngLat(coords)
          .setHTML(
            `
            <div style="min-width:190px">
              <div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px;border-bottom:1px solid #DFE2DE;padding-bottom:4px;margin-bottom:5px">
                <span style="font-weight:600;font-size:12.5px;color:#101D2C">${p.fullLabel}</span>
                <span style="font-family:${MONO_FONT_STACK};font-size:10px;color:#747C84">${p.atollCode}</span>
              </div>
              <div style="display:flex;justify-content:space-between;font-size:11px;margin-bottom:2px">
                <span style="color:#747C84">Active Metric</span>
                <strong style="font-family:${MONO_FONT_STACK};color:#477D88">${p.formattedValue}</strong>
              </div>
              <div style="display:flex;justify-content:space-between;font-size:10.5px;color:#747C84">
                <span>2011 Origin / Hosted</span>
                <span style="font-family:${MONO_FONT_STACK};color:#101D2C">${Number(p.voters2011).toLocaleString()} / ${Number(p.hosted2011).toLocaleString()}</span>
              </div>
            </div>
          `
          )
          .addTo(map);
      });

      map.on("mouseleave", "islands-circles", () => {
        map.getCanvas().style.cursor = "";
        popup.remove();
      });

      map.on("click", "islands-circles", (e) => {
        const slug = e.features?.[0]?.properties?.slug;
        if (!slug) return;
        const found = islandsData.find((i) => i.slug === slug);
        if (found) setSelectedIsland(found);
      });

      map.on("click", "atoll-fill", (e) => {
        const islandHits = map.queryRenderedFeatures(e.point, {
          layers: ["islands-circles"],
        });
        if (islandHits.length > 0) return;
        const code = e.features?.[0]?.properties?.code;
        const atoll = atollsData.find((a) => a.code === code);
        if (atoll) flyToAtoll(atoll);
      });

      setMapLoaded(true);
    });

    mapRef.current = map;

    return () => {
      popup.remove();
      map.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Resize map cleanly when switching back to map tab on mobile
  useEffect(() => {
    if (mobilePane === "map" && mapRef.current) {
      setTimeout(() => mapRef.current?.resize(), 40);
    }
  }, [mobilePane]);

  useEffect(() => {
    if (!mapLoaded) return;
    if (initialIslandParam) {
      const found = islandsData.find((i) => i.slug === initialIslandParam);
      if (found) focusIsland(found, true);
    } else if (initialAtollParam) {
      const atoll = atollsData.find(
        (a) =>
          a.code.toLowerCase() === initialAtollParam.toLowerCase() ||
          a.slug.toLowerCase() === initialAtollParam.toLowerCase()
      );
      if (atoll) flyToAtoll(atoll);
    }
  }, [mapLoaded, initialAtollParam, initialIslandParam, flyToAtoll, focusIsland]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapLoaded) return;

    const islSource = map.getSource("islands") as maplibregl.GeoJSONSource | undefined;
    if (islSource) islSource.setData(islandsGeoJSON);

    const stopExpr: unknown[] = [
      "interpolate",
      ["linear"],
      ["get", "metricValue"],
    ];
    for (const [val, col] of activeMetric.stops) {
      stopExpr.push(val, col);
    }

    map.setPaintProperty("islands-circles", "circle-color", [
      "case",
      ["!", ["get", "hasValue"]],
      "#DFE2DE",
      stopExpr as maplibregl.ExpressionSpecification,
    ]);
  }, [mapLoaded, islandsGeoJSON, activeMetric]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapLoaded) return;

    const arcSrc = map.getSource("migration-arcs") as maplibregl.GeoJSONSource | undefined;
    if (arcSrc) arcSrc.setData(arcsGeoJSON);

    map.setLayoutProperty(
      "migration-arcs-layer",
      "visibility",
      showArcs ? "visible" : "none"
    );

    map.setFilter("island-pixel-reticle", [
      "==",
      ["get", "slug"],
      selectedIsland?.slug || "",
    ]);
  }, [mapLoaded, arcsGeoJSON, showArcs, selectedIsland]);

  const rankedSidebarIslands = useMemo(() => {
    const q = searchFilter.trim().toLowerCase();
    return islandsData
      .filter((i) => {
        if (selectedAtollCode !== "ALL" && i.atollCode !== selectedAtollCode) {
          return false;
        }
        if (
          q &&
          !i.fullLabel.toLowerCase().includes(q) &&
          !i.atollName.toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        const va = activeMetric.getValue(a) ?? -1;
        const vb = activeMetric.getValue(b) ?? -1;
        return vb - va;
      });
  }, [selectedAtollCode, searchFilter, activeMetric]);

  const inspectorChartOption = useMemo<EChartsOption | null>(() => {
    if (!selectedIsland || !selectedIsland.metrics2011.available) return null;
    const m = selectedIsland.metrics2011;
    return {
      grid: { left: 84, right: 34, top: 8, bottom: 14 },
      xAxis: { type: "value", max: m.registeredVoters, show: false },
      yAxis: {
        type: "category",
        data: ["Other Isl.", "Malé Box", "Home Box"],
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: {
          fontFamily: MONO_FONT_STACK,
          fontSize: 10,
          color: P.muted,
        },
      },
      series: [
        {
          type: "bar",
          barWidth: 10,
          data: [
            { value: m.votingOtherIsland, itemStyle: { color: P.mist } },
            { value: m.votingInMale, itemStyle: { color: P.signal } },
            { value: m.votingOnHomeIsland, itemStyle: { color: P.ocean } },
          ],
          label: {
            show: true,
            position: "right",
            fontFamily: MONO_FONT_STACK,
            fontSize: 10,
            color: P.ink,
          },
        },
      ],
    };
  }, [selectedIsland]);

  return (
    <div className="flex h-[calc(100vh-54px)] min-h-[600px] flex-col bg-[#F4F2EC] lg:h-[calc(100vh-81px)]">
      {/* TOP SWISS TECHNICAL CONTROL RIBBON */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-[#101D2C] bg-[#FFFFFF] px-4 py-2 sm:px-6">
        <div className="flex items-center gap-1.5 overflow-x-auto py-0.5">
          <span className="mr-1 hidden items-center gap-1.5 font-mono-data text-[10px] font-medium uppercase tracking-[0.14em] text-[#747C84] xl:inline-flex">
            <PixelGlyph variant="reticle" color="#477D88" size={9} />
            LAYER:
          </span>
          {METRICS.map((m) => {
            const active = m.id === metricId;
            return (
              <button
                key={m.id}
                onClick={() => setMetricId(m.id)}
                className={`shrink-0 border px-2.5 py-1 font-mono-data text-[10.5px] font-medium uppercase tracking-wider transition-colors ${
                  active
                    ? "border-[#101D2C] bg-[#101D2C] text-[#FFFFFF]"
                    : "border-[#DFE2DE] bg-[#F4F2EC] text-[#747C84] hover:border-[#477D88] hover:text-[#101D2C]"
                }`}
              >
                {m.shortLabel}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowArcs((v) => !v)}
            className={`inline-flex items-center gap-1.5 border px-2.5 py-1 font-mono-data text-[10.5px] font-medium uppercase tracking-wider transition-colors ${
              showArcs
                ? "border-[#D6A65D] bg-[#D6A65D]/18 text-[#101D2C]"
                : "border-[#DFE2DE] bg-[#F4F2EC] text-[#747C84]"
            }`}
          >
            <GitBranch className="h-3 w-3 text-[#477D88]" />
            <span className="hidden sm:inline">FLOW ARCS</span>
          </button>

          <select
            value={selectedAtollCode}
            onChange={(e) => {
              const val = e.target.value;
              if (val === "ALL") {
                resetArchipelagoView();
              } else {
                const found = atollsData.find((a) => a.code === val);
                if (found) flyToAtoll(found);
              }
            }}
            aria-label="Filter and zoom to atoll"
            className="border border-[#101D2C] bg-[#FFFFFF] px-2.5 py-1 font-mono-data text-[11px] font-medium text-[#101D2C] focus:outline-none"
          >
            <option value="ALL">ALL 20 ATOLLS (MERIDIAN)</option>
            {atollsData.map((a) => (
              <option key={a.code} value={a.code}>
                {a.code} · {a.name.toUpperCase()} ({a.islandCount})
              </option>
            ))}
          </select>

          <button
            onClick={resetArchipelagoView}
            title="Reset full Maldives meridian view"
            className="inline-flex items-center gap-1 border border-[#DFE2DE] bg-[#F4F2EC] px-2.5 py-1 font-mono-data text-[10.5px] uppercase text-[#747C84] hover:border-[#101D2C] hover:text-[#101D2C]"
          >
            <RotateCcw className="h-3 w-3" />
            <span className="hidden md:inline">RESET</span>
          </button>
        </div>
      </div>

      {/* DEDICATED MOBILE/TABLET WORKSPACE SWITCHER (< lg) */}
      <div className="grid grid-cols-3 border-b border-[#DFE2DE] bg-[#ECEDE8] font-mono-data text-[10.5px] uppercase tracking-[0.12em] lg:hidden">
        <button
          onClick={() => setMobilePane("map")}
          className={`py-2 text-center font-medium ${
            mobilePane === "map"
              ? "border-b-2 border-[#101D2C] bg-[#FFFFFF] text-[#101D2C]"
              : "text-[#747C84]"
          }`}
        >
          01 · MAP
        </button>
        <button
          onClick={() => setMobilePane("list")}
          className={`border-x border-[#DFE2DE] py-2 text-center font-medium ${
            mobilePane === "list"
              ? "border-b-2 border-b-[#101D2C] bg-[#FFFFFF] text-[#101D2C]"
              : "text-[#747C84]"
          }`}
        >
          02 · RANK ({rankedSidebarIslands.length})
        </button>
        <button
          onClick={() => setMobilePane("dossier")}
          className={`py-2 text-center font-medium ${
            mobilePane === "dossier"
              ? "border-b-2 border-[#101D2C] bg-[#FFFFFF] text-[#101D2C]"
              : "text-[#747C84]"
          }`}
        >
          03 · DOSSIER
        </button>
      </div>

      {/* MAIN 12-COLUMN CARTOGRAPHIC COCKPIT */}
      <div className="relative grid flex-1 grid-cols-1 overflow-hidden lg:grid-cols-12">
        {/* PANE 1: LEFT RANKING INDEX */}
        <aside
          className={`${
            mobilePane === "list" ? "flex" : "hidden"
          } flex-col overflow-hidden border-r border-[#DFE2DE] bg-[#FFFFFF] lg:col-span-3 lg:flex`}
        >
          <div className="border-b border-[#DFE2DE] bg-[#F4F2EC] p-3.5">
            <div className="font-mono-data text-[10px] font-medium uppercase tracking-[0.14em] text-[#477D88]">
              [ACTIVE LAYER INDEX]
            </div>
            <div className="mt-0.5 text-sm font-semibold text-[#101D2C]">
              {activeMetric.label}
            </div>
            <p className="mt-1 text-[11px] leading-relaxed text-[#747C84]">
              {activeMetric.description}
            </p>

            {/* Stepped Scale Legend */}
            <div className="mt-3 flex items-center gap-1">
              {activeMetric.stops.map(([val, col], idx) => (
                <div key={idx} className="flex-1">
                  <div className="h-[6px] w-full" style={{ backgroundColor: col }} />
                  <div className="mt-1 font-mono-data text-[9.5px] text-[#747C84]">
                    {activeMetric.unit === "pct" ? `${val}%` : formatNum(val)}
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-3 flex items-center gap-2 border border-[#DFE2DE] bg-[#FFFFFF] px-2.5 py-1.5">
              <Search className="h-3.5 w-3.5 text-[#477D88]" />
              <input
                type="text"
                value={searchFilter}
                onChange={(e) => setSearchFilter(e.target.value)}
                placeholder="Filter ranked nodes..."
                className="w-full bg-transparent text-xs text-[#101D2C] placeholder:text-[#747C84] focus:outline-none"
              />
              {searchFilter && (
                <button onClick={() => setSearchFilter("")}>
                  <X className="h-3 w-3 text-[#747C84]" />
                </button>
              )}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-[#ECEDE8]">
            {rankedSidebarIslands.map((isl, idx) => {
              const val = activeMetric.getValue(isl);
              const isSel = selectedIsland?.slug === isl.slug;
              return (
                <button
                  key={isl.slug}
                  onClick={() => focusIsland(isl, true)}
                  className={`flex w-full items-center justify-between px-3.5 py-2 text-left text-xs transition-colors ${
                    isSel
                      ? "bg-[#101D2C] text-[#FFFFFF]"
                      : "hover:bg-[#F4F2EC] text-[#101D2C]"
                  }`}
                >
                  <div className="flex items-baseline gap-2.5 truncate pr-2">
                    <span
                      className={`w-6 font-mono-data text-[10px] ${
                        isSel ? "text-[#B8C9C5]" : "text-[#747C84]"
                      }`}
                    >
                      {String(idx + 1).padStart(3, "0")}
                    </span>
                    <span className="truncate font-medium">{isl.fullLabel}</span>
                  </div>
                  <span
                    className={`shrink-0 font-mono-data text-[11.5px] font-medium ${
                      isSel ? "text-[#D6A65D]" : "text-[#477D88]"
                    }`}
                  >
                    {activeMetric.format(val)}
                  </span>
                </button>
              );
            })}
          </div>
        </aside>

        {/* PANE 2: CENTER MAPLIBRE CANVAS */}
        <div
          className={`${
            mobilePane === "map" ? "block" : "hidden"
          } relative h-full min-h-[400px] lg:col-span-6 lg:block`}
        >
          {!mapLoaded && (
            <div className="absolute inset-0 z-10 flex items-center justify-center bg-[#ECEDE8]">
              <PixelLoader label="INITIALISING VECTOR REEF PROJECTION" />
            </div>
          )}
          <div ref={mapContainerRef} className="h-full w-full" />

          {/* Floating N->S Atoll Strip on Desktop */}
          <div className="pointer-events-auto absolute top-3 left-3 hidden max-h-[calc(100%-24px)] flex-col overflow-y-auto border border-[#101D2C] bg-[#FFFFFF]/95 p-1 xl:flex">
            <div className="px-1.5 py-1 font-mono-data text-[9px] font-semibold uppercase tracking-widest text-[#747C84]">
              N→S
            </div>
            {atollsData.map((a) => (
              <button
                key={a.code}
                onClick={() => flyToAtoll(a)}
                title={`${a.code} — ${a.name}`}
                className={`px-1.5 py-0.5 font-mono-data text-[10px] font-medium transition-colors ${
                  selectedAtollCode === a.code
                    ? "bg-[#101D2C] text-[#FFFFFF]"
                    : "text-[#101D2C] hover:bg-[#ECEDE8]"
                }`}
              >
                {a.code}
              </button>
            ))}
          </div>

          {/* Compact Mobile Bottom Selected Island Bar */}
          {selectedIsland && (
            <div className="absolute right-3 bottom-9 left-3 flex items-center justify-between border border-[#101D2C] bg-[#FFFFFF] px-3.5 py-2.5 shadow-sm lg:hidden">
              <div>
                <div className="text-xs font-semibold text-[#101D2C]">
                  {selectedIsland.fullLabel}
                </div>
                <div className="font-mono-data text-[10.5px] text-[#477D88]">
                  {activeMetric.shortLabel}:{" "}
                  {activeMetric.format(activeMetric.getValue(selectedIsland))}
                </div>
              </div>
              <button
                onClick={() => setMobilePane("dossier")}
                className="border border-[#101D2C] bg-[#101D2C] px-2.5 py-1.5 font-mono-data text-[10px] uppercase tracking-wider text-[#FFFFFF]"
              >
                INSPECT →
              </button>
            </div>
          )}
        </div>

        {/* PANE 3: RIGHT TELEMETRY DOSSIER (OPEN SWISS HAIRLINES — ZERO ROUNDED CARDS) */}
        <aside
          className={`${
            mobilePane === "dossier" ? "flex" : "hidden"
          } flex-col overflow-y-auto border-l border-[#DFE2DE] bg-[#FFFFFF] p-4 sm:p-5 lg:col-span-3 lg:flex`}
        >
          {selectedIsland ? (
            <div className="flex flex-1 flex-col justify-between">
              <div>
                <div className="flex items-center justify-between font-mono-data text-[10px] uppercase tracking-[0.14em] text-[#477D88]">
                  <span className="inline-flex items-center gap-1.5">
                    <PixelGlyph variant="beacon" color="#D6A65D" size={9} />
                    GEOGRAPHICAL DOSSIER
                  </span>
                  <span className="text-[#747C84]">
                    {selectedIsland.nationalRank2011
                      ? `#${String(selectedIsland.nationalRank2011).padStart(3, "0")}/195`
                      : "2008 ROLL"}
                  </span>
                </div>

                <div className="mt-2.5 border-b border-[#101D2C] pb-3.5">
                  <div className="flex items-baseline justify-between gap-2">
                    <h2 className="text-2xl font-semibold tracking-tight text-[#101D2C]">
                      {selectedIsland.fullLabel}
                    </h2>
                    {selectedIsland.dhivehiName && (
                      <span className="text-base text-[#747C84]" dir="rtl">
                        {selectedIsland.dhivehiName}
                      </span>
                    )}
                  </div>
                  <div className="mt-0.5 text-xs text-[#747C84]">
                    {selectedIsland.atollName} · {selectedIsland.atollOfficialName}
                  </div>
                  <div className="mt-1.5 font-mono-data text-[10.5px] text-[#477D88]">
                    {formatCoord(selectedIsland.lat, selectedIsland.lng)}
                    {selectedIsland.constituencies.length > 0 &&
                      ` · SEAT ${selectedIsland.constituencies.join(",")}`}
                  </div>
                </div>

                {/* Open Hairline Key Figures */}
                <div className="grid grid-cols-2 border-b border-[#DFE2DE]">
                  <div className="border-r border-[#DFE2DE] py-3 pr-3">
                    <div className="font-mono-data text-[9.5px] uppercase tracking-wider text-[#747C84]">
                      2011 VOTERS
                    </div>
                    <div className="mt-1 font-mono-data text-xl font-medium text-[#101D2C]">
                      {formatNum(selectedIsland.metrics2011.registeredVoters)}
                    </div>
                  </div>
                  <div className="py-3 pl-3">
                    <div className="font-mono-data text-[9.5px] uppercase tracking-wider text-[#747C84]">
                      HOSTED BALLOTS
                    </div>
                    <div className="mt-1 font-mono-data text-xl font-medium text-[#477D88]">
                      {formatNum(selectedIsland.metrics2011.ballotsHostedHere)}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 border-b border-[#DFE2DE]">
                  <div className="border-r border-[#DFE2DE] py-3 pr-3">
                    <div className="font-mono-data text-[9.5px] uppercase tracking-wider text-[#747C84]">
                      YOUTH (ZH)
                    </div>
                    <div className="mt-1 font-mono-data text-sm font-medium text-[#101D2C]">
                      {formatPct(selectedIsland.metrics2011.youthPct)}{" "}
                      <span className="text-[#747C84]">
                        ({formatNum(selectedIsland.metrics2011.youthCount)})
                      </span>
                    </div>
                  </div>
                  <div className="py-3 pl-3">
                    <div className="font-mono-data text-[9.5px] uppercase tracking-wider text-[#747C84]">
                      FEMALE SHARE
                    </div>
                    <div className="mt-1 font-mono-data text-sm font-medium text-[#101D2C]">
                      {formatPct(selectedIsland.metrics2011.femalePct)}{" "}
                      <span className="text-[#747C84]">
                        ({formatNum(selectedIsland.metrics2011.female)})
                      </span>
                    </div>
                  </div>
                </div>

                {/* Ballot Split Chart */}
                {inspectorChartOption && (
                  <div className="mt-4 border-b border-[#DFE2DE] pb-3">
                    <div className="font-mono-data text-[10px] uppercase tracking-[0.12em] text-[#747C84]">
                      BALLOT BOX PARTITION (2011)
                    </div>
                    <EChart option={inspectorChartOption} height={106} />
                  </div>
                )}

                {/* 2008 Baseline */}
                <div className="mt-3.5 text-xs">
                  <div className="font-mono-data text-[10px] uppercase tracking-[0.12em] text-[#747C84]">
                    2007–2008 ROLL BASELINE
                  </div>
                  {selectedIsland.metrics2008.available ? (
                    <div className="mt-2 space-y-1.5 font-mono-data text-[11px]">
                      <div className="flex justify-between">
                        <span className="text-[#747C84]">LIVING LISTED</span>
                        <span className="font-medium text-[#101D2C]">
                          {formatNum(selectedIsland.metrics2008.livingListed)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#747C84]">VERIFIED 18+</span>
                        <span className="font-medium text-[#101D2C]">
                          {formatNum(selectedIsland.metrics2008.eligible18Plus)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#747C84]">OFF-ISLAND %</span>
                        <span className="font-medium text-[#477D88]">
                          {formatPct(
                            selectedIsland.metrics2008.mobility?.offIslandPct
                          )}
                        </span>
                      </div>
                    </div>
                  ) : (
                    <p className="mt-1.5 text-[11px] text-[#747C84]">
                      {selectedIsland.metrics2008.unavailableReason}
                    </p>
                  )}
                </div>
              </div>

              <div className="mt-6 space-y-2 border-t border-[#DFE2DE] pt-3">
                <Link
                  href={`/islands/${selectedIsland.slug}`}
                  className="flex w-full items-center justify-between border border-[#477D88] bg-[#477D88] px-3.5 py-2.5 font-mono-data text-[11px] font-medium uppercase tracking-wider text-[#FFFFFF] transition-colors hover:border-[#101D2C] hover:bg-[#101D2C]"
                >
                  <span>OPEN ISLAND PROFILE</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
                <Link
                  href={`/atolls/${selectedIsland.atollCode.toLowerCase()}`}
                  className="flex w-full items-center justify-between border border-[#DFE2DE] bg-[#F4F2EC] px-3.5 py-2 font-mono-data text-[10.5px] uppercase tracking-wider text-[#101D2C] transition-colors hover:border-[#101D2C]"
                >
                  <span>{selectedIsland.atollName} ATOLL</span>
                  <ArrowUpRight className="h-3.5 w-3.5 text-[#477D88]" />
                </Link>
              </div>
            </div>
          ) : null}
        </aside>
      </div>
    </div>
  );
}
