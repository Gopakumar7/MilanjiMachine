# Application Architecture

## Architectural Overview

Milanji Machine is structured as a modular, frontend-only Angular 22 application organized by functional responsibility. Domain models, pure utilities, and service boundaries are decoupled from UI components so that virtual simulation and future physical hardware controllers can evolve independently.

**Core Execution Invariant:** The virtual plotter simulator strictly executes parsed `GCodeCommand[]` instructions produced by `GCodeService` and `GCodeParser`. It never directly animates source vector shapes or SVG geometry.

## Directory Structure

```text
src/
  app/
    core/
      configuration/      # Default configurable machine examples (200 x 150 mm)
      constants/          # Navigation metadata, category definitions, storage keys
      models/             # Pure TypeScript domain interfaces (UI-independent)
      services/           # Injectable domain services (Signals + simulation engine)
      utils/              # Pure UI-independent utilities (coordinate converter, test design generators, G-code parser)
    shared/
      components/         # Reusable UI primitives (PageHeader, StatusBadge)
      directives/         # Reserved for future shared directives
      pipes/              # Formatting pipes (CoordinatePipe)
    features/
      dashboard/
      design-library/
      design-editor/
      machine-simulator/
      machine-configuration/
      experiments/
      project-information/
    layout/
      header/
      sidebar/
      main-layout/
    app.routes.ts
    app.config.ts
  assets/
    designs/              # Sample SVG motifs
    icons/                # Brand iconography
  environments/           # Environment configuration (prod & dev)
```

## Simulation Pipeline Architecture

```text
Test Design Generator (VectorPath[])
        │
        ▼
GCodeService.generateProgramFromVectorPaths()
        │  (validates bounds, emits G21/G90/M5/G0/M3/G1/M5/M2)
        ▼
GCodeParser.parse()  [via GCodeService.parseAndValidate()]
        │  (syntax, numeric, structural, and work-area bounds validation)
        ▼
SimulationService (Parsed GCodeCommand[] Execution Engine)
        │  (requestAnimationFrame + deterministic advanceByDeltaTime)
        ▼
MachineSimulatorComponent (SVG Renderer via machineToSvg())
```

## Component Responsibilities

### Layout Shell
- **`MainLayoutComponent`**: Responsive application shell combining `HeaderComponent`, `SidebarComponent`, and the primary `<router-outlet>`.
- **`HeaderComponent`**: Displays application title (`Milanji Machine`), subtitle (`Automated Mehendi Art Studio`), active milestone chip, and application version.
- **`SidebarComponent`**: Primary navigation across all seven feature pages plus a clear simulation-only status indicator.

### Feature Modules
- **`DashboardComponent`**: Welcome overview, active milestone (`Phase 1 – Virtual Plotter Simulator`), summary metrics, and quick navigation cards.
- **`DesignLibraryComponent`**: Category-filtered showcase of sample Mehendi designs and placeholder dimensional metadata.
- **`DesignEditorComponent`**: SVG import workspace supporting file upload, drag-and-drop, strict validation feedback, browser-sandboxed `<img>` preview preserving aspect ratio, remove/replace actions, and source metadata display (explicit vs. viewBox-inferred dimensions).
- **`MachineSimulatorComponent`**: Virtual XY plotter interface rendering a proportional SVG machine bed (axes, grid, origin, distinct drawing/travel traces, live pen head), toolbar (`Draw Circle`, `Draw Square`, `Play`, `Pause`, `Step`, `Reset`, speed `0.25×`–`100×`), telemetry status panel, and scrollable highlighted G-code viewer.
- **`MachineConfigurationComponent`**: Editable form for machine dimensions, origin, units, and feed rates, clearly marked as configurable example values rather than verified hardware specifications.
- **`ExperimentsComponent`**: Displays sample engineering experiments with status, date, and observations.
- **`ProjectInformationComponent`**: Documents vision, scope, technology stack, roadmap, and safety-first principles.

## Service & Utility Responsibilities

- **`GCodeParser`** (`core/utils/gcode-parser.ts`): UI-independent parser supporting `G21`, `G90`, `G0`, `G1`, `M3`, `M5`, `M2`, and comments. Reports line-numbered errors for invalid numbers, missing/duplicate parameters, unsupported commands, out-of-bounds coordinates, and missing program initialization/termination.
- **`GCodeService`**: Compiles vector paths (including Circle and Square test designs) into readable, safe-start/safe-end G-code and delegates parsing/validation to `GCodeParser`.
- **`SimulationService`**: Executes parsed `GCodeCommand[]` with continuous `requestAnimationFrame` motion, deterministic `advanceByDeltaTime(dtSec)` stepping, speed multipliers, travel/draw path history, distance accumulation, and pre-execution validation that preserves the previous valid program on error.
- **`coordinate-converter.ts`**: Pure bidirectional conversion (`machineToSvg`, `svgToMachine`) handling bottom-left machine origin vs. top-left SVG Y-axis inversion, plus bounds checking.
- **`test-design-generator.ts`**: Pure generators for 40 mm Circle (72-segment closed loop) and 40 mm Square in machine coordinates with bounds validation.
- **`MachineConfigurationService`**: Manages default and user-edited machine parameters independently of simulator UI.
- **`SvgImportService`**: Validates uploaded `.svg` files (extension, configurable 5 MB size limit, well-formed XML, `<svg>` root, security checks rejecting `<script>`, `<foreignObject>`, event handlers, external references, unsafe CSS, and XML entities) and extracts source dimensions, viewBox, and aspect ratio without assuming millimetres.
- **`DesignLibraryService` & `ExperimentService`**: Sample datasets for library and experiment logs.

## Future Hardware Integration Approach

Physical motion controllers (e.g., GRBL/Marlin-compatible CNC/plotter boards) will remain strictly behind dedicated service interfaces. Both `SimulationService` and future hardware transport layers will consume the same validated `GCodeCommand[]` output from `GCodeService`.

## Future Palm-Aware Suitability Boundary (`REQ-DESIGN-SUITABILITY`)

In future milestones, a dedicated palm-suitability evaluation service will sit between design preparation (`DesignEditorComponent` / extracted `VectorPath[]`) and G-code compilation (`GCodeService`). It will evaluate geometric containment and experimentally calibrated aesthetic suitability against a user-defined or image-derived palm boundary and require explicit user review before generating execution G-code.
