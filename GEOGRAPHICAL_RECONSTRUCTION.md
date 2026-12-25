# GEOGRAPHICAL_RECONSTRUCTION.md

## Coordinate & Relief System
- **Map Frame**: Normalized 3D relief (`x ∈ [-100, 100]` West–East, `z ∈ [-70, 70]` North–South) in `src/engine/scenes/WorldMapScene.ts`.
- **Three Independent Relief Layers**:
  1. **Aman & Middle-earth (`mainTerrain`)**: Pelóri & Eldamar in the far west (`x < -58`), Sundering Sea (`-58 ≤ x < -4`), and Eriador/Rhovanion/Gondor/Mordor east of Ered Luin (`x ≥ -4`).
  2. **Beleriand (`beleriandMesh`)**: Distinct First Age landmass west of Ered Luin (`x ∈ [-48, -4]`), including Thangorodrim and the Encircling Mountains of Gondolin. Active in `beleriand_high` and `beleriand_ruin`; submerged in `beleriand_sunken` and later epochs (recoverable as a Palimpsest ghost overlay).
  3. **Númenor (`numenorMesh`)**: Star-shaped island in the Sundering Sea (`x = -46, z = 24`). Active in `numenor_zenith` and `numenor_shadow`; vanishes after `numenor_downfall` (`S.A. 3319`).

## Cosmological Modes
- `CosmologyScene.ts` renders **Flat Arda** prior to `numenor_downfall` and **Round Arda + The Straight Road** from `numenor_downfall` onward, explicitly tagged `variant_account` (`Akallabêth` vs. *HoME X*).

## The Unwritten World
- Distant Rhûn and Harad (`x = 78, z = 28`) are veiled with `unwrittenVeil` (`confidence: 'unknown'`) rather than inventing unattested geography.
