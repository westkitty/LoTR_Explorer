# ARDA — The World That Was

An interactive Three.js historical observatory exploring the creation, transformation, loss, inheritance, and gradual fading of Tolkien's legendarium—delivered both as a modular TypeScript/Vite repository and a self-contained offline HTML artifact (`arda_the_world_that_was.html`).

## Quick Start

### Offline Standalone Artifact (Zero Dependencies)
Open `arda_the_world_that_was.html` directly in any modern WebGL-capable browser (Chrome, Firefox, Safari, Edge). No server, CDN, or internet connection is required.

### Development & Verification
```bash
npm install
npm run dev        # Start Vite dev server
npm run typecheck  # Strict TypeScript check
npm test           # Run Vitest canonical & state invariant tests
npm run build      # Build self-contained dist/index.html -> arda_the_world_that_was.html
```

## Core Architecture
- **Authoritative World State (`src/state/worldState.ts`)**: Single source of truth for epoch, spatial scale, interaction mode, Historical Palimpsest state, Discovery Journal, and accessibility preferences.
- **Canonical Data Layer (`src/data/`)**: 14 chronological epochs across 7 chapters, 27+ historical entities with epoch-specific presence and inhabitant policies, 5 inspectable 3D artifacts with lineage graphs, 12 Signature Experiences, and 2 Guided Journeys.
- **Three.js Observatory Engine (`src/engine/`)**: Procedural terrain, custom GLSL sky and water shaders, Two Trees temporal cycle, 10 distinct architectural families, instanced Living World state machine, and 5 scene modes (`MusicScene`, `CosmologyScene`, `WorldMapScene`, `SettlementScene`, `ArtifactViewer`).
- **Procedural WebAudio (`src/audio/AudioEngine.ts`)**: Original zero-dependency harmonic soundscapes and environmental noise with independent Master, Music, Ambient, and UI volume controls.
- **Accessibility & Migraine Mode**: Keyboard navigation, visible focus rings, large text toggle, `prefers-reduced-motion` detection, and dedicated Migraine Mode dampening camera motion, waves, particles, and glare.
