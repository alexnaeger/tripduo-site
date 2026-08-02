# TripDuo

2-Player Travel Minigames — Web-Hub mit spielbarem **Minigolf**.

Dieses Repo enthält die TripDuo-Web-App (Hub + Minigolf). Inhaltlich entspricht es dem, was unter [tripduo-site](https://github.com/alexnaeger/tripduo-site) ausgeliefert werden soll.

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

Statische Ausgabe liegt in `dist/` (inkl. `privacy.html` und `cover.png`).

## Spiele

| Spiel | Status |
|-------|--------|
| Minigolf | Spielbar — Physik, Schlag, Kamera, Hindernisse, Scoring |
| Weitere Travel-Minigames | Coming soon |

### Minigolf-Steuerung

| Aktion | Eingabe |
|--------|---------|
| Schlagen | Ball antippen/klicken, ziehen, loslassen |
| 3D-Kamera drehen | Touch-Ziehen, Shift+Ziehen, Rechtsklick oder `Q`/`E` |
| Zoom | Pinch (Touch) oder Mausrad |
| Reset | `R` |

Das Spiel läuft fullscreen im festen 3D-Viewport — die Seite scrollt währenddessen nicht.
