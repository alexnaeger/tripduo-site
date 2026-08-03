# TravelDuo / TripDuo — Engine-Branch

Dieser Branch enthält den vorbereiteten Stand für die gemeinsame 3D-Engine
(Three.js + cannon-es), den Hub und die Spiele Minigolf + Boule.

## Was drin ist

- `src/engine/` — GameRuntime, Physics, SyncActor, Orbit-Kamera, Drag-Aim, LevelKit
- `src/hub/` — Game-Registry (`data-game`, Hash-Routing)
- `src/games/minigolf/` — auf die Engine umgestellt
- `src/games/tischtennis/` — Rally gegen KI
- `src/games/boule/` — zweites Engine-Spiel
- Hub-Tiles mit scharfen Silhouetten (kein Blur-Blob mehr)
- Festes Fullscreen-Viewport ohne Page-Scroll

## Lokal

```bash
npm install
npm run dev
```

## Port in ein anderes TravelDuo-App-Repo

1. Branch `cursor/travelduo-engine-c9e6` aus diesem Repo holen oder Dateien unter `src/`, `index.html`, `package.json`, `vite.config.ts`, `tsconfig.json` übernehmen.
2. Native iOS/Android-Hülle (z. B. Capacitor) separat anbinden — diese Web-Runtime bleibt die Spiel-Logik.
3. Weitere Spiele: `TripDuoGame` implementieren → `hub/registry.ts` → Screen/Tile in `index.html`.

## Hinweis Fußball

In den aktuell zugänglichen Repos (`alexnaeger/tripduo-site`, `alexnaeger/Minigolf`)
gibt es kein Fußball-Spiel. Sobald das TravelDuo-App-Repo mit Schreibzugriff
verfügbar ist, kann die Engine dort an die bestehenden Spiele (inkl. Fußball) angebunden werden.
