# TripDuo

TripDuo is a purely client-side static web app (Vite + TypeScript) — a "2-Player Travel Minigames" hub with one playable 3D Minigolf game (Three.js for rendering, cannon-es for physics). There is no backend, database, API, or authentication.

## Cursor Cloud specific instructions

- Single service: the Vite dev server. Start it with `npm run dev` (serves on `http://localhost:5174`, configured in `vite.config.ts`). This one process runs the entire product end-to-end; there are no backends or external services to start.
- Dev-server port `5174` is fixed in `vite.config.ts` (`host: true`). If it is already in use, Vite will pick another port — check the startup output for the actual URL.
- No test runner or linter is configured (no `test`/`lint` scripts, no Jest/Vitest/Playwright/ESLint). "Testing" means running the dev server and manually exercising the game in the browser.
- Build/typecheck: `npm run build` runs `tsc` (strict type-check) then `vite build`. Use this as the closest thing to a lint/CI gate. `npm run preview` serves the built `dist/` output.
- Manual smoke test: open the hub, click "Minigolf spielen", then dismiss the "Los geht's" start overlay; the Three.js 3D course should render. Take a shot by pressing on the ball, dragging, and releasing. Minigolf controls are documented in `README.md`.
- No environment variables are required; nothing in `src/` reads `process.env` or `import.meta.env`. Google Fonts load from a CDN and are cosmetic only (app works offline without them).
