# VALIDATION_REPORT.md

## 1. Automated Unit & Invariant Tests (`npm test` — Vitest v2.1.8)
**Result**: **5/5 passed** (`tests/worldState.test.ts`).
- Verified all 14 chronological epochs and 12 mandatory signature experiences exist.
- Verified Beleriand realms (e.g., Gondolin) and Númenor are removed from active Atlas state after their catastrophes, preserved in Lost Archive, and restored when returning to earlier epochs.
- Verified `inhabitantPolicy` enforces `0` ordinary inhabitants in abandoned Moria and sunken Númenor.
- Verified White Tree lineage distinguishes `symbolic_derivation` (Galathilion) from `botanical_descent` (Celeborn onward).
- Verified Migraine Mode couples `reducedMotion` and journal export/reset works safely.

## 2. TypeScript & Build Verification
- `npm run typecheck` (`tsc --noEmit`): **0 errors**.
- `npm run build`: **Succeeded**, producing self-contained `arda_the_world_that_was.html` (663,754 bytes).

## 3. Offline End-to-End Playwright QA (`scripts/qa_verify.mjs`)
Executed against `file:///Users/andrew/lotr/arda_the_world_that_was.html` with all external HTTP/HTTPS requests aborted (`offlineVerified: true`):
- **Console Errors**: `0`
- **Page Errors**: `0`
- **Verified Flows & Screenshots (`validation/screenshots/`)**:
  - `01_music_ainur.png`: Chapter 0 startup & Music of the Ainur.
  - `02_world_atlas_trees.png`: World Atlas in Years of the Trees.
  - `03_lost_archive.png`: Observatory of Things That No Longer Exist after Beleriand's drowning.
  - `04_gondolin_sightline.png`: Gondolin with Terrain Concealment Sightline Probe active.
  - `05_two_trees_living.png` & `06_two_trees_darkened.png`: Identical viewpoint before and after the Darkening of Valinor.
  - `07_white_tree_lineage.png`: White Tree 6-step lineage explorer.
  - `08_khazad_dum.png` & `09_moria_palimpsest.png`: Khazad-dûm (21 active inhabitants) vs. abandoned Moria (0 inhabitants) with Palimpsest Compare active.
  - `10_grey_havens_departure.png`: Grey Havens Last Departure ship & surviving world.
  - Verified rapid epoch-cycling stability (11 epochs, 21 geometries retained) and Guided Journey enter/exit.

## 4. Defects Found & Fixed During QA
1. **Per-frame DOM Pin Detachment**: `ObservatoryUI.ts` originally cleared and recreated `.map-pin` buttons every animation frame, breaking click stability and focus. Fixed by reusing pin elements in-place via `data-pin-key`.
2. **Viewpoint Reset on Epoch Switch**: `WorldStateStore.setEpoch()` originally cleared `activeSettlementEntityId`, preventing identical-viewpoint comparison when advancing from Living to Darkened Two Trees. Fixed by preserving `activeSettlementEntityId` across epoch switches unless explicitly exited.
3. **Atlas Framing & Panel Width**: Widened default Atlas camera distance (`0, 108, 128`) and narrowed `.side-panel` to `300px` for clearer map visibility.
