# Live.T1

Test 1 of Live: scan and rate food, body care and cosmetics. Free to run, no accounts or keys inside.

## Put it online (computer, one time)

1. Make a free account at github.com.
2. Press **+**, then **New repository**. Name it `live-t1`, choose **Public**, press **Create repository**.
3. Press **uploading an existing file**. Drag in every file from this folder (the files, not the folder). Wait for all of them, then press **Commit changes**.
4. Go to **Settings**, then **Pages**. Under Branch pick **main** and **/ (root)**, then press **Save**.
5. Wait a few minutes and refresh that page. Your link shows at the top: `https://YOURNAME.github.io/live-t1/`

## Put it on your phone

1. Open the link in Safari (iPhone) or Chrome (Android).
2. iPhone: Share, then **Add to Home Screen**. Android: menu, then **Add to Home screen** or **Install app**.
3. Open it from the icon before you save anything. The icon and the browser can keep separate shelves.

## Update it later

Upload the changed files to the same repository with the same names. Your shelf stays on your phone. Save a backup first (Rules, then Backup).

## Files

- `index.html`: the screens
- `rules.js`: the ingredient rulebook and scoring
- `products.js`: products added to Live by hand, plus body care and cosmetics picks and the stores that sell them
- `read.js`: label reading, barcode lookup, swaps and saving
- `stores.json`: which stores are in each state
- `usda-stores.bin`: each store's own products that passed the clean rule, from USDA FoodData Central
- `sw.js`, `app.webmanifest`, `pear-*.png`: home screen app and offline use
- `ocr*.js`, `eng.traineddata.gz`: Tesseract label reader (Apache 2.0)
- `zxing.js`: ZXing barcode reader (Apache 2.0)
- `literata.woff2`, `hanken.woff2`, `schibsted.woff2`: Literata, Hanken Grotesk and Schibsted Grotesk fonts (SIL Open Font License)

Product data: Open Food Facts and Open Beauty Facts, under the Open Database License.

Scores are a personal guide, not medical advice.

Store picks: stores.json has the stores by state, plus the Target and Cub picks matched to those stores' own listings on Dec 30, 2026, with links. usda-stores.bin has the labels. Other stores use labels from 2022 on and say they aren't checked yet.

Co-ops: stores.json also has 269 co-ops in 44 states (from garlicandroses.coop/co-op-listing, updated December 2026) and the organic chains. Co-op swaps start with Field Day, which most co-ops carry.
