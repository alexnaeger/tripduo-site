import { getGameByHash, getGameById, type GameDefinition, type TripDuoGame } from './registry';

const hub = () => document.getElementById('hub')!;
const loadingOverlay = () => document.getElementById('game-loading')!;

let active: { def: GameDefinition; game: TripDuoGame } | null = null;

// Bumped on every openGame/openHub call so an in-flight dynamic import that
// resolves after the player has already navigated elsewhere disposes itself
// instead of mounting on top of whatever is now showing.
let navToken = 0;

export function openHub(): void {
  navToken += 1;
  loadingOverlay().hidden = true;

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

export async function openGame(idOrDef: string | GameDefinition): Promise<void> {
  const def = typeof idOrDef === 'string' ? getGameById(idOrDef) : idOrDef;
  if (!def) return;

  const myToken = ++navToken;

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
  loadingOverlay().hidden = false;
  document.body.classList.add('playing-game');
  document.documentElement.style.overflow = 'hidden';

  let factory;
  try {
    factory = await def.load();
  } catch (err) {
    console.error(`Failed to load game ${def.id}`, err);
    if (navToken === myToken) {
      loadingOverlay().hidden = true;
      openHub();
    }
    return;
  }

  // The player navigated away (back to hub, or to another game) while this
  // game's code was still downloading — don't mount it now.
  if (navToken !== myToken) return;

  loadingOverlay().hidden = true;
  screen.hidden = false;

  const game = factory(canvas);
  game.start();
  active = { def, game };
  history.replaceState({ view: def.id }, '', def.hash);

  // Ensure WebGL buffer matches the now-visible fullscreen screen.
  window.dispatchEvent(new Event('resize'));
}

export function bootFromLocation(): void {
  const def = getGameByHash(location.hash);
  if (def) void openGame(def);
  else openHub();
}

export function wireHubNavigation(): void {
  document.querySelectorAll<HTMLButtonElement>('[data-game]').forEach((btn) => {
    const id = btn.dataset.game;
    if (!id) return;
    btn.addEventListener('click', () => void openGame(id));
  });

  document.querySelectorAll<HTMLButtonElement>('[data-back-hub]').forEach((btn) => {
    btn.addEventListener('click', () => openHub());
  });

  window.addEventListener('popstate', () => {
    const def = getGameByHash(location.hash);
    if (def) void openGame(def);
    else openHub();
  });
}
