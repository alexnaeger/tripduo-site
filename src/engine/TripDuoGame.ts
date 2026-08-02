/** Contract every TripDuo minigame must implement for hub mounting. */
export interface TripDuoGame {
  start(): void;
  dispose(): void;
}

export type TripDuoGameFactory = (canvas: HTMLCanvasElement) => TripDuoGame;
