export interface WardMetric {
  name: string;
  voters: number;
  pct: number;
}

export interface DestinationMetric {
  slug: string;
  atollCode: string;
  name: string;
  count: number;
  pct: number;
  isHome: boolean;
}

export interface IslandMetrics2011 {
  available: boolean;
  registeredVoters: number;
  male: number;
  female: number;
  femalePct: number | null;
  malePct: number | null;
  youthCount: number;
  youthPct: number | null;
  nationalCouncilCount: number;
  generalMemberCount: number;
  householdsCount: number;
  avgVotersPerHousehold: number | null;
  votingOnHomeIsland: number;
  votingInMale: number;
  votingOtherIsland: number;
  homeRetentionPct: number | null;
  awayPct: number | null;
  maleOutflowPct: number | null;
  ballotsHostedHere: number;
  inflowFromOtherIslands: number;
  netBallotRatioPct: number | null;
  topDestinations: DestinationMetric[];
  wards: WardMetric[];
  rawSpellingVariants: string[];
}

export interface AgeCohorts {
  "18-24": number;
  "25-34": number;
  "35-44": number;
  "45-54": number;
  "55-64": number;
  "65+": number;
}

export interface Mobility2008 {
  onIsland: number;
  inMale: number;
  inResort: number;
  inOtherIsland: number;
  abroad: number;
  offIslandCount?: number;
  offIslandPct: number | null;
}

export interface IslandMetrics2008 {
  available: boolean;
  unavailableReason: string | null;
  totalListed: number | null;
  deceasedExcluded: number | null;
  livingListed: number | null;
  dobKnownCount: number | null;
  eligible18Plus: number | null;
  under18Count: number | null;
  male: number | null;
  female: number | null;
  femalePct: number | null;
  householdsCount: number | null;
  checkedCount: number | null;
  checkedPct: number | null;
  ageCohorts: AgeCohorts | null;
  mobility: Mobility2008 | null;
  qualityNote: string | null;
}

export interface IslandRecord {
  slug: string;
  atollCode: string;
  atollName: string;
  atollOfficialName: string;
  region: string;
  provinceCode: string;
  provinceName: string;
  name: string;
  fullLabel: string;
  dhivehiName: string;
  lat: number;
  lng: number;
  isAtollCapital: boolean;
  isNationalCapital: boolean;
  status: "inhabited" | "resettled";
  statusNote: string | null;
  constituencies: string[];
  nationalRank2011: number | null;
  atollRank2011: number | null;
  metrics2011: IslandMetrics2011;
  metrics2008: IslandMetrics2008;
  postBallotResults: {
    votesRecorded: null;
    turnoutPct: null;
    candidateBreakdown: null;
    partyBreakdown: null;
    note: string;
  };
  sources: string[];
}

export interface AtollRecord {
  code: string;
  slug: string;
  order: number;
  rank2011: number;
  name: string;
  officialName: string;
  dhivehiName: string;
  capital: string;
  region: string;
  provinceCode: string;
  provinceName: string;
  bbox: [number, number, number, number];
  center: [number, number];
  islandCount: number;
  inhabitedCount2011: number;
  constituencies: string[];
  largestIsland: {
    slug: string;
    name: string;
    voters2011: number;
  };
  metrics2011: {
    registeredVoters: number;
    nationalSharePct: number;
    male: number;
    female: number;
    femalePct: number;
    youthCount: number;
    youthPct: number;
    nationalCouncilCount: number;
    householdsCount: number;
    avgVotersPerHousehold: number | null;
    votingOnHomeIsland: number;
    votingInMale: number;
    votingOtherIsland: number;
    homeRetentionPct: number;
    maleOutflowPct: number;
    ballotsHostedHere: number;
    netBallotBalance: number;
  };
  metrics2008: {
    islandsCovered: number;
    islandsTotal: number;
    coveragePct: number;
    totalListed: number;
    livingListed: number;
    eligible18Plus: number | null;
    male: number;
    female: number;
    femalePct: number | null;
    ageCohorts: AgeCohorts | null;
    mobility: Mobility2008 | null;
  };
}

export interface MobilityFlow {
  fromSlug: string;
  fromName: string;
  fromAtoll: string;
  fromCoord: [number, number];
  toSlug: string;
  toName: string;
  toAtoll: string;
  toCoord: [number, number];
  voters: number;
  shareOfOriginPct: number;
}

export interface ConstituencyRecord {
  code: string;
  atollCode: string;
  atollName: string;
  provinceCode: string;
  provinceName: string;
  voters: number;
  male: number;
  female: number;
  femalePct: number;
  youth: number;
  youthPct: number;
  islands: { slug: string; name: string; voters: number }[];
}

export interface AtollGeoFeature {
  type: "Feature";
  properties: {
    code: string;
    slug: string;
    name: string;
    officialName: string;
    dhivehiName: string;
    region: string;
    registeredVoters2011: number;
    youthPct2011: number;
    femalePct2011: number;
    homeRetentionPct2011: number;
    maleOutflowPct2011: number;
    livingListed2008: number;
    islandCount: number;
  };
  geometry: {
    type: "Polygon";
    coordinates: number[][][];
  };
}

export interface AtollGeoCollection {
  type: "FeatureCollection";
  features: AtollGeoFeature[];
}

export interface NationalSummary {
  generatedAt: string;
  platformTitle: string;
  subtitle: string;
  privacyGuarantee: string;
  postBallotTalliesAvailable: boolean;
  postBallotNotice: string;
  summary2011: {
    electionLabel: string;
    sourceWorkbook: string;
    registeredVoters: number;
    atollsCount: number;
    canonicalIslandsCount: number;
    constituenciesCount: number;
    male: number;
    female: number;
    malePct: number;
    femalePct: number;
    youthCount: number;
    youthPct: number;
    nationalCouncilCount: number;
    householdsCount: number;
    avgVotersPerHousehold: number;
    votingOnHomeIsland: number;
    votingAwayFromHome: number;
    homeRetentionPct: number;
    awayReRegistrationPct: number;
    maleOriginVoters: number;
    maleOriginPct: number;
    maleBallotsHosted: number;
    maleBallotsHostedPct: number;
    maleNetInflowVoters: number;
    maleSubLocations: Record<string, number>;
    islandSizeDistribution: {
      label: string;
      min: number;
      max: number;
      islands: number;
      voters: number;
    }[];
    provinces: {
      code: string;
      name: string;
      voters: number;
      sharePct: number;
      femalePct: number;
      youthPct: number;
    }[];
  };
  summary2008: {
    electionLabel: string;
    islandsCovered: number;
    islandsTotal: number;
    coveragePct: number;
    totalUniqueListed: number;
    livingUniqueListed: number;
    ageCohorts: AgeCohorts;
    mobility: Mobility2008;
  };
  dataHygieneAudit: {
    rawExcelFilesScanned: number;
    rawCanonicalStrings2011: number;
    canonicalIslandsProduced: number;
    potentialDuplicatePersonEntries2011: number;
    deduplicatedMisplacedFolders: string[];
    redundantArchivesIgnored: string[];
    unreadableOrEmptyFiles: string[];
    mergedAdministrativeUnits: string[];
  };
}
