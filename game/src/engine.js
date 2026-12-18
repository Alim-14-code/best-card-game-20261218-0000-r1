// Emberfall Duel engine: match state, energy, playing cards, lane combat, fatigue, and the
// Ash Warden's turn. Combat and the AI turn are generators: each yield is one visible beat
// (an attack, a card played) so the UI can animate and log between steps.

import { buildDeck, CARD_BY_ID, DIFFICULTIES } from './cards.js';

export const LANE_NAMES = ['Left', 'Center', 'Right'];
export const HAND_LIMIT = 8;
export const ENERGY_CAP = 10;

let uidCounter = 1;

// Deterministic RNG (mulberry32) so ?seed= replays and screenshot states are stable.
export function makeRng(seed) {
  let a = (seed >>> 0) || 1;
  return function rng() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffled(deck, rng) {
  const out = [...deck];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function makeHero(name, title, life, deck) {
  return {
    name, title, life, maxLife: life,
    energy: 0, maxEnergy: 0,
    deck, hand: [], discard: 0, fatigue: 0,
  };
}

export function createMatch(difficulty = 'flame', seed = 1) {
  const rng = makeRng(seed);
  const state = {
    screen: 'table',
    difficulty,
    seed,
    rng,
    turn: 1,
    phase: 'player', // player | combat | ai | over
    selected: -1,
    winner: null,
    lanes: { player: [null, null, null], foe: [null, null, null] },
    player: makeHero('You', 'Keeper of the Last Hearth', 30, shuffled(buildDeck('player', difficulty), rng)),
    foe: makeHero('The Ash Warden', 'Tyrant of the Emberfall',
      DIFFICULTIES[difficulty].wardenLife, shuffled(buildDeck('foe', difficulty), rng)),
    log: [],
    stats: { cardsPlayed: 0, creatures: 0, spells: 0, heroDamage: 0, biggestHit: 0, turns: 1 },
  };
  // The Keeper opens with five cards: the Warden's deck is tuned to punish a slow start.
  for (let i = 0; i < 5; i++) drawCard(state, 'player', true);
  for (let i = 0; i < 4; i++) drawCard(state, 'foe', true);
  beginTurn(state, 'player', true);
  logLine(state, 'The duel begins. Claim the lanes, Keeper.', 'big');
  return state;
}

export function logLine(state, text, cls = '') {
  state.log.push({ text, cls });
  if (state.log.length > 40) state.log.splice(0, state.log.length - 40);
}

export function other(side) { return side === 'player' ? 'foe' : 'player'; }
export function heroOf(state, side) { return state[side]; }

export function drawCard(state, side, silent = false) {
  const hero = heroOf(state, side);
  if (hero.deck.length === 0) {
    hero.fatigue += 1;
    damageHero(state, side, hero.fatigue, 'fatigue');
    if (!silent) logLine(state, `${hero.name} has no cards left — fatigue bites for ${hero.fatigue}.`,
      side === 'foe' ? 'foe' : '');
    return null;
  }
  const card = hero.deck.pop();
  if (hero.hand.length >= HAND_LIMIT) {
    hero.discard += 1;
    if (!silent) logLine(state, `${hero.name}'s hand is full — ${card.name} burns away.`,
      side === 'foe' ? 'foe' : '');
    return null;
  }
  hero.hand.push(card);
  return card;
}

// Start of a side's turn: energy grows by 1 (cap 10) and refills, sickness clears, draw 1
// (except the very first turn of the match, which opens with a full hand already).
export function beginTurn(state, side, firstTurn = false) {
  const hero = heroOf(state, side);
  hero.maxEnergy = Math.min(ENERGY_CAP, hero.maxEnergy + 1);
  hero.energy = hero.maxEnergy;
  for (const c of state.lanes[side]) if (c) c.sick = false;
  if (!firstTurn) drawCard(state, side);
  if (side === 'player' && !firstTurn) {
    state.turn += 1;
    state.stats.turns = state.turn;
  }
}

export function makeCreature(card) {
  return {
    ...card, uid: uidCounter++, atk: card.atk, hp: card.hp, maxHp: card.hp,
    sick: !card.kw.includes('Swift'), justPlayed: true,
  };
}

// Direct placement, used by screenshot staging and tests; normal play goes through playCard.
export function placeCreature(state, side, cardId, lane, tweak = {}) {
  const c = makeCreature(CARD_BY_ID[cardId]);
  c.sick = false;
  c.justPlayed = false;
  if (tweak.hp !== undefined) c.hp = tweak.hp;
  if (tweak.atk !== undefined) c.atk = tweak.atk;
  state.lanes[side][lane] = c;
  return c;
}

export function canAfford(state, side, card) {
  return heroOf(state, side).energy >= card.cost;
}

// Why a card cannot be played into a lane right now, or null when it can.
export function playProblem(state, side, handIndex, lane) {
  const hero = heroOf(state, side);
  const card = hero.hand[handIndex];
  if (!card) return 'No card there.';
  if (!canAfford(state, side, card)) return `Needs ${card.cost} energy — you have ${hero.energy}.`;
  if (card.kind === 'creature' && state.lanes[side][lane]) {
    return `${LANE_NAMES[lane]} lane is already held by ${state.lanes[side][lane].name}.`;
  }
  if (card.kind === 'spell' && card.target === 'ownCreature' && !state.lanes[side][lane]) {
    return `${card.name} needs one of your creatures in that lane.`;
  }
  return null;
}

export function needsLane(card) {
  return card.kind === 'creature' || card.target === 'enemyLane' || card.target === 'ownCreature';
}

// Play hand[handIndex] for `side` into `lane` (lane ignored by untargeted spells).
// Returns a list of visual events for the UI: {kind, side, lane, amount, text}.
export function playCard(state, side, handIndex, lane) {
  const hero = heroOf(state, side);
  const foeSide = other(side);
  const card = hero.hand[handIndex];
  const events = [];
  hero.energy -= card.cost;
  hero.hand.splice(handIndex, 1);
  if (side === 'player') {
    state.stats.cardsPlayed += 1;
    if (card.kind === 'creature') state.stats.creatures += 1; else state.stats.spells += 1;
  }
  const who = side === 'player' ? 'You play' : 'Warden plays';
  const cls = side === 'foe' ? 'foe' : 'good';

  if (card.kind === 'creature') {
    state.lanes[side][lane] = makeCreature(card);
    logLine(state, `${who} ${card.name} (${card.atk}/${card.hp}) in the ${LANE_NAMES[lane]} lane.`, cls);
    events.push({ kind: 'play', side, lane, text: card.name });
    return events;
  }

  logLine(state, `${who} ${card.name}.`, cls);
  events.push({ kind: 'spell', side, lane, text: card.name });
  if (card.target === 'enemyLane') {
    const victim = state.lanes[foeSide][lane];
    if (victim) {
      damageCreature(state, foeSide, lane, card.amount, events);
    } else {
      damageHero(state, foeSide, card.amount, side);
      events.push({ kind: 'heroDamage', side: foeSide, amount: card.amount });
      logLine(state, `${card.name} scorches ${heroOf(state, foeSide).name} for ${card.amount}.`, cls);
    }
    if (card.id === 'chain-lightning') {
      for (const near of [lane - 1, lane + 1]) {
        if (near >= 0 && near < 3 && state.lanes[foeSide][near]) {
          damageCreature(state, foeSide, near, 1, events);
        }
      }
    }
  } else if (card.target === 'allEnemies') {
    for (let l = 0; l < 3; l++) {
      if (state.lanes[foeSide][l]) damageCreature(state, foeSide, l, card.amount, events);
    }
  } else if (card.target === 'ownCreature') {
    const c = state.lanes[side][lane];
    c.atk += card.amount;
    c.hp += card.amount;
    c.maxHp += card.amount;
    logLine(state, `${c.name} swells to ${c.atk}/${c.hp}.`, cls);
    events.push({ kind: 'buff', side, lane, amount: card.amount });
  } else if (card.target === 'healHero' || card.target === 'wind') {
    const healed = healHero(state, side, card.amount);
    logLine(state, `${hero.name} recovers ${healed} life.`, cls);
    events.push({ kind: 'heal', side, amount: healed });
    if (card.target === 'wind') drawCard(state, side);
  } else if (card.target === 'draw') {
    for (let i = 0; i < card.amount; i++) drawCard(state, side);
    logLine(state, `${hero.name} draws ${card.amount} cards.`, cls);
    events.push({ kind: 'draw', side, amount: card.amount });
  }
  sweepDeaths(state, events);
  checkWinner(state);
  return events;
}

export function healHero(state, side, amount) {
  const hero = heroOf(state, side);
  const healed = Math.min(amount, hero.maxLife - hero.life);
  hero.life += healed;
  return healed;
}

export function damageHero(state, side, amount, sourceSide = null) {
  const hero = heroOf(state, side);
  hero.life -= amount;
  if (side === 'foe' && sourceSide === 'player') {
    state.stats.heroDamage += amount;
    state.stats.biggestHit = Math.max(state.stats.biggestHit, amount);
  }
  checkWinner(state);
}

export function damageCreature(state, side, lane, amount, events = []) {
  const c = state.lanes[side][lane];
  if (!c || amount <= 0) return;
  c.hp -= amount;
  events.push({ kind: 'creatureDamage', side, lane, amount, name: c.name });
}

export function sweepDeaths(state, events = []) {
  for (const side of ['player', 'foe']) {
    for (let lane = 0; lane < 3; lane++) {
      const c = state.lanes[side][lane];
      if (c && c.hp <= 0) {
        state.lanes[side][lane] = null;
        heroOf(state, side).discard += 1;
        logLine(state, `${c.name} falls in the ${LANE_NAMES[lane]} lane.`, side === 'foe' ? 'good' : 'foe');
        events.push({ kind: 'death', side, lane, name: c.name });
      }
    }
  }
}

export function checkWinner(state) {
  if (state.winner) return state.winner;
  if (state.foe.life <= 0) state.winner = 'player';
  else if (state.player.life <= 0) state.winner = 'foe';
  if (state.winner) state.phase = 'over';
  return state.winner;
}

// One attack. Guard rule: a creature with an open lane must strike an enemy Guard
// (leftmost) instead of the hero, so a Guard anywhere protects the whole face.
function resolveAttack(state, side, lane, events) {
  const foeSide = other(side);
  const attacker = state.lanes[side][lane];
  if (!attacker || attacker.sick || attacker.hp <= 0) return false;
  let targetLane = lane;
  let defender = state.lanes[foeSide][lane];
  if (!defender) {
    const guardLane = state.lanes[foeSide].findIndex((c) => c && c.kw.includes('Guard'));
    if (guardLane >= 0) { targetLane = guardLane; defender = state.lanes[foeSide][guardLane]; }
  }
  events.push({ kind: 'attack', side, lane, targetLane, name: attacker.name });
  if (defender) {
    const dealt = attacker.atk;
    damageCreature(state, foeSide, targetLane, dealt, events);
    let back = defender.atk + (defender.kw.includes('Thorns') ? 1 : 0);
    if (attacker.kw.includes('Thorns') && defender.hp > 0) {
      damageCreature(state, foeSide, targetLane, 1, events);
    }
    damageCreature(state, side, lane, back, events);
    logLine(state, `${attacker.name} strikes ${defender.name} for ${dealt}, takes ${back} back.`,
      side === 'foe' ? 'foe' : '');
    if (attacker.kw.includes('Lifesteal')) {
      const healed = healHero(state, side, dealt);
      if (healed > 0) events.push({ kind: 'heal', side, amount: healed });
    }
    if (attacker.kw.includes('Splash')) {
      for (const near of [targetLane - 1, targetLane + 1]) {
        if (near >= 0 && near < 3 && state.lanes[foeSide][near]) {
          damageCreature(state, foeSide, near, 1, events);
        }
      }
    }
  } else {
    damageHero(state, foeSide, attacker.atk, side);
    events.push({ kind: 'heroDamage', side: foeSide, amount: attacker.atk, lane });
    logLine(state, `${attacker.name} breaks through the ${LANE_NAMES[lane]} lane for ${attacker.atk}!`,
      side === 'player' ? 'big' : 'foe');
    if (attacker.kw.includes('Lifesteal')) {
      const healed = healHero(state, side, attacker.atk);
      if (healed > 0) events.push({ kind: 'heal', side, amount: healed });
    }
  }
  sweepDeaths(state, events);
  checkWinner(state);
  return true;
}

// All of one side's creatures attack, left lane to right. Yields after each attack.
export function* combatSteps(state, side) {
  for (let lane = 0; lane < 3; lane++) {
    if (state.winner) return;
    const events = [];
    if (resolveAttack(state, side, lane, events)) yield events;
  }
}

// ---- The Ash Warden's brain: greedy, readable, and harder on higher difficulties ----

function laneScoreFor(state, card) {
  // Prefer an open lane facing a weak or empty enemy slot; avoid feeding a huge defender.
  let best = -1;
  let bestScore = -Infinity;
  for (let lane = 0; lane < 3; lane++) {
    if (state.lanes.foe[lane]) continue;
    const enemy = state.lanes.player[lane];
    let score = state.rng() * 0.6;
    if (!enemy) score += 3 + card.atk * 0.4;                 // open lane = hero damage next turn
    else if (card.atk >= enemy.hp && card.hp > enemy.atk) score += 4; // clean trade
    else if (card.atk >= enemy.hp) score += 1.5;             // even trade
    else score -= (enemy.atk - card.hp) * 0.5;               // dies for nothing
    if (card.kw.includes('Guard')) score += 0.8;
    if (score > bestScore) { bestScore = score; best = lane; }
  }
  return best;
}

function bestSpellLane(state, card) {
  // Damage spells: finish the biggest threat they can kill, else the biggest creature,
  // else (only on Inferno, or for lethal) the hero through an empty lane.
  let best = -1;
  let bestScore = -Infinity;
  for (let lane = 0; lane < 3; lane++) {
    const enemy = state.lanes.player[lane];
    let score = -Infinity;
    if (enemy) {
      score = enemy.atk + enemy.hp * 0.5 + (card.amount >= enemy.hp ? 6 : 0);
    } else if (state.player.life <= card.amount) score = 99;
    else if (state.difficulty === 'inferno') score = 2;
    if (score > bestScore) { bestScore = score; best = lane; }
  }
  return bestScore > -Infinity ? best : -1;
}

// The Warden plays its whole hand as far as energy allows. Yields after each card.
export function* aiPlaySteps(state) {
  const hero = state.foe;
  let guard = 0;
  while (!state.winner && guard++ < 12) {
    const affordable = hero.hand
      .map((card, index) => ({ card, index }))
      .filter(({ card }) => card.cost <= hero.energy)
      .sort((a, b) => b.card.cost - a.card.cost);
    if (affordable.length === 0) return;
    let acted = false;
    for (const { card, index } of affordable) {
      if (card.kind === 'creature') {
        const lane = laneScoreFor(state, card);
        if (lane < 0) continue;
        yield playCard(state, 'foe', index, lane);
        acted = true;
        break;
      }
      // Spells: heal only when hurt, buff the biggest creature, draw early, burn threats.
      if ((card.target === 'healHero' || card.target === 'wind') && hero.life > hero.maxLife - 5) continue;
      if (card.target === 'ownCreature') {
        const lanes = state.lanes.foe.map((c, l) => ({ c, l })).filter(({ c }) => c)
          .sort((a, b) => b.c.atk - a.c.atk);
        if (lanes.length === 0) continue;
        yield playCard(state, 'foe', index, lanes[0].l);
        acted = true;
        break;
      }
      if (card.target === 'enemyLane') {
        const lane = bestSpellLane(state, card);
        if (lane < 0) continue;
        yield playCard(state, 'foe', index, lane);
        acted = true;
        break;
      }
      if (card.target === 'allEnemies') {
        const targets = state.lanes.player.filter(Boolean).length;
        if (targets < 2) continue;
        yield playCard(state, 'foe', index, 0);
        acted = true;
        break;
      }
      yield playCard(state, 'foe', index, 0); // draw / heal / wind
      acted = true;
      break;
    }
    if (!acted) return;
  }
}
