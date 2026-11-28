#!/usr/bin/env python3
"""A small, readable exercise: profile the prescribers of ONE brand in ONE year.

Run it from GitHub: Actions tab -> "Try it" -> Run workflow -> type a brand.
The result appears on the run's Summary page. Nothing on the website changes.

Things to change yourself (each is one line):
  TOP_SHARE  - which top slice of prescribers to report (0.10 = top 10%)
  MIN_CLAIMS - ignore prescribers below this many claims
"""
import json, os, sys, urllib.parse, urllib.request
from collections import defaultdict

YEARS = {  # CMS dataset ids for "Part D Prescribers by Provider and Drug"
    "2022": "b101b457-ffa4-49bb-8fd9-27c1266086e2",
    "2023": "e54db557-cd82-4e91-a0fe-61aad5865d69",
    "2024": "9552739e-3d05-4c1b-8eff-ecabf391e2e5",
}
TOP_SHARE = 0.10
MIN_CLAIMS = 11

brand = (sys.argv[1] if len(sys.argv) > 1 else "Rybelsus").strip()
year = (sys.argv[2] if len(sys.argv) > 2 else "2024").strip()
base = f"https://data.cms.gov/data-api/v1/dataset/{YEARS[year]}/data"


def get(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "glp1-writers try-it"}), timeout=180) as r:
        return json.loads(r.read())


def q(u, **p):
    return u + "?" + urllib.parse.urlencode(p, safe="[]")


# Step 1. Ask CMS how many rows there are for this brand, then page through them.
n = get(q(base + "/stats", **{"filter[Brnd_Name]": brand}))["found_rows"]
rows = []
for off in range(0, n, 5000):
    rows += get(q(base, **{"filter[Brnd_Name]": brand, "size": 5000, "offset": off,
                           "column": "Prscrbr_NPI,Prscrbr_State_Abrvtn,Prscrbr_Type,Tot_Clms,Tot_Drug_Cst"}))

# Step 2. One row is one prescriber. Keep the ones at or above MIN_CLAIMS.
docs = [(float(r["Tot_Clms"]), r["Prscrbr_Type"], r["Prscrbr_State_Abrvtn"]) for r in rows if float(r["Tot_Clms"]) >= MIN_CLAIMS]
docs.sort(reverse=True)
total = sum(d[0] for d in docs)

# Step 3. Concentration: what share of claims does the top slice write?
k = max(1, round(len(docs) * TOP_SHARE))
top = sum(d[0] for d in docs[:k])

# Step 4. Who are they, and where?
by_type, by_state = defaultdict(float), defaultdict(float)
for c, t, s in docs:
    by_type[t] += c
    by_state[s] += c

out = [f"# {brand}, {year}", "",
       f"- Rows CMS reported: {n:,}. Rows read: {len(rows):,}.",
       f"- Prescribers with at least {MIN_CLAIMS} claims: {len(docs):,}",
       f"- Claims they wrote: {total:,.0f}",
       f"- Top {TOP_SHARE:.0%} of prescribers ({k:,} people) wrote {top / total:.1%} of those claims" if total else "- No claims found. Check the brand spelling.",
       "", "## Top specialties by claims", "", "| Specialty | Claims | Share |", "|---|---:|---:|"]
for t, c in sorted(by_type.items(), key=lambda x: -x[1])[:8]:
    out.append(f"| {t} | {c:,.0f} | {c / total:.1%} |")
out += ["", "## Top states by claims", "", "| State | Claims | Share |", "|---|---:|---:|"]
for s, c in sorted(by_state.items(), key=lambda x: -x[1])[:10]:
    out.append(f"| {s} | {c:,.0f} | {c / total:.1%} |")
text = "\n".join(out)
print(text)
if os.environ.get("GITHUB_STEP_SUMMARY"):
    open(os.environ["GITHUB_STEP_SUMMARY"], "a").write(text + "\n")
