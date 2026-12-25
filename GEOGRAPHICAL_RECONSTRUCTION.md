# GEOGRAPHICAL_RECONSTRUCTION.md

## Coordinate & Relief System
- **Map Frame**: Project-local normalized 3D relief (`x ∈ [-100, 100]` West–East, `z ∈ [-70, 70]` North–South) in `src/data/geography.ts` and `src/engine/scenes/WorldMapScene.ts`. Does not imply real-world geographic projection.
- **Spline-Driven Terrain Shaping**: `MOUNTAIN_RANGES` and `RIVER_SYSTEMS` in `src/data/geography.ts` drive both `mainTerrain` and `beleriandMesh` heightfields via `distanceToPolyline2D()`, ensuring Atlas river ribbons, mountain ridgelines, and settlement markers derive from one shared geographical source of truth.
- **Three Independent Relief Layers**:
  1. **Aman & Middle-earth (`mainTerrain`)**: Pelóri (`x < -58`), Sundering Sea, Ered Luin, Hithaeglir (Misty Mountains), Ered Mithrin (Grey Mountains), Ered Nimrais (White Mountains), Mordor's rectangular Ered Lithui/Ephel Dúath walls, and Bay of Belfalas.
  2. **Beleriand (`beleriandMesh`)**: Distinct First Age landmass west of Ered Luin shaped by Ered Wethrin, Echoriath, Ered Gorgoroth, Thangorodrim, and carved by Sirion, Narog, Teiglin, and Gelion. Submerged in `beleriand_sunken` and later epochs (recoverable via Palimpsest).
  3. **Númenor (`numenorGroup`)**: Five-pointed star `ExtrudeGeometry` (Forostar, Andustar, Hyarnustar, Hyarrostar, Orrostar) with central Meneltarma (`x = -46, z = 24`), active in `numenor_zenith` and `numenor_shadow`, absent after `numenor_downfall`.

## Living Atlas Layers & Surviving Anchors
- **Surviving Anchors**: `Tol Fuin` (Dorthonion) and `Himling` (Himring) remain at identical coordinates across First Age Beleriand and post-Wrath epochs.
- **Historic Roads & Sea Lanes**: Great East Road, active vs. overgrown Greenway (`numenor_downfall` vs. Third Age), Men-i-Naugrim, and Númenórean Sea Lanes.
- **The Unwritten World**: Distant Rhûn and Harad (`x = 78, z = 28`) remain veiled (`confidence: 'unknown'`).
