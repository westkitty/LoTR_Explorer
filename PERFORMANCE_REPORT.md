# PERFORMANCE_REPORT.md

## Measurement Environment
- **Device**: macOS (arm64)
- **Browser**: Headless Google Chrome via Playwright
- **WebGL Backend**: ANGLE SwiftShader (software rasterizer — significantly slower than hardware GPU)
- **Viewport**: `1280 × 800`, `deviceScaleFactor: 1`, Quality Tier: `medium`
- **Artifact Tested**: `file:///Users/andrew/lotr/arda_the_world_that_was.html` (663,754 bytes / 648 KB, offline mode)

## Measured Runtime Metrics (from `scripts/qa_verify.mjs`)
- **Post-Epoch-Cycling Stress Test (11 rapid epoch switches)**:
  - FPS: **20 FPS** (SwiftShader software rendering)
  - Frame Time: **50 ms**
  - Draw Calls: **20**
  - Triangles: **12,896**
  - Retained Geometries: **21** (bounded; no leak across 11 switches)
  - Retained Textures: **1**
- **Settlement Scene (`Grey Havens` — Fourth Age)**:
  - FPS: **25 FPS** (SwiftShader software rendering)
  - Frame Time: **40 ms**
  - Draw Calls: **20**
  - Triangles: **4,468**
  - Retained Geometries: **32**
  - Retained Textures: **1**

## Optimization Techniques Implemented
- `InstancedMesh` for all settlement inhabitants (2 draw calls total for bodies + heads).
- Bounded particle pools (24 / 60 / 110 particles by quality tier).
- Adaptive pixel ratio (`1.0` low / `1.5` medium / `2.0` high) and selective shadow disabling on `low`.
- In-place DOM pin reuse in `ObservatoryUI.ts` (eliminating per-frame DOM node creation/detachment).
- Explicit `dispose()` cleanup on scene switches.

## Untested Targets
- Physical mobile devices (iOS/Android) and hardware-accelerated desktop GPUs were not benchmarked in this automated run; desktop hardware GPU FPS is expected to be substantially higher than SwiftShader, and mobile performance remains unverified until tested on device.
