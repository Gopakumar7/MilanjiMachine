# Project Status

**Last Updated:** 2026-12-04  
**Current Milestone:** Phase 1 – Virtual Plotter Simulator (Day 1 MVP & Milestone 2.1 Complete)  
**Version:** `0.1.0`  
**Traceability Register:** [requirements-traceability-matrix.md](./requirements-traceability-matrix.md)

## Completed — Project Initialization & Day 1 MVP

- Angular 22.3.0 workspace inside `Milanji Machine/` with strict TypeScript, routing, Prettier, and `angular-eslint`.
- Configurable example virtual machine profile (`200 × 150 mm`, bottom-left origin, millimetres) managed by `MachineConfigurationService`.
- Pure coordinate conversion utility (`machineToSvg` / `svgToMachine`) with Y-axis inversion and bounds checking.
- Circle (40 mm diameter, 72 segments) and Square (40 mm side) test design generators in machine coordinates.
- G-code generation (`GCodeService`) and dedicated line-numbered validator/parser (`GCodeParser`) supporting `G21`, `G90`, `G0`, `G1`, `M3`, `M5`, `M2`, and comments.
- G-code-driven simulation engine (`SimulationService`) using `requestAnimationFrame` + deterministic `advanceByDeltaTime(dtSec)` with Play, Pause, Step, Reset, speed selection (`0.25×`–`100×`), travel/drawing path separation, distance tracking, and safe error handling that preserves previous valid programs.
- Interactive Virtual XY Plotter Simulator UI (`MachineSimulatorComponent`) with proportional SVG bed, grid, axes, origin, live pen UP/DOWN visualization, telemetry panel, and scrollable highlighted G-code viewer (`REQ-SIM-001` — automated and all 8 manual browser verification checks completed 2026-12-04; `VERIFIED`).
- Deterministic unit test suite covering coordinate conversion, G-code generation/parsing, simulation engine, simulator UI, SVG import/preview cleanup, services, and routing (64/64 tests passing).

- **Milestone 2.1 (SVG Import):**
  - `SvgImportService` and `svg-import.model.ts` implemented with `.svg` extension check, configurable 5 MB size limit, well-formed XML and `<svg>` root verification, and security rejection of `<script>`, `<foreignObject>`, `on*` event attributes, external URIs, unsafe CSS (`@import`, external `url()`), and XML entity declarations.
  - `DesignEditorComponent` upgraded with file upload, drag-and-drop, replace/remove controls, sandboxed `<img>` Blob URL preview (zero `bypassSecurityTrustHtml`) preserving aspect ratio, and source metadata display (filename, explicit vs. viewBox-inferred width/height, viewBox, aspect ratio) (`REQ-SVG-PREVIEW-001` — automated Blob URL cleanup tests and all 7 manual browser verification checks completed 2026-12-04; `VERIFIED`).
  - **Supported SVG features:** Standard static SVG geometry (`svg`, `g`, `path`, `circle`, `rect`, `ellipse`, `line`, `polyline`, `polygon`, `defs`, internal `#id` gradients/clipPaths) with explicit dimensions or `viewBox`.
  - **Validation & security limitations:** Rejects animated SVG tags (`animate`, `set`), `<foreignObject>`, scripts, event attributes, and all external resource references; percentage-only dimensions without a `viewBox` are treated as unspecified source dimensions.

## Deferred Functionality (Not Yet Implemented)

- Palm-aware geometric and aesthetic design suitability assessment (`REQ-DESIGN-SUITABILITY`, deferred Phases A–E).
- Multi-pass inner (palmar) thumb surface application (`REQ-THUMB-PALMAR`, deferred Phase F; hand/thumb positioning, surface following, coordinate recalibration, and smudge prevention remain OPEN).
- SVG path extraction, curve flattening, and vector normalization into `VectorPath[]`.
- SVG-to-G-code conversion and scaling imported SVGs to machine coordinates.
- Physical hardware connectivity, USB serial transport, and GRBL/Marlin firmware integration.
- Camera/hand tracking, paste dispensing, nozzle mechanics, and multi-colour layers.
- Raster image tracing (PNG/JPEG) and backend/database services.
