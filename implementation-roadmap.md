# Implementation Roadmap

## Phase 1 – Virtual Plotter Simulator (Current Phase)

- **Milestone 1.1 (Complete):** Project initialization, Angular 22 architecture, core domain models, service boundaries, layout shell, feature placeholders, baseline tests, and engineering documentation.
- **Milestone 1.2 (Complete — Day 1 MVP):**
  - Configurable `200 × 150 mm` example virtual work area with dedicated `machineToSvg`/`svgToMachine` coordinate conversion.
  - Circle (40 mm) and Square (40 mm) test design generators in machine coordinates.
  - Vector-to-G-code generation (`G21`, `G90`, `G0`, `G1`, `M3`, `M5`, `M2`) with bounds validation.
  - Dedicated `GCodeParser` with line-numbered syntax, numeric, structural, and machine-limit validation.
  - Continuous G-code execution engine (`SimulationService`) with Play, Pause, Step, Reset, speed control (`0.25×`–`100×`), travel/draw path separation, and telemetry.
  - Interactive SVG Virtual XY Plotter Simulator UI and deterministic unit test suite.
- **Milestone 2.1 (Complete — SVG Import):**
  - SVG upload and drag-and-drop in `DesignEditorComponent` with remove/replace workflow.
  - Dedicated `SvgImportService` with configurable 5 MB limit, XML/root validation, and strict security rejection of scripts, `foreignObject`, event handlers, external references, unsafe CSS, and XML entities.
  - Browser-sandboxed `<img>` preview (Blob URL, zero `bypassSecurityTrustHtml`) preserving original aspect ratio for portrait, landscape, and viewBox-only SVGs.
  - Source metadata display distinguishing explicit attributes from viewBox-inferred source coordinates.
- **Milestone 2.2 (Next — Path Extraction & Normalization):** Extract SVG vector primitives (`path`, `circle`, `rect`, `line`, `polyline`, `polygon`) and normalize into millimeter-based `VectorPath` models.
- **Milestone 2.3:** SVG-to-G-code conversion and direct handoff to `MachineSimulatorComponent`.

## Phase 2 – Design Preparation & Quality Guardrails

- Interactive scaling, rotation, and positioning in `DesignEditorComponent`.
- Automated checks against `DesignMetadata` (minimum feature size, line spacing, path density, and work-area fit).
- Export/import of reusable design packages and dry-run verification reports.

### Palm-Aware Design Suitability (`REQ-DESIGN-SUITABILITY` & `REQ-THUMB-PALMAR` — Deferred Phased Approach)

- **Phase A — Manual Palm Boundary Definition:**
  - Allow users to define or upload a palm outline manually (no camera required).
  - Support palm width, length, and boundary measurements with a configurable safety margin.
- **Phase B — Geometric Design Fitting and Placement:**
  - Evaluate design containment within the usable palm region, detect out-of-boundary paths, support distortion-free scaling, and render a visual placement overlay for user review.
- **Phase C — Aesthetic Suitability Assessment:**
  - Incorporate empirically calibrated thresholds (from actual designs, paste, and nozzle experiments) for coverage, visual balance, density, line spacing, and minimum feature size.
- **Phase D — Image-Assisted Hand/Palm Detection:**
  - Accept a user-provided hand/palm image to assist in identifying the palm boundary and usable application region.
- **Phase E — Design Recommendations and Optimisation:**
  - Provide actionable suggestions when adjustments are needed (scaling, repositioning, orientation changes, simplifying selected details, or selecting a more suitable design).
- **Phase F — Multi-Pass Thumb Palmar Surface Support (`REQ-THUMB-PALMAR` — Deferred):**
  - Extend multi-pass workflows to support **Pass 1 (Normal Palm Application)** and **Pass 2 (Thumb Palmar Surface Application)** for the inner (palmar) surface of the thumb as an independent application region without disturbing previously applied Mehendi.
  - Contingent on resolving the four **OPEN** engineering questions recorded in `requirements.md` (hand/thumb positioning, surface following, coordinate recalibration, and smudge prevention).

## Phase 3 – Hardware Controller Interface

- Abstract `MachineTransport` interface isolating physical communication from UI and simulation logic.
- Live telemetry streaming, homing sequence, soft-limit enforcement, and emergency-stop handling.
- Hardware profile calibration replacing Phase 1 example specifications.

## Phase 4 – Closed-Loop Application & Calibration

- Applicator pressure / paste flow calibration profiles.
- Surface height compensation and repeatability validation workflows.
