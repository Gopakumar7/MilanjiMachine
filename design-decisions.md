# Design Decisions

This document records foundational architectural and engineering decisions for **Milanji Machine**.

---

## DD-001: Angular + TypeScript Selected for the Application

- **Status:** Accepted
- **Decision:** Angular 22.x with strict TypeScript, standalone components, and Angular Signals is selected as the frontend application framework.
- **Rationale:** Angular provides built-in dependency injection, strict template type-checking, structured routing, and scalable modularity suited to a long-lived engineering control platform.

---

## DD-002: G-Code as the Common Interchange Format

- **Status:** Accepted
- **Decision:** G-code will eventually be the common interchange format between simulation and physical machine execution.
- **Rationale:** Decoupling vector design preparation from motion execution via standard G-code enables deterministic virtual dry runs, easy inspection, and compatibility with established motion controllers.

---

## DD-003: Incremental Development of Simulator and Hardware Integration

- **Status:** Accepted
- **Decision:** Simulator and hardware integration will be developed incrementally, beginning with a virtual XY plotter simulator before introducing physical controller communication.
- **Rationale:** Validating geometry normalization, work-envelope boundaries, and motion sequencing in software eliminates hardware risk and accelerates iteration.

---

## DD-004: No Backend or Database in the Initial Phase

- **Status:** Accepted
- **Decision:** No backend server, external database, Docker setup, or cloud service will be introduced during the initial phase.
- **Rationale:** Keeping Phase 1 strictly client-side with local state and minimal browser storage reduces operational complexity and focuses engineering effort on core domain modeling and simulation architecture.

---

## DD-005: Safety and Design Quality Over Execution Completion

- **Status:** Accepted
- **Decision:** Safety and design quality take precedence over execution completion.
- **Rationale:** Because the target system will eventually apply henna paste near or onto human skin, any violation of envelope bounds, feature-size limits, or safe-retract invariants must halt execution cleanly rather than attempt to force completion.

---

## DD-006: Simulator Executes Parsed G-Code Exclusively

- **Status:** Accepted (Day 1 MVP)
- **Decision:** `SimulationService` strictly consumes parsed `GCodeCommand[]` produced by `GCodeParser` rather than animating original `VectorPath` geometry.
- **Rationale:** Executing parsed G-code guarantees that what is visualized in the simulator accurately reflects the exact instruction stream that will eventually be sent to a physical motion controller.

---

## DD-007: Logical Pen-State Conventions (`M3` / `M5`) Are Simulation-Only

- **Status:** Accepted (Day 1 MVP)
- **Decision:** `M3` (pen down) and `M5` (pen up) are used as logical pen-state conventions for Phase 1 simulation.
- **Rationale:** Keeps generated G-code readable and compatible with standard plotter dialects without prematurely coupling the software to a specific physical GRBL servo/Z-axis hardware configuration.

---

## DD-008: Deterministic Delta-Time Simulation Engine with `requestAnimationFrame`

- **Status:** Accepted (Day 1 MVP)
- **Decision:** `SimulationService` separates frame scheduling (`requestAnimationFrame`) from motion math (`advanceByDeltaTime(dtSec)`).
- **Rationale:** Provides smooth 60 fps visual interpolation in the browser while enabling 100% deterministic, fast unit tests without timer flakiness or real-time delays.

---

## DD-009: Palm-Aware Geometric and Aesthetic Suitability Precedes Execution

- **Status:** Accepted (Future Requirement — `REQ-DESIGN-SUITABILITY`)
- **Decision:** Fitting within the machine's drawing envelope alone is insufficient; designs must eventually be evaluated for both geometric containment and aesthetic suitability against a specific palm boundary, with user review before machine execution. Suitability thresholds will be calibrated experimentally rather than hardcoded.
- **Rationale:** Directly extends `DD-005` (Safety and Design Quality Over Execution Completion) to real-world Mehendi application where palm anatomy, paste spread, and nozzle characteristics determine visual quality and safety.

---

## DD-010: Thumb Palmar Surface Treated as an Independent Application Pass

- **Status:** Accepted (Deferred Future Requirement — `REQ-THUMB-PALMAR`, Phase F)
- **Decision:** Decoration of the inner (palmar) surface of the thumb will be modelled and executed as a separate pass (Pass 2 — Thumb Palmar Surface Application) independent of Pass 1 (Normal Palm Application), with its own region assessment and design placement. Hand/thumb positioning, surface following, coordinate recalibration, and smudge prevention remain **OPEN** engineering questions with no mechanical solution prescribed yet.
- **Rationale:** The thumb's palmar surface differs in geometry and orientation from the main palm, and separating the pass protects previously applied Mehendi while keeping physical positioning and surface-following approaches open for dedicated investigation.
