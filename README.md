# GLP-1 Writers

Who prescribes GLP-1 drugs in Medicare Part D, where, and how concentrated prescribing is.

Live site: https://emmazhao422.github.io/glp1-writers/

## What it answers

1. **Market**: claims and drug cost per year for each GLP-1 molecule and brand, 2019 to 2024.
2. **Who writes**: share of prescribers and of claims by specialty, and how the nurse practitioner and physician assistant share has moved.
3. **Concentration**: how much of the class the top 1%, 5% and 10% of prescribers write.
4. **Where**: state-level share of tirzepatide and semaglutide, growth, and prescriber counts.
5. **Targeting exercise**: prescribers grouped by class volume and by how much of it is tirzepatide, plus who started writing it in the latest year.

Only aggregates are stored and shown. No prescriber names or NPIs are in this repository.

## Data

Two public CMS files, read through the data.cms.gov API:

- Medicare Part D Prescribers by Geography and Drug (complete national and state totals)
- Medicare Part D Prescribers by Provider and Drug (one row per prescriber and drug, only when the prescriber had 11 or more claims for that drug in the year)

Molecules included: semaglutide, tirzepatide, dulaglutide, liraglutide, exenatide, lixisenatide, albiglutide. Fixed-ratio combinations with insulin are left out.

## How it runs

- `scripts/collect.py` (Python standard library only) pulls the rows, aggregates them, and writes `data.json`.
- `.github/workflows/collect.yml` runs it on the 3rd of each month and on demand, then commits `data.json`.
- `index.html`, `style.css`, `app.js` are a static page with no build step. Every sentence with a number on the page is computed from `data.json`.

Run it yourself: `python scripts/collect.py` (takes several minutes; about 300 API calls).

## Limits

- Medicare Part D only. No commercial, Medicaid or cash prescriptions.
- Mostly diabetes use: by law Part D does not cover drugs used for weight loss. Wegovy and Zepbound appear only for their other approved uses.
- The prescriber-level file hides any prescriber and drug pair under 11 claims, so prescriber counts and concentration describe listed prescribers only. The site shows what share of all claims the file covers for each year.
- Drug cost is before rebates.

## Who did what

- Emma Zhao: asked for a new commercial-analytics project after two calls with industry mentors, and owns the repository. She has not yet reviewed this first release.
- Claude (AI): proposed the topic, found the CMS files, wrote the collector, the workflow and the page, and wrote this README. The numbers in the first release have not been checked by a person against the CMS website.

Related: [Outbound](https://emmazhao422.github.io/outbound/), a tracker of China-origin obesity drugs licensed abroad.
