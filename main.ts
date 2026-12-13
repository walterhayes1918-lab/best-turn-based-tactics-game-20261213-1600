// GRAVITY KNIGHTS — make.fun entry point.
//
// The game is a single self-contained page under game/ plus four
// screenshots. This script refreshes the output folder with both
// (clearing only the entries inside it, never the folder itself)
// and asks the vendored helper to build the judging dossier.

import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";

const here = dirname(fileURLToPath(import.meta.url));
const out = resolve(process.env.MAKEFUN_OUTPUT_DIR || "/output");

if (out === here || out.startsWith(here + sep)) {
  console.error("Output directory must live outside the repository: " + out);
  process.exit(1);
}

mkdirSync(out, { recursive: true });
for (const entry of readdirSync(out)) {
  rmSync(join(out, entry), { recursive: true, force: true });
}

for (const part of ["game", "screenshots"]) {
  const from = join(here, part);
  if (!existsSync(from)) {
    console.error("Missing required directory: " + from);
    process.exit(1);
  }
  cpSync(from, join(out, part), { recursive: true });
}

const dossier = await buildDossier(out, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
});

const dossierFile = join(out, "dossier.json");
if (!existsSync(dossierFile) && dossier !== undefined) {
  const body =
    typeof dossier === "string" ? dossier
    : ArrayBuffer.isView(dossier) ? new TextDecoder().decode(dossier as ArrayBufferView)
    : JSON.stringify(dossier, null, 2);
  writeFileSync(dossierFile, body.endsWith("\n") ? body : body + "\n");
}
if (!existsSync(dossierFile)) {
  console.error("No dossier.json was produced; failing the build.");
  process.exit(1);
}
console.log("GRAVITY KNIGHTS built into " + out);
console.log("gravity rotates clockwise; walls anchor, spikes bite.");
