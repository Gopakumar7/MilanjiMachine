# Requirements Traceability and Verification Register

**Project:** Milanji Machine (`milanji-machine`)  
**Last Updated:** 2026-12-04  
**Baseline Version:** `0.1.0` (Phase 1 / Milestone 2.1)

This document is the authoritative register for tracking every functional, non-functional, security, and safety requirement across the Milanji Machine lifecycle — from requirement definition through implementation, automated testing, test execution, and acceptance verification.

---

## 1. Relationship with Existing Project Documents

| Document | Authoritative Responsibility |
|---|---|
| `requirements.md` | Defines **what** the system must do (functional, non-functional, safety, and future requirements). |
| `implementation-roadmap.md` | Defines **when** and in which phase/milestone requirements are planned. |
| `architecture.md` | Describes the intended technical structure, boundaries, and component/service responsibilities. |
| `domain-model.md` | Defines the business and technical TypeScript domain models. |
| `design-decisions.md` | Records architectural and engineering decisions (`DD-001`–`DD-010`) and their rationale. |
| `project-status.md` | Provides a concise summary of current project status and deferred scope. |
| `requirements-traceability-matrix.md` | Tracks **implementation, testing, execution, and verification** for every requirement. |

This register does not replace or duplicate the detailed specifications in `requirements.md`.

---

## 2. Independent Status Definitions

Implementation, test authoring, test execution, and verification are tracked independently and must never be collapsed into a single status.

### Implementation Status
- `NOT_STARTED` — No implementation work has begun.
- `IN_PROGRESS` — Implementation is actively underway.
- `IMPLEMENTED` — Code has been written. *Does not imply the requirement is complete.*
- `BLOCKED` — Implementation cannot proceed due to an unresolved dependency or open question.
- `DEFERRED` — Intentionally postponed to a future roadmap phase or milestone.

### Test Case Status
- `NOT_WRITTEN` — No relevant test cases exist yet.
- `PARTIALLY_WRITTEN` — Some acceptance criteria have test cases, but coverage is incomplete.
- `WRITTEN` — Relevant automated test cases exist. *Does not imply tests have passed.*
- `NOT_APPLICABLE` — Automated testing is genuinely not applicable (alternative verification method must be recorded).

### Test Execution Status
- `NOT_RUN` — Tests have not been executed against the current code.
- `PASSED` — All relevant tests were executed and passed.
- `FAILED` — One or more relevant tests failed.
- `PARTIALLY_PASSED` — Some tests passed while others failed or were skipped.
- `BLOCKED` — Test execution is blocked by environment or dependency issues.
- `NOT_APPLICABLE` — No automated tests apply.

### Verification Status
- `NOT_VERIFIED` — Acceptance criteria have not yet been checked.
- `PENDING` — Automated checks exist/passed, but remaining acceptance checks (e.g., manual verification) are pending.
- `VERIFIED` — All applicable acceptance criteria have been checked with recorded supporting evidence.
- `FAILED` — One or more acceptance criteria were not met.
- `BLOCKED` — Verification cannot be completed due to an external or unresolved dependency.
- `DEFERRED` — Verification is deferred along with the requirement.

---

## 3. Requirement Completion Rules

A requirement may be considered **COMPLETE** only when **all** of the following conditions are satisfied:

1. Implementation is completed (`IMPLEMENTED`).
2. Relevant automated test cases have been written (`WRITTEN`), or `NOT_APPLICABLE` is explicitly justified with an alternative verification method.
3. Automated tests have been executed successfully (`PASSED`).
4. All applicable acceptance criteria have been verified (`VERIFIED`).
5. Any required manual verification has been completed and recorded.
6. No unresolved critical defects remain for that requirement.
7. Exact implementation and test file references are recorded.

A requirement must **never** be considered COMPLETE merely because code compiles, a production build succeeds, a component appears to work visually, test cases exist without execution, or only a subset of tests pass.

---

## 4. Master Requirements Traceability Register

### 4.1 Phase 1 & Milestone 2.1 — Active / Implemented Baseline

| Requirement ID | Requirement Name | Requirement Description | Acceptance Criteria | Priority | Roadmap Phase | Requirement Type | Dependencies | Implementation Status | Test Case Status | Test Execution Status | Verification Status | Implementation References | Test References | Verification Evidence | Remarks |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| `REQ-FOUNDATION-001` | Application Shell & Navigation | Provide a responsive desktop-first engineering shell (header, dark sidebar, main outlet) and routing across all seven workspace modules. | App loads cleanly; `/` and unknown routes redirect to `/dashboard`; all 7 feature routes resolve without errors. | Critical | Phase 1 (Milestone 1.1) | Functional | None | `IMPLEMENTED` | `PARTIALLY_WRITTEN` | `PASSED` | `PENDING` | `src/app/app.ts`, `src/app/app.routes.ts`, `src/app/layout/main-layout/main-layout.component.ts`, `src/app/layout/header/header.component.ts`, `src/app/layout/sidebar/sidebar.component.ts` | `src/app/app.spec.ts` | `npx ng test --watch=false` (3/3 routing & bootstrap tests passed, 2026-12-03); `npx ng lint` PASS; `npx ng build --configuration production` PASS. | Audit gap: wildcard `**` redirect and `MainLayout`/`Header`/`Sidebar` (mobile toggle) lack dedicated unit tests; responsive layout requires manual browser verification. |
| `REQ-CONFIG-001` | Configurable Virtual Machine Work Area | Maintain an editable, non-hardcoded virtual machine profile (initial example: 200 × 150 mm, bottom-left origin, mm) clearly marked as unverified hardware specs. | Dimensions, origin, units, and speeds are editable and resettable via `MachineConfigurationService`; invalid numeric inputs are sanitized; simulator adapts dynamically to config changes. | Critical | Phase 1 (Milestones 1.1–1.2) | Functional | `REQ-FOUNDATION-001` | `IMPLEMENTED` | `PARTIALLY_WRITTEN` | `PASSED` | `PENDING` | `src/app/core/configuration/default-machine.config.ts`, `src/app/core/services/machine-configuration.service.ts`, `src/app/features/machine-configuration/machine-configuration.component.ts` | `src/app/core/services/machine-configuration.service.spec.ts`, `src/app/features/machine-configuration/machine-configuration.component.spec.ts`, `src/app/features/machine-simulator/machine-simulator.component.spec.ts` | `npx ng test --watch=false` (3 service + 1 config component + 1 dynamic viewBox test passed, 2026-12-03). | Audit gap: `MachineConfigurationComponent` form reset, invalid-form rejection, and `localStorage` reload persistence are not yet unit tested. |
| `REQ-COORD-001` | Machine-to-SVG Coordinate Conversion | Convert between bottom-left machine coordinates (+Y up) and top-left SVG coordinates (+Y down) and validate work-area bounds. | Origin `(0,0)`, max `(W,H)`, centre `(W/2,H/2)` convert accurately; round-trip conversion preserves values; out-of-bounds points detected. | Critical | Phase 1 (Milestone 1.2) | Functional | `REQ-CONFIG-001` | `IMPLEMENTED` | `WRITTEN` | `PASSED` | `VERIFIED` | `src/app/core/utils/coordinate-converter.ts` | `src/app/core/utils/coordinate-converter.spec.ts` | `npx ng test --watch=false` (5/5 coordinate conversion & bounds tests passed, 2026-12-03). | Pure UI-independent utility; all acceptance criteria directly verified by unit tests. |
| `REQ-GCODE-001` | Test Designs & G-Code Generation | Generate Circle (40 mm diameter) and Square (40 mm side) in machine coordinates and compile vector paths to readable G-code (`G21`, `G90`, `G0`, `G1`, `M3`, `M5`, `M2`). | Circle and Square paths stay within machine bounds; generated G-code uses consistent precision, safe start/end (`M5`, `M2`), and parses without errors. | Critical | Phase 1 (Milestone 1.2) | Functional | `REQ-CONFIG-001`, `REQ-COORD-001` | `IMPLEMENTED` | `WRITTEN` | `PASSED` | `VERIFIED` | `src/app/core/utils/test-design-generator.ts`, `src/app/core/services/gcode.service.ts` | `src/app/core/services/gcode.service.spec.ts` | `npx ng test --watch=false` (8/8 shape generation & boundary tests passed, parsed via `GCodeParser`, 2026-12-04); `npx ng lint` PASS; `npx ng build --configuration production` PASS. | Verified inside-bounds, exact boundary-touch, custom bed dimensions, out-of-bounds, zero, negative, and non-finite rejections. `M3`/`M5` are logical simulation conventions only (`DD-007`). |
| `REQ-GCODE-002` | G-Code Parsing & Validation | Parse G-code text into structured `GCodeCommand` objects and reject syntax, numeric, structural, unsupported-command, and out-of-bounds errors with line numbers. | Parses `G21`, `G90`, `G0`, `G1`, `M3`, `M5`, `M2`, comments; rejects invalid numbers, unsupported commands, out-of-bounds coordinates, and missing `G21`/`G90`/`M2`. | Critical | Phase 1 (Milestone 1.2) | Safety | `REQ-CONFIG-001` | `IMPLEMENTED` | `WRITTEN` | `PASSED` | `VERIFIED` | `src/app/core/utils/gcode-parser.ts`, `src/app/core/services/gcode.service.ts`, `src/app/core/models/gcode.model.ts` | `src/app/core/services/gcode.service.spec.ts` | `npx ng test --watch=false` (7/7 G-code generation & parsing tests passed, 2026-12-03). | Core parser acceptance criteria verified; minor edge cases (duplicate params, `G0` missing coords, `F0`, trailing tokens on `M3`) implemented and recommended for additional unit tests. |
| `REQ-SIM-001` | Virtual XY Plotter Simulation Engine & UI | Execute parsed `GCodeCommand[]` with continuous pen motion, distinct drawing/travel paths, Play/Pause/Step/Reset, speed control (`0.25×`–`100×`), telemetry, and highlighted G-code viewer. | Simulator consumes parsed G-code exclusively; tracks X/Y, pen UP/DOWN, distances, progress, and estimated time; invalid programs rejected while preserving prior valid program; controls enable/disable cleanly. | Critical | Phase 1 (Milestone 1.2) | Functional | `REQ-GCODE-001`, `REQ-GCODE-002`, `REQ-COORD-001` | `IMPLEMENTED` | `WRITTEN` | `PASSED` | `VERIFIED` | `src/app/core/services/simulation.service.ts`, `src/app/core/models/simulation.model.ts`, `src/app/features/machine-simulator/machine-simulator.component.ts` | `src/app/core/services/simulation.service.spec.ts`, `src/app/features/machine-simulator/machine-simulator.component.spec.ts`, `src/app/shared/pipes/coordinate.pipe.spec.ts` | `npx ng test --watch=false` (7 simulation engine + 4 simulator component + 2 pipe tests passed, 2026-12-04); `npx ng lint` PASS; `npx ng build --configuration production` PASS; user completed all 8 manual browser simulator verification checks (2026-12-04). | Automated and manual browser verification complete. Minor non-blocking CSS budget warning (`4.44 kB` vs `4.00 kB`). |
| `REQ-DASHBOARD-001` | Dashboard Live Simulation Status | Display live simulator status (`Ready`, `Running`, `Paused`, `Completed`, `Error`) and accurate description synchronized with `SimulationService` across route navigation. | Dashboard reflects `SimulationService.state()` without duplicating state; outdated deferred-engine text removed; transitions update live. | High | Phase 1 (Milestone 1.2) | Functional | `REQ-SIM-001` | `IMPLEMENTED` | `WRITTEN` | `PASSED` | `VERIFIED` | `src/app/features/dashboard/dashboard.component.ts`, `src/app/features/dashboard/dashboard.component.html` | `src/app/features/dashboard/dashboard.component.spec.ts` | `npx ng test --watch=false` (2/2 dashboard milestone & state-sync tests passed across all 5 status states, 2026-12-03). | Uses root singleton `SimulationService` directly via Angular `computed()`. |
| `REQ-MODULES-001` | Baseline Design Library, Experiments & Project Information | Provide sample Design Library with category filtering, sample Experiments log, and Project Information page (vision, scope, stack, roadmap, safety principles). | Sample designs filterable by `Floral`, `Traditional`, `Geometric`, `Motifs`; experiments retrievable by status; all routes render cleanly. | Medium | Phase 1 (Milestone 1.1) | Functional | `REQ-FOUNDATION-001` | `IMPLEMENTED` | `PARTIALLY_WRITTEN` | `PASSED` | `PENDING` | `src/app/core/services/design-library.service.ts`, `src/app/core/services/experiment.service.ts`, `src/app/features/design-library/design-library.component.ts`, `src/app/features/experiments/experiments.component.ts`, `src/app/features/project-information/project-information.component.ts` | `src/app/core/services/design-library.service.spec.ts`, `src/app/core/services/experiment.service.spec.ts`, `src/app/app.spec.ts` | `npx ng test --watch=false` (3 design-library + 2 experiment + routing tests passed, 2026-12-03). | Audit gap: services and route navigation are tested, but `DesignLibraryComponent`, `ExperimentsComponent`, and `ProjectInformationComponent` have no dedicated component rendering/interaction unit tests yet; manual UI check pending. |
| `REQ-SVG-IMPORT-001` | SVG Upload, Validation & Security Rejection | Allow `.svg` upload/drag-and-drop in Design Editor with strict validation (extension, configurable 5 MB limit, well-formed XML, `<svg>` root, rejection of scripts, `foreignObject`, `on*` handlers, external references, unsafe CSS, XML entities). | Valid static SVGs accepted; invalid or unsafe files rejected with clear UI errors without silent mutation. | Critical | Phase 1 (Milestone 2.1) | Security | `REQ-FOUNDATION-001` | `IMPLEMENTED` | `WRITTEN` | `PASSED` | `VERIFIED` | `src/app/core/models/svg-import.model.ts`, `src/app/core/services/svg-import.service.ts`, `src/app/features/design-editor/design-editor.component.ts` | `src/app/core/services/svg-import.service.spec.ts`, `src/app/features/design-editor/design-editor.component.spec.ts` | `npx ng test --watch=false` (14 service + 4 component tests passed, 2026-12-03); `npx ng lint` PASS. | Core validation & security checks verified; minor gaps noted for `<!ENTITY>`/`<?xml-stylesheet?>` and drag-and-drop DOM event unit tests. |
| `REQ-SVG-PREVIEW-001` | Safe SVG Preview, Metadata & Resource Cleanup | Safely preview validated SVGs preserving aspect ratio (portrait/landscape/viewBox-only) without `bypassSecurityTrustHtml`, display source metadata without falsely labelling units as mm, and support remove/replace with Blob URL cleanup. | Preview renders in sandboxed `<img>`; distinguishes explicit vs. viewBox-inferred dimensions; remove clears preview; replace swaps design and revokes prior Object URL. | High | Phase 1 (Milestone 2.1) | Security | `REQ-SVG-IMPORT-001` | `IMPLEMENTED` | `WRITTEN` | `PASSED` | `VERIFIED` | `src/app/features/design-editor/design-editor.component.ts`, `src/app/features/design-editor/design-editor.component.html`, `src/app/features/design-editor/design-editor.component.css` | `src/app/features/design-editor/design-editor.component.spec.ts`, `src/app/core/services/svg-import.service.spec.ts` | `npx ng test --watch=false` (5/5 Design Editor UI & Blob URL cleanup tests passed, 2026-12-04); `npx ng lint` PASS; `npx ng build --configuration production` PASS; all 7 manual browser verification checks passed (2026-12-04). | Verified `URL.revokeObjectURL` cleanup on replace, remove, and component destroy with no double revocation, plus all 7 manual browser checks. |
| `REQ-SAFETY-001` | Safe Applicator Retract & Pre-Execution Validation | Default applicator to retracted (`M5`, pen UP) on initialization, reset, and completion; reject invalid or out-of-bounds G-code before motion starts. | Initial/reset/completed pen state is UP; out-of-bounds or invalid G-code fails validation and prevents simulation start. | Critical | Phase 1 (Milestone 1.2) | Safety | `REQ-GCODE-002`, `REQ-SIM-001` | `IMPLEMENTED` | `WRITTEN` | `PASSED` | `VERIFIED` | `src/app/core/services/simulation.service.ts`, `src/app/core/utils/gcode-parser.ts` | `src/app/core/services/simulation.service.spec.ts`, `src/app/core/services/gcode.service.spec.ts` | `npx ng test --watch=false` (pen UP invariants and validation rejection tests passed, 2026-12-03). | Re-validation inside `play()` after shrinking bed dimensions is implemented and recommended for an additional unit test. Hardware E-stop belongs to Phase 3 (`REQ-HW-001`). |
| `REQ-NFR-001` | Maintainability & Strict TypeScript Architecture | Enforce strict TypeScript, standalone Angular components, Angular ESLint compliance, and separation of UI from business logic. | Strict TS compilation passes; `ng lint` passes with zero errors; production build succeeds. | High | Cross-Cutting (All Phases) | Non-functional | None | `IMPLEMENTED` | `NOT_APPLICABLE` | `NOT_APPLICABLE` | `VERIFIED` | `tsconfig.json`, `eslint.config.js`, `angular.json` | `N/A` (Verified via static analysis & compiler gates) | `npx ng lint` (`All files pass linting.`); `npx ng build --configuration production` (exit code 0, 2026-12-03). | Automated unit tests not applicable; verified continuously via ESLint and strict Angular compiler. |
| `REQ-NFR-002` | Deterministic Automated Testing | Maintain deterministic unit test coverage across core utilities, services, components, and routing without real-time animation delays. | Complete unit test suite executes deterministically and passes via `npx ng test --watch=false`. | High | Cross-Cutting (All Phases) | Non-functional | None | `IMPLEMENTED` | `WRITTEN` | `PASSED` | `VERIFIED` | `angular.json` (`@angular/build:unit-test`) | All 13 `*.spec.ts` files under `src/app/` | `npx ng test --watch=false` — 13 test files passed (13), 64 tests passed (64) (Node `v22.23.2`, 2026-12-04). | Motion tests use deterministic `advanceByDeltaTime(dtSec)`. |
| `REQ-NFR-003` | Zero External Infrastructure (Phase 1) | Operate entirely client-side with local application state and minimal browser storage; no backend, database, Docker, or external APIs. | No server/DB dependencies in `package.json`; app builds and tests offline in browser/jsdom. | Medium | Phase 1 | Non-functional | None | `IMPLEMENTED` | `NOT_APPLICABLE` | `NOT_APPLICABLE` | `VERIFIED` | `package.json`, `src/environments/environment.ts` | `N/A` (Verified via dependency & build inspection) | Inspected `package.json` and executed offline `ng test` / `ng build` (2026-12-03). | Applies to Phase 1 (`DD-004`). |

---

### 4.2 Planned & Deferred Roadmap Requirements (Not Yet Implemented)

| Requirement ID | Requirement Name | Requirement Description | Acceptance Criteria | Priority | Roadmap Phase | Requirement Type | Dependencies | Implementation Status | Test Case Status | Test Execution Status | Verification Status | Implementation References | Test References | Verification Evidence | Remarks |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| `REQ-SVG-PATH-001` | SVG Path Extraction & Normalization | Extract vector primitives (`path`, `circle`, `rect`, `line`, `polyline`, `polygon`) from imported SVGs and normalize them into millimetre-based `VectorPath[]` models. | Validated SVG primitives accurately extracted and normalized with unit/bounds fidelity. | High | Phase 1 (Milestone 2.2) | Functional | `REQ-SVG-IMPORT-001` | `NOT_STARTED` | `NOT_WRITTEN` | `NOT_RUN` | `NOT_VERIFIED` | `PENDING` | `PENDING` | None | Next planned milestone after Milestone 2.1. |
| `REQ-SVG-GCODE-001` | SVG-to-G-Code Conversion & Simulator Handoff | Convert normalized SVG `VectorPath[]` into validated G-code and load directly into `MachineSimulatorComponent`. | Imported SVG generates valid bounded G-code and executes cleanly in `SimulationService`. | High | Phase 1 (Milestone 2.3) | Functional | `REQ-SVG-PATH-001`, `REQ-GCODE-001`, `REQ-SIM-001` | `NOT_STARTED` | `NOT_WRITTEN` | `NOT_RUN` | `NOT_VERIFIED` | `PENDING` | `PENDING` | None | Planned following Milestone 2.2. |
| `REQ-DESIGN-SUITABILITY` | Palm-Aware Design Suitability Assessment (Umbrella) | Assess whether an imported Mehendi design is geometrically contained and aesthetically appropriate for a specified palm boundary, with visual placement overlay and user approval before execution. | Satisfied when Phases A–E acceptance criteria are met using empirically calibrated thresholds (no invented numeric thresholds). | Critical | Phase 2 (Phases A–E) | Safety / Functional | `REQ-SVG-PATH-001` | `DEFERRED` | `NOT_WRITTEN` | `NOT_RUN` | `DEFERRED` | `PENDING` | `PENDING` | None | Umbrella requirement recorded in `requirements.md` and `DD-009`. |
| `REQ-DESIGN-SUITABILITY-A` | Manual Palm Boundary Definition | Allow users to define or upload a palm outline manually with width, length, and boundary measurements plus configurable safety margin (no camera required). | User defines palm boundary and usable application region with configurable safety margin. | High | Phase 2 (Phase A) | Functional | `REQ-SVG-PATH-001` | `DEFERRED` | `NOT_WRITTEN` | `NOT_RUN` | `DEFERRED` | `PENDING` | `PENDING` | None | First stage of `REQ-DESIGN-SUITABILITY`. |
| `REQ-DESIGN-SUITABILITY-B` | Geometric Design Fitting & Placement | Evaluate design containment within usable palm boundary, detect out-of-boundary paths, support distortion-free scaling, and render a visual placement overlay for user review. | Out-of-boundary paths flagged; distortion prevented; placement overlay reviewed before execution. | High | Phase 2 (Phase B) | Functional / Safety | `REQ-DESIGN-SUITABILITY-A` | `DEFERRED` | `NOT_WRITTEN` | `NOT_RUN` | `DEFERRED` | `PENDING` | `PENDING` | None | Second stage of `REQ-DESIGN-SUITABILITY`. |
| `REQ-DESIGN-SUITABILITY-C` | Aesthetic Suitability Assessment | Evaluate design coverage, visual balance, density, minimum feature size, line spacing, and detail preservation using experimentally calibrated thresholds. | Thresholds backed by paste/nozzle experiments; aesthetic suitability reported clearly to user. | High | Phase 2 (Phase C) | Functional / Safety | `REQ-DESIGN-SUITABILITY-B` | `DEFERRED` | `NOT_WRITTEN` | `NOT_RUN` | `DEFERRED` | `PENDING` | `PENDING` | None | Thresholds must be established empirically (not hardcoded). |
| `REQ-DESIGN-SUITABILITY-D` | Image-Assisted Hand/Palm Detection | Accept a user-provided hand/palm image to assist in identifying the palm boundary and usable application region. | Palm boundary extracted or assisted from user image and confirmed by user. | Medium | Phase 2 (Phase D) | Functional | `REQ-DESIGN-SUITABILITY-A` | `DEFERRED` | `NOT_WRITTEN` | `NOT_RUN` | `DEFERRED` | `PENDING` | `PENDING` | None | Distinct from Phase F thumb support. |
| `REQ-DESIGN-SUITABILITY-E` | Design Recommendations & Optimisation | Suggest adjustments when suitability issues are detected (scaling, repositioning, orientation changes, simplifying details, or selecting a more suitable design). | Actionable suggestions presented; user reviews and approves final placement before execution. | Medium | Phase 2 (Phase E) | Functional | `REQ-DESIGN-SUITABILITY-B`, `REQ-DESIGN-SUITABILITY-C` | `DEFERRED` | `NOT_WRITTEN` | `NOT_RUN` | `DEFERRED` | `PENDING` | `PENDING` | None | Final stage of core palm suitability workflow. |
| `REQ-THUMB-PALMAR` | Multi-Pass Thumb Palmar Surface Application | Support Pass 1 (Normal Palm Application) and Pass 2 (Thumb Palmar Surface Application) for the inner/palmar surface of the thumb as an independent region without disturbing previously applied Mehendi. | Pass 1 and Pass 2 assessed independently; previously applied Mehendi protected; all four OPEN engineering questions resolved before implementation. | High | Phase 2 (Phase F) | Functional / Safety | `REQ-DESIGN-SUITABILITY` | `DEFERRED` | `NOT_WRITTEN` | `NOT_RUN` | `DEFERRED` | `PENDING` | `PENDING` | None | Four engineering questions remain **OPEN** (`requirements.md`, `DD-010`): hand/thumb positioning, surface following, coordinate recalibration, smudge prevention. |
| `REQ-HW-001` | Hardware Controller Interface & Fault Handling | Provide an abstracted `MachineTransport` layer for physical motion controllers (e.g., GRBL/Marlin) consuming validated G-code, with homing, soft limits, live telemetry, and emergency-stop/fault recovery. | Hardware transport isolated behind service interface; emergency stop halts and retracts applicator safely. | Critical | Phase 3 | Safety / Functional | `REQ-GCODE-002`, `REQ-SAFETY-001` | `DEFERRED` | `NOT_WRITTEN` | `NOT_RUN` | `DEFERRED` | `PENDING` | `PENDING` | None | Deferred per `DD-003`; no hardware specifications assumed yet. |
| `REQ-CAL-001` | Closed-Loop Paste Calibration & Surface Compensation | Support applicator pressure/paste-flow calibration profiles, surface height compensation, and repeatability validation workflows. | Calibration profiles validated against physical nozzle/paste experiments. | High | Phase 4 | Functional / Safety | `REQ-HW-001` | `DEFERRED` | `NOT_WRITTEN` | `NOT_RUN` | `DEFERRED` | `PENDING` | `PENDING` | None | Deferred to Phase 4 hardware calibration. |

---

## 5. Ongoing Maintenance Rules

From this point onward, the following governance rules apply to every milestone and change:

1. **Mandatory Synchronization:** Whenever a requirement is added, modified, or split in `requirements.md` or `implementation-roadmap.md`, a corresponding row must be added or updated in this register with a unique Requirement ID.
2. **Evidence-Backed Status Transitions:** `Test Execution Status` may only be set to `PASSED` after executing the test command and recording the exact command, pass count, and date in `Verification Evidence`.
3. **No Premature Completion:** `Verification Status` must remain `PENDING` or `NOT_VERIFIED` until all applicable acceptance criteria (including any required manual verification) are checked and recorded.
4. **Honest Traceability:** File paths in `Implementation References` and `Test References` must correspond to actual files in the repository; never invent file paths or test outcomes.
5. **Preserve Historical Decisions:** Deferred and blocked items must remain visible in the register with explicit remarks linking to open engineering questions or design decisions (`design-decisions.md`).

---

## 6. Evidence-Based Audit Log

### Audit — 2026-12-03 (Pre-Milestone 2.2 Baseline Audit)
- **Verification Commands Executed (Node `v22.23.2`):**
  - `npx ng test --watch=false`: **PASS** — 13/13 test files, 52/52 tests passed in 4.73s.
  - `npx ng lint`: **PASS** — `All files pass linting.`
  - `npx ng build --configuration production`: **PASS** — exit code 0 (1 non-blocking CSS budget warning on `machine-simulator.component.css`: `4.44 kB` vs `4.00 kB`).
- **Status Adjustments Made Based on Line-by-Line Spec Inspection:**
  - Tightened `REQ-FOUNDATION-001`, `REQ-CONFIG-001`, and `REQ-GCODE-001` from `WRITTEN`/`VERIFIED` to `PARTIALLY_WRITTEN`/`PENDING` due to specific untested edge cases (wildcard route & layout toggle; form reset & `localStorage` reload; out-of-bounds shape generation error).
  - Tightened `REQ-SIM-001` and `REQ-SVG-PREVIEW-001` `Test Case Status` from `WRITTEN` to `PARTIALLY_WRITTEN` (keeping `PENDING`) due to missing automated assertions for resume-after-pause, speed-button UI clicks, active G-code line highlight, and `URL.revokeObjectURL` spy, plus pending manual browser visual verification.
  - Confirmed `REQ-MODULES-001` accurately remains `PARTIALLY_WRITTEN`/`PENDING` (services and routing tested; dedicated component unit tests for `DesignLibraryComponent`, `ExperimentsComponent`, and `ProjectInformationComponent` not yet written).
  - Confirmed `REQ-COORD-001`, `REQ-GCODE-002`, `REQ-DASHBOARD-001`, `REQ-SVG-IMPORT-001`, `REQ-SAFETY-001`, `REQ-NFR-001`, `REQ-NFR-002`, and `REQ-NFR-003` are fully backed by verified evidence (`VERIFIED`).

### Verification Update — 2026-12-04 (Core G-Code Generation & Simulator Reliability Milestone)
- **Verification Commands Executed (Node `v22.23.2`):**
  - `npx ng test --watch=false`: **PASS** — 13/13 test files, 63/63 tests passed.
  - `npx ng lint`: **PASS** — `All files pass linting.`
  - `npx ng build --configuration production`: **PASS** — exit code 0.
- **Updates:**
  - `REQ-GCODE-001`: Hardened non-finite/boundary validation in `test-design-generator.ts` and `GCodeService`; added 6 parsed-output unit tests; upgraded to `WRITTEN` / `PASSED` / `VERIFIED`.
  - `REQ-SIM-001`: Hardened `setSpeed()` and `advanceByDeltaTime()` guards in `SimulationService`; added 5 service/component tests covering resume-after-pause, all 5 speeds, invalid speed safety, active G-code line highlighting lifecycle, and `cancelAnimationFrame` cleanup; user manually verified all 8 simulator browser checks (2026-12-04); upgraded to `WRITTEN` / `PASSED` / `VERIFIED`.
  - `REQ-SVG-PREVIEW-001`: Added mocked `URL.createObjectURL`/`URL.revokeObjectURL` lifecycle tests in `design-editor.component.spec.ts` verifying single revocation on replace, remove, and component destroy (no double revocation); combined with all 7 manual browser checks passed on 2026-12-04, upgraded to `WRITTEN` / `PASSED` / `VERIFIED` (`64/64` tests passing).
