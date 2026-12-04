# System Requirements

> **Traceability & Verification:** Implementation, test coverage, test execution, and verification status for every requirement are tracked in [requirements-traceability-matrix.md](./requirements-traceability-matrix.md).

## Functional Requirements — Phase 1

1. **Application Shell & Navigation** — **[Completed]**
   - Responsive desktop-first engineering shell with header, dark navigation sidebar, and main content area.
   - Routing across Dashboard, Design Library, Design Editor, Machine Simulator, Machine Configuration, Experiments, and Project Information.
2. **Configurable Virtual Machine Work Area** — **[Completed]**
   - Initial configurable example profile (`200 × 150 mm`, bottom-left origin, millimetres) managed by `MachineConfigurationService` and never hardcoded in simulator UI.
   - Machine Configuration screen supports editing and resetting dimensions, origin, units, and speeds.
3. **Test Designs & G-Code Generation** — **[Completed]**
   - Generates Circle (40 mm diameter, smooth 72-segment closed loop) and Square (40 mm side, closed loop) in machine coordinates.
   - Validates path bounds and compiles readable G-code using `G21`, `G90`, `G0`, `G1`, `M3`, `M5`, and `M2`.
4. **G-Code Parsing & Validation** — **[Completed]**
   - Dedicated `GCodeParser` converts G-code text into structured `GCodeCommand` objects.
   - Rejects missing coordinates, invalid numeric values, unsupported commands, malformed syntax, out-of-bounds coordinates, and missing initialization/termination with line-numbered errors.
5. **Virtual XY Plotter Simulation Engine & UI** — **[Completed]**
   - Executes parsed G-code commands exclusively (never animates source vector shapes directly).
   - Renders SVG bed with boundary, coordinate grid, X/Y axes, origin, live pen head (UP/DOWN state), and visually distinct drawing (`G1`) vs. travel (`G0`) paths with accurate bottom-left to SVG Y-axis inversion.
   - Provides Play, Pause, Step, Reset, speed selection (`0.25×`, `1×`, `5×`, `20×`, `100×`), telemetry panel (coordinates, pen state, command count, progress %, drawing/travel distances, estimated time), and scrollable highlighted G-code viewer.
6. **Design Library, Design Editor, Experiments & Project Information** — **[Completed - Baseline]**
   - Sample design library with category filtering, placeholder design editor workspace, sample experiment log, and project information page.

## Non-Functional & Safety Requirements

- **Maintainability:** Strict TypeScript compilation, standalone components, modular feature directories, and UI-independent core logic. — **[Completed]**
- **Deterministic Testability:** Unit test coverage for coordinate conversion, G-code generation/parsing, simulation engine (via deterministic time steps), components, and routing. — **[Completed]**
- **Zero External Infrastructure:** No backend, database, Docker, cloud services, or external APIs in Phase 1. — **[Completed]**
- **Safety Invariants:** Applicator defaults to retracted (`M5`, pen UP) on start, reset, and completion; invalid or out-of-bounds G-code is rejected before simulation begins while preserving the previous valid program. — **[Completed]**

---

## Future Core Product Requirements (Not Yet Implemented)

### REQ-DESIGN-SUITABILITY: Palm-Aware Design Suitability Assessment — **[Future / Planned]**

The system shall assess whether an imported Mehendi design can be appropriately placed within a specified palm boundary, considering both geometric fit and visual suitability. Fitting within the machine's physical work area alone is not sufficient; the design must fit within the actual palm boundary and appear visually balanced when applied.

#### A. Geometric Suitability
- Palm boundary and usable application area.
- Palm length and width.
- Design dimensions and aspect ratio.
- Design position and orientation.
- Design containment within the palm boundary.
- Configurable safety margin from the palm boundary.
- Design scaling without unintended distortion.
- Detection of design paths extending outside the usable area.

#### B. Aesthetic Suitability
- Design coverage relative to palm area.
- Visual balance and proportion.
- Design density.
- Minimum feature size.
- Spacing between adjacent lines and elements.
- Complexity relative to available space.
- Preservation of important design details.
- Appropriate placement of central motifs and decorative elements.

> **Calibration Principle:** Numeric thresholds for geometric margins, density, line spacing, and minimum feature sizes must not be invented upfront; they must be established empirically through experiments using actual designs, henna paste properties, and nozzle characteristics.

#### C. Intended Future User Workflow
1. User uploads a Mehendi design.
2. User provides a palm image or manually defined palm outline.
3. System identifies or receives the palm boundary.
4. System establishes the usable application region (applying the configurable safety margin).
5. System evaluates the design against the palm dimensions.
6. System produces a visual overlay showing the proposed placement.
7. System reports geometric and aesthetic suitability.
8. If adjustments are needed, the system suggests:
   - Scaling the design.
   - Repositioning.
   - Changing orientation.
   - Simplifying selected details.
   - Selecting a more suitable design.

The user must be able to review and explicitly approve the proposed placement before machine execution.

---

### REQ-THUMB-PALMAR: Thumb Palmar Surface Application (Multi-Pass) — **[Future / Deferred — Phase F]**

The system shall eventually support applying Mehendi to the **inner (palmar) surface of the thumb** (the surface facing the palm, **not** the outer/dorsal surface of the thumb) as a separate application pass.

#### A. Multi-Pass Application Workflow
- **Pass 1 — Normal Palm Application:**
  - Palm faces the applicator.
  - Four fingers are generally oriented upwards.
  - The system assesses and decorates the accessible palm and finger regions.
- **Pass 2 — Thumb Palmar Surface Application:**
  - The inner (palmar) surface of the thumb is exposed to the applicator.
  - The thumb is assessed as an independent application region.
  - A suitable design is positioned and applied separately.
  - Previously applied Mehendi must not be disturbed.

#### B. Open Engineering Questions (Status: OPEN — Not Decided)
No mechanical solution or physical specification is prescribed at this stage. The following questions remain explicitly **OPEN**:

1. **Hand/thumb positioning [OPEN]:** How can the inner thumb surface be exposed consistently without disturbing the completed palm design?
2. **Surface following [OPEN]:** How can the applicator maintain appropriate nozzle clearance or controlled contact over the thumb's curved surface?
3. **Coordinate recalibration [OPEN]:** How will the system establish a reliable coordinate reference after repositioning?
4. **Smudge prevention [OPEN]:** How will the system protect previously applied Mehendi during the second pass?
