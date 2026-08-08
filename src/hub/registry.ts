import type { TripDuoGame, TripDuoGameLoader } from '../engine/TripDuoGame';

export interface GameDefinition {
  id: string;
  title: string;
  hash: string;
  screenId: string;
  canvasId: string;
  bodyClass: string;
  /** Dynamic import so Three.js/cannon-es and this game's code are only
   * downloaded once the player actually opens it. */
  load: TripDuoGameLoader;
}

export const GAMES: GameDefinition[] = [
  {
    id: 'minigolf',
    title: 'Minigolf',
    hash: '#/minigolf',
    screenId: 'minigolf-screen',
    canvasId: 'minigolf-canvas',
    bodyClass: 'playing-game',
    load: () => import('../games/minigolf/Game').then((m) => (canvas) => new m.Game(canvas)),
  },
  {
    id: 'boule',
    title: 'Boule',
    hash: '#/boule',
    screenId: 'boule-screen',
    canvasId: 'boule-canvas',
    bodyClass: 'playing-game',
    load: () => import('../games/boule/Game').then((m) => (canvas) => new m.Game(canvas)),
  },
  {
    id: 'tischtennis',
    title: 'Tischtennis',
    hash: '#/tischtennis',
    screenId: 'tischtennis-screen',
    canvasId: 'tischtennis-canvas',
    bodyClass: 'playing-game',
    load: () => import('../games/tischtennis/Game').then((m) => (canvas) => new m.Game(canvas)),
  },
];

export function getGameById(id: string): GameDefinition | undefined {
  return GAMES.find((g) => g.id === id);
}

export function getGameByHash(hash: string): GameDefinition | undefined {
  const aliases: Record<string, string> = {
    '#minigolf': '#/minigolf',
    '#boule': '#/boule',
    '#tischtennis': '#/tischtennis',
    '#tt': '#/tischtennis',
  };
  const normalized = aliases[hash] ?? hash;
  return GAMES.find((g) => g.hash === normalized);
}

export type { TripDuoGame };
