import './styles/main.css';
import { GameEngine } from './GameEngine';

const TIPS = [
  'Tip: Press E for inventory & crafting, C for quick crafting, V to switch camera view.',
  'Tip: Visit the cottage right ahead — it has an Artisan Bench, Furnace, Chest & Cot!',
  'Tip: Press Q to track quests, daily challenges, and summon the Crystal Golem boss.',
  'Tip: Switch to Creative Mode for flight, unlimited blocks, and instant building blueprints.',
  'Tip: Trade with Trader Mira near the outpost for Star Crystals and Aether Diamonds.',
];

async function boot(): Promise<void> {
  const canvas = document.getElementById('game-canvas') as HTMLCanvasElement | null;
  const uiRoot = document.getElementById('ui-root') as HTMLElement | null;
  const loadingScreen = document.getElementById('loading-screen');
  const statusEl = document.getElementById('loading-status');
  const fillEl = document.getElementById('loading-bar-fill');
  const tipEl = document.getElementById('loading-tip');

  if (!canvas || !uiRoot) {
    throw new Error('Missing required #game-canvas or #ui-root elements.');
  }

  if (tipEl) tipEl.textContent = TIPS[Math.floor(Math.random() * TIPS.length)];

  const engine = new GameEngine(canvas, uiRoot);

  // Diagnostic error boundary
  window.addEventListener('error', (ev) => {
    console.error('[VSMART WORLD Runtime Error]', ev.error ?? ev.message);
  });
  window.addEventListener('unhandledrejection', (ev) => {
    console.error('[VSMART WORLD Promise Rejection]', ev.reason);
  });

  await engine.bootstrap((pct, text) => {
    if (fillEl) fillEl.style.width = `${pct}%`;
    if (statusEl) statusEl.textContent = text;
  });

  if (loadingScreen) {
    loadingScreen.classList.add('fade-out');
    setTimeout(() => loadingScreen.remove(), 400);
  }
}

void boot().catch((err) => {
  console.error('[VSMART WORLD] Fatal startup error:', err);
  const statusEl = document.getElementById('loading-status');
  if (statusEl) statusEl.textContent = `Startup error: ${err instanceof Error ? err.message : String(err)}`;
});
