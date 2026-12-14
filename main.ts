// Sunpetal Push Parade — make.fun entry point.
// Copies the playable game and its screenshots into the output directory and
// writes the dossier the bounty harness reads. The output directory itself is
// never removed; only the entries inside it are cleared first.
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildDossier } from './vendor/makefun-game.ts';

const GAME_TITLE = 'Sunpetal Push Parade';
const here = new URL('.', import.meta.url).pathname;
const out = process.env.MAKEFUN_OUTPUT_DIR || '/output';

mkdirSync(out, { recursive: true });
for (const entry of readdirSync(out)) {
  rmSync(join(out, entry), { recursive: true, force: true });
}

cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

const dossier = buildDossier(out, { text_max_bytes: 4 * 1024 * 1024 });
writeFileSync(join(out, 'dossier.json'), dossier);
console.log(`${GAME_TITLE} written to ${out}`);
