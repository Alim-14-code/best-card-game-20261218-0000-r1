# Emberfall Duel

[![make.fun](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/Alim-14-code/best-card-game-20261218-0000-r1/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/Alim-14-code/best-card-game-20261218-0000-r1/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000)

A lane-duel card battler for the desktop browser. The Ash Warden has come for the Last
Hearth: summon fire, tide, grove and storm creatures into **three lanes**, aim your
spells, and burn his life total to zero before he does the same to you. Original cards,
art (CSS gradients + inline SVG), names and synthesized sound — no libraries, no network,
no image or audio files.

![Title screen](screenshots/1-title.jpg)
![Mid-duel table](screenshots/2-table.jpg)

## How to play

- **Energy** grows by 1 each turn (cap 10) and refills. Cards cost energy, shown in the
  blue gem. You draw 1 card per turn; hands hold at most 8, and an empty deck means
  escalating fatigue damage.
- Play **creatures** into the Left / Center / Right lanes (one per lane per side).
  **Spells** aim at a lane, a creature, or the whole enemy line.
- When you **end your turn**, your creatures attack left to right: each strikes the foe
  opposite it, or the enemy hero through an open lane. Creatures are summoning-sick the
  turn they land unless they have **Swift**.
- Keywords bend every trade: **Guard** must be struck before the hero, **Lifesteal**
  heals its hero, **Thorns** bites attackers, **Splash** scorches neighbouring lanes.
- The Ash Warden plays his own hand with readable heuristics — watch which lane he
  feeds, and counter it. Three difficulties: **Ember** (26 life), **Flame** (30),
  **Inferno** (34, with a harder deck).

## Controls

| Input | Action |
| --- | --- |
| Mouse | Click a card, then click a glowing lane (click an untargeted spell twice to cast) |
| `1`–`8` | Pick a card from your hand |
| `Q` / `W` / `E` | Choose Left / Center / Right lane |
| `Space` / `Enter` | End turn (`Enter` also casts a selected untargeted spell) |
| `H` or `Esc` | Help / pause |
| `M` | Mute |

## Run it

Static files, no build step. Serve the `game/` folder with anything, or use the
bundled server (Node 22):

```sh
node serve.ts        # then open http://localhost:8080/
```

Useful URLs: `?seed=7` replays a deterministic shuffle; `?shot=title|table|win|loss`
stages the screenshot states through the same rendering code as normal play.

## Layout

- `game/index.html` — page shell; `game/style.css` — table, cards, overlays
- `game/src/cards.js` — the 28-card pool, keywords, deck recipes, difficulties
- `game/src/engine.js` — match state, energy, lane combat, fatigue, the Warden's AI
- `game/src/render.js` — state → DOM (cards, heroes, lanes, title / win / loss screens)
- `game/src/audio.js` — WebAudio synth sound effects, no audio files
- `game/src/main.js` — input, turn orchestration, ember particles, screenshot staging
- `main.ts` — make.fun hand-in: copies `game/` + `screenshots/` out, writes `dossier.json`
- `screenshots/` — real browser renders of the game (see `shots.json`)

## License

MIT — see [LICENSE](LICENSE).
