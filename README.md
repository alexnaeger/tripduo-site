# TripDuo (TravelDuo)

Vorbereiteter Engine-Stand: siehe [TRAVELDUO.md](./TRAVELDUO.md).


2-Player Travel Minigames — Web-Hub mit gemeinsamer **3D-Engine** (Three.js + cannon-es).

## Entwickeln

```bash
npm install
npm run dev
```

Öffne die angezeigte URL (Standard: `http://localhost:5174`).

## Bauen

```bash
npm run build
```

Statische Ausgabe liegt in `dist/`.

## Architektur

```
src/engine/     Shared runtime (Renderer, Physik, Kamera, Aim, LevelKit)
src/hub/        Game-Registry + Navigation
src/games/     Minispiele (Minigolf, Boule, …)
```

Neue Spiele: `TripDuoGame` implementieren, in `hub/registry.ts` eintragen, Screen + Tile in `index.html`.

## Spiele

| Spiel | Status |
|-------|--------|
| Minigolf | Spielbar — Physik, Schlag, Kamera, Hindernisse, Scoring |
| Tischtennis | Spielbar — Schläger steuern, Rally gegen KI |
| Boule | Spielbar — gleiche Engine, Zielwurf zum Jack |
| Weitere Travel-Minigames | Coming soon |

### Steuerung (beide)

| Aktion | Eingabe |
|--------|---------|
| Schlagen / Werfen | Kugel antippen, ziehen, loslassen |
| 3D-Kamera drehen | Touch-Ziehen / Mausziehen, Q/E |
| Zoom | Pinch oder Mausrad |
| Reset | `R` |

Das Spiel läuft fullscreen im festen 3D-Viewport — die Seite scrollt währenddessen nicht.
