# Domain Model

All domain models live in `src/app/core/models/` as pure, UI-independent TypeScript interfaces and type aliases.

## Core Entities

### `Design` & `DesignMetadata` (`design.model.ts`)
- **`Design`**: `id`, `name`, `category` (`Floral | Traditional | Geometric | Motifs`), `description`, `previewSvgPath`, `createdAt`, `tags`, `metadata`.
- **`DesignMetadata`**: `complexity`, `recommendedSize`, `minimumSize`, `minimumFeatureSizeMm`, `lineSpacingMm`, `pathDensity`, `suggestedApplicationRegion`, `orientation`, `colourLayers`.

### `MachineConfiguration` & `MachinePosition` (`machine.model.ts`)
- **`MachineConfiguration`**: `machineName`, `workAreaWidthMm` (default example: `200`), `workAreaHeightMm` (default example: `150`), `origin` (`bottom-left | top-left | center`), `units` (`mm | in`), `maxFeedRateMmPerMin`, `drawingSpeedMmPerMin`, `travelSpeedMmPerMin`, `isExampleSpecification`, `specificationNote`.
- **`MachinePosition`**: `x`, `y`, `z`, `isPenDown`.

### `VectorPath` (`vector-path.model.ts`)
- **`Point2D`**: `x`, `y`
- **`VectorPath`**: `id`, `layerId`, `pathType` (`polyline | bezier | arc | closed-loop`), `points`, `strokeWidthMm`, `closed`.

### `GCodeCommand`, `GCodeParseError` & `GCodeParseResult` (`gcode.model.ts`)
- **`GCodeOperation`**: `'G0' | 'G1' | 'G2' | 'G3' | 'G20' | 'G21' | 'G28' | 'G90' | 'G91' | 'M2' | 'M3' | 'M5' | 'COMMENT'`.
- **`GCodeCommand`**: `lineNumber`, `raw`, `operation`, optional `x`, `y`, `z`, `feedRate`, `comment`.
- **`GCodeParseError`**: `lineNumber`, `raw`, `message`.
- **`GCodeParseResult`**: `valid`, `commands`, `errors`, `rawProgram`.

### `SimulationState`, `PathSegment` & `SimulationSpeed` (`simulation.model.ts`)
- **`SimulationStatus`**: `'idle' | 'ready' | 'running' | 'paused' | 'completed' | 'error'`.
- **`SimulationSpeed`**: `0.25 | 1 | 5 | 20 | 100` (`SIMULATION_SPEED_OPTIONS`).
- **`PathSegment`**: `start: Point2D`, `end: Point2D`, `mode: 'draw' | 'travel'`, `commandLineNumber`.
- **`SimulationState`**:
  - `status`, `activeDesignId`, `activeProgramName`
  - `currentPosition`, `currentCommandIndex`, `currentLineNumber`, `totalCommands`, `progressPercent`
  - `playbackSpeedMultiplier`
  - `drawingSegments`, `travelSegments`, `activeSegment`
  - `totalDrawingDistanceMm`, `totalTravelDistanceMm`, `estimatedExecutionTimeSec`
  - `statusMessage`, `validationErrors`

### `Experiment` (`experiment.model.ts`)
- `id`, `title`, `status` (`Planned | In Progress | Completed | On Hold`), `date`, `category`, `observations`.

### `ImportedSvgDesign`, `SvgImportResult` & `SvgValidationError` (`svg-import.model.ts`)
Represents a validated uploaded SVG kept strictly separate from future machine-coordinate models:
- **`SvgLengthValue`**: `value`, `unit`, `raw`.
- **`SvgViewBox`**: `minX`, `minY`, `width`, `height`, `raw`.
- **`ImportedSvgDesign`**: `fileName`, `fileSizeBytes`, `previewSvgMarkup`, `explicitWidth`, `explicitHeight`, `sourceWidth`, `sourceHeight`, `sourceUnitLabel`, `dimensionSource` (`explicit | viewBox | mixed | unspecified`), `viewBox`, `aspectRatio`, `orientation` (`Landscape | Portrait | Square | Unknown`), `importedAt`, `validationStatus`.
- **`SvgValidationError`**: `code`, `message`.
- **`SvgImportResult`**: `valid`, `design`, `errors`.

## Planned Future Domain Concepts (Not Yet Implemented)

To support `REQ-DESIGN-SUITABILITY` (Phases A–E) and `REQ-THUMB-PALMAR` (Phase F), future milestones will introduce dedicated, UI-independent models (kept separate from `ImportedSvgDesign` and `MachineConfiguration`) for:
- **Palm & Thumb Application Regions:** Manual or image-derived outlines, width/length measurements, pass metadata (Pass 1 — Normal Palm Application vs. Pass 2 — Thumb Palmar Surface Application), and configurable boundary safety margins assessed independently per application pass.
- **Suitability Assessment Report:** Geometric fit findings (containment, out-of-bounds paths, distortion checks), empirically calibrated aesthetic metrics (coverage, balance, density, feature size, line spacing), and actionable placement suggestions per application region.
