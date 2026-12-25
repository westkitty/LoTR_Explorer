# REFERENCE_TO_IMPLEMENTATION_MATRIX.md

| Reference Finding | Source ID | Implemented System & File | Verification |
|---|---|---|---|
| Beleriand-to-Lindon alignment via Ered Luin, Tol Fuin, Himling | `ref_silmarillion_beleriand`, `ref_fonstad_atlas` | `SURVIVING_ANCHORS` & `rev_tol_fuin` in `src/data/geography.ts`; 3D anchor cones in `WorldMapScene.ts` | Verified in `tests/worldState.test.ts` & Playwright QA |
| Five-pointed star Númenor + Meneltarma + Firth of Rómenna + Forostar tower | `ref_ut_numenor` | `createStarNumenorGeometry()` in `WorldMapScene.ts` & `Architecture.ts` (`numenor`) | Verified in Playwright screenshot `11_numenor_star.png` |
| Spline-driven Mountain Ranges (Hithaeglir, Ered Nimrais, Ered Mithrin, Ered Luin, Mordor walls, Ered Wethrin, Echoriath) | `ref_silmarillion_beleriand`, `ref_lotr_architecture` | `MOUNTAIN_RANGES` + `distanceToPolyline2D()` in `src/data/geography.ts` & `WorldMapScene.ts` | Verified in Playwright screenshot `12_living_atlas_layers.png` |
| River Systems (Sirion, Gelion, Narog, Teiglin, Anduin, Baranduin, Gwathló, Celduin) & Historic Roads (Great East Road, Greenway, Men-i-Naugrim) | `ref_silmarillion_beleriand`, `ref_lotr_architecture` | `RIVER_SYSTEMS`, `HISTORIC_ROADS`, `atlasLayers` toggles in `WorldMapScene.ts` & `ObservatoryUI.ts` | Verified in `tests/worldState.test.ts` & Playwright QA |
| Minas Tirith 7 concentric tiers + keel-shaped rock bastion + Mindolluin | `ref_lotr_architecture` | `Architecture.ts` (`minas_tirith`) | Verified in Playwright screenshot `13_minas_tirith_seven_tiers.png` |
| Khazad-dûm 21st Hall octagonal pillars, arch ribs, Chamber of Mazarbul | `ref_lotr_architecture` | `Architecture.ts` (`khazad_dum`) | Verified in Playwright QA (`khazadInhabitants > 0`, `moriaInhabitants === 0`) |
