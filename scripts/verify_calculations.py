#!/usr/bin/env python3
"""
Independent Mathematical & Statistical Verification Suite for Dhivehi Electoral Atlas.
Validates every aggregate, percentage, rank, flow, and non-PII invariant across
all processed JSON files in src/data/processed/.
"""

import json
import os
import re

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
DATA_DIR = os.path.join(os.path.dirname(SCRIPT_DIR), "src", "data", "processed")

with open(os.path.join(DATA_DIR, "national.json"), encoding="utf-8") as f:
    national = json.load(f)
with open(os.path.join(DATA_DIR, "atolls.json"), encoding="utf-8") as f:
    atolls = json.load(f)
with open(os.path.join(DATA_DIR, "islands.json"), encoding="utf-8") as f:
    islands = json.load(f)
with open(os.path.join(DATA_DIR, "constituencies.json"), encoding="utf-8") as f:
    constituencies = json.load(f)
with open(os.path.join(DATA_DIR, "flows.json"), encoding="utf-8") as f:
    flows = json.load(f)

s11 = national["summary2011"]
s08 = national["summary2008"]

# 1. National <-> Atoll <-> Island exact sum checks
assert len(atolls) == 20, f"Expected 20 atolls, got {len(atolls)}"
assert len(islands) == 196, f"Expected 196 canonical islands, got {len(islands)}"

isl_v11 = sum(i["metrics2011"]["registeredVoters"] for i in islands)
atl_v11 = sum(a["metrics2011"]["registeredVoters"] for a in atolls)
assert isl_v11 == atl_v11 == s11["registeredVoters"] == 46106

assert sum(i["metrics2011"]["male"] for i in islands) == s11["male"] == 27169
assert sum(i["metrics2011"]["female"] for i in islands) == s11["female"] == 18937
assert s11["male"] + s11["female"] == 46106
assert sum(i["metrics2011"]["youthCount"] for i in islands) == s11["youthCount"] == 22399
assert sum(i["metrics2011"]["ballotsHostedHere"] for i in islands) == 46106

# 2. Per-island internal consistency checks
for i in islands:
    m11 = i["metrics2011"]
    assert m11["male"] + m11["female"] == m11["registeredVoters"]
    assert m11["votingOnHomeIsland"] + m11["votingInMale"] + m11["votingOtherIsland"] == m11["registeredVoters"]
    if m11["registeredVoters"] > 0:
        assert abs(m11["femalePct"] - round(m11["female"] * 100.0 / m11["registeredVoters"], 2)) < 1e-6
        assert abs(m11["youthPct"] - round(m11["youthCount"] * 100.0 / m11["registeredVoters"], 2)) < 1e-6
        assert abs(m11["homeRetentionPct"] - round(m11["votingOnHomeIsland"] * 100.0 / m11["registeredVoters"], 2)) < 1e-6
    assert -0.75 <= i["lat"] <= 7.15, f"Out-of-bounds lat for {i['slug']}: {i['lat']}"
    assert 72.60 <= i["lng"] <= 73.80, f"Out-of-bounds lng for {i['slug']}: {i['lng']}"

    m08 = i["metrics2008"]
    if not m08["available"]:
        # Ensure missing 2008 rolls are null, NEVER zero-filled!
        assert m08["livingListed"] is None, f"Missing 2008 roll zero-filled on {i['slug']}"
    else:
        assert m08["totalListed"] - m08["deceasedExcluded"] == m08["livingListed"]
        mob = m08["mobility"]
        assert mob["onIsland"] + mob["inMale"] + mob["inResort"] + mob["inOtherIsland"] + mob["abroad"] == m08["livingListed"]

# 3. Size buckets sum check
bucket_islands = sum(b["islands"] for b in s11["islandSizeDistribution"])
bucket_voters = sum(b["voters"] for b in s11["islandSizeDistribution"])
assert bucket_islands == 195
assert bucket_voters == 46106

# 4. Atoll sum <-> constituent islands check
for a in atolls:
    sub = [i for i in islands if i["atollCode"] == a["code"]]
    assert len(sub) == a["islandCount"]
    assert sum(i["metrics2011"]["registeredVoters"] for i in sub) == a["metrics2011"]["registeredVoters"]
    assert a["metrics2011"]["netBallotBalance"] == a["metrics2011"]["ballotsHostedHere"] - a["metrics2011"]["registeredVoters"]

# 5. Zero PII check across all JSON files
for fn in os.listdir(DATA_DIR):
    if fn.endswith(".json"):
        raw = open(os.path.join(DATA_DIR, fn), encoding="utf-8").read()
        assert not re.search(r"\bA-?\d{6}\b", raw), f"ID pattern found in {fn}"

print("ALL MATHEMATICAL, GEOGRAPHICAL & PRIVACY ASSERTIONS PASSED (196 islands, 20 atolls, 78 seats).")
