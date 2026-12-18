// Emberfall Duel — make.fun hand-in program (Node 22, standard library only).
//
// The game is the game/ folder beside this file: plain static files a desktop browser
// loads offline (game/index.html plus its stylesheet and ES modules, no library, no
// network request). This program copies game/ and screenshots/ to /output (or
// MAKEFUN_OUTPUT_DIR outside the grader) and writes /output/dossier.json with the
// vendored make.fun library, under the scorer's caps. It runs twice in the grader and
// both runs write the same bytes: copies are verbatim and the dossier is deterministic.
//
// Play it locally:  node serve.ts   then open the printed address.
// Hand it in:       MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's own caps: dossier text 160 KiB, at most 4 screenshots of 256 KiB,
// game/ at most 993 entries and 48 MiB, paths at most 1000 bytes.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

// Fail loudly here, with the offending file named, rather than inside the grader:
// screenshots must be 3-4 images, each within the 256 KiB cap.
const shots = readdirSync(join(out, 'screenshots')).filter((name) => !name.startsWith('.')).sort();
if (shots.length < 3 || shots.length > caps.screenshots.max) {
  throw new Error(`screenshots/ holds ${shots.length} images; the entry needs 3 or 4`);
}
for (const name of shots) {
  const bytes = statSync(join(out, 'screenshots', name)).size;
  if (bytes > caps.screenshots.max_bytes) {
    throw new Error(`screenshots/${name} is ${bytes} bytes, over the ${caps.screenshots.max_bytes}-byte cap`);
  }
}

const dossier = buildDossier(out, caps);
writeFileSync(join(out, 'dossier.json'), dossier);
console.log(
  `Emberfall Duel handed in: game/ + ${shots.length} screenshots (${shots.join(', ')}) ` +
  `+ dossier.json (${Buffer.byteLength(dossier)} bytes) -> ${out}`,
);
