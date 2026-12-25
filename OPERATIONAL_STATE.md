# OPERATIONAL_STATE.md

Status classification uses strict empirical categories: **Verified**, **Implemented**, **Partially Implemented**, **Unverified**, **Broken**, **Blocked**, **Planned**.

| Subsystem / Feature | Status | Evidence / Notes |
|---|---|---|
| Project Scaffold & Single-File Build (`arda_the_world_that_was.html`) | **Verified** | `vite build` produces 648 KB self-contained HTML; verified offline via Playwright with all HTTP/HTTPS aborted. |
| Authoritative `WorldStateStore` & Persistence | **Verified** | 5/5 Vitest unit tests pass; runtime invariants verified in Playwright. |
| 14 Chronological Epochs (Ch 0 – Ch 6) | **Verified** | All 14 epochs navigable; rapid cycling stress test passed with 0 console/page errors. |
| Interactive Historical Atlas (`WorldMapScene`) | **Verified** | Beleriand submersion, Númenor disappearance, routes, and veiled Unwritten World verified in runtime & screenshots. |
| Historical Palimpsest (Dissolve & Compare) | **Verified** | Verified on Two Trees, Khazad-dûm/Moria, and World Map Beleriand overlay. |
| 12 Mandatory Signature Experiences | **Implemented** | All 12 experiences defined in `src/data/discoveries.ts` with direct launch & journal recording; 01, 02, 03, 04, 06, 07, 12 visually/runtime exercised in QA. |
| Guided Journeys (*Inheritance of Ruins*, *Roads of the World*) | **Verified** | Enter/exit flow verified in Playwright QA. |
| Living World State Machine (`LivingWorldController`) | **Verified** | 21 active inhabitants in Khazad-dûm, 0 in abandoned Moria; departure ship & birds verified in Grey Havens. |
| Artifact Viewer & Lineage Explorer | **Verified** | White Tree 6-step lineage & 3D artifacts verified in Playwright QA (`07_white_tree_lineage.png`). |
| Accessibility & Migraine Mode | **Verified** | Migraine Mode toggle, `reducedMotion` coupling, keyboard focus, and Esc modal close verified. |
| Procedural WebAudio (`AudioEngine`) | **Implemented (Unverified Audibly)** | Implemented with 4 independent gain nodes; headless Chromium has no audio output verification. |
| Mobile Hardware Performance | **Unverified** | Tested on desktop 1280×800 SwiftShader only; physical mobile device testing not performed. |
