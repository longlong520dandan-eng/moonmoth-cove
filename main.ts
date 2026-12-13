// Moonmoth Cove — hand-in program (Node 22, standard library only).
//
// The game itself is the static site in game/ (open game/index.html in a
// desktop browser; it runs fully offline). This program copies game/ and
// screenshots/ into the output directory and writes dossier.json there
// using the vendored make.fun library, so the scorer can verify exactly
// what was submitted.
//
// Local check:
//   MAKEFUN_OUTPUT_DIR=/tmp/fishing-out node main.ts
// In the grader's container the output directory defaults to /output.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoDir = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(outputDir, { recursive: true });
cpSync(join(repoDir, 'game'), join(outputDir, 'game'), { recursive: true });
mkdirSync(join(outputDir, 'screenshots'), { recursive: true });
if (existsSync(join(repoDir, 'screenshots'))) {
  cpSync(join(repoDir, 'screenshots'), join(outputDir, 'screenshots'), { recursive: true });
}

// The bounty's dossier caps: text excerpts up to 160 KiB, at most four
// screenshots of 256 KiB each, and generous bounds on the game tree.
const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

writeFileSync(join(outputDir, 'dossier.json'), buildDossier(outputDir, caps));
console.log(`Moonmoth Cove: wrote dossier.json to ${outputDir}`);
