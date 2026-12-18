// Emberfall Duel entry point: input (mouse + keyboard), turn orchestration with animated
// beats between engine steps, ember particles, and deterministic ?shot= staging states
// used for screenshots (title / table / win / loss render through the same code as play).

import { CARD_BY_ID } from './cards.js';
import {
  createMatch, playCard, playProblem, needsLane, beginTurn, combatSteps, aiPlaySteps,
  placeCreature, logLine, LANE_NAMES,
} from './engine.js';
import { tableHtml, titleHtml, endHtml, pauseHtml } from './render.js';
import { sfx, setMuted, isMuted } from './audio.js';

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
let seed = Number(params.get('seed')) || (Date.now() % 1000000000);
let difficulty = params.get('diff') || 'flame';
let state = null;
let screen = 'title';
let paused = false;
let busy = false;
const ui = { shake: null, attacking: null, muted: false };

const app = document.getElementById('app');
const floaters = document.getElementById('floaters');
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function render() {
  ui.muted = isMuted();
  if (screen === 'title') {
    app.innerHTML = titleHtml(difficulty);
    return;
  }
  let html = tableHtml(state, ui);
  if (state.winner) html += endHtml(state);
  else if (paused) html += pauseHtml();
  app.innerHTML = html;
  const log = document.getElementById('log');
  if (log) log.scrollTop = log.scrollHeight;
}

// ---- floating combat numbers, anchored to the real DOM slot or hero panel ----
function floater(text, cls, side, lane) {
  requestAnimationFrame(() => {
    let x = innerWidth / 2;
    let y = innerHeight / 2;
    if (lane !== undefined && lane !== null) {
      const laneEl = document.querySelectorAll('.lane')[lane];
      const slot = laneEl && laneEl.querySelectorAll('.slot')[side === 'foe' ? 0 : 1];
      if (slot) { const r = slot.getBoundingClientRect(); x = r.left + r.width / 2; y = r.top + r.height / 2; }
    } else {
      const heroEl = document.querySelectorAll('.hero')[side === 'foe' ? 0 : 1];
      if (heroEl) { const r = heroEl.getBoundingClientRect(); x = r.left + r.width / 2; y = r.top + r.height / 2; }
    }
    const el = document.createElement('div');
    el.className = `floater ${cls}`;
    el.textContent = text;
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
    floaters.appendChild(el);
    setTimeout(() => el.remove(), 1200);
  });
}

function applyEvents(events) {
  for (const ev of events) {
    if (ev.kind === 'play') sfx.play();
    else if (ev.kind === 'spell') sfx.spell();
    else if (ev.kind === 'creatureDamage') { sfx.hit(); floater(`-${ev.amount}`, '', ev.side, ev.lane); }
    else if (ev.kind === 'heroDamage') {
      sfx.hit(ev.amount >= 5);
      floater(`-${ev.amount}`, '', ev.side, null);
      ui.shake = ev.side;
      setTimeout(() => { ui.shake = null; }, 500);
    } else if (ev.kind === 'heal' && ev.amount > 0) { sfx.heal(); floater(`+${ev.amount}`, 'heal', ev.side, null); }
    else if (ev.kind === 'buff') floater(`+${ev.amount}/+${ev.amount}`, 'buff', ev.side, ev.lane);
    else if (ev.kind === 'death') { sfx.death(); floater('✦', 'info', ev.side, ev.lane); }
    else if (ev.kind === 'draw') sfx.draw();
  }
}

function clearJustPlayed() {
  if (!state) return;
  for (const side of ['player', 'foe']) {
    for (const c of state.lanes[side]) if (c) c.justPlayed = false;
  }
}

function finishIfWon() {
  if (!state.winner) return false;
  state.phase = 'over';
  render();
  if (state.winner === 'player') sfx.win(); else sfx.lose();
  return true;
}

function startMatch() {
  seed = (seed * 1103515245 + 12345) % 1000000000;
  state = createMatch(difficulty, seed);
  screen = 'table';
  paused = false;
  busy = false;
  render();
  sfx.turn();
}

// ---- player actions ----
function selectCard(index) {
  if (!state || state.phase !== 'player' || busy || paused) return;
  const card = state.player.hand[index];
  if (!card) return;
  if (state.selected === index) {
    if (!needsLane(card)) { castSelected(0); return; }
    state.selected = -1;
    sfx.click();
    render();
    return;
  }
  if (card.cost > state.player.energy) {
    sfx.error();
    floater(`Needs ${card.cost}⚡`, 'info', 'player', null);
    return;
  }
  state.selected = index;
  sfx.select();
  render();
}

function castSelected(lane) {
  if (!state || state.selected < 0 || busy) return;
  const problem = playProblem(state, 'player', state.selected, lane);
  if (problem) {
    sfx.error();
    logLine(state, problem);
    render();
    return;
  }
  const events = playCard(state, 'player', state.selected, lane);
  state.selected = -1;
  render();
  applyEvents(events);
  setTimeout(clearJustPlayed, 60);
  finishIfWon();
}

function clickLane(lane) {
  if (!state || state.phase !== 'player' || busy || paused) return;
  if (state.selected < 0) return;
  const card = state.player.hand[state.selected];
  if (card && needsLane(card)) castSelected(lane);
}

async function runCombat(side) {
  for (const events of combatSteps(state, side)) {
    const attack = events.find((e) => e.kind === 'attack');
    ui.attacking = attack ? { side: attack.side, lane: attack.lane } : null;
    render();
    applyEvents(events);
    await delay(720);
    ui.attacking = null;
    render();
    if (state.winner) return;
    await delay(140);
  }
}

async function endTurn() {
  if (!state || state.phase !== 'player' || busy || paused || state.winner) return;
  busy = true;
  state.selected = -1;
  state.phase = 'combat';
  logLine(state, 'Your creatures attack!', 'big');
  render();
  sfx.turn();
  await delay(420);
  await runCombat('player');
  if (finishIfWon()) { busy = false; return; }

  state.phase = 'ai';
  beginTurn(state, 'foe');
  logLine(state, "The Ash Warden's turn.", 'foe');
  render();
  await delay(650);
  for (const events of aiPlaySteps(state)) {
    render();
    applyEvents(events);
    setTimeout(clearJustPlayed, 60);
    await delay(760);
    if (state.winner) break;
  }
  if (finishIfWon()) { busy = false; return; }
  await runCombat('foe');
  if (finishIfWon()) { busy = false; return; }

  beginTurn(state, 'player');
  state.phase = 'player';
  logLine(state, `Turn ${state.turn} — your move, Keeper.`, 'big');
  render();
  sfx.draw();
  busy = false;
}

// ---- input wiring (event delegation; the DOM re-renders every beat) ----
app.addEventListener('click', (event) => {
  const el = event.target.closest('[data-action]');
  if (!el) return;
  const action = el.dataset.action;
  if (action === 'diff') { difficulty = el.dataset.diff; sfx.click(); render(); }
  else if (action === 'start' || action === 'again' || action === 'restart') startMatch();
  else if (action === 'title') { screen = 'title'; paused = false; render(); }
  else if (action === 'resume') { paused = false; render(); }
  else if (action === 'card') selectCard(Number(el.dataset.index));
  else if (action === 'lane') clickLane(Number(el.dataset.lane));
  else if (action === 'end-turn') endTurn();
});

addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (key === 'm') { setMuted(!isMuted()); render(); return; }
  if (screen === 'title') {
    if (key === 'enter' || key === ' ') { event.preventDefault(); startMatch(); }
    if (key === '1') difficulty = 'ember';
    if (key === '2') difficulty = 'flame';
    if (key === '3') difficulty = 'inferno';
    render();
    return;
  }
  if (key === 'escape' || key === 'h') {
    if (!state.winner) { paused = !paused; render(); }
    return;
  }
  if (paused || busy) return;
  if (key >= '1' && key <= '8') selectCard(Number(key) - 1);
  else if (key === 'q') clickLane(0);
  else if (key === 'w') clickLane(1);
  else if (key === 'e') clickLane(2);
  else if (key === ' ' || key === 'enter') {
    event.preventDefault();
    const card = state.selected >= 0 ? state.player.hand[state.selected] : null;
    if (card && !needsLane(card) && key === 'enter') castSelected(0);
    else endTurn();
  }
});

// ---- ember particles drifting up behind the table ----
function startEmbers() {
  const canvas = document.getElementById('embers');
  const ctx = canvas.getContext('2d');
  let w = 0;
  let h = 0;
  const resize = () => { w = canvas.width = innerWidth; h = canvas.height = innerHeight; };
  resize();
  addEventListener('resize', resize);
  const motes = Array.from({ length: 90 }, () => ({
    x: Math.random(), y: Math.random(), r: 0.8 + Math.random() * 2.4,
    speed: 0.0006 + Math.random() * 0.0016, sway: Math.random() * Math.PI * 2,
  }));
  (function frame(t) {
    ctx.clearRect(0, 0, w, h);
    for (const m of motes) {
      m.y -= m.speed;
      if (m.y < -0.02) { m.y = 1.02; m.x = Math.random(); }
      const x = (m.x + Math.sin(t / 1600 + m.sway) * 0.008) * w;
      const y = m.y * h;
      const glow = ctx.createRadialGradient(x, y, 0, x, y, m.r * 4);
      glow.addColorStop(0, 'rgba(255,190,90,0.85)');
      glow.addColorStop(1, 'rgba(226,88,34,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(x, y, m.r * 4, 0, Math.PI * 2);
      ctx.fill();
    }
    requestAnimationFrame(frame);
  })(0);
}

// ---- deterministic staging for screenshots: real state, same render path ----
function stageShot(name) {
  difficulty = 'flame';
  state = createMatch('flame', seed);
  screen = 'table';
  state.turn = 8;
  state.stats = { cardsPlayed: 12, creatures: 9, spells: 3, heroDamage: 11, biggestHit: 6, turns: 8 };
  state.player.life = 24;
  state.foe.life = 19;
  state.player.energy = 8;
  state.player.maxEnergy = 8;
  state.foe.energy = 3;
  state.foe.maxEnergy = 8;
  state.player.hand = ['cinder-imp', 'flame-lance', 'vine-stalker', 'river-serpent', 'ash-dragon']
    .map((id) => CARD_BY_ID[id]);
  state.foe.hand = ['ember-hound', 'coral-guard', 'chain-lightning', 'mist-warden']
    .map((id) => CARD_BY_ID[id]);
  state.player.deck = state.player.deck.slice(0, 14);
  state.foe.deck = state.foe.deck.slice(0, 15);
  state.player.discard = 4;
  state.foe.discard = 5;
  placeCreature(state, 'foe', 'coral-guard', 0, { hp: 4 });
  placeCreature(state, 'foe', 'ember-hound', 1);
  placeCreature(state, 'foe', 'storm-herald', 2, { hp: 4 });
  placeCreature(state, 'player', 'magma-brute', 0, { hp: 3 });
  placeCreature(state, 'player', 'grove-titan', 2, { hp: 7 });
  state.log = [];
  logLine(state, 'Warden plays Storm Herald (3/5) in the Right lane.', 'foe');
  logLine(state, 'Magma Brute strikes Coral Guard for 5, takes 2 back.');
  logLine(state, 'Grove Titan breaks through the Right lane for 6!', 'big');
  logLine(state, 'Turn 8 — your move, Keeper.', 'big');
  state.selected = 2; // Vine Stalker picked, Center lane glowing: the decision, mid-thought

  if (name === 'win') {
    state.selected = -1;
    placeCreature(state, 'player', 'pyre-phoenix', 1);
    state.lanes.foe = [null, placeCreature(state, 'foe', 'ember-hound', 1, { hp: 1 }), null];
    state.player.life = 14;
    state.foe.life = 0;
    state.winner = 'player';
    state.phase = 'over';
    state.turn = 10;
    state.stats = { cardsPlayed: 17, creatures: 12, spells: 5, heroDamage: 30, biggestHit: 9, turns: 10 };
    logLine(state, 'Ashfall Dragon breaks through the Center lane for 9!', 'big');
  }
  if (name === 'loss') {
    state.selected = -1;
    placeCreature(state, 'foe', 'ash-dragon', 1);
    state.lanes.player = [null, null, state.lanes.player[2]];
    state.player.life = 0;
    state.foe.life = 22;
    state.winner = 'foe';
    state.phase = 'over';
    state.turn = 9;
    state.stats = { cardsPlayed: 13, creatures: 9, spells: 4, heroDamage: 8, biggestHit: 5, turns: 9 };
    logLine(state, 'Ashfall Dragon breaks through the Center lane for 9!', 'foe');
  }
  render();
}

startEmbers();
if (shot === 'title') { screen = 'title'; render(); }
else if (shot === 'table' || shot === 'win' || shot === 'loss') stageShot(shot);
else render();

// Small handle for headless playtests; harmless in normal play.
window.__emberfall = { get state() { return state; }, startMatch, endTurn, selectCard, clickLane, LANE_NAMES };
