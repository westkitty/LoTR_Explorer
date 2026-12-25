# ASSET_REGISTER.md

All visual, geometric, shader, and audio assets in **ARDA — The World That Was** are **100% procedurally generated in-repo** or built on **MIT-licensed Three.js (`0.170.0`)**. Zero external textures, models, fonts, or copyrighted film/soundtrack files are used.

| Asset / Dependency | Provenance | License | Offline Status |
|---|---|---|---|
| `three@0.170.0` | npm (`three`) | MIT | Inlined into `arda_the_world_that_was.html` |
| Procedural Terrain & Relief | `src/engine/TerrainBuilder.ts`, `WorldMapScene.ts` | Original (Project) | In-repo |
| Procedural Sky & Water Shaders | `src/engine/Atmosphere.ts`, `WaterSystem.ts` | Original GLSL | In-repo |
| Two Trees & 10 Architectural Families | `src/engine/TwoTrees.ts`, `Architecture.ts` | Original Procedural | In-repo |
| Instanced Living World & Vessels | `src/engine/LivingWorld.ts` | Original Procedural | In-repo |
| 5 Interactive 3D Artifacts | `src/engine/ArtifactViewer.ts` | Original Procedural | In-repo |
| Procedural WebAudio Soundscapes | `src/audio/AudioEngine.ts` | Original WebAudio | In-repo |
| Observatory UI & Typography | `src/styles/observatory.css` (System font stack) | Original CSS | In-repo |
