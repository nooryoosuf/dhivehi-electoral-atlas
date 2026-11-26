# Dhivehi Electoral Atlas

**National Electoral Geography, Registry Baseline & Voter Mobility of the Maldives**

An interactive digital cartographic atlas and statistical research publication exploring voter registration, demographic cohorts, constituency allocations, and domestic ballot mobility across all **20 administrative atolls** and **196 canonical islands** of the Republic of Maldives.

## Architecture & Visual System

- **Design Language:** Modern Swiss Editorial × Digital Cartography × Subtle Pixel Design
- **Framework:** Next.js (App Router, Static Export) + TypeScript + Tailwind CSS v4
- **Cartography:** MapLibre GL JS with self-hosted WGS84 Maldives reef-envelope & island gazetteer vectors
- **Data Visualisation:** Apache ECharts (SVG renderer)
- **Data Explorer:** TanStack Table + Radix UI primitives + Motion for React
- **Typography:** Geist Sans · IBM Plex Mono (`tabular-nums`) · Instrument Serif

## Data Privacy & Source Integrity

- **Zero PII Guarantee:** Raw archival voter workbooks remain strictly outside this repository. All processed JSON datasets under `src/data/processed/` contain **zero** personally identifiable voter information (all names, National ID card numbers, exact birthdates, death dates, and individual house records were stripped offline prior to aggregation).
- **Zero Fabrication Policy:** Source archives represent pre-election voter registries and field residency rolls (`46,106` voters in the April 2011 registry; `278,702` deduplicated living citizens across `187` covered islands in the 2007–2008 baseline). Post-ballot cast vote tallies, turnout percentages, and candidate/party breakdowns are never fabricated or assumed zero.

## Local Development

```bash
npm install
npm run dev
```

To verify all mathematical sums, coordinates, and privacy invariants across the processed JSON files:

```bash
python scripts/verify_calculations.py
```
