# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

- **Dev server:** `npm run start` (runs `nx serve --hmr` on port 4200)
- **Build:** `npm run build` (builds layout library first, then main app)
- **Build layout library only:** `npm run build:layout`
- **Lint:** `npm run lint` (runs ESLint on all projects)
- **Deploy:** `npm run deploy` (GitHub Pages with base-href `/web-style/`)
- **Package manager:** Use **yarn** (npm is explicitly discouraged in `engines` field)

## Architecture

This is an **Angular 18.2** Nx monorepo with two projects:

### Main App (`src/`)
A demo/showcase application demonstrating Angular patterns. The app uses a shell architecture:

- **`src/app/tank/`** — Shell module with `TankRoutingModule` providing top-level routes (welcome, `/demos/*`, 404)
- **`src/modules/`** — Feature modules, each a self-contained demo (animate, rxjs, change-detection, route guards, etc.), all lazy-loaded via `loadComponent`/`loadChildren` from `HomeRoutingModule`
- **`src/services/`** — Shared services (e.g., `UserService`)
- **`src/models/`** — TypeScript interfaces (`Base` with `id`, `User` extends `Base`)

### Layout Library (`projects/layout/`)
A reusable Angular component library published as `@kidwen/layout`. Contains: NavbarComponent, MenuNavComponent, FooterComponent, CarouselComponent, TableComponent, PopoverComponent. Built with `ng-packagr` and mapped via tsconfig paths.

## Key Conventions

- **Standalone components** with explicit `imports` arrays (no NgModules for components)
- **`ChangeDetectionStrategy.OnPush`** on all components
- **`inject()` function** for dependency injection (not constructor injection)
- **Angular control flow syntax** (`@if`, `@for`, `@switch`) instead of `*ngIf`/`*ngFor`
- **SCSS** for component styles
- **4-space indentation**, single quotes, auto end-of-line (Prettier with `.prettierrc`)
- ESLint extends `@kidwen/eslint-config-angular`
- Angular HTML templates use the `angular` Prettier parser

## Build & Config Notes

- The layout library (`@kidwen/layout`) must be built before the main app — `npm run build` handles this automatically
- TypeScript path alias: `@kidwen/layout` → `projects/layout/src/public-api.ts`
- Nx default base branch: `dev`
- Production budget: 2MB initial warning, 5MB error
- Theme system uses `data-theme` attribute on `<html>` with CSS filter for dark mode, persisted to localStorage
