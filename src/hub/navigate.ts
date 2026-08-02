import { getGameByHash, getGameById, type GameDefinition, type TripDuoGame } from './registry';

const hub = () => document.getElementById('hub')!;

let active: { def: GameDefinition; game: TripDuoGame } | null = null;

export function openHub(): void {
  if (active) {
    active.game.dispose();
    const screen = document.getElementById(active.def.screenId);
    if (screen) screen.hidden = true;
    active = null;
  }
  hub().hidden = false;
  document.body.classList.remove('playing-game');
  document.documentElement.style.overflow = '';
  history.replaceState({ view: 'hub' }, '', '#');
}

export function openGame(idOrDef: string | GameDefinition): void {
  const def = typeof idOrDef === 'string' ? getGameById(idOrDef) : idOrDef;
  if (!def) return;

  const screen = document.getElementById(def.screenId);
  const canvas = document.getElementById(def.canvasId) as HTMLCanvasElement | null;
  if (!screen || !canvas) {
    console.error(`Missing screen/canvas for game ${def.id}`);
    return;
  }

  if (active) {
    active.game.dispose();
    const prev = document.getElementById(active.def.screenId);
    if (prev) prev.hidden = true;
    active = null;
  }

  hub().hidden = true;
  screen.hidden = false;
  document.body.classList.add('playing-game');
  document.documentElement.style.overflow = 'hidden';

  const game = def.factory(canvas);
  game.start();
  active = { def, game };
  history.replaceState({ view: def.id }, '', def.hash);

  // Ensure WebGL buffer matches the now-visible fullscreen screen.
  window.dispatchEvent(new Event('resize'));
}

export function bootFromLocation(): void {
  const def = getGameByHash(location.hash);
  if (def) openGame(def);
  else openHub();
}

export function wireHubNavigation(): void {
  document.querySelectorAll<HTMLButtonElement>('[data-game]').forEach((btn) => {
    const id = btn.dataset.game;
    if (!id) return;
    btn.addEventListener('click', () => openGame(id));
  });

  document.querySelectorAll<HTMLButtonElement>('[data-back-hub]').forEach((btn) => {
    btn.addEventListener('click', () => openHub());
  });

  window.addEventListener('popstate', () => {
    const def = getGameByHash(location.hash);
    if (def) openGame(def);
    else openHub();
  });
}
