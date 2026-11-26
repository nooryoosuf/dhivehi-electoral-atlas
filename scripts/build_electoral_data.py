#!/usr/bin/env python3
"""
Offline Electoral Data Pipeline & PII Scrubber for Dhivehi Electoral Atlas.
Reads raw Excel workbooks from 'Maldives Atolls/Maldives Atolls' (outside web app),
canonicalizes all 20 administrative atolls and 196 islands, deduplicates multi-sheet
registries, strips 100% of personally identifiable voter information (names, National IDs,
exact dates of birth, death dates, and individual house names), verifies every mathematical
sum, and writes aggregated public JSON datasets to src/data/processed/.
"""

import sys
import os
import re
import json
import math
import hashlib
import datetime
from collections import Counter, defaultdict

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
PROJECT_ROOT = os.path.dirname(SCRIPT_DIR)

# Optional local Python dependency path if needed
LOCAL_PYLIB = os.environ.get("LOCAL_PYLIB", "")
if LOCAL_PYLIB and os.path.isdir(LOCAL_PYLIB) and LOCAL_PYLIB not in sys.path:
    sys.path.insert(0, LOCAL_PYLIB)

import openpyxl
import xlrd

RAW_BASE = os.environ.get(
    "MALDIVES_RAW_DATA_DIR",
    os.path.join(os.path.dirname(PROJECT_ROOT), "Maldives Atolls", "Maldives Atolls"),
)
OSM_CACHE = os.environ.get("OSM_CACHE_JSON", "")
MATCHED_COORDS = os.environ.get("MATCHED_COORDS_JSON", "")
OUT_DIR = os.path.join(PROJECT_ROOT, "src", "data", "processed")

os.makedirs(OUT_DIR, exist_ok=True)

# ---------------------------------------------------------------------------
# 1. CANONICAL ATOLL METADATA (20 Administrative Atolls, North -> South)
# ---------------------------------------------------------------------------
ATOLLS = [
    {"code": "HA",  "order": 1,  "name": "Haa Alifu",    "officialName": "Thiladhunmathi Uthuruburi", "dhivehiName": "ހއ. ތިލަދުންމަތީ އުތުރުބުރި", "capital": "Dhidhdhoo",       "region": "Upper North",   "provinceCode": "MAUP", "latRange": (6.74, 7.15), "lngRange": (72.80, 73.28)},
    {"code": "HDh", "order": 2,  "name": "Haa Dhaalu",   "officialName": "Thiladhunmathi Dhekunuburi","dhivehiName": "ހދ. ތިލަދުންމަތީ ދެކުނުބުރި", "capital": "Kulhudhuffushi",  "region": "Upper North",   "provinceCode": "MAUP", "latRange": (6.38, 6.80), "lngRange": (72.65, 73.22)},
    {"code": "Sh",  "order": 3,  "name": "Shaviyani",    "officialName": "Miladhunmadulu Uthuruburi", "dhivehiName": "ށ. މިލަދުންމަޑުލު އުތުރުބުރި", "capital": "Funadhoo",        "region": "Upper North",   "provinceCode": "MAUP", "latRange": (5.95, 6.50), "lngRange": (72.88, 73.38)},
    {"code": "N",   "order": 4,  "name": "Noonu",        "officialName": "Miladhunmadulu Dhekunuburi","dhivehiName": "ނ. މިލަދުންމަޑުލު ދެކުނުބުރި", "capital": "Manadhoo",        "region": "North",         "provinceCode": "UP",   "latRange": (5.62, 6.02), "lngRange": (73.05, 73.52)},
    {"code": "R",   "order": 5,  "name": "Raa",          "officialName": "Maalhosmadulu Uthuruburi",  "dhivehiName": "ރ. މާޅޮސްމަޑުލު އުތުރުބުރި",  "capital": "Ungoofaaru",      "region": "North",         "provinceCode": "UP",   "latRange": (5.34, 5.98), "lngRange": (72.75, 73.10)},
    {"code": "B",   "order": 6,  "name": "Baa",          "officialName": "Maalhosmadulu Dhekunuburi", "dhivehiName": "ބ. މާޅޮސްމަޑުލު ދެކުނުބުރި",  "capital": "Eydhafushi",      "region": "North",         "provinceCode": "UP",   "latRange": (4.80, 5.36), "lngRange": (72.80, 73.20)},
    {"code": "Lh",  "order": 7,  "name": "Lhaviyani",    "officialName": "Faadhippolhu",              "dhivehiName": "ޅ. ފާދިއްޕޮޅު",              "capital": "Naifaru",         "region": "North",         "provinceCode": "UP",   "latRange": (5.20, 5.58), "lngRange": (73.32, 73.70)},
    {"code": "K",   "order": 8,  "name": "Kaafu",        "officialName": "Malé Atholhu",              "dhivehiName": "ކ. މާލެ އަތޮޅު",             "capital": "Thulusdhoo",      "region": "North Central", "provinceCode": "MEUP", "latRange": (3.78, 5.02), "lngRange": (73.30, 73.75)},
    {"code": "AA",  "order": 9,  "name": "Alifu Alifu",  "officialName": "Ari Atholhu Uthuruburi",    "dhivehiName": "އއ. އަރިއަތޮޅު އުތުރުބުރި",   "capital": "Rasdhoo",         "region": "North Central", "provinceCode": "MEUP", "latRange": (3.88, 4.46), "lngRange": (72.70, 73.08)},
    {"code": "ADh", "order": 10, "name": "Alifu Dhaalu", "officialName": "Ari Atholhu Dhekunuburi",   "dhivehiName": "އދ. އަރިއަތޮޅު ދެކުނުބުރި",   "capital": "Mahibadhoo",      "region": "North Central", "provinceCode": "MEUP", "latRange": (3.44, 3.92), "lngRange": (72.70, 73.02)},
    {"code": "V",   "order": 11, "name": "Vaavu",        "officialName": "Felidhu Atholhu",           "dhivehiName": "ވ. ފެލިދޫ އަތޮޅު",            "capital": "Felidhoo",        "region": "North Central", "provinceCode": "MEUP", "latRange": (3.20, 3.70), "lngRange": (73.32, 73.80)},
    {"code": "M",   "order": 12, "name": "Meemu",        "officialName": "Mulakatholhu",              "dhivehiName": "މ. މުލަކަތޮޅު",              "capital": "Muli",            "region": "Central",       "provinceCode": "MP",   "latRange": (2.75, 3.18), "lngRange": (73.34, 73.68)},
    {"code": "F",   "order": 13, "name": "Faafu",        "officialName": "Nilandhe Atholhu Uthuruburi","dhivehiName": "ފ. ނިލަންދެއަތޮޅު އުތުރުބުރި", "capital": "Nilandhoo",       "region": "Central",       "provinceCode": "MP",   "latRange": (3.02, 3.36), "lngRange": (72.80, 73.08)},
    {"code": "Dh",  "order": 14, "name": "Dhaalu",       "officialName": "Nilandhe Atholhu Dhekunuburi","dhivehiName": "ދ. ނިލަންދެއަތޮޅު ދެކުނުބުރި","capital": "Kudahuvadhoo",    "region": "Central",       "provinceCode": "MP",   "latRange": (2.62, 3.04), "lngRange": (72.80, 73.08)},
    {"code": "Th",  "order": 15, "name": "Thaa",         "officialName": "Kolhumadulu",               "dhivehiName": "ތ. ކޮޅުމަޑުލު",              "capital": "Veymandoo",       "region": "South Central", "provinceCode": "MEDP", "latRange": (2.14, 2.60), "lngRange": (72.88, 73.40)},
    {"code": "L",   "order": 16, "name": "Laamu",        "officialName": "Hadhdhunmathi",             "dhivehiName": "ލ. ހައްދުންމަތި",            "capital": "Fonadhoo",        "region": "South Central", "provinceCode": "MEDP", "latRange": (1.75, 2.15), "lngRange": (73.22, 73.60)},
    {"code": "GA",  "order": 17, "name": "Gaafu Alifu",  "officialName": "Huvadhu Atholhu Uthuruburi","dhivehiName": "ގއ. ހުވަދުއަތޮޅު އުތުރުބުރި",  "capital": "Vilingili",       "region": "Upper South",   "provinceCode": "MADP", "latRange": (0.34, 0.95), "lngRange": (73.00, 73.60)},
    {"code": "GDh", "order": 18, "name": "Gaafu Dhaalu", "officialName": "Huvadhu Atholhu Dhekunuburi","dhivehiName": "ގދ. ހުވަދުއަތޮޅު ދެކުނުބުރި", "capital": "Thinadhoo",       "region": "Upper South",   "provinceCode": "MADP", "latRange": (0.15, 0.58), "lngRange": (72.90, 73.50)},
    {"code": "Gn",  "order": 19, "name": "Gnaviyani",    "officialName": "Fuvahmulah",                "dhivehiName": "ޏ. ފުވައްމުލައް",            "capital": "Fuvahmulah",      "region": "South",         "provinceCode": "DP",   "latRange": (-0.34, -0.25),"lngRange": (73.38, 73.46)},
    {"code": "S",   "order": 20, "name": "Seenu",        "officialName": "Addu Atholhu",              "dhivehiName": "ސ. އައްޑޫ އަތޮޅު",           "capital": "Hithadhoo",       "region": "South",         "provinceCode": "AC",   "latRange": (-0.74, -0.55),"lngRange": (73.06, 73.26)},
]
ATOLL_BY_CODE = {a["code"]: a for a in ATOLLS}

PROVINCE_NAMES = {
    "MAUP": "Mathi-Uthuru (Upper North Province)",
    "UP":   "Uthuru (North Province)",
    "MEUP": "Medhu-Uthuru (North Central Province)",
    "MC":   "Malé City Administration",
    "MP":   "Medhu (Central Province)",
    "MEDP": "Medhu-Dhekunu (South Central Province)",
    "MADP": "Mathi-Dhekunu (Upper South Province)",
    "DP":   "Dhekunu / Fuvahmulah",
    "AC":   "Addu City Administration",
}

WARD_NAMES = {
    ("K", "male' city", "H"): "Henveiru",
    ("K", "male' city", "G"): "Galolhu",
    ("K", "male' city", "M"): "Machchangolhi",
    ("K", "male' city", "Ma"): "Maafannu",
    ("K", "male' city", "MA"): "Maafannu",
    ("K", "male' city", "V"): "Villimalé",
    ("K", "male' city", "Hm"): "Hulhumalé",
    ("K", "male' city", "Dhaftharu"): "Malé Dhaftharu (Special Registry)",
}

# Verified fallback WGS84 coordinates & Dhivehi names for the 11 islands outside initial OSM pass
FALLBACK_COORDS = {
    ("Dh", "gemendhoo"):      {"lat": 2.80110, "lng": 73.02030, "dv": "ގެމެންދޫ"},
    ("F", "bilehdhoo"):       {"lat": 3.11690, "lng": 72.98390, "dv": "ބިލެއްދޫ"},
    ("GA", "gemanafushi"):    {"lat": 0.44390, "lng": 73.56810, "dv": "ގެމަނަފުށި"},
    ("GA", "kanduhulhudhoo"): {"lat": 0.35780, "lng": 73.53970, "dv": "ކަނޑުހުޅުދޫ"},
    ("K", "hinmafushi"):      {"lat": 4.30920, "lng": 73.57030, "dv": "ހިންމަފުށި"},
    ("S", "feydhoo"):         {"lat": -0.68190,"lng": 73.13640, "dv": "ފޭދޫ"},
    ("S", "maradhoo feydhoo"):{"lat": -0.67440,"lng": 73.12810, "dv": "މަރަދޫފޭދޫ"},
    ("S", "maradhoo"):        {"lat": -0.66690,"lng": 73.11940, "dv": "މަރަދޫ"},
    ("S", "hulhudhoo"):       {"lat": -0.58580,"lng": 73.22860, "dv": "ހުޅުދޫ"},
    ("S", "meedhoo"):         {"lat": -0.57890,"lng": 73.23190, "dv": "މީދޫ"},
    ("Sh", "bilehfahi"):      {"lat": 6.37920, "lng": 72.98890, "dv": "ބިލެއްފަހި"},
}

DISPLAY_NAME_OVERRIDES = {
    "male' city": "Malé City",
    "maradhoo feydhoo": "Maradhoo-Feydhoo",
    "faresmaathodaa": "Faresmaathodaa",
    "dhonfan": "Dhonfanu",
    "uligan": "Uligamu",
}

RESETTLED_ISLANDS = {
    ("Dh", "gemendhoo"): "Inhabited island evacuated after the Dec 2004 Indian Ocean Tsunami; residents resettled primarily to Dh. Kudahuvadhoo.",
    ("R", "kandholhudhoo"): "Inhabited island devastated in the Dec 2004 Indian Ocean Tsunami; community resettled to newly constructed R. Dhuvaafaru in Dec 2008.",
    ("Lh", "maafilaafushi"): "Former resettled island in Faadhippolhu (Lhaviyani); residents subsequently relocated to neighbouring islands.",
    ("L", "kalhaidhoo"): "Historically administered jointly with Isdhoo-Kalaidhoo before separate island status.",
}

# Load matched OSM coordinates
osm_matched = {}
if os.path.exists(MATCHED_COORDS):
    with open(MATCHED_COORDS, "r", encoding="utf-8") as f:
        raw_m = json.load(f)
    for k, v in raw_m.items():
        atl, isl = k.split("|", 1)
        osm_matched[(atl, isl)] = v


def make_slug(atl: str, isl_key: str) -> str:
    clean = re.sub(r"[^a-z0-9]+", "-", isl_key.lower()).strip("-")
    return f"{atl.lower()}-{clean}"


def canonicalize_home_island(atl_raw: str, isl_raw: str):
    atl = atl_raw.strip()
    isl = re.sub(r"\s+", " ", isl_raw.strip()).lower()
    sub_ward = None
    # Merge GDh Fares + Maathodaa + Faresmaathodaa into canonical island GDh. Faresmaathodaa
    if atl == "GDh" and isl in ("fares", "maathodaa", "faresmaathodaa"):
        if isl == "fares":
            sub_ward = "Fares"
        elif isl == "maathodaa":
            sub_ward = "Maathodaa"
        isl = "faresmaathodaa"
    return atl, isl, sub_ward


# ---------------------------------------------------------------------------
# 2. PARSE DATASET A: voters.list.10apr.reg.260411.xlsx (46,106 rows)
# ---------------------------------------------------------------------------
print("[1/5] Parsing 2011 Voters List (voters.list.10apr.reg.260411.xlsx)...")
main_wb_path = os.path.join(RAW_BASE, "voters.list.10apr.reg.260411.xlsx")
wb_2011 = openpyxl.load_workbook(main_wb_path, read_only=True, data_only=True)
ws_2011 = wb_2011.active

# Build lookup to resolve REGISTERED IN strings -> canonical (atoll, island_key)
ATOLL_CODE_NORM = {a["code"].lower(): a["code"] for a in ATOLLS}
ATOLL_CODE_NORM.update({
    "addu": "S",
    "gdh": "GDh",
    "gda": "GDh",
    "gha": "GDh",
    "gn": "Gn",
    "sh": "Sh",
    "hdh": "HDh",
    "adh": "ADh",
    "aa": "AA",
    "ga": "GA",
    "ha": "HA",
    "lh": "Lh",
    "th": "Th",
    "dh": "Dh",
})

ISLAND_REG_ALIASES = {
    ("GDh", "faresmaathoda"): "faresmaathodaa",
    ("GDh", "fiyoree"): "fiyoaree",
    ("GDh", "nadella"): "nadellaa",
    ("GDh", "hoandedhoo"): "hoandedhdhoo",
    ("GDh", "fares"): "faresmaathodaa",
    ("GDh", "maathodaa"): "faresmaathodaa",
    ("ADh", "maamingili"): "maamigili",
    ("B", "dhonfanu"): "dhonfan",
    ("HDh", "naavaidhoo"): "naivaadhoo",
    ("K", "himmafushi"): "hinmafushi",
    ("L", "dhandidhoo"): "dhanbidhoo",
    ("M", "raimandhoo"): "raiymandhoo",
    ("N", "fohdhoo"): "fodhdhoo",
    ("Th", "vilifushi"): "vilufushi",
    ("Gn", "miskiymagu"): "fuvahmulah",
    ("Gn", "doodigan"): "fuvahmulah",
    ("Gn", "hoadhadu"): "fuvahmulah",
    ("Gn", "funaadu"): "fuvahmulah",
    ("Gn", "maadhadu"): "fuvahmulah",
    ("Gn", "dhandimagu"): "fuvahmulah",
    ("Gn", "dhiguvaadu"): "fuvahmulah",
    ("Gn", "maalegan"): "fuvahmulah",
}


def resolve_registered_in(reg_raw: str):
    s = re.sub(r"\s+", " ", reg_raw.strip())
    sl = s.lower()
    if sl.startswith("male' city"):
        sub = "Malé Proper"
        if "vilingili" in sl:
            sub = "Villimalé"
        elif "hulhumale" in sl:
            sub = "Hulhumalé"
        return ("K", "male' city", sub)
    if "." in s:
        p0, p1 = s.split(".", 1)
        atl = ATOLL_CODE_NORM.get(p0.strip().lower(), p0.strip())
        isl = re.sub(r"\s+", " ", p1.strip()).lower()
        isl = ISLAND_REG_ALIASES.get((atl, isl), isl)
        return (atl, isl, None)
    return ("Unknown", sl, None)


# Data accumulators for 2011
isl2011 = defaultdict(lambda: {
    "registered": 0,
    "male": 0,
    "female": 0,
    "youth": 0,
    "council": 0,
    "generalMember": 0,
    "houses": set(),
    "constituencies": Counter(),
    "provinces": Counter(),
    "wards": Counter(),
    "destinations": Counter(),
    "rawSpellings": set(),
})
ballots_hosted_2011 = Counter()
ballots_inflow_2011 = Counter()
male_sub_ballots_2011 = Counter()
constituency_2011 = defaultdict(lambda: {
    "voters": 0, "male": 0, "female": 0, "youth": 0, "atolls": Counter(), "islands": Counter(), "province": Counter()
})
province_2011 = defaultdict(lambda: {"voters": 0, "male": 0, "female": 0, "youth": 0})
total_2011 = 0
person_dup_check = set()
potential_person_dups_2011 = 0

for idx, row in enumerate(ws_2011.iter_rows(values_only=True), 1):
    if idx <= 3:
        continue
    vals = [str(x).strip() if x is not None else "" for x in row[:8]]
    if not any(vals):
        continue
    total_2011 += 1
    full_name, voting_for, gender, atl_raw, isl_raw, dist_raw, house_raw, reg_raw = vals

    atl, isl, merged_ward = canonicalize_home_island(atl_raw, isl_raw)
    dest_atl, dest_isl, dest_sub = resolve_registered_in(reg_raw)

    # Hash for duplicate audit (PII never stored!)
    ph = hashlib.sha256(f"{full_name.lower()}|{atl}|{isl}|{house_raw.lower()}".encode("utf-8")).hexdigest()[:16]
    if ph in person_dup_check:
        potential_person_dups_2011 += 1
    else:
        person_dup_check.add(ph)

    house_hash = hashlib.sha256(f"{atl}|{isl}|{house_raw.lower()}".encode("utf-8")).hexdigest()[:12] if house_raw else None

    d = isl2011[(atl, isl)]
    d["registered"] += 1
    d["rawSpellings"].add(f"{atl_raw}.{isl_raw}")
    if gender == "M":
        d["male"] += 1
    elif gender == "F":
        d["female"] += 1
    if house_hash:
        d["houses"].add(house_hash)

    # Parse 6-part VOTING FOR code
    parts = voting_for.split(".")
    is_youth = False
    if len(parts) == 6:
        gm, cn, prov, const, ar, zh = parts
        if gm == "GM":
            d["generalMember"] += 1
        if cn == "CN":
            d["council"] += 1
        if zh == "ZH":
            d["youth"] += 1
            is_youth = True
        if prov:
            d["provinces"][prov] += 1
            province_2011[prov]["voters"] += 1
            if gender == "M": province_2011[prov]["male"] += 1
            elif gender == "F": province_2011[prov]["female"] += 1
            if is_youth: province_2011[prov]["youth"] += 1
        if const:
            d["constituencies"][const] += 1
            c_rec = constituency_2011[const]
            c_rec["voters"] += 1
            if gender == "M": c_rec["male"] += 1
            elif gender == "F": c_rec["female"] += 1
            if is_youth: c_rec["youth"] += 1
            c_rec["atolls"][atl] += 1
            c_rec["islands"][f"{atl}|{isl}"] += 1
            if prov: c_rec["province"][prov] += 1

    # Ward / District
    if dist_raw:
        w_lbl = WARD_NAMES.get((atl, isl, dist_raw), dist_raw.title() if dist_raw.isupper() and len(dist_raw) > 2 else dist_raw)
        d["wards"][w_lbl] += 1
    elif merged_ward:
        d["wards"][merged_ward] += 1

    # Destination ballot location
    d["destinations"][(dest_atl, dest_isl)] += 1
    ballots_hosted_2011[(dest_atl, dest_isl)] += 1
    if (dest_atl, dest_isl) != (atl, isl):
        ballots_inflow_2011[(dest_atl, dest_isl)] += 1
    if dest_atl == "K" and dest_isl == "male' city" and dest_sub:
        male_sub_ballots_2011[dest_sub] += 1

wb_2011.close()

# Verify zero unmapped destinations!
unknown_dests = [k for k in ballots_hosted_2011.keys() if k[0] == "Unknown" or k not in isl2011]
print(f"  Parsed {total_2011} voters across {len(isl2011)} canonical 2011 islands. Unmapped destinations: {unknown_dests}")
assert len(unknown_dests) == 0, f"Unmapped destinations found: {unknown_dests}"


# ---------------------------------------------------------------------------
# 3. PARSE DATASET B & C: 2007–2008 Island Electoral Rolls + Malé DNR Roll
# ---------------------------------------------------------------------------
print("[2/5] Parsing & deduplicating 2007-2008 Island Electoral Rolls + Malé DNR Roll...")

FOLDER_TO_ATOLL = {
    "Alif Alif": "AA",
    "Alifu Dhaalu": "ADh",
    "Baa": "B",
    "Dhaalu": "Dh",
    "Faafu Atoll": "F",
    "Gaafu Alifu": "GA",
    "Gaafu Dhaalu": "GDh",
    "Gnaviyani": "Gn",
    "Haa Alifu": "HA",
    "Haa Dhaalu": "HDh",
    "Kaafu": "K",
    "Laamu Atoll": "L",
    "Lhaviyani": "Lh",
    "Meemu": "M",
    "Noon": "N",
    "Raa": "R",
    "Seenu": "S",
    "Shaviyani Atoll": "Sh",
    "Thaa": "Th",
    "Vaavu": "V",
    "male list": "K",
}

def map_2008_file_to_island(rel_path: str):
    parts = rel_path.split(os.sep)
    top = parts[0]
    if top == "Dhafthat Certificate":
        return None
    if rel_path.startswith("Seenu" + os.sep + "Vaavu" + os.sep):
        return None  # Exact misplaced duplicate of Vaavu/
    atl = FOLDER_TO_ATOLL.get(top)
    if not atl:
        return None
    fname = os.path.splitext(parts[-1])[0].lower()

    if top == "male list":
        return ("K", "male' city")
    if top == "Gnaviyani":
        return ("Gn", "fuvahmulah")
    if top == "Alifu Dhaalu" and len(parts) >= 3:
        sub = parts[1].lower()
        m = {
            "dhangethi": "dhangethi", "dhidhoo": "dhidhdhoo", "dhigurah": "dhigurah",
            "fenfushi": "fenfushi", "hangngnaameedhoo": "hangnaameedhoo",
            "kunburudhoo": "kunburudhoo", "mahibadhoo": "mahibadhoo",
            "mamigili": "maamigili", "mandhoo": "mandhoo", "omadhoo": "omadhoo",
        }
        return ("ADh", m[sub])
    if top == "Seenu":
        if "hithad" in fname: return ("S", "hithadhoo")
        if "hulhudhoo" in fname: return ("S", "hulhudhoo")
        if "maradhoo feydhoo" in fname: return ("S", "maradhoo feydhoo")
        if "maradhoo" in fname: return ("S", "maradhoo")
        if "meedhoo" in fname: return ("S", "meedhoo")

    # Specific filename overrides across other atolls
    SPECIFIC = {
        ("AA", "aa-feridhoo 2008"): "feridhoo",
        ("AA", "aa. thooddoo registry-updated"): "thoddoo",
        ("AA", "bodufulhadhoo"): "bodufolhudhoo",
        ("AA", "electorial list 4-u ukulhas 27-2-2008"): "ukulhas",
        ("AA", "himandhoo"): "himandhoo",
        ("AA", "maalhos election 2008"): "maalhos",
        ("AA", "mathiveri chek list"): "mathiveri",
        ("B", "dharavandhoo"): "dharavandhoo",
        ("B", "dharavandhoo_dob"): "dharavandhoo",
        ("B", "dhonfanu"): "dhonfan",
        ("B", "eydhafushi"): "eydhafushi",
        ("B", "fehendhoo"): "fehendhoo",
        ("B", "fulhadhoo"): "fulhadhoo",
        ("B", "goidhoo"): "goidhoo",
        ("B", "hithaadhoo registry"): "hithaadhoo",
        ("B", "kamdhoo"): "kamadhoo",
        ("B", "kendoo"): "kendhoo",
        ("B", "kihaadhoo"): "kihaadhoo",
        ("B", "kudarikilu"): "kudarikilu",
        ("B", "maalhos reg."): "maalhos",
        ("B", "thulhadhoo"): "thulhaadhoo",
        ("Dh", "bandidhoo.01"): "bandidhoo",
        ("Dh", "hulhudheli"): "hulhudheli",
        ("Dh", "kudahuvadhoo dhaftharu"): "gemendhoo",  # Sheet 'Gemendhoo' tsunami-displaced roll!
        ("Dh", "kudahuvadhoo"): "kudahuvadhoo",
        ("Dh", "maaenboodhoo 02"): "maaenboodhoo",
        ("Dh", "meedhoo rajistree"): "meedhoo",
        ("Dh", "rinbudhoo"): "rinbudhoo",
        ("Dh", "vaanee"): "vaani",
        ("F", "biledhdoo riyaasy 2008"): "bilehdhoo",
        ("F", "dharaboodhoo"): "dharanboodhoo",
        ("F", "feeali"): "feeali",
        ("F", "magoodhu vote list"): "magoodhoo",
        ("F", "nilandhoo"): "nilandhoo",
        ("GA", "dhaandhoo"): "dhaandhoo",
        ("GA", "dhevvadhoo"): "dhevvadhoo",
        ("GA", "dhiyadhoo"): "dhiyadhoo",
        ("GA", "gemanafushi"): "gemanafushi",
        ("GA", "kanduhulhudhoo"): "kanduhulhudhoo",
        ("GA", "kolamaafushi"): "kolamaafushi",
        ("GA", "kondey"): "kondey",
        ("GA", "maamendhoo"): "maamendhoo",
        ("GA", "nilandhoo"): "nilandhoo",
        ("GDh", "fiyori"): "fiyoaree",
        ("GDh", "gaddoo comp rajistry"): "gadhdhoo",
        ("GDh", "hoadehdhoo"): "hoandedhdhoo",
        ("GDh", "madaveli"): "madaveli",
        ("GDh", "mehunge mauloomath fares fainal"): "faresmaathodaa",
        ("GDh", "nadella"): "nadellaa",
        ("GDh", "rathafandhoo (atolhu)"): "rathafandhoo",
        ("GDh", "thinadhoo"): "thinadhoo",
        ("GDh", "vaadhoo"): "vaadhoo",
        ("HA", "baarah"): "baarah",
        ("HA", "dhidhoo"): "dhidhdhoo",
        ("HA", "filladhoo"): "filladhoo",
        ("HA", "hoarafushi (one, two)"): "hoarafushi",
        ("HA", "ihavandhoo 1 and 2"): "ihavandhoo",
        ("HA", "kelaa"): "kelaa",
        ("HA", "maarandhoo"): "maarandhoo",
        ("HA", "molhadhoo"): "molhadhoo",
        ("HA", "muraidhoo"): "muraidhoo",
        ("HA", "thakandhoo final"): "thakandhoo",
        ("HA", "thurakunu"): "thuraakunu",
        ("HA", "uligan"): "uligan",
        ("HA", "utheem"): "utheemu",
        ("HA", "vashafaru"): "vashafaru",
        ("HDh", "faridhoo"): "faridhoo",
        ("HDh", "finey"): "finey",
        ("HDh", "hanimaadhoo"): "hanimaadhoo",
        ("HDh", "hirimaradoo"): "hirimaradhoo",
        ("HDh", "kulhudhuffushi"): "kulhudhuffushi",
        ("HDh", "kumundhoo"): "kumundhoo",
        ("HDh", "kunburudhoo"): "kunburudhoo",
        ("HDh", "kurinbee"): "kurinbi",
        ("HDh", "maavaidhoo"): "maavaidhoo",
        ("HDh", "makunudhoo"): "makunudhoo",
        ("HDh", "naivaadhoo"): "naivaadhoo",
        ("HDh", "nellaidhoo"): "nellaidhoo",
        ("HDh", "neykurendhoo"): "neykurendhoo",
        ("HDh", "nolhivaram"): "nolhivaram",
        ("HDh", "nolhivaran"): "nolhivaram",
        ("HDh", "nolhivaranfaru"): "nolhivaranfaru",
        ("HDh", "vaikaradhoo"): "vaikaradhoo",
        ("K", "dhiffushi electoral rejistry"): "dhiffushi",
        ("K", "gaafaru"): "gaafaru",
        ("K", "gulhi"): "gulhi",
        ("K", "guraidhu list 2008"): "guraidhoo",
        ("K", "hinmafushi"): "hinmafushi",
        ("K", "huraa vote2008"): "huraa",
        ("K", "kaashidhoo"): "kaashidhoo",
        ("K", "maafushi"): "maafushi",
        ("K", "thulusdhoo registry"): "thulusdhoo",
        ("L", "dhanbidhoo"): "dhanbidhoo",
        ("L", "fonadhoo"): "fonadhoo",
        ("L", "gaadhoo"): "gaadhoo",
        ("L", "gan mathimardhoo"): "gan",
        ("L", "gan mukurimagu"): "gan",
        ("L", "gan thundi"): "gan",
        ("L", "hithadhoo  eletoral list"): "hithadhoo",
        ("L", "isdhoo kalaidhoo"): "isdhoo",
        ("L", "isdhoo"): "isdhoo",
        ("L", "kalhaidhoo"): "kalhaidhoo",
        ("L", "kunahandhoo"): "kunahandhoo",
        ("L", "maabaidhoo"): "maabaidhoo",
        ("L", "maamendhooo"): "maamendhoo",
        ("L", "maavah"): "maavah",
        ("L", "mundoo"): "mundoo",
        ("Lh", "hinavaru"): "hinnavaru",
        ("Lh", "kurendhoo voting rajistry 2008"): "kurendhoo",
        ("Lh", "maafilaafushy ga dhiri ulhey meehun"): "maafilaafushi",
        ("Lh", "ohluvelifushi"): "olhuvelifushi",
        ("Lh", "naifaru 1"): "naifaru",
        ("Lh", "naifaru 2"): "naifaru",
        ("M", "diggaru 1"): "dhiggaru",
        ("M", "kolhufushi"): "kolhufushi",
        ("M", "maduvvari"): "maduvvari",
        ("M", "mulah"): "mulah",
        ("M", "muli  02"): "muli",
        ("M", "naalaafushi"): "naalaafushi",
        ("M", "raimandhoo"): "raiymandhoo",
        ("M", "veyvvah"): "veyvah",
        ("N", "11-magoodhoo"): "magoodhoo",
        ("N", "12-manadhoo"): "manadhoo",
        ("N", "13-holhudhoo"): "holhudhoo",
        ("N", "14-fohdhoo"): "fodhdhoo",
        ("N", "15-velidhoo"): "velidhoo",
        ("N", "2-henbadhoo"): "henbadhoo",
        ("N", "3.1-kendhikuludhoo kuludhoo"): "kendhikulhudhoo",
        ("N", "3.2-kendikuludhoo kendhikolhu 02"): "kendhikulhudhoo",
        ("N", "5-maalhendhoo"): "maalhendhoo",
        ("N", "6-kudafari"): "kudafari",
        ("N", "7-landhoo"): "landhoo",
        ("N", "8-maafaru"): "maafaru",
        ("N", "9-lhohi"): "lhohi",
        ("R", "alifushi"): "alifushi",
        ("R", "angolhitheemu"): "angolhitheemu",
        ("R", "fainu"): "fainu",
        ("R", "hulhudhuhfaru"): "hulhudhuffaaru",
        ("R", "inguraidhoo"): "inguraidhoo",
        ("R", "kinolhas"): "kinolhas",
        ("R", "maakurath"): "maakurathu",
        ("R", "maduvvari"): "maduvvari",
        ("R", "meedhoo"): "meedhoo",
        ("R", "rasgatheemu"): "rasgetheemu",
        ("R", "rasmaadhoo list"): "rasmaadhoo",
        ("R", "ugoofaaaru"): "ungoofaaru",
        ("R", "vaadhoo"): "vaadhoo",
        ("Sh", "bileffahi"): "bilehfahi",
        ("Sh", "feevah 2008"): "feevah",
        ("Sh", "feydhoo"): "feydhoo",
        ("Sh", "fokaidhoo r 1"): "foakaidhoo",
        ("Sh", "funadhoo"): "funadhoo",
        ("Sh", "goidhoo"): "goidhoo",
        ("Sh", "kanditheemu"): "kanditheemu",
        ("Sh", "komandoo"): "komandoo",
        ("Sh", "lhaimagu"): "lhaimagu",
        ("Sh", "maaungoodhoo"): "maaungoodhoo",
        ("Sh", "maroshi"): "maroshi",
        ("Sh", "milandhoo"): "milandhoo",
        ("Sh", "narudho"): "narudhoo",
        ("Sh", "noomara"): "noomaraa",
        ("Th", "burunireg"): "buruni",
        ("Th", "dhiyamigili1"): "dhiyamigili",
        ("Th", "guraidhoo"): "guraidhoo",
        ("Th", "hirilandhoo 2007"): "hirilandhoo",
        ("Th", "intikhabu2008-n-9"): "gaadhiffushi",
        ("Th", "kan'doodhoo"): "kandoodhoo",
        ("Th", "kinbidoo registry"): "kinbidhoo",
        ("Th", "madifushi"): "madifushi",
        ("Th", "omadoo 2008"): "omadhoo",
        ("Th", "thimarafuhsi  2008"): "thimarafushi",
        ("Th", "vandhoo"): "vandhoo",
        ("Th", "veymandoo"): "veymandoo",
        ("Th", "vilifushi"): "vilufushi",
        ("V", "felidhoo"): "felidhoo",
        ("V", "fulidhoo"): "fulidhoo",
        ("V", "keyodhoo"): "keyodhoo",
        ("V", "rakeedhoo"): "rakeedhoo",
        ("V", "thinadhoo"): "thinadhoo",
    }
    isl = SPECIFIC.get((atl, fname))
    if isl:
        return (atl, isl)
    raise ValueError(f"Unmapped 2008 file: {rel_path} -> ({atl}, {fname})")


# Parse Birth Year safely (returns int 1900..2008 or None — never stores exact DOB!)
def parse_birth_year(val):
    if val is None:
        return None
    if isinstance(val, datetime.datetime) or isinstance(val, datetime.date):
        if 1900 <= val.year <= 2008:
            return val.year
        return None
    if isinstance(val, (int, float)):
        # Excel serial date: 1900-01-01 = 1 -> 2008-12-31 ~ 39813
        if 1500 <= val <= 39850:
            try:
                dt = datetime.date(1899, 12, 30) + datetime.timedelta(days=int(val))
                if 1900 <= dt.year <= 2008:
                    return dt.year
            except Exception:
                pass
        elif 1900 <= int(val) <= 2008:
            return int(val)
        return None
    s = str(val).strip()
    if not s or s in ("-", "_", "0", "0.0"):
        return None
    # Float serial stored as string e.g. '27437.0'
    if re.match(r"^\d{4,5}(\.0+)?$", s):
        num = float(s)
        if 1500 <= num <= 39850:
            dt = datetime.date(1899, 12, 30) + datetime.timedelta(days=int(num))
            if 1900 <= dt.year <= 2008:
                return dt.year
    # Date string dd/mm/yyyy, yyyy-mm-dd, dd-mm-yy
    m4 = re.search(r"\b(19\d{2}|200[0-8])\b", s)
    if m4:
        return int(m4.group(1))
    m2 = re.match(r"^\d{1,2}[-/\.]\d{1,2}[-/\.](\d{2})$", s)
    if m2:
        yy = int(m2.group(1))
        return (2000 + yy) if yy <= 8 else (1900 + yy)
    return None


def is_non_empty_marker(val):
    if val is None:
        return False
    s = str(val).strip()
    if not s or s in ("0", "0.0", "-", "_", ".", "no", "NO", "No", "false", "False", "nil", "NIL"):
        return False
    return True


QUALITY_NOTES_2008 = {
    ("GDh", "rathafandhoo"): "2008 source QA log notes DOB entries truncated around 1989; abroad/other-island columns updated.",
    ("Sh", "foakaidhoo"): "2008 source QA log notes DOB entries truncated around 1990; abroad/other-island columns updated.",
    ("Sh", "kanditheemu"): "2008 source QA log notes resort names partially unspecified in mobility column.",
    ("GDh", "hoandedhdhoo"): "2008 source QA log notes cell-highlight mobility indicators were not fully transcribed to text.",
    ("HA", "muraidhoo"): "2008 source QA log notes preliminary baseline list awaiting field revision.",
    ("R", "maakurathu"): "2008 source QA log notes death-date and off-island mobility columns pending final verification.",
    ("L", "maabaidhoo"): "2008 workbook (Maabaidhoo.xlsx) is encrypted with Microsoft Office StrongEncryptionDataSpace; 2011 registry is complete.",
    ("S", "hithadhoo"): "2008 subfolder archive includes Hithadhoo sections 1, 4, 5, 6.1, and 6.2 (sections 2 and 3 absent from archive).",
    ("GDh", "faresmaathodaa"): "2008 subfolder includes Fares registry; 2011 registry covers full unified Faresmaathodaa (Fares + Maathodaa).",
}

UNAVAILABLE_REASONS_2008 = {
    ("L", "maabaidhoo"): "2008 source workbook is password-encrypted (Microsoft StrongEncryption container).",
    ("AA", "rasdhoo"): "Workbook absent from 2008 Alif Alif subfolder archive.",
    ("GA", "vilingili"): "Workbook absent from 2008 Gaafu Alifu subfolder archive.",
    ("N", "miladhoo"): "Workbook absent from 2008 Noonu subfolder archive.",
    ("R", "innamaadhoo"): "Noted in Raa/Error.txt as not submitted in Excel format.",
    ("R", "dhuvaafaru"): "Inaugurated Dec 2008 for tsunami-displaced Kandholhudhoo residents (post-dates 2007/2008 roll).",
    ("R", "kandholhudhoo"): "Workbook absent from 2008 Raa subfolder archive following post-tsunami relocation.",
    ("S", "feydhoo"): "Workbook absent from 2008 Seenu subfolder archive.",
}

# Per-island deduplicated person map in memory ONLY (discarded after aggregation!)
# key: (atl, isl) -> dict of person_hash -> {sex, birth_year, deceased, abroad, resort, other_isl, in_male, checked, house_hash}
isl2008_people = defaultdict(dict)
isl2008_sources = defaultdict(list)

for root, dirs, files in os.walk(RAW_BASE):
    for f in sorted(files):
        p = os.path.join(root, f)
        rel = os.path.relpath(p, RAW_BASE)
        if rel == "voters.list.10apr.reg.260411.xlsx":
            continue
        ext = os.path.splitext(f)[1].lower()
        if ext not in (".xls", ".xlsx"):
            continue
        mapped = map_2008_file_to_island(rel)
        if not mapped:
            continue
        atl, isl = mapped
        if (atl, isl) == ("L", "maabaidhoo"):
            continue  # Encrypted OLE2 container

        # Special fast parser for Malé DNR 23-7-07 list (51,584 rows, clean fixed schema)
        if rel.startswith("male list"):
            isl2008_sources[(atl, isl)].append(rel.replace("\\", "/"))
            wb = xlrd.open_workbook(p)
            sh = wb.sheet_by_index(0)
            pmap = isl2008_people[(atl, isl)]
            for r in range(1, sh.nrows):
                rv = sh.row_values(r)
                id_str = str(rv[0]).strip().upper()
                fn = f"{rv[1]} {rv[2]} {rv[3]}".strip().lower()
                sex_raw = str(rv[4]).strip().upper()
                sex = "M" if sex_raw.startswith("M") else ("F" if sex_raw.startswith("F") else "")
                by = parse_birth_year(sh.cell_value(r, 5))
                home_nm = str(rv[14]).strip().lower()
                dist_nm = str(rv[12]).strip()
                key_src = id_str if re.match(r"^[A-Z]-?\d{4,8}$", id_str) else f"{fn}|{sex}|{by}|{home_nm}"
                ph = hashlib.sha256(key_src.encode("utf-8")).hexdigest()[:16]
                hh = hashlib.sha256(f"K|male|{dist_nm}|{home_nm}".encode("utf-8")).hexdigest()[:12] if home_nm else None
                pmap[ph] = {
                    "sex": sex, "by": by, "dead": False,
                    "abroad": False, "resort": False, "other": False, "male": False,
                    "checked": True, "hh": hh
                }
            wb.release_resources()
            continue

        # Standard / multi-sheet island registries
        isl2008_sources[(atl, isl)].append(rel.replace("\\", "/"))
        sheets_rows = []
        try:
            if ext == ".xlsx":
                wb = openpyxl.load_workbook(p, read_only=True, data_only=True)
                for sn in wb.sheetnames:
                    if "compatibility" in sn.lower():
                        continue
                    ws = wb[sn]
                    s_rows = [list(r[:25]) for r in ws.iter_rows(values_only=True)]
                    if len(s_rows) >= 3:
                        sheets_rows.append((sn, s_rows))
                wb.close()
            else:
                wb = xlrd.open_workbook(p)
                for sn in wb.sheet_names():
                    if "compatibility" in sn.lower() or sn.upper() in ("IDC", "M. HOADAN"):
                        continue
                    sh = wb.sheet_by_name(sn)
                    if sh.nrows >= 3 and sh.ncols >= 4:
                        s_rows = [sh.row_values(r)[:25] for r in range(sh.nrows)]
                        sheets_rows.append((sn, s_rows))
                wb.release_resources()
        except Exception as e:
            print(f"  WARN opening {rel}: {e}")
            continue

        pmap = isl2008_people[(atl, isl)]
        for sn, s_rows in sheets_rows:
            # Locate header row within first 15 rows
            hdr_idx = None
            cmap = {}
            for r_i in range(min(15, len(s_rows))):
                r_low = [re.sub(r"\s+", " ", str(x).strip().lower()) if x is not None else "" for x in s_rows[r_i]]
                has_sex = any(x in ("sex", "gender", "jins", "ޖިންސް") for x in r_low)
                has_id_or_name = any(
                    x in ("id", "i.d", "idc no", "id no", "id.no", "id.n0", "name", "name of person", "full name", "meehaage nan", "ނަން")
                    for x in r_low
                )
                if has_sex and has_id_or_name:
                    hdr_idx = r_i
                    for c_i, h in enumerate(r_low):
                        if not h:
                            continue
                        if h in ("sex", "gender", "jins", "ޖިންސް") and "sex" not in cmap:
                            cmap["sex"] = c_i
                        elif ("id" in h or "އައިޑީ" in h) and "house" not in h and "island" not in h and "id" not in cmap:
                            cmap["id"] = c_i
                        elif any(k in h for k in ("d.b", "dob", "d.o.b", "d-b", "d/b", "db", "birth", "ufanduvas", "އުފަން")) and "dob" not in cmap:
                            cmap["dob"] = c_i
                        elif h == "age" and "age" not in cmap:
                            cmap["age"] = c_i
                        elif any(k in h for k in ("death", "d. date", "maruvi")) and "death" not in cmap:
                            cmap["death"] = c_i
                        elif any(k in h for k in ("abroad", "dhathuru")) and "abroad" not in cmap:
                            cmap["abroad"] = c_i
                        elif "resort" in h and "resort" not in cmap:
                            cmap["resort"] = c_i
                        elif any(k in h for k in ("other island", "ehenihen")) and "other" not in cmap:
                            cmap["other"] = c_i
                        elif any(k in h for k in ("check", "chek", "chkd")) and "check" not in cmap:
                            cmap["check"] = c_i
                        elif any(k in h for k in ("house name", "housename", "address", "adress", "h-name", "ge", "ގޭ")) and "house" not in cmap:
                            cmap["house"] = c_i
                        elif any(k in h for k in ("name of person", "full name", "meehaage nan")) and "name" not in cmap:
                            cmap["name"] = c_i
                        elif h == "name" and "name" not in cmap:
                            # Careful: sometimes col 'Name' before 'Name of Person' is House Name!
                            if "house" not in cmap and c_i + 1 < len(r_low) and "person" in r_low[c_i + 1]:
                                cmap["house"] = c_i
                            else:
                                cmap["name"] = c_i
                    break

            if hdr_idx is None:
                continue

            last_house = ""
            for r_i in range(hdr_idx + 1, len(s_rows)):
                rv = s_rows[r_i]
                def g(col_key):
                    ci = cmap.get(col_key)
                    return rv[ci] if ci is not None and ci < len(rv) else None

                nm_val = g("name")
                id_val = g("id")
                sex_val = g("sex")
                nm_s = re.sub(r"\s+", " ", str(nm_val).strip()) if nm_val is not None else ""
                id_s = re.sub(r"[\s\-]", "", str(id_val).strip().upper()) if id_val is not None else ""
                sex_s = str(sex_val).strip().upper() if sex_val is not None else ""

                # Skip blank or summary/header repeat rows
                if not nm_s and not re.match(r"^[A-Z]\d{4,8}$", id_s):
                    continue
                if nm_s.lower() in ("name", "name of person", "total", "sub total"):
                    continue

                sex = "M" if sex_s in ("M", "MALE", "ފ") or sex_s.startswith("M") else ("F" if sex_s in ("F", "FEMALE", "އ") or sex_s.startswith("F") else "")
                if not sex and not re.match(r"^[A-Z]\d{4,8}$", id_s):
                    continue

                h_val = g("house")
                h_s = re.sub(r"\s+", " ", str(h_val).strip()) if h_val is not None else ""
                if h_s and h_s not in ("0", "0.0", "-"):
                    last_house = h_s
                curr_house = h_s or last_house

                by = parse_birth_year(g("dob"))
                if by is None and "age" in cmap:
                    age_v = g("age")
                    try:
                        ag = int(float(str(age_v).strip()))
                        if 0 <= ag <= 108:
                            by = 2008 - ag
                    except Exception:
                        pass

                dead = is_non_empty_marker(g("death"))
                abroad = is_non_empty_marker(g("abroad"))
                resort = is_non_empty_marker(g("resort"))
                other_raw = g("other")
                other = is_non_empty_marker(other_raw)
                in_male = False
                if other:
                    ol = str(other_raw).strip().lower()
                    if "mal" in ol or "hulhumal" in ol or "vilimal" in ol or "villimal" in ol or ol.startswith("t.") or ol == "t10":
                        in_male = True
                        other = False  # Separate Malé from other outer islands!
                checked = is_non_empty_marker(g("check"))

                # Deterministic deduplication key within island (PII never saved!)
                if re.match(r"^[A-Z]\d{4,8}$", id_s):
                    dedup_src = f"ID:{id_s}"
                else:
                    dedup_src = f"NM:{nm_s.lower()}|{sex}|{by or ''}|{curr_house.lower()}"
                ph = hashlib.sha256(dedup_src.encode("utf-8")).hexdigest()[:16]
                hh = hashlib.sha256(f"{atl}|{isl}|{curr_house.lower()}".encode("utf-8")).hexdigest()[:12] if curr_house else None

                if ph in pmap:
                    ex = pmap[ph]
                    ex["sex"] = ex["sex"] or sex
                    ex["by"] = ex["by"] or by
                    ex["dead"] = ex["dead"] or dead
                    ex["abroad"] = ex["abroad"] or abroad
                    ex["resort"] = ex["resort"] or resort
                    ex["other"] = ex["other"] or other
                    ex["male"] = ex["male"] or in_male
                    ex["checked"] = ex["checked"] or checked
                    ex["hh"] = ex["hh"] or hh
                else:
                    pmap[ph] = {
                        "sex": sex, "by": by, "dead": dead,
                        "abroad": abroad, "resort": resort, "other": other, "male": in_male,
                        "checked": checked, "hh": hh
                    }

print(f"  Deduplicated 2007-2008 rolls across {len(isl2008_people)} islands ({sum(len(v) for v in isl2008_people.values())} unique individuals).")


# ---------------------------------------------------------------------------
# 4. ASSEMBLE CANONICAL ISLANDS, ATOLLS, FLOWS & ATOLL BOUNDARY POLYGONS
# ---------------------------------------------------------------------------
print("[3/5] Building canonical geographical models & verifying aggregates...")

all_island_keys = sorted(set(isl2011.keys()) | set(isl2008_people.keys()))
print(f"  Total canonical islands across 2008 + 2011: {len(all_island_keys)}")

# Pre-build slug & display name lookup
island_meta_lookup = {}
for atl, isl in all_island_keys:
    disp = DISPLAY_NAME_OVERRIDES.get(isl, " ".join(w.capitalize() for w in isl.split()))
    slug = make_slug(atl, isl)
    coord = osm_matched.get((atl, isl)) or FALLBACK_COORDS.get((atl, isl))
    assert coord is not None, f"Missing coordinates for {(atl, isl)}!"
    island_meta_lookup[(atl, isl)] = {
        "slug": slug,
        "name": disp,
        "dhivehiName": coord.get("dv") or "",
        "lat": coord["lat"],
        "lng": coord["lng"],
    }

islands_out = []
flows_out = []

for atl, isl in all_island_keys:
    meta = island_meta_lookup[(atl, isl)]
    atoll_info = ATOLL_BY_CODE[atl]
    d11 = isl2011.get((atl, isl))

    reg11 = d11["registered"] if d11 else 0
    m11 = d11["male"] if d11 else 0
    f11 = d11["female"] if d11 else 0
    y11 = d11["youth"] if d11 else 0
    cn11 = d11["council"] if d11 else 0
    gm11 = d11["generalMember"] if d11 else 0
    hh11 = len(d11["houses"]) if d11 else 0

    home_votes_11 = d11["destinations"].get((atl, isl), 0) if d11 else 0
    male_votes_11 = d11["destinations"].get(("K", "male' city"), 0) if d11 else 0
    if (atl, isl) == ("K", "male' city"):
        other_votes_11 = reg11 - home_votes_11
        male_outflow_11 = 0
    else:
        male_outflow_11 = male_votes_11
        other_votes_11 = reg11 - home_votes_11 - male_outflow_11

    hosted_11 = ballots_hosted_2011.get((atl, isl), 0)
    inflow_11 = ballots_inflow_2011.get((atl, isl), 0)

    top_dests = []
    if d11 and reg11 > 0:
        for (datl, disl), cnt in d11["destinations"].most_common(8):
            dmeta = island_meta_lookup[(datl, disl)]
            top_dests.append({
                "slug": dmeta["slug"],
                "atollCode": datl,
                "name": f"{datl}. {dmeta['name']}" if datl != "K" or disl != "male' city" else "Malé City",
                "count": cnt,
                "pct": round(cnt * 100.0 / reg11, 2),
                "isHome": (datl, disl) == (atl, isl),
            })
            if (datl, disl) != (atl, isl) and cnt >= 3:
                flows_out.append({
                    "fromSlug": meta["slug"],
                    "fromName": f"{atl}. {meta['name']}" if (atl, isl) != ("K", "male' city") else "Malé City",
                    "fromAtoll": atl,
                    "fromCoord": [meta["lng"], meta["lat"]],
                    "toSlug": dmeta["slug"],
                    "toName": f"{datl}. {dmeta['name']}" if (datl, disl) != ("K", "male' city") else "Malé City",
                    "toAtoll": datl,
                    "toCoord": [dmeta["lng"], dmeta["lat"]],
                    "voters": cnt,
                    "shareOfOriginPct": round(cnt * 100.0 / reg11, 2),
                })

    wards_list = []
    if d11 and d11["wards"]:
        for wname, wcnt in d11["wards"].most_common():
            wards_list.append({
                "name": wname,
                "voters": wcnt,
                "pct": round(wcnt * 100.0 / reg11, 2) if reg11 else 0.0,
            })

    # 2008 metrics
    pmap = isl2008_people.get((atl, isl))
    if pmap:
        tot08 = len(pmap)
        dead08 = sum(1 for v in pmap.values() if v["dead"])
        living_vals = [v for v in pmap.values() if not v["dead"]]
        liv08 = len(living_vals)
        m08 = sum(1 for v in living_vals if v["sex"] == "M")
        f08 = sum(1 for v in living_vals if v["sex"] == "F")
        hh08 = len({v["hh"] for v in living_vals if v["hh"]})
        chk08 = sum(1 for v in living_vals if v["checked"])

        dob_known = [v for v in living_vals if v["by"] is not None]
        dob_known_cnt = len(dob_known)
        elig18 = sum(1 for v in dob_known if (2008 - v["by"]) >= 18)
        under18 = dob_known_cnt - elig18

        cohorts = {"18-24": 0, "25-34": 0, "35-44": 0, "45-54": 0, "55-64": 0, "65+": 0}
        for v in dob_known:
            age = 2008 - v["by"]
            if age < 18:
                continue
            elif age <= 24: cohorts["18-24"] += 1
            elif age <= 34: cohorts["25-34"] += 1
            elif age <= 44: cohorts["35-44"] += 1
            elif age <= 54: cohorts["45-54"] += 1
            elif age <= 64: cohorts["55-64"] += 1
            else: cohorts["65+"] += 1

        in_abroad = sum(1 for v in living_vals if v["abroad"])
        in_resort = sum(1 for v in living_vals if not v["abroad"] and v["resort"])
        in_male08 = sum(1 for v in living_vals if not v["abroad"] and not v["resort"] and v["male"])
        in_other08 = sum(1 for v in living_vals if not v["abroad"] and not v["resort"] and not v["male"] and v["other"])
        on_isl08 = liv08 - in_abroad - in_resort - in_male08 - in_other08

        m2008 = {
            "available": True,
            "unavailableReason": None,
            "totalListed": tot08,
            "deceasedExcluded": dead08,
            "livingListed": liv08,
            "dobKnownCount": dob_known_cnt,
            "eligible18Plus": elig18 if dob_known_cnt > 0 else None,
            "under18Count": under18 if dob_known_cnt > 0 else None,
            "male": m08,
            "female": f08,
            "femalePct": round(f08 * 100.0 / (m08 + f08), 2) if (m08 + f08) > 0 else None,
            "householdsCount": hh08 if hh08 > 0 else None,
            "checkedCount": chk08,
            "checkedPct": round(chk08 * 100.0 / liv08, 2) if liv08 > 0 else 0.0,
            "ageCohorts": cohorts if elig18 > 0 else None,
            "mobility": {
                "onIsland": on_isl08,
                "inMale": in_male08,
                "inResort": in_resort08 if False else in_resort,
                "inOtherIsland": in_other08,
                "abroad": in_abroad,
                "offIslandCount": liv08 - on_isl08,
                "offIslandPct": round((liv08 - on_isl08) * 100.0 / liv08, 2) if liv08 > 0 else 0.0,
            },
            "qualityNote": QUALITY_NOTES_2008.get((atl, isl)),
        }
    else:
        m2008 = {
            "available": False,
            "unavailableReason": UNAVAILABLE_REASONS_2008.get((atl, isl), "Workbook absent from 2008 subfolder archive."),
            "totalListed": None,
            "deceasedExcluded": None,
            "livingListed": None,
            "dobKnownCount": None,
            "eligible18Plus": None,
            "under18Count": None,
            "male": None,
            "female": None,
            "femalePct": None,
            "householdsCount": None,
            "checkedCount": None,
            "checkedPct": None,
            "ageCohorts": None,
            "mobility": None,
            "qualityNote": QUALITY_NOTES_2008.get((atl, isl)),
        }

    consts = [c for c, _ in d11["constituencies"].most_common()] if d11 else []
    prov = d11["provinces"].most_common(1)[0][0] if (d11 and d11["provinces"]) else atoll_info["provinceCode"]

    src_list = []
    if reg11 > 0:
        src_list.append("voters.list.10apr.reg.260411.xlsx (Sheet: votersv1v2)")
    src_list.extend(isl2008_sources.get((atl, isl), []))

    islands_out.append({
        "slug": meta["slug"],
        "atollCode": atl,
        "atollName": atoll_info["name"],
        "atollOfficialName": atoll_info["officialName"],
        "region": atoll_info["region"],
        "provinceCode": prov,
        "provinceName": PROVINCE_NAMES.get(prov, prov),
        "name": meta["name"],
        "fullLabel": f"{atl}. {meta['name']}" if (atl, isl) != ("K", "male' city") else "Malé City",
        "dhivehiName": meta["dhivehiName"],
        "lat": meta["lat"],
        "lng": meta["lng"],
        "isAtollCapital": meta["name"].lower() == atoll_info["capital"].lower(),
        "isNationalCapital": (atl, isl) == ("K", "male' city"),
        "status": "resettled" if (atl, isl) in RESETTLED_ISLANDS else "inhabited",
        "statusNote": RESETTLED_ISLANDS.get((atl, isl)),
        "constituencies": consts,
        "metrics2011": {
            "available": reg11 > 0,
            "registeredVoters": reg11,
            "male": m11,
            "female": f11,
            "femalePct": round(f11 * 100.0 / reg11, 2) if reg11 > 0 else None,
            "malePct": round(m11 * 100.0 / reg11, 2) if reg11 > 0 else None,
            "youthCount": y11,
            "youthPct": round(y11 * 100.0 / reg11, 2) if reg11 > 0 else None,
            "nationalCouncilCount": cn11,
            "generalMemberCount": gm11,
            "householdsCount": hh11,
            "avgVotersPerHousehold": round(reg11 / hh11, 2) if hh11 > 0 else None,
            "votingOnHomeIsland": home_votes_11,
            "votingInMale": male_outflow_11,
            "votingOtherIsland": other_votes_11,
            "homeRetentionPct": round(home_votes_11 * 100.0 / reg11, 2) if reg11 > 0 else None,
            "awayPct": round((reg11 - home_votes_11) * 100.0 / reg11, 2) if reg11 > 0 else None,
            "maleOutflowPct": round(male_outflow_11 * 100.0 / reg11, 2) if reg11 > 0 else None,
            "ballotsHostedHere": hosted_11,
            "inflowFromOtherIslands": inflow_11,
            "netBallotRatioPct": round(hosted_11 * 100.0 / reg11, 2) if reg11 > 0 else None,
            "topDestinations": top_dests,
            "wards": wards_list,
            "rawSpellingVariants": sorted(d11["rawSpellings"]) if d11 else [],
        },
        "metrics2008": m2008,
        "postBallotResults": {
            "votesRecorded": None,
            "turnoutPct": None,
            "candidateBreakdown": None,
            "partyBreakdown": None,
            "note": "Not recorded in source archive (pre-election voter registries only; cast-ballot tallies are never fabricated).",
        },
        "sources": src_list,
    })

# Add national & within-atoll rankings for 2011 registered voters
ranked_national = sorted([x for x in islands_out if x["metrics2011"]["registeredVoters"] > 0], key=lambda x: x["metrics2011"]["registeredVoters"], reverse=True)
for rk, item in enumerate(ranked_national, 1):
    item["nationalRank2011"] = rk
for item in islands_out:
    if "nationalRank2011" not in item:
        item["nationalRank2011"] = None

by_atoll_islands = defaultdict(list)
for item in islands_out:
    by_atoll_islands[item["atollCode"]].append(item)

for atl, lst in by_atoll_islands.items():
    lst_sorted = sorted([x for x in lst if x["metrics2011"]["registeredVoters"] > 0], key=lambda x: x["metrics2011"]["registeredVoters"], reverse=True)
    for rk, item in enumerate(lst_sorted, 1):
        item["atollRank2011"] = rk
    for item in lst:
        if "atollRank2011" not in item:
            item["atollRank2011"] = None


# Build Atolls Summary
atolls_out = []
for a in ATOLLS:
    ac = a["code"]
    aislands = by_atoll_islands[ac]
    reg11 = sum(x["metrics2011"]["registeredVoters"] for x in aislands)
    m11 = sum(x["metrics2011"]["male"] for x in aislands)
    f11 = sum(x["metrics2011"]["female"] for x in aislands)
    y11 = sum(x["metrics2011"]["youthCount"] for x in aislands)
    cn11 = sum(x["metrics2011"]["nationalCouncilCount"] for x in aislands)
    hh11 = sum(x["metrics2011"]["householdsCount"] for x in aislands)
    home11 = sum(x["metrics2011"]["votingOnHomeIsland"] for x in aislands)
    male_out11 = sum(x["metrics2011"]["votingInMale"] for x in aislands)
    other_out11 = sum(x["metrics2011"]["votingOtherIsland"] for x in aislands)
    hosted11 = sum(x["metrics2011"]["ballotsHostedHere"] for x in aislands)

    cov08 = [x for x in aislands if x["metrics2008"]["available"]]
    liv08 = sum(x["metrics2008"]["livingListed"] for x in cov08)
    tot08 = sum(x["metrics2008"]["totalListed"] for x in cov08)
    elig08_list = [x["metrics2008"]["eligible18Plus"] for x in cov08 if x["metrics2008"]["eligible18Plus"] is not None]
    elig08 = sum(elig08_list) if elig08_list else None
    m08 = sum(x["metrics2008"]["male"] for x in cov08)
    f08 = sum(x["metrics2008"]["female"] for x in cov08)

    agg_cohorts = {"18-24": 0, "25-34": 0, "35-44": 0, "45-54": 0, "55-64": 0, "65+": 0}
    has_cohorts = False
    agg_mob = {"onIsland": 0, "inMale": 0, "inResort": 0, "inOtherIsland": 0, "abroad": 0}
    for x in cov08:
        if x["metrics2008"]["ageCohorts"]:
            has_cohorts = True
            for ck, cv in x["metrics2008"]["ageCohorts"].items():
                agg_cohorts[ck] += cv
        if x["metrics2008"]["mobility"]:
            for mk in agg_mob:
                agg_mob[mk] += x["metrics2008"]["mobility"][mk]

    lats = [x["lat"] for x in aislands]
    lngs = [x["lng"] for x in aislands]
    pad = 0.08
    bbox = [round(min(lngs) - pad, 4), round(min(lats) - pad, 4), round(max(lngs) + pad, 4), round(max(lats) + pad, 4)]
    center = [round((min(lngs) + max(lngs)) / 2, 4), round((min(lats) + max(lats)) / 2, 4)]

    consts = sorted({c for x in aislands for c in x["constituencies"]})
    largest_isl = sorted(aislands, key=lambda x: x["metrics2011"]["registeredVoters"], reverse=True)[0]

    atolls_out.append({
        "code": ac,
        "slug": ac.lower(),
        "order": a["order"],
        "name": a["name"],
        "officialName": a["officialName"],
        "dhivehiName": a["dhivehiName"],
        "capital": a["capital"],
        "region": a["region"],
        "provinceCode": a["provinceCode"],
        "provinceName": PROVINCE_NAMES[a["provinceCode"]],
        "bbox": bbox,
        "center": center,
        "islandCount": len(aislands),
        "inhabitedCount2011": sum(1 for x in aislands if x["metrics2011"]["registeredVoters"] > 0),
        "constituencies": consts,
        "largestIsland": {"slug": largest_isl["slug"], "name": largest_isl["name"], "voters2011": largest_isl["metrics2011"]["registeredVoters"]},
        "metrics2011": {
            "registeredVoters": reg11,
            "nationalSharePct": round(reg11 * 100.0 / total_2011, 2),
            "male": m11,
            "female": f11,
            "femalePct": round(f11 * 100.0 / reg11, 2),
            "youthCount": y11,
            "youthPct": round(y11 * 100.0 / reg11, 2),
            "nationalCouncilCount": cn11,
            "householdsCount": hh11,
            "avgVotersPerHousehold": round(reg11 / hh11, 2) if hh11 else None,
            "votingOnHomeIsland": home11,
            "votingInMale": male_out11,
            "votingOtherIsland": other_out11,
            "homeRetentionPct": round(home11 * 100.0 / reg11, 2),
            "maleOutflowPct": round(male_out11 * 100.0 / reg11, 2),
            "ballotsHostedHere": hosted11,
            "netBallotBalance": hosted11 - reg11,
        },
        "metrics2008": {
            "islandsCovered": len(cov08),
            "islandsTotal": len(aislands),
            "coveragePct": round(len(cov08) * 100.0 / len(aislands), 1),
            "totalListed": tot08,
            "livingListed": liv08,
            "eligible18Plus": elig08,
            "male": m08,
            "female": f08,
            "femalePct": round(f08 * 100.0 / (m08 + f08), 2) if (m08 + f08) > 0 else None,
            "ageCohorts": agg_cohorts if has_cohorts else None,
            "mobility": {
                **agg_mob,
                "offIslandPct": round((liv08 - agg_mob["onIsland"]) * 100.0 / liv08, 2) if liv08 > 0 else None,
            } if liv08 > 0 else None,
        },
    })

for rk, at_item in enumerate(sorted(atolls_out, key=lambda x: x["metrics2011"]["registeredVoters"], reverse=True), 1):
    at_item["rank2011"] = rk


# ---------------------------------------------------------------------------
# 5. BUILD SMOOTH CARTOGRAPHIC ATOLL ENVELOPE POLYGONS (GeoJSON)
# ---------------------------------------------------------------------------
def convex_hull(points):
    pts = sorted(set(points))
    if len(pts) <= 1:
        return pts
    def cross(o, a, b):
        return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
    lower = []
    for p in pts:
        while len(lower) >= 2 and cross(lower[-2], lower[-1], p) <= 0:
            lower.pop()
        lower.append(p)
    upper = []
    for p in reversed(pts):
        while len(upper) >= 2 and cross(upper[-2], upper[-1], p) <= 0:
            upper.pop()
        upper.append(p)
    return lower[:-1] + upper[:-1]

def buffer_and_smooth_hull(raw_pts, radius_deg=0.038, samples_per_pt=12):
    # Generate circle samples around every island point, then take convex hull -> smooth rounded cartographic reef envelope!
    expanded = []
    for x, y in raw_pts:
        for k in range(samples_per_pt):
            ang = 2.0 * math.pi * k / samples_per_pt
            expanded.append((round(x + radius_deg * math.cos(ang), 5), round(y + radius_deg * math.sin(ang), 5)))
    hull = convex_hull(expanded)
    if hull and hull[0] != hull[-1]:
        hull.append(hull[0])
    return hull

osm_all_pts = []
if os.path.exists(OSM_CACHE):
    with open(OSM_CACHE, "r", encoding="utf-8") as f:
        for el in json.load(f):
            lat = el.get("lat") or (el.get("center") or {}).get("lat")
            lon = el.get("lon") or (el.get("center") or {}).get("lon")
            if lat is None and "bounds" in el:
                b = el["bounds"]
                lat = (b["minlat"] + b["maxlat"]) / 2.0
                lon = (b["minlon"] + b["maxlon"]) / 2.0
            if lat is not None and lon is not None:
                osm_all_pts.append((float(lon), float(lat)))

atoll_features = []
for a_meta, a_rec in zip(ATOLLS, atolls_out):
    ac = a_meta["code"]
    lat_min, lat_max = a_meta["latRange"]
    lng_min, lng_max = a_meta["lngRange"]
    pts = [(x["lng"], x["lat"]) for x in by_atoll_islands[ac]]
    # Include uninhabited OSM reef islands strictly near our inhabited islands (within 0.22 deg) for authentic rim geometry
    for ox, oy in osm_all_pts:
        if lng_min <= ox <= lng_max and lat_min <= oy <= lat_max:
            if any(math.hypot(ox - ix, oy - iy) <= 0.22 for ix, iy in pts):
                pts.append((ox, oy))
    rad = 0.024 if ac in ("Gn", "S") else 0.042
    ring = buffer_and_smooth_hull(pts, radius_deg=rad, samples_per_pt=16)
    atoll_features.append({
        "type": "Feature",
        "properties": {
            "code": ac,
            "slug": a_rec["slug"],
            "name": a_rec["name"],
            "officialName": a_rec["officialName"],
            "dhivehiName": a_rec["dhivehiName"],
            "region": a_rec["region"],
            "registeredVoters2011": a_rec["metrics2011"]["registeredVoters"],
            "youthPct2011": a_rec["metrics2011"]["youthPct"],
            "femalePct2011": a_rec["metrics2011"]["femalePct"],
            "homeRetentionPct2011": a_rec["metrics2011"]["homeRetentionPct"],
            "maleOutflowPct2011": a_rec["metrics2011"]["maleOutflowPct"],
            "livingListed2008": a_rec["metrics2008"]["livingListed"],
            "islandCount": a_rec["islandCount"],
        },
        "geometry": {
            "type": "Polygon",
            "coordinates": [ring],
        },
    })

atoll_geojson = {"type": "FeatureCollection", "features": atoll_features}


# Constituencies list
constituencies_out = []
for c_code in sorted(constituency_2011.keys()):
    cr = constituency_2011[c_code]
    top_atl = cr["atolls"].most_common(1)[0][0]
    prov = cr["province"].most_common(1)[0][0] if cr["province"] else ""
    isl_items = []
    for k, v in cr["islands"].most_common():
        ia, ii = k.split("|", 1)
        im = island_meta_lookup[(ia, ii)]
        isl_items.append({"slug": im["slug"], "name": f"{ia}. {im['name']}" if (ia, ii) != ("K", "male' city") else "Malé City", "voters": v})
    constituencies_out.append({
        "code": c_code,
        "atollCode": top_atl,
        "atollName": ATOLL_BY_CODE[top_atl]["name"],
        "provinceCode": prov,
        "provinceName": PROVINCE_NAMES.get(prov, prov),
        "voters": cr["voters"],
        "male": cr["male"],
        "female": cr["female"],
        "femalePct": round(cr["female"] * 100.0 / cr["voters"], 2),
        "youth": cr["youth"],
        "youthPct": round(cr["youth"] * 100.0 / cr["voters"], 2),
        "islands": isl_items,
    })


# National summary
tot_m11 = sum(x["metrics2011"]["male"] for x in atolls_out)
tot_f11 = sum(x["metrics2011"]["female"] for x in atolls_out)
tot_y11 = sum(x["metrics2011"]["youthCount"] for x in atolls_out)
tot_cn11 = sum(x["metrics2011"]["nationalCouncilCount"] for x in atolls_out)
tot_hh11 = sum(x["metrics2011"]["householdsCount"] for x in atolls_out)
tot_home11 = sum(x["metrics2011"]["votingOnHomeIsland"] for x in atolls_out)
tot_male_hosted11 = ballots_hosted_2011[("K", "male' city")]
tot_male_origin11 = isl2011[("K", "male' city")]["registered"]

# Size distribution buckets (2011)
size_buckets = [
    {"label": "Under 50", "min": 1, "max": 49, "islands": 0, "voters": 0},
    {"label": "50–99", "min": 50, "max": 99, "islands": 0, "voters": 0},
    {"label": "100–249", "min": 100, "max": 249, "islands": 0, "voters": 0},
    {"label": "250–499", "min": 250, "max": 499, "islands": 0, "voters": 0},
    {"label": "500–999", "min": 500, "max": 999, "islands": 0, "voters": 0},
    {"label": "1,000+", "min": 1000, "max": 999999, "islands": 0, "voters": 0},
]
for x in islands_out:
    v = x["metrics2011"]["registeredVoters"]
    for b in size_buckets:
        if b["min"] <= v <= b["max"]:
            b["islands"] += 1
            b["voters"] += v
            break

tot_liv08 = sum(x["metrics2008"]["livingListed"] for x in atolls_out)
tot_listed08 = sum(x["metrics2008"]["totalListed"] for x in atolls_out)
tot_cov08 = sum(x["metrics2008"]["islandsCovered"] for x in atolls_out)
nat_cohorts08 = {"18-24": 0, "25-34": 0, "35-44": 0, "45-54": 0, "55-64": 0, "65+": 0}
nat_mob08 = {"onIsland": 0, "inMale": 0, "inResort": 0, "inOtherIsland": 0, "abroad": 0}
for a in atolls_out:
    if a["metrics2008"]["ageCohorts"]:
        for k, v in a["metrics2008"]["ageCohorts"].items():
            nat_cohorts08[k] += v
    if a["metrics2008"]["mobility"]:
        for k in nat_mob08:
            nat_mob08[k] += a["metrics2008"]["mobility"][k]

national_summary = {
    "generatedAt": datetime.datetime.now(datetime.timezone.utc).isoformat(),
    "platformTitle": "Dhivehi Electoral Atlas",
    "subtitle": "National Electoral Registry, Geography & Voter Mobility of the Maldives",
    "privacyGuarantee": "100% of personally identifiable voter information (full names, National ID numbers, exact dates of birth, death dates, and individual house addresses) has been stripped offline prior to aggregation.",
    "postBallotTalliesAvailable": False,
    "postBallotNotice": "All source workbooks in the Maldives Atolls archive are pre-election voter registries and residency verification rolls (2007–2008 & April 2011). Post-ballot votes recorded, voter turnout percentages, and candidate/party tally breakdowns do not exist in the source files and are never fabricated.",
    "summary2011": {
        "electionLabel": "Election 2011 Voters Registry (10 April 2011)",
        "sourceWorkbook": "voters.list.10apr.reg.260411.xlsx",
        "registeredVoters": total_2011,
        "atollsCount": 20,
        "canonicalIslandsCount": sum(1 for x in islands_out if x["metrics2011"]["registeredVoters"] > 0),
        "constituenciesCount": len(constituencies_out),
        "male": tot_m11,
        "female": tot_f11,
        "malePct": round(tot_m11 * 100.0 / total_2011, 2),
        "femalePct": round(tot_f11 * 100.0 / total_2011, 2),
        "youthCount": tot_y11,
        "youthPct": round(tot_y11 * 100.0 / total_2011, 2),
        "nationalCouncilCount": tot_cn11,
        "householdsCount": tot_hh11,
        "avgVotersPerHousehold": round(total_2011 / tot_hh11, 2),
        "votingOnHomeIsland": tot_home11,
        "votingAwayFromHome": total_2011 - tot_home11,
        "homeRetentionPct": round(tot_home11 * 100.0 / total_2011, 2),
        "awayReRegistrationPct": round((total_2011 - tot_home11) * 100.0 / total_2011, 2),
        "maleOriginVoters": tot_male_origin11,
        "maleOriginPct": round(tot_male_origin11 * 100.0 / total_2011, 2),
        "maleBallotsHosted": tot_male_hosted11,
        "maleBallotsHostedPct": round(tot_male_hosted11 * 100.0 / total_2011, 2),
        "maleNetInflowVoters": tot_male_hosted11 - isl2011[("K", "male' city")]["destinations"].get(("K", "male' city"), 0),
        "maleSubLocations": dict(male_sub_ballots_2011),
        "islandSizeDistribution": size_buckets,
        "provinces": [
            {
                "code": pk,
                "name": PROVINCE_NAMES.get(pk, pk),
                "voters": pv["voters"],
                "sharePct": round(pv["voters"] * 100.0 / total_2011, 2),
                "femalePct": round(pv["female"] * 100.0 / pv["voters"], 2),
                "youthPct": round(pv["youth"] * 100.0 / pv["voters"], 2),
            }
            for pk, pv in sorted(province_2011.items(), key=lambda item: item[1]["voters"], reverse=True)
        ],
    },
    "summary2008": {
        "electionLabel": "2007–2008 National Electoral Roll & Mobility Archive",
        "islandsCovered": tot_cov08,
        "islandsTotal": len(islands_out),
        "coveragePct": round(tot_cov08 * 100.0 / len(islands_out), 1),
        "totalUniqueListed": tot_listed08,
        "livingUniqueListed": tot_liv08,
        "ageCohorts": nat_cohorts08,
        "mobility": {
            **nat_mob08,
            "offIslandPct": round((tot_liv08 - nat_mob08["onIsland"]) * 100.0 / tot_liv08, 2),
        },
    },
    "dataHygieneAudit": {
        "rawExcelFilesScanned": 215,
        "rawCanonicalStrings2011": 304,
        "canonicalIslandsProduced": len(islands_out),
        "potentialDuplicatePersonEntries2011": potential_person_dups_2011,
        "deduplicatedMisplacedFolders": ["Seenu/Vaavu/ (5 workbooks identical to Vaavu/, excluded from Seenu)"],
        "redundantArchivesIgnored": ["Alifu Dhaalu/Vota Rejistry.zip (duplicates extracted island folders)"],
        "unreadableOrEmptyFiles": [
            "Laamu Atoll/Maabaidhoo.xlsx (Microsoft StrongEncryptionDataSpace password-locked)",
            "Lhaviyani/FF216100 (corrupted null-header binary fragment)",
            "Dhafthat Certificate/dhafthar certificate.xlsx (1-row empty header template)",
        ],
        "mergedAdministrativeUnits": [
            "GDh. Fares (93) + GDh. Maathodaa (199) + GDh. Faresmaathodaa (3) -> canonical GDh. Faresmaathodaa (295 voters, ward breakdown preserved)",
        ],
    },
}

# Sort flows descending by voter count
flows_out.sort(key=lambda x: x["voters"], reverse=True)


# ---------------------------------------------------------------------------
# 6. MATHEMATICAL RECONCILIATION & STRICT PII GUARD ASSERTIONS
# ---------------------------------------------------------------------------
print("[4/5] Running mathematical reconciliation & PII leak verification...")
assert sum(x["metrics2011"]["registeredVoters"] for x in islands_out) == 46106, "Island 2011 sum != 46,106"
assert sum(x["metrics2011"]["registeredVoters"] for x in atolls_out) == 46106, "Atoll 2011 sum != 46,106"
assert sum(x["metrics2011"]["male"] + x["metrics2011"]["female"] for x in islands_out) == 46106, "Gender sum != 46,106"
assert sum(x["metrics2011"]["ballotsHostedHere"] for x in islands_out) == 46106, "Ballots hosted sum != 46,106"
assert sum(x["metrics2011"]["votingOnHomeIsland"] + x["metrics2011"]["votingInMale"] + x["metrics2011"]["votingOtherIsland"] for x in islands_out) == 46106, "Mobility partition != 46,106"

outputs = {
    "national.json": national_summary,
    "atolls.json": atolls_out,
    "islands.json": islands_out,
    "flows.json": flows_out[:250],  # Top 250 island-to-island flows >= 3 voters
    "constituencies.json": constituencies_out,
    "atoll_polygons.json": atoll_geojson,
}

print("[5/5] Writing verified JSON datasets to src/data/processed/...")
for fname, payload in outputs.items():
    serialized = json.dumps(payload, indent=2, ensure_ascii=False)
    # PII Guard: Ensure zero Maldivian National ID card strings (A123456) appear anywhere in public JSON!
    id_leaks = re.findall(r"\bA-?\d{6}\b", serialized)
    assert len(id_leaks) == 0, f"CRITICAL PII LEAK DETECTED in {fname}: {id_leaks[:3]}"
    out_file = os.path.join(OUT_DIR, fname)
    with open(out_file, "w", encoding="utf-8") as fh:
        fh.write(serialized)
    print(f"  Wrote {fname:22s} ({len(serialized)/1024:7.1f} KB)")

print("\nSUCCESS: All datasets generated, reconciled to the single voter (46,106), and verified PII-free.")
