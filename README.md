# Milanji Machine

**Automated Mehendi Art Studio** — Software foundation for preparing, validating, simulating, and eventually controlling an automated Mehendi/Milanji application machine.

## Current Milestone

**Phase 1 – Virtual Plotter Simulator** (Project Initialization)

This initial milestone establishes the Angular application shell, strict TypeScript domain models, service boundaries, configurable machine envelope, and workspace layouts without introducing backend services or physical hardware dependencies.

## Technology Stack

- **Framework:** Angular 22.x (Standalone Components, Signals, Angular Router)
- **Language:** TypeScript (strict mode)
- **Visualization:** SVG (virtual XY machine bed driven by `MachineConfiguration`)
- **Testing:** `@angular/build:unit-test` (Vitest + jsdom)
- **Linting & Formatting:** `angular-eslint`, Prettier, `.editorconfig`

## Getting Started

> **Node.js requirement:** Angular 22 requires Node.js `^22.22.3`, `^24.15.0`, or `>=26.0.0`.

```bash
npm install
npm start
```

Open `http://localhost:4200/` in your browser.

### Scripts

- `npm start` — Start the local Angular development server
- `npm run build` — Run a production build
- `npm test` — Execute unit tests
- `npm run lint` — Run Angular ESLint checks

## Documentation Index

- [architecture.md](./architecture.md) — Application architecture, folder structure, component and service responsibilities, routing, and hardware boundary
- [domain-model.md](./domain-model.md) — Core TypeScript domain interfaces and future metadata design
- [requirements.md](./requirements.md) — Functional, non-functional, and safety requirements
- [design-decisions.md](./design-decisions.md) — Architectural Decision Records (`DD-001` – `DD-005`)
- [implementation-roadmap.md](./implementation-roadmap.md) — Phased incremental development roadmap
- [project-status.md](./project-status.md) — Current implementation scope and deferred capabilities
