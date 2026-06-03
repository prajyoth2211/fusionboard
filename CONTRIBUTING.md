# Contributing to FusionBoard

Thank you for your interest in contributing! This guide covers setup, workflow, and conventions.

## Prerequisites

- Node.js >= 18
- pnpm >= 9

## Setup

```bash
git clone https://github.com/prajyoth2211/fusionboard.git
cd fusionboard
pnpm install
pnpm build
pnpm test
```

## Development Workflow

1. Create a branch from `main`
2. Make your changes in the relevant `packages/` directory
3. Build: `pnpm build`
4. Test: `pnpm test`
5. Check bundle size: `pnpm size`
6. Open a pull request

### Running Demos

```bash
pnpm dev:react    # React demo at http://localhost:5173
pnpm dev:angular  # Angular demo at http://localhost:4200
```

### Adding a Changeset

Every PR that changes published package code needs a changeset:

```bash
pnpm changeset
```

Choose the affected packages, bump type (patch/minor/major), and write a summary.

## Package Structure

```
packages/
  core/       # Framework-agnostic — no React, Angular, or charting deps
  react/      # React hooks and components — depends only on core + react
  angular/    # Angular service and directives — depends only on core + @angular/*
  ag-grid/    # AG Grid adapter — depends on core, peer-depends on ag-grid-community
  highcharts/ # Highcharts adapter — depends on core, peer-depends on highcharts
  chartjs/    # Chart.js adapter — depends on core, peer-depends on chart.js
  export/     # Export utilities — standalone, no framework deps
```

## Conventions

- **TypeScript strict mode** — all packages use `strict: true`
- **ESM + CJS dual build** — tsup produces both formats
- **Tree-shakeable** — all packages have `sideEffects: false`
- **Peer dependencies** — framework and charting libraries are peer deps, never bundled
- **Tests** — Vitest with jsdom. Run `pnpm test` from root. Aim for coverage of all public API methods
- **Formatting** — Prettier with config in `.prettierrc`. Run `pnpm format`
- **Linting** — ESLint with TypeScript rules. Run `pnpm lint`

## Guidelines

- Keep `core` framework-agnostic. No React/Angular imports.
- Adapters should work without importing other adapters.
- Add JSDoc to all exported functions, classes, and interfaces.
- SSR safety: guard all browser API access (`localStorage`, `document`, `window`) with `typeof window !== 'undefined'` checks.
- Prefer small, focused PRs over large multi-concern changes.

## Reporting Issues

File issues at [github.com/prajyoth2211/fusionboard/issues](https://github.com/prajyoth2211/fusionboard/issues) with:
- Steps to reproduce
- Expected vs actual behavior
- Package name and version
