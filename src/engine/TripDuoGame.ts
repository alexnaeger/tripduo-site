/** Contract every TripDuo minigame must implement for hub mounting. */
export interface TripDuoGame {
  start(): void;
  dispose(): void;
}

export type TripDuoGameFactory = (canvas: HTMLCanvasElement) => TripDuoGame;

/** Lazily imports a game's module and returns its factory. Keeps the initial
 * hub bundle free of Three.js/cannon-es and every game's code until the
 * player actually opens a game. */
export type TripDuoGameLoader = () => Promise<TripDuoGameFactory>;
