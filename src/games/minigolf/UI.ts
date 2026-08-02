export class UI {
  private readonly strokesEl = document.getElementById('strokes')!;
  private readonly holeEl = document.getElementById('hole-num')!;
  private readonly parEl = document.getElementById('par')!;
  private readonly aimPower = document.getElementById('aim-power')!;
  private readonly powerFill = document.getElementById('power-fill')!;
  private readonly powerLabel = document.getElementById('power-label')!;
  private readonly overlay = document.getElementById('overlay')!;
  private readonly overlayTitle = document.getElementById('overlay-title')!;
  private readonly overlayBody = document.getElementById('overlay-body')!;
  private readonly overlayBtn = document.getElementById('overlay-btn') as HTMLButtonElement;
  private readonly titleScreen = document.getElementById('title-screen')!;
  private readonly startBtn = document.getElementById('start-btn') as HTMLButtonElement;

  onStart: (() => void) | null = null;
  onContinue: (() => void) | null = null;

  private readonly onStartClick = (): void => {
    this.titleScreen.hidden = true;
    this.onStart?.();
  };

  private readonly onContinueClick = (): void => {
    this.overlay.hidden = true;
    this.onContinue?.();
  };

  constructor() {
    this.startBtn.addEventListener('click', this.onStartClick);
    this.overlayBtn.addEventListener('click', this.onContinueClick);
  }

  showTitle(): void {
    this.overlay.hidden = true;
    this.aimPower.hidden = true;
    this.titleScreen.hidden = false;
  }

  setHole(n: number, par: number): void {
    this.holeEl.textContent = String(n);
    this.parEl.textContent = String(par);
  }

  setStrokes(n: number): void {
    this.strokesEl.textContent = String(n);
  }

  setAim(power: number, active: boolean): void {
    this.aimPower.hidden = !active;
    const pct = Math.round(power * 100);
    this.powerFill.style.width = `${pct}%`;
    this.powerLabel.textContent = `${pct}%`;
  }

  showComplete(strokes: number, par: number): void {
    const delta = strokes - par;
    let label = 'Par';
    if (delta <= -2) label = 'Eagle!';
    else if (delta === -1) label = 'Birdie!';
    else if (delta === 1) label = 'Bogey';
    else if (delta > 1) label = `+${delta}`;

    this.overlayTitle.textContent = 'Bahn geschafft!';
    this.overlayBody.textContent = `${strokes} Schläge · ${label}`;
    this.overlayBtn.textContent = 'Nochmal';
    this.overlay.hidden = false;
  }

  dispose(): void {
    this.startBtn.removeEventListener('click', this.onStartClick);
    this.overlayBtn.removeEventListener('click', this.onContinueClick);
    this.titleScreen.hidden = true;
    this.overlay.hidden = true;
    this.aimPower.hidden = true;
  }
}
