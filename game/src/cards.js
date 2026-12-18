// Emberfall Duel card pool: four elements, creatures with keywords, and lane-targeted spells.
// Every name, sigil and line of text here is original to this game.

export const ELEMENTS = {
  fire:  { label: 'Fire',  color: '#e25822' },
  water: { label: 'Tide',  color: '#2f8fc4' },
  leaf:  { label: 'Grove', color: '#46a758' },
  storm: { label: 'Storm', color: '#9a6ee0' },
};

// Keywords, explained on the cards themselves and in the help overlay:
//   Swift     — attacks the turn it is played (no summoning sickness)
//   Guard     — enemy creatures with an open lane strike the Guard instead of your hero
//   Lifesteal — damage it deals heals its hero
//   Thorns    — deals 1 extra damage back to any creature that hits it
//   Splash    — also deals 1 damage to enemy creatures in neighbouring lanes
export const KEYWORD_TEXT = {
  Swift: '<b>Swift.</b> Attacks the turn it lands.',
  Guard: '<b>Guard.</b> Open-lane foes must strike it first.',
  Lifesteal: '<b>Lifesteal.</b> Its damage heals your hero.',
  Thorns: '<b>Thorns.</b> Attackers take 1 extra damage.',
  Splash: '<b>Splash.</b> 1 damage to neighbouring lanes.',
};

function creature(id, name, el, cost, atk, hp, rarity, kw, sigil, flavor) {
  return { id, name, el, cost, kind: 'creature', atk, hp, rarity, kw, sigil, flavor };
}
function spell(id, name, el, cost, rarity, sigil, target, amount, text) {
  return { id, name, el, cost, kind: 'spell', rarity, kw: [], sigil, target, amount, text };
}

export const CARDS = [
  // ---- Fire: fast, fragile, burns lanes open ----
  creature('cinder-imp', 'Cinder Imp', 'fire', 1, 2, 1, 'common', ['Swift'], '♟', 'It giggles in the coals.'),
  creature('ember-hound', 'Ember Hound', 'fire', 2, 3, 2, 'common', [], '♞', 'It fetches sparks, not sticks.'),
  creature('ash-archer', 'Ash Archer', 'fire', 3, 4, 3, 'rare', [], '➶', 'Every arrow is a small sunset.'),
  creature('magma-brute', 'Magma Brute', 'fire', 4, 5, 4, 'rare', ['Thorns'], '♜', 'Hug it and learn geology.'),
  creature('pyre-phoenix', 'Pyre Phoenix', 'fire', 6, 6, 5, 'epic', ['Swift', 'Lifesteal'], '✦', 'It dies professionally.'),
  creature('ash-dragon', 'Ashfall Dragon', 'fire', 8, 9, 7, 'legendary', ['Splash'], '♛', 'The mountain learned to fly.'),
  // ---- Tide: patient walls that drink the fight ----
  creature('tide-sprite', 'Tide Sprite', 'water', 1, 1, 3, 'common', [], '≈', 'Mostly splash, partly spite.'),
  creature('coral-guard', 'Coral Guard', 'water', 2, 1, 5, 'common', ['Guard'], '♜', 'The reef stands its ground.'),
  creature('river-serpent', 'River Serpent', 'water', 4, 4, 5, 'rare', ['Lifesteal'], '∿', 'The current keeps what it catches.'),
  creature('mist-warden', 'Mist Warden', 'water', 5, 3, 7, 'epic', ['Guard', 'Thorns'], '☁', 'You will not see the wall.'),
  creature('abyss-leviathan', 'Abyss Leviathan', 'water', 7, 7, 8, 'legendary', ['Guard'], '♚', 'The deep sends its regards.'),
  // ---- Grove: huge health, thorns, slow inevitability ----
  creature('sprout-scout', 'Sprout Scout', 'leaf', 1, 2, 2, 'common', [], '✿', 'Small leaf, big map.'),
  creature('vine-stalker', 'Vine Stalker', 'leaf', 3, 4, 3, 'rare', ['Swift'], '❧', 'The hedge was never empty.'),
  creature('thornback', 'Thornback', 'leaf', 3, 2, 6, 'common', ['Thorns'], '♣', 'Pet it. I dare you.'),
  creature('grove-titan', 'Grove Titan', 'leaf', 6, 6, 9, 'epic', ['Guard'], '♣', 'It remembers when this was forest.'),
  creature('elder-oakheart', 'Elder Oakheart', 'leaf', 8, 8, 10, 'legendary', ['Thorns', 'Lifesteal'], '✜', 'Roots drink, branches judge.'),
  // ---- Storm: tempo, splash, glass cannons ----
  creature('spark-runner', 'Spark Runner', 'storm', 1, 2, 1, 'common', ['Swift'], 'ϟ', 'Gone before the thunder.'),
  creature('gale-roc', 'Gale Roc', 'storm', 3, 4, 2, 'rare', ['Swift'], '➤', 'It rides the argument of wind.'),
  creature('storm-herald', 'Storm Herald', 'storm', 4, 3, 5, 'rare', ['Splash'], '☄', 'It announces weather personally.'),
  creature('tempest-djinn', 'Tempest Djinn', 'storm', 5, 5, 5, 'epic', ['Splash'], '✧', 'Three wishes, all lightning.'),
  creature('sky-tyrant', 'Sky Tyrant', 'storm', 7, 8, 6, 'legendary', ['Swift', 'Splash'], '♠', 'The sky has a landlord now.'),
  // ---- Spells: aimed at a lane, a creature, or the whole sky ----
  spell('flame-lance', 'Flame Lance', 'fire', 2, 'common', '➶', 'enemyLane', 4,
    'Deal <b>4 damage</b> to the foe in a lane, or their hero if it is empty.'),
  spell('meteor-fall', 'Meteor Fall', 'fire', 5, 'epic', '☄', 'allEnemies', 3,
    'Deal <b>3 damage</b> to <b>every</b> enemy creature.'),
  spell('renewal-rain', 'Renewal Rain', 'water', 2, 'common', '≈', 'healHero', 6,
    'Restore <b>6 life</b> to your hero.'),
  spell('deep-insight', 'Deep Insight', 'water', 1, 'rare', '◉', 'draw', 2,
    '<b>Draw 2</b> cards. The tide provides.'),
  spell('war-banner', 'War Banner', 'leaf', 2, 'rare', '⚑', 'ownCreature', 2,
    'Give one of your creatures <b>+2 attack / +2 health</b>.'),
  spell('second-wind', 'Second Wind', 'storm', 3, 'rare', 'ϟ', 'wind', 4,
    'Restore <b>4 life</b> and <b>draw 1</b> card.'),
  spell('chain-lightning', 'Chain Lightning', 'storm', 3, 'epic', 'ϟ', 'enemyLane', 3,
    'Deal <b>3 damage</b> in a lane, and <b>1</b> to its neighbours.'),
];

export const CARD_BY_ID = Object.fromEntries(CARDS.map((c) => [c.id, c]));

export function cardText(card) {
  if (card.kind === 'spell') return card.text;
  const kw = card.kw.map((k) => KEYWORD_TEXT[k]).join(' ');
  return kw || `<i>${card.flavor}</i>`;
}

// Deck recipes: [cardId, copies]. The Warden's deck hardens with difficulty;
// the player's deck is the same on every difficulty.
const PLAYER_RECIPE = [
  ['cinder-imp', 2], ['spark-runner', 2], ['sprout-scout', 2], ['tide-sprite', 1],
  ['ember-hound', 2], ['coral-guard', 2], ['vine-stalker', 2], ['thornback', 1],
  ['gale-roc', 1], ['ash-archer', 1], ['river-serpent', 1], ['magma-brute', 1],
  ['storm-herald', 1], ['tempest-djinn', 1], ['grove-titan', 1], ['pyre-phoenix', 1],
  ['flame-lance', 2], ['deep-insight', 1], ['second-wind', 1], ['war-banner', 1],
];
const WARDEN_RECIPES = {
  ember: [
    ['cinder-imp', 2], ['tide-sprite', 2], ['sprout-scout', 2], ['ember-hound', 2],
    ['coral-guard', 1], ['thornback', 2], ['ash-archer', 1], ['river-serpent', 1],
    ['magma-brute', 1], ['storm-herald', 1], ['grove-titan', 1],
    ['flame-lance', 1], ['renewal-rain', 1], ['deep-insight', 1], ['war-banner', 1],
    ['spark-runner', 2], ['gale-roc', 1], ['vine-stalker', 1], ['mist-warden', 1],
  ],
  flame: [
    ['cinder-imp', 2], ['spark-runner', 2], ['ember-hound', 2], ['coral-guard', 2],
    ['vine-stalker', 1], ['thornback', 2], ['gale-roc', 1], ['ash-archer', 1],
    ['river-serpent', 1], ['magma-brute', 1], ['storm-herald', 1], ['mist-warden', 1],
    ['tempest-djinn', 1], ['grove-titan', 1], ['pyre-phoenix', 1],
    ['flame-lance', 2], ['renewal-rain', 2], ['war-banner', 1],
  ],
  inferno: [
    ['cinder-imp', 2], ['spark-runner', 2], ['ember-hound', 2], ['coral-guard', 1],
    ['vine-stalker', 2], ['gale-roc', 1], ['ash-archer', 1], ['river-serpent', 1],
    ['magma-brute', 1], ['storm-herald', 1], ['mist-warden', 1], ['tempest-djinn', 1],
    ['grove-titan', 1], ['pyre-phoenix', 1], ['sky-tyrant', 1], ['ash-dragon', 1],
    ['flame-lance', 2], ['chain-lightning', 1], ['meteor-fall', 1], ['second-wind', 1],
  ],
};

export function buildDeck(side, difficulty) {
  const recipe = side === 'player' ? PLAYER_RECIPE : WARDEN_RECIPES[difficulty];
  const deck = [];
  for (const [id, copies] of recipe) for (let i = 0; i < copies; i++) deck.push(CARD_BY_ID[id]);
  return deck;
}

export const DIFFICULTIES = {
  ember:   { label: 'Ember',   blurb: 'Warden · 26 life', wardenLife: 26 },
  flame:   { label: 'Flame',   blurb: 'Warden · 30 life', wardenLife: 30 },
  inferno: { label: 'Inferno', blurb: 'Warden · 34 life', wardenLife: 34 },
};
