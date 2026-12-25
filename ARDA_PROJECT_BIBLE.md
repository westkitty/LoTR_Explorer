# ARDA — The World That Was: Project Bible

## 1. Architectural Decisions
- **Single Authoritative State**: `WorldStateStore` (`src/state/worldState.ts`) is the sole owner of `epochId`, `scale`, `palimpsest`, `settings`, and `journal`. The 3D `SceneManager`, `ObservatoryUI`, `AudioEngine`, and `Lost Archive` all subscribe to or query this store, guaranteeing that the Atlas, 3D settlements, and Archive never disagree on whether Beleriand or Númenor exists in a given epoch.
- **Self-Contained Offline Bundling**: Built with Vite 5 + `vite-plugin-singlefile` and pinned `three@0.170.0`. All TypeScript, CSS, shaders, and procedural audio/geometry are inlined into `arda_the_world_that_was.html` (648 KB, 0 external network requests).
- **Procedural Originality**: All 3D geometry, terrain heightfields, GLSL sky/water shaders, and WebAudio soundscapes are generated procedurally in-repo with zero copyrighted film assets or external audio/texture dependencies.

## 2. Historical Interpretation & Canonical Integrity Decisions
- **Source Qualification**: Every epoch, entity, and transition carries explicit `confidence` (`canonical`, `variant_account`, `artistic_reconstruction`, `uncertain`, `unknown`) and `sourceRefs` keys mapped in `src/data/sources.ts`.
- **Unresolved Cosmology**: *Akallabêth*'s flat-to-round Bending of the World and *HoME X* (*Myths Transformed*) round-world revisions are explicitly surfaced as `variant_account` rather than silently reconciled.
- **White Tree Lineage Precision**: `Galathilion` (Tirion) is explicitly typed as `symbolic_derivation` (crafted by Yavanna in the likeness of Telperion), distinct from `botanical_descent` (`Celeborn` -> `Nimloth` -> `Isildur's Fruit` -> `Mindolluin Sapling`).
- **The Unwritten World**: Rhûn and Harad are represented as a veiled `region_unknown` boundary rather than invented lore.

## 3. Protected Invariants
1. **Catastrophe Removal & Archive Preservation**: Sunken Beleriand realms and Downfallen Númenor are excluded from active Atlas markers in later epochs while remaining inspectable and reconstructible via the Lost Archive.
2. **Inhabitant Policy Enforcement**: Abandoned/submerged settlements (e.g., Third Age Moria, Downfallen Númenor, ruined Arnor) strictly spawn `0` ordinary inhabitants.
3. **Shared-Anchor Palimpsest**: Khazad-dûm/Moria, Minas Ithil/Minas Morgul, Living/Darkened Two Trees, and Númenor Zenith/Shadow/Downfall share identical spatial anchors.
4. **Persistence Safety**: `localStorage` failures never block exploration.

## 4. Known Limitations & Remaining Work
- Automated QA was executed on desktop headless Chromium (SwiftShader software WebGL); physical mobile hardware and Safari/Firefox hardware-GPU runs remain untested.
- Settlements use clean procedural architectural masses rather than high-poly photogrammetry or custom glTF character rigs.
- Audio uses procedural WebAudio synthesis rather than recorded orchestral stems.

## 5. Continuing Development
1. Add additional `hasSettlementScene` environments (e.g., Rivendell, Lothlórien, Edoras, Barad-dûr) in `src/engine/Architecture.ts` and `src/data/entities.ts`.
2. Expand `tests/` with DOM-level UI integration tests if adding new modals.
3. Run `npm run typecheck && npm test && npm run build` before any release.
