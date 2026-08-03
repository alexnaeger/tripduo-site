import type { TripDuoGame, TripDuoGameFactory } from '../engine/TripDuoGame';
import { Game as MinigolfGame } from '../games/minigolf/Game';
import { Game as BouleGame } from '../games/boule/Game';
import { Game as TischtennisGame } from '../games/tischtennis/Game';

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
  {
    id: 'tischtennis',
    title: 'Tischtennis',
    hash: '#/tischtennis',
    screenId: 'tischtennis-screen',
    canvasId: 'tischtennis-canvas',
    bodyClass: 'playing-game',
    factory: (canvas) => new TischtennisGame(canvas),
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
