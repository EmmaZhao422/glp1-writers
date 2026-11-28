# Try it yourself (about 40 minutes, no install)

The goal: after this you can say "I pulled Medicare Part D prescriber data myself and changed the analysis", and it is true.

## 1. Read one number at the source (5 min)

Open this link in a browser. It asks CMS for the 2024 national row for Ozempic:

https://data.cms.gov/data-api/v1/dataset/c8ea3f8e-3a09-4fea-86f2-8902fb4b0920/data?filter[Brnd_Name]=Ozempic&filter[Prscrbr_Geo_Lvl]=National

Find `Tot_Clms`. Compare it with the Ozempic row in the Brands table on the site. Write down both numbers.

## 2. Run the small script (10 min)

1. Go to the repository's **Actions** tab, choose **Try it**, click **Run workflow**, leave the brand as `Rybelsus`, and run.
2. Wait about two minutes, open the run, and read the **Summary**.
3. Answer in your own words: what share of Rybelsus claims do the top 10% of its prescribers write? Is that more or less concentrated than the whole GLP-1 class on the site?

## 3. Change one line (15 min)

1. Open `scripts/try_it.py` on GitHub and click the pencil icon.
2. Change `TOP_SHARE = 0.10` to `0.01`, commit, and run the workflow again.
3. Then run it once more with brand `Mounjaro`.
4. Write three sentences comparing Rybelsus and Mounjaro: who writes them (specialty mix) and how concentrated each is.

## 4. Say it out loud (10 min)

Explain to a friend, in two minutes: what a claim is, why prescribers under 11 claims are missing, and why this is Medicare only.

When you finish, add a line under "Who did what" in the README saying what you ran and what you changed.
