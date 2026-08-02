import type { TripDuoGame, TripDuoGameFactory } from '../engine/TripDuoGame';
import { Game as MinigolfGame } from '../games/minigolf/Game';
import { Game as BouleGame } from '../games/boule/Game';

export interface GameDefinition {
  id: string;
  title: string;
  hash: string;
  screenId: string;
  canvasId: string;
  bodyClass: string;
  factory: TripDuoGameFactory;
}

export const GAMES: GameDefinition[] = [
  {
    id: 'minigolf',
    title: 'Minigolf',
    hash: '#/minigolf',
    screenId: 'minigolf-screen',
    canvasId: 'minigolf-canvas',
    bodyClass: 'playing-game',
    factory: (canvas) => new MinigolfGame(canvas),
  },
  {
    id: 'boule',
    title: 'Boule',
    hash: '#/boule',
    screenId: 'boule-screen',
    canvasId: 'boule-canvas',
    bodyClass: 'playing-game',
    factory: (canvas) => new BouleGame(canvas),
  },
];

export function getGameById(id: string): GameDefinition | undefined {
  return GAMES.find((g) => g.id === id);
}

export function getGameByHash(hash: string): GameDefinition | undefined {
  const normalized = hash === '#minigolf' ? '#/minigolf' : hash === '#boule' ? '#/boule' : hash;
  return GAMES.find((g) => g.hash === normalized);
}

export type { TripDuoGame };
