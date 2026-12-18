// Emberfall Duel rendering: pure functions from match state to HTML strings.
// Cards are DOM (crisp text at any size); art is CSS gradients + inline SVG element icons.

import { CARD_BY_ID, cardText, DIFFICULTIES, ELEMENTS } from './cards.js';
import { LANE_NAMES, needsLane } from './engine.js';

export function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[ch]));
}

const ELEMENT_ICONS = {
  fire: '<svg viewBox="0 0 24 24" fill="#fff"><path d="M12 2c1 4-3 5.5-3 9a3.2 3.2 0 0 0 6.4 0c0-1.2-.5-2.2-1.2-3.2C16.6 9.4 18 11.4 18 14a6 6 0 0 1-12 0c0-5 5-7 6-12z"/></svg>',
  water: '<svg viewBox="0 0 24 24" fill="#fff"><path d="M12 2.5C12 2.5 5.5 10 5.5 15a6.5 6.5 0 0 0 13 0C18.5 10 12 2.5 12 2.5z"/></svg>',
  leaf: '<svg viewBox="0 0 24 24" fill="#fff"><path d="M20 4C10 4 4.5 9 4 19.5 14.5 19 20 13.5 20 4zM6.5 17.5C8 12 12 8 17 6 12.5 9 9 12.5 6.5 17.5z"/></svg>',
  storm: '<svg viewBox="0 0 24 24" fill="#fff"><path d="M13.5 1.5 4.5 14h5.6L8.6 22.5 19 9.6h-5.8l.3-8.1z"/></svg>',
};
const HEART = '<svg viewBox="0 0 24 24" fill="#ff5142"><path d="M12 21s-8.2-5.3-10-10C.6 7.2 3 3.6 6.7 3.6c2.2 0 4 1.2 5.3 3 1.3-1.8 3.1-3 5.3-3C21 3.6 23.4 7.2 22 11c-1.8 4.7-10 10-10 10z"/></svg>';
const FLAME_CROWN = '<svg viewBox="0 0 24 24" fill="#ffb03a"><path d="M12 1c1.2 4.6-3.4 6.2-3.4 10.2a3.6 3.6 0 0 0 7.2 0c0-1.4-.6-2.5-1.4-3.7 2.7 1.9 4.3 4.2 4.3 7A6.7 6.7 0 0 1 5.3 14.5C5.3 8.8 10.9 6.6 12 1z"/><path d="M4 20.5h16l-1.6 2.5H5.6L4 20.5z" fill="#e3b356"/></svg>';
const SHIELD = '<svg viewBox="0 0 24 24" fill="#bfe6ff"><path d="M12 1.8 4 4.6v6.2c0 5 3.4 9.4 8 11.4 4.6-2 8-6.4 8-11.4V4.6L12 1.8z"/><path d="M12 4.4c.8 3-2.2 4-2.2 6.6a2.3 2.3 0 0 0 4.6 0c0-.9-.4-1.6-.9-2.4 1.7 1.2 2.8 2.7 2.8 4.5A4.3 4.3 0 0 1 7.7 13C7.7 9.3 11.3 7.9 12 4.4z" fill="#e25822"/></svg>';

export function elementIcon(el) { return ELEMENT_ICONS[el] || ''; }

// One card face. opts: {mini, selected, unaffordable, keyHint, sick, justPlayed, attacking, lunge}
export function cardHtml(card, opts = {}) {
  const classes = ['card', `rarity-${card.rarity}`];
  if (card.kind === 'spell') classes.push('spell');
  if (opts.selected) classes.push('selected');
  if (opts.unaffordable) classes.push('unaffordable');
  if (opts.sick) classes.push('sick');
  if (opts.justPlayed) classes.push('just-played');
  if (opts.attacking) classes.push('attacking');
  const style = opts.style ? ` style="${opts.style}"` : '';
  const data = opts.data ? ` ${opts.data}` : '';
  const hurt = card.kind === 'creature' && card.hp < (card.maxHp ?? card.hp);
  const stats = card.kind === 'creature'
    ? `<div class="stats"><div class="stat atk" title="Attack">${card.atk}</div>` +
      `<div class="stat hp${hurt ? ' hurt' : ''}" title="Health">${card.hp}</div></div>`
    : '<div class="stats"><div class="spell-tag">✦ SPELL ✦</div></div>';
  const sickTag = opts.sick ? '<div class="sick-tag">SUMMONING</div>' : '';
  const keyHint = opts.keyHint ? `<div class="key-hint">${opts.keyHint}</div>` : '';
  return `<div class="${classes.join(' ')}"${style}${data} role="button" ` +
    `aria-label="${escapeHtml(card.name)}, cost ${card.cost}">` +
    `<div class="cost" title="Energy cost">${card.cost}</div>` +
    `<div class="el el-${card.el}" title="${ELEMENTS[card.el].label}">${elementIcon(card.el)}</div>` +
    `<div class="name">${escapeHtml(card.name)}</div>` +
    `<div class="art art-${card.el}"><div class="sigil">${card.sigil}</div></div>` +
    `<div class="kind">${ELEMENTS[card.el].label} · ${card.rarity}</div>` +
    `<div class="text">${cardText(card)}</div>${stats}${sickTag}${keyHint}</div>`;
}

function heroHtml(state, side, ui) {
  const hero = state[side];
  const pips = Array.from({ length: hero.maxEnergy }, (_, i) =>
    `<span class="${i < hero.energy ? '' : 'off'}">◆</span>`).join('');
  const portrait = side === 'foe' ? FLAME_CROWN : SHIELD;
  const shake = ui.shake === side ? ' shake' : '';
  return `<div class="hero${shake}">
    <div class="portrait ${side === 'foe' ? 'warden' : 'keeper'}">${portrait}</div>
    <div>
      <div class="who">${escapeHtml(hero.name)}</div>
      <div class="title">${escapeHtml(hero.title)}</div>
      <div class="vitals">
        <div><div class="life">${HEART}${hero.life}<small>/ ${hero.maxLife}</small></div>
        <div class="life-label">Life</div></div>
        <div class="energy">⚡ ${hero.energy}/${hero.maxEnergy}<br><span class="pips">${pips}</span></div>
      </div>
    </div>
  </div>`;
}

function opponentHandHtml(state) {
  const n = state.foe.hand.length;
  const backs = Array.from({ length: Math.min(n, 8) }, (_, i) => {
    const rot = (i - (Math.min(n, 8) - 1) / 2) * 5;
    return `<div class="card-back" style="transform:rotate(${rot}deg)">${FLAME_CROWN}</div>`;
  }).join('');
  return `<div class="opp-hand"><div style="position:relative;display:flex">${backs}` +
    `<div class="count-badge" title="Warden's hand">${n}</div></div></div>`;
}

function slotHtml(state, side, lane, ui) {
  const c = state.lanes[side][lane];
  if (!c) return `<div class="slot ${side === 'player' ? 'mine' : ''}"><div class="empty">✦</div></div>`;
  return `<div class="slot ${side === 'player' ? 'mine' : ''}">` + cardHtml(c, {
    sick: c.sick && state.phase === 'player',
    justPlayed: c.justPlayed,
    attacking: ui.attacking && ui.attacking.side === side && ui.attacking.lane === lane,
    style: ui.attacking && ui.attacking.side === side && ui.attacking.lane === lane
      ? `--lunge:${side === 'player' ? -18 : 18}px` : '',
  }) + '</div>';
}

function lanesHtml(state, ui) {
  const selected = state.selected >= 0 ? state.player.hand[state.selected] : null;
  // Only lanes the selected card can legally enter glow: empty own slot for a creature,
  // occupied own slot for a buff, any lane for a damage spell.
  const laneOpen = (lane) => {
    if (state.phase !== 'player' || !selected || !needsLane(selected)) return false;
    if (selected.kind === 'creature') return !state.lanes.player[lane];
    if (selected.target === 'ownCreature') return Boolean(state.lanes.player[lane]);
    return true;
  };
  return '<div class="lanes">' + [0, 1, 2].map((lane) =>
    `<div class="lane${laneOpen(lane) ? ' targetable' : ''}" data-action="lane" data-lane="${lane}">` +
    `<div class="lane-name">${LANE_NAMES[lane]}</div><div class="vs">VS</div>` +
    slotHtml(state, 'foe', lane, ui) + slotHtml(state, 'player', lane, ui) + '</div>',
  ).join('') + '</div>';
}

function handHtml(state) {
  const cards = state.player.hand.map((card, i) => cardHtml(card, {
    selected: state.selected === i,
    unaffordable: state.phase !== 'over' && card.cost > state.player.energy,
    keyHint: i < 8 ? String(i + 1) : '',
    data: `data-action="card" data-index="${i}"`,
  })).join('');
  const crowded = state.player.hand.length > 6 ? ' crowded' : '';
  return `<div class="hand${crowded}">${cards || '<div class="hint-bar">Your hand is empty — end the turn to draw.</div>'}</div>`;
}

function hintHtml(state) {
  if (state.phase === 'over') return '<div class="hint-bar">The duel is decided.</div>';
  if (state.phase !== 'player') return '<div class="hint-bar">The Ash Warden moves…</div>';
  const card = state.selected >= 0 ? state.player.hand[state.selected] : null;
  if (!card) return '<div class="hint-bar">Pick a card (click or <b>1–8</b>), then choose a lane. ' +
    'Your creatures attack when you end the turn.</div>';
  if (card.kind === 'creature') {
    return `<div class="hint-bar"><b>${escapeHtml(card.name)}</b> — click a glowing lane ` +
      '(or press <b>Q</b> Left · <b>W</b> Center · <b>E</b> Right).</div>';
  }
  if (needsLane(card)) {
    return `<div class="hint-bar"><b>${escapeHtml(card.name)}</b> — click a lane to aim it ` +
      '(<b>Q</b>/<b>W</b>/<b>E</b>). Click the card again to put it back.</div>';
  }
  return `<div class="hint-bar"><b>${escapeHtml(card.name)}</b> — click it again (or press <b>Enter</b>) to cast.</div>`;
}

function railHtml(state, ui) {
  const banner = state.phase === 'player'
    ? `YOUR TURN<span class="sub">Turn ${state.turn} · ${DIFFICULTIES[state.difficulty].label} difficulty</span>`
    : state.phase === 'over'
      ? `DUEL OVER<span class="sub">Turn ${state.turn}</span>`
      : `WARDEN'S TURN<span class="sub">Turn ${state.turn} · hold the lanes…</span>`;
  const log = state.log.slice(-9).map((l) =>
    `<div class="${l.cls}">${escapeHtml(l.text)}</div>`).join('');
  return `<aside class="rail">
    <div class="panel"><div class="brand">EMBERFALL DUEL<small>THREE LANES · ONE HEARTH</small></div></div>
    <div class="panel"><div class="turn-banner">${banner}</div></div>
    <button id="end-turn" data-action="end-turn" ${state.phase !== 'player' ? 'disabled' : ''}>END TURN ▸</button>
    <div class="piles">
      <div class="pile"><b>${state.foe.deck.length}</b><span>Warden deck</span></div>
      <div class="pile"><b>${state.foe.discard}</b><span>Warden fallen</span></div>
      <div class="pile"><b>${state.player.deck.length}</b><span>Your deck</span></div>
      <div class="pile"><b>${state.player.discard}</b><span>Your fallen</span></div>
    </div>
    <div class="panel log" id="log">${log}</div>
    <div class="panel keys"><b>1–8</b> pick card · <b>Q W E</b> lane · <b>Space</b> end turn<br>
    <b>H</b> help · <b>M</b> ${ui.muted ? 'unmute' : 'mute'} · <b>Esc</b> pause</div>
  </aside>`;
}

export function tableHtml(state, ui) {
  return `<div class="table"><section class="board">
    <div class="hero-row">${heroHtml(state, 'foe', ui)}
      <div style="flex:1">${opponentHandHtml(state)}<div class="hand-label">The Warden's hand</div></div>
    </div>
    ${lanesHtml(state, ui)}
    <div class="hero-row player">${heroHtml(state, 'player', ui)}${hintHtml(state)}</div>
    ${handHtml(state)}
  </section>${railHtml(state, ui)}</div>`;
}

const FAN_IDS = ['ash-dragon', 'pyre-phoenix', 'abyss-leviathan', 'grove-titan', 'sky-tyrant'];

export function titleHtml(difficulty) {
  const fan = FAN_IDS.map((id, i) => {
    const rot = (i - 2) * 9;
    const lift = Math.abs(i - 2) * 28;
    const spread = (i - 2) * 72;
    return cardHtml(CARD_BY_ID[id], {
      style: `transform:translateX(${spread}px) rotate(${rot}deg) translateY(${lift}px);z-index:${i === 2 ? 5 : i}`,
    });
  }).join('');
  const diffs = Object.entries(DIFFICULTIES).map(([key, d]) =>
    `<button class="diff${key === difficulty ? ' chosen' : ''}" data-action="diff" data-diff="${key}">` +
    `${d.label}<small>${d.blurb}</small></button>`).join('');
  return `<div class="overlay"><div class="title-wrap">
    <div>
      <h1 class="game-title">EMBERFALL<span>DUEL</span></h1>
      <p class="subtitle">The Ash Warden has come for the Last Hearth. Summon fire, tide, grove
      and storm into <b>three lanes</b> — break through his line and burn his life to zero
      before he does the same to you.</p>
      <div class="howto">
        ⚡ <b>Energy</b> grows each turn. Play creatures into lanes; spells aim at a lane.<br>
        ✦ When you <b>end your turn</b>, your creatures attack the foe opposite them —
        or the Warden himself through an open lane.<br>
        🛡 <b>Guard</b> creatures must be struck first. <b>Swift</b> attacks at once.
        <b>Lifesteal</b>, <b>Thorns</b> and <b>Splash</b> bend every trade.
      </div>
      <div class="diff-row">${diffs}</div>
      <button id="start-btn" data-action="start">✦ &nbsp;BEGIN THE DUEL&nbsp; ✦</button>
      <div class="title-keys"><b>Mouse</b> click card → click lane &nbsp;·&nbsp;
      <b>1–8</b> pick card &nbsp;·&nbsp; <b>Q/W/E</b> choose lane &nbsp;·&nbsp;
      <b>Space</b> end turn &nbsp;·&nbsp; <b>H</b> help &nbsp;·&nbsp; <b>M</b> mute</div>
    </div>
    <div class="fan">${fan}</div>
  </div></div>`;
}

export function endHtml(state) {
  const won = state.winner === 'player';
  const s = state.stats;
  const cells = [
    [s.turns, 'Turns'], [s.heroDamage, 'Hero damage'],
    [s.cardsPlayed, 'Cards played'], [s.biggestHit, 'Biggest hit'],
  ].map(([v, label]) => `<div class="cell"><b>${v}</b><span>${label}</span></div>`).join('');
  return `<div class="overlay clear"><div class="end-card${won ? '' : ' defeat'}">
    <div class="end-title">${won ? 'VICTORY' : 'DEFEAT'}</div>
    <p class="end-flavor">${won
      ? 'The Ash Warden crumbles into cinders, and the Last Hearth burns on. ' +
        'The lanes are yours, Keeper.'
      : 'The hearth gutters and goes dark. The Warden gathers your ashes ' +
        'and waits for the next Keeper.'}</p>
    <div class="stat-grid">${cells}</div>
    <div class="end-btns">
      <button class="btn-gold" data-action="again">${won ? '✦ PLAY AGAIN' : '✦ TRY AGAIN'}</button>
      <button class="btn-ghost" data-action="title">CHANGE DIFFICULTY</button>
    </div>
  </div></div>`;
}

export function pauseHtml() {
  return `<div class="overlay clear"><div class="pause-card">
    <h2>PAUSED</h2>
    <p><b>Goal:</b> reduce the Ash Warden's life to zero. Creatures fight the foe in their
    own lane; through an empty lane they strike the hero — unless a <b>Guard</b> stands
    anywhere, and then they must strike the Guard first.</p>
    <p><b>Keywords:</b> Swift attacks the turn it lands · Lifesteal heals your hero ·
    Thorns bites attackers for 1 extra · Splash scorches neighbouring lanes for 1.</p>
    <p><b>Keys:</b> 1–8 pick a card · Q/W/E choose Left/Center/Right lane ·
    Space or Enter ends the turn · M mutes · Esc resumes. Empty deck? Fatigue bites harder each draw.</p>
    <div class="end-btns">
      <button class="btn-gold" data-action="resume">RESUME</button>
      <button class="btn-ghost" data-action="restart">RESTART DUEL</button>
      <button class="btn-ghost" data-action="title">TITLE</button>
    </div>
  </div></div>`;
}
