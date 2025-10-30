# Repository Guidelines

## Project Structure & Module Organization
The Vite + React entrypoint lives in `src/main.tsx`, with application layout and state orchestration in `src/App.tsx`. Shared UI widgets reside in `src/components/` (for example `ScreenView.tsx`, `TerminalView.tsx`); keep new components focused on a single concern. Emulator integration is encapsulated by `src/emulator/v86.ts`, which wraps the v86 WebAssembly VM—extend boot or networking hooks here. Persistence utilities belong in `src/storage/indexeddb.ts` and should stay browser-safe. Place bundled images in `src/assets/` and larger firmware or ISO files in `public/`, which Vite serves verbatim.

## Build, Test, and Development Commands
Use `npm run dev` for a hot-reloading dev server at `http://localhost:5173`. `npm run build` performs a TypeScript project build (`tsc -b`) and generates the production bundle. Validate locally built assets with `npm run preview`. Run `npm run lint` to apply the ESLint configuration before submitting changes; fix flagged issues or justify them with inline disables.

## Coding Style & Naming Conventions
Stick to TypeScript modules with 2-space indentation, semicolons, and single quotes for strings, mirroring existing files. Name React components with PascalCase (`LoadDialog.tsx`), hooks and utilities with camelCase (`useKeyboardTrap`). Keep JSX templates declarative and prefer React hooks over class components. Align imports so relative modules stay within their feature directory; use path aliases only if `tsconfig` is updated. Run ESLint in fix mode (`npm run lint -- --fix`) prior to commits.

## Testing Guidelines
Automated tests are not yet configured; introduce `vitest` plus `@testing-library/react` when adding coverage. Place tests under `src/__tests__/` or alongside components as `<Component>.test.tsx`. Exercise emulator-heavy flows through integration tests that mock IndexedDB. Document manual test steps in the PR when automated coverage is unavailable.

## Commit & Pull Request Guidelines
Follow Conventional Commits (e.g., `feat: add snapshot export button`, `fix: stabilize cpu metrics polling`) to keep release notes coherent. Rebase before opening a PR, and include a concise summary, linked issues, and emulator screenshots or logs when UI or VM behavior changes. Detail any migration steps (new assets, storage schema tweaks) in the PR description to aid reviewers.
