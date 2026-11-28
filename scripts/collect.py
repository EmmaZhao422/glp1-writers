#!/usr/bin/env python3
"""Collect GLP-1 prescribing aggregates from CMS Medicare Part D public files.

Reads two public datasets on data.cms.gov:
  - Medicare Part D Prescribers - by Geography and Drug   (complete totals)
  - Medicare Part D Prescribers - by Provider and Drug    (rows with 11+ claims only)

Writes data.json with aggregates only. No prescriber names or NPIs are stored.
Standard library only.
"""
import json, sys, time, urllib.parse, urllib.request
from collections import defaultdict
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone

API = "https://data.cms.gov/data-api/v1/dataset/{}/data"
GEO = {
    2019: "73a6335e-f16f-4c81-a84b-6b5a986e2bf8",
    2020: "83891e77-99cf-4865-b60a-97703b916e09",
    2021: "7dda2a9d-034a-446a-b4b3-e1254e0127b2",
    2022: "1fc57194-a51d-4864-aee6-de0889488151",
    2023: "3463648b-1971-478d-84ca-80cadc758153",
    2024: "c8ea3f8e-3a09-4fea-86f2-8902fb4b0920",
}
PROV = {
    2019: "2a6705e6-7a1e-460c-ba22-35249a531918",
    2020: "7795fe20-e80e-435a-a9ed-d2d65e05feeb",
    2021: "f68114ed-f854-4ffc-9c6e-ed78b5e2f8d0",
    2022: "b101b457-ffa4-49bb-8fd9-27c1266086e2",
    2023: "e54db557-cd82-4e91-a0fe-61aad5865d69",
    2024: "9552739e-3d05-4c1b-8eff-ecabf391e2e5",
}
# Single-agent GLP-1 (and GIP/GLP-1) products. Fixed-ratio insulin combinations are left out.
GENERICS = {
    "Semaglutide": "semaglutide",
    "Tirzepatide": "tirzepatide",
    "Dulaglutide": "dulaglutide",
    "Liraglutide": "liraglutide",
    "Exenatide": "exenatide",
    "Exenatide Microspheres": "exenatide",
    "Lixisenatide": "lixisenatide",
    "Albiglutide": "albiglutide",
}
MOLS = ["semaglutide", "tirzepatide", "dulaglutide", "liraglutide", "exenatide", "lixisenatide", "albiglutide"]
PAGE = 5000
LATEST = max(PROV)


def get(url, tries=6):
    last = None
    for i in range(tries):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "glp1-writers (public data project)"})
            with urllib.request.urlopen(req, timeout=180) as r:
                return json.loads(r.read().decode("utf-8"))
        except Exception as e:  # noqa
            last = e
            time.sleep(3 * (i + 1))
    raise RuntimeError(f"failed after {tries} tries: {url}: {last}")


def q(base, **params):
    return base + "?" + urllib.parse.urlencode(params, safe="[]")


def num(v):
    try:
        return float(v)
    except (TypeError, ValueError):
        return 0.0


def specialty_group(t):
    t = (t or "").strip()
    low = t.lower()
    if low in ("family practice", "internal medicine", "general practice", "geriatric medicine", "family medicine"):
        return "Primary care physician"
    if low == "endocrinology":
        return "Endocrinology"
    if low == "nurse practitioner":
        return "Nurse practitioner"
    if low == "physician assistant":
        return "Physician assistant"
    if "cardiolog" in low or "cardiac" in low or "cardiovascular" in low:
        return "Cardiology"
    if low == "nephrology":
        return "Nephrology"
    return "Other"


def collect_geo():
    out = {}
    cols = "Prscrbr_Geo_Lvl,Prscrbr_Geo_Cd,Prscrbr_Geo_Desc,Brnd_Name,Gnrc_Name,Tot_Prscrbrs,Tot_Clms,Tot_30day_Fills,Tot_Drug_Cst,Tot_Benes"
    for year, uid in GEO.items():
        rows = []
        for g in GENERICS:
            url = q(API.format(uid), **{"filter[Gnrc_Name]": g, "size": PAGE, "column": cols})
            rows += get(url)
        nat, st = [], defaultdict(lambda: defaultdict(lambda: {"clms": 0.0, "cost": 0.0}))
        for r in rows:
            mol = GENERICS.get(r.get("Gnrc_Name"))
            if not mol:
                continue
            if r.get("Prscrbr_Geo_Lvl") == "National":
                nat.append({
                    "brand": r.get("Brnd_Name"), "mol": mol,
                    "clms": num(r.get("Tot_Clms")), "fills30": num(r.get("Tot_30day_Fills")),
                    "cost": num(r.get("Tot_Drug_Cst")),
                    "benes": num(r.get("Tot_Benes")), "prscrbrs": num(r.get("Tot_Prscrbrs")),
                })
            elif r.get("Prscrbr_Geo_Lvl") == "State":
                s = st[r.get("Prscrbr_Geo_Desc")][mol]
                s["clms"] += num(r.get("Tot_Clms"))
                s["cost"] += num(r.get("Tot_Drug_Cst"))
        out[year] = {"national": nat, "state": {k: dict(v) for k, v in st.items()}}
        print(f"geo {year}: {len(rows)} rows, {len(nat)} national brand rows", flush=True)
    return out


def collect_prov(year):
    uid = PROV[year]
    base = API.format(uid)
    cols = "Prscrbr_NPI,Prscrbr_State_Abrvtn,Prscrbr_Type,Brnd_Name,Gnrc_Name,Tot_Clms,Tot_Drug_Cst"
    jobs, expected = [], {}
    for g in GENERICS:
        n = get(q(base + "/stats", **{"filter[Gnrc_Name]": g})).get("found_rows", 0)
        expected[g] = n
        for off in range(0, n, PAGE):
            jobs.append(q(base, **{"filter[Gnrc_Name]": g, "size": PAGE, "offset": off, "column": cols}))
    seen = {}
    with ThreadPoolExecutor(max_workers=4) as ex:
        for page in ex.map(get, jobs):
            for r in page:
                seen[(r.get("Prscrbr_NPI"), r.get("Brnd_Name"), r.get("Gnrc_Name"))] = r
    exp = sum(expected.values())
    print(f"prov {year}: expected {exp} rows, got {len(seen)} unique", flush=True)
    npi = {}
    for (n, _b, g), r in seen.items():
        mol = GENERICS.get(g)
        if not mol or not n:
            continue
        d = npi.setdefault(n, {"state": r.get("Prscrbr_State_Abrvtn") or "", "type": r.get("Prscrbr_Type") or "",
                               "clms": 0.0, "cost": 0.0, "mol": defaultdict(float)})
        c = num(r.get("Tot_Clms"))
        d["clms"] += c
        d["cost"] += num(r.get("Tot_Drug_Cst"))
        d["mol"][mol] += c
    return npi, {"expected_rows": exp, "unique_rows": len(seen)}


def concentration(vals):
    v = sorted(vals, reverse=True)
    n, tot = len(v), sum(v)
    if not n or not tot:
        return {}
    def top(p):
        k = max(1, round(n * p))
        return sum(v[:k]) / tot
    deciles = []
    for i in range(10):
        a, b = round(n * i / 10), round(n * (i + 1) / 10)
        deciles.append(sum(v[a:b]) / tot)
    # Lorenz points for a curve (cumulative share of prescribers -> cumulative share of claims), top first
    lor, run = [], 0.0
    step = max(1, n // 100)
    for i, x in enumerate(v, 1):
        run += x
        if i % step == 0 or i == n:
            lor.append([round(i / n, 4), round(run / tot, 4)])
    asc = v[::-1]
    cum = sum((i + 1) * x for i, x in enumerate(asc))
    gini = (2 * cum) / (n * tot) - (n + 1) / n
    return {"n": n, "clms": tot, "top1": top(.01), "top5": top(.05), "top10": top(.10), "top20": top(.20),
            "top50": top(.50), "deciles": deciles, "lorenz": lor, "gini": gini,
            "median": v[n // 2], "p90": v[max(0, round(n * .10) - 1)], "p99": v[max(0, round(n * .01) - 1)]}


def tiers(npi):
    """A = top 10% of prescribers by GLP-1 claims, B = next 20%, C = next 30%, D = bottom 40%."""
    order = sorted(npi, key=lambda k: -npi[k]["clms"])
    n = len(order)
    out = {}
    for i, k in enumerate(order):
        p = i / n
        out[k] = "A" if p < .10 else "B" if p < .30 else "C" if p < .60 else "D"
    return out


def tz_bucket(d):
    t = d["mol"].get("tirzepatide", 0.0)
    if t <= 0:
        return "none"
    s = t / d["clms"]
    return "under25" if s < .25 else "25to50" if s < .50 else "50plus"


def summarize(year, npi):
    spec = defaultdict(lambda: {"n": 0, "clms": 0.0, "cost": 0.0, "tz_writers": 0, "mol": defaultdict(float)})
    raw = defaultdict(lambda: {"n": 0, "clms": 0.0})
    state = defaultdict(lambda: {"n": 0, "clms": 0.0, "tz_writers": 0})
    hist = defaultdict(int)
    bins = [(11, 24), (25, 49), (50, 99), (100, 199), (200, 499), (500, 10**9)]
    for d in npi.values():
        g = specialty_group(d["type"])
        s = spec[g]
        s["n"] += 1; s["clms"] += d["clms"]; s["cost"] += d["cost"]
        has_tz = d["mol"].get("tirzepatide", 0) > 0
        s["tz_writers"] += 1 if has_tz else 0
        for m, c in d["mol"].items():
            s["mol"][m] += c
        r = raw[d["type"] or "Unknown"]; r["n"] += 1; r["clms"] += d["clms"]
        st = state[d["state"] or "??"]; st["n"] += 1; st["clms"] += d["clms"]; st["tz_writers"] += 1 if has_tz else 0
        for lo, hi in bins:
            if lo <= d["clms"] <= hi:
                hist[f"{lo}-{hi if hi < 10**9 else ''}"] += 1
                break
    top_raw = sorted(raw.items(), key=lambda kv: -kv[1]["clms"])[:25]
    return {
        "writers": len(npi),
        "clms": sum(d["clms"] for d in npi.values()),
        "cost": sum(d["cost"] for d in npi.values()),
        "tz_writers": sum(1 for d in npi.values() if d["mol"].get("tirzepatide", 0) > 0),
        "specialty": {k: {**v, "mol": dict(v["mol"])} for k, v in spec.items()},
        "raw_specialty": [{"type": k, **v} for k, v in top_raw],
        "state": dict(state),
        "hist": dict(hist),
        "concentration": concentration([d["clms"] for d in npi.values()]),
    }


def segmentation(npi):
    t = tiers(npi)
    seg = defaultdict(lambda: {"n": 0, "clms": 0.0})
    ws_state = defaultdict(lambda: {"n": 0, "clms": 0.0})
    ws_spec = defaultdict(lambda: {"n": 0, "clms": 0.0})
    tier_tot = defaultdict(lambda: {"n": 0, "clms": 0.0, "min": 10**9})
    for k, d in npi.items():
        b = tz_bucket(d)
        s = seg[f"{t[k]}|{b}"]; s["n"] += 1; s["clms"] += d["clms"]
        tt = tier_tot[t[k]]; tt["n"] += 1; tt["clms"] += d["clms"]; tt["min"] = min(tt["min"], d["clms"])
        if t[k] in ("A", "B") and b == "none":
            w = ws_state[d["state"] or "??"]; w["n"] += 1; w["clms"] += d["clms"]
            w = ws_spec[specialty_group(d["type"])]; w["n"] += 1; w["clms"] += d["clms"]
    return {"cells": dict(seg), "tiers": dict(tier_tot), "whitespace_state": dict(ws_state),
            "whitespace_specialty": dict(ws_spec)}


def movers(prev, cur):
    t_prev = tiers(prev)
    both = [k for k in cur if k in prev]
    buckets = defaultdict(int)
    for k in both:
        a, b = prev[k]["clms"], cur[k]["clms"]
        ch = (b - a) / a
        key = "down25" if ch <= -.25 else "down" if ch < -.05 else "flat" if ch <= .05 else "up" if ch < .25 else "up25" if ch < 1 else "doubled"
        buckets[key] += 1
    new = [k for k in cur if k not in prev]
    gone = [k for k in prev if k not in cur]
    new_spec = defaultdict(lambda: {"n": 0, "clms": 0.0})
    for k in new:
        s = new_spec[specialty_group(cur[k]["type"])]; s["n"] += 1; s["clms"] += cur[k]["clms"]
    # tirzepatide adoption among last year's writers, by last year's tier
    adopt = defaultdict(lambda: {"had_no_tz": 0, "started_tz": 0})
    for k in both:
        if prev[k]["mol"].get("tirzepatide", 0) <= 0:
            a = adopt[t_prev[k]]; a["had_no_tz"] += 1
            if cur[k]["mol"].get("tirzepatide", 0) > 0:
                a["started_tz"] += 1
    return {"both": len(both), "change_buckets": dict(buckets),
            "new": len(new), "new_clms": sum(cur[k]["clms"] for k in new),
            "gone": len(gone), "gone_clms_prev": sum(prev[k]["clms"] for k in gone),
            "new_by_specialty": dict(new_spec), "tz_adoption_by_prev_tier": dict(adopt)}


def main():
    t0 = time.time()
    geo = collect_geo()
    years, checks = {}, {}
    prev = None
    extra = {}
    for y in sorted(PROV):
        npi, chk = collect_prov(y)
        checks[y] = chk
        years[y] = summarize(y, npi)
        nat = sum(r["clms"] for r in geo[y]["national"])
        years[y]["coverage"] = years[y]["clms"] / nat if nat else None
        if prev is not None:
            years[y]["movers"] = movers(prev, npi)
        if y == LATEST:
            extra = segmentation(npi)
        prev = npi
    out = {
        "generated_utc": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "latest_year": LATEST,
        "molecules": MOLS,
        "source": {
            "geography": {str(k): v for k, v in GEO.items()},
            "provider": {str(k): v for k, v in PROV.items()},
            "api": "https://data.cms.gov/data-api/v1/dataset/{id}/data",
        },
        "row_checks": {str(k): v for k, v in checks.items()},
        "geo": {str(k): v for k, v in geo.items()},
        "provider": {str(k): v for k, v in years.items()},
        "segmentation": extra,
        "runtime_seconds": round(time.time() - t0),
    }

    def rnd(o):
        if isinstance(o, float):
            return round(o, 4) if abs(o) < 10 else round(o, 2)
        if isinstance(o, dict):
            return {k: rnd(v) for k, v in o.items()}
        if isinstance(o, list):
            return [rnd(v) for v in o]
        return o

    with open("data.json", "w") as f:
        json.dump(rnd(out), f, separators=(",", ":"))
    print("wrote data.json in", out["runtime_seconds"], "s")


if __name__ == "__main__":
    sys.exit(main())
