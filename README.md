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
- `products.js`: products added to Live by hand, with barcodes
- `read.js`: label reading, barcode lookup, swaps and saving
- `sw.js`, `app.webmanifest`, `sun-*.png`: home screen app and offline use
- `ocr*.js`, `eng.traineddata.gz`: Tesseract label reader (Apache 2.0)
- `zxing.js`: ZXing barcode reader (Apache 2.0)
- `literata.woff2`, `hanken.woff2`, `schibsted.woff2`: Literata, Hanken Grotesk and Schibsted Grotesk fonts (SIL Open Font License)

Product data: Open Food Facts and Open Beauty Facts, under the Open Database License.

Scores are a personal guide, not medical advice.
