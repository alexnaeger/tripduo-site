import './style.css';
import { Game } from './games/minigolf/Game';

const hub = document.getElementById('hub')!;
const minigolfScreen = document.getElementById('minigolf-screen')!;
const canvas = document.getElementById('minigolf-canvas') as HTMLCanvasElement;
const backBtn = document.getElementById('mg-back') as HTMLButtonElement;

let game: Game | null = null;

function openMinigolf(): void {
  hub.hidden = true;
  minigolfScreen.hidden = false;
  document.body.classList.add('playing-minigolf');
  document.documentElement.style.overflow = 'hidden';

  if (game) {
    game.dispose();
    game = null;
  }

  game = new Game(canvas);
  game.start();
  history.replaceState({ view: 'minigolf' }, '', '#/minigolf');
}

function openHub(): void {
  if (game) {
    game.dispose();
    game = null;
  }
  minigolfScreen.hidden = true;
  hub.hidden = false;
  document.body.classList.remove('playing-minigolf');
  document.documentElement.style.overflow = '';
  history.replaceState({ view: 'hub' }, '', '#');
}

document.getElementById('play-minigolf')?.addEventListener('click', openMinigolf);
document.querySelectorAll<HTMLButtonElement>('[data-game="minigolf"]').forEach((btn) => {
  btn.addEventListener('click', openMinigolf);
});
backBtn.addEventListener('click', openHub);

window.addEventListener('popstate', () => {
  if (location.hash === '#/minigolf' || location.hash === '#minigolf') openMinigolf();
  else openHub();
});

if (location.hash === '#/minigolf' || location.hash === '#minigolf') {
  openMinigolf();
}
