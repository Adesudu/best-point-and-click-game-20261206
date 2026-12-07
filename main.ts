// main.ts — hand-in program for "The Lantern Keeper's Last Night", entered
// in make.fun's best-point-and-click-game bounty (Node 22, standard library
// only). The game itself is plain static files under game/ (index.html plus
// ES modules, everything painted and synthesized in code, no network). This
// program copies game/ and screenshots/ into the output directory and
// writes dossier.json there with the kit's vendored buildDossier, so the
// judge reads exactly the screenshots and source this repository ships.
//
// The grader runs this twice in a sandbox with a read-only parent around
// /output, as an unprivileged user: so the output directory itself is never
// removed, only its contents are cleared, and both runs write identical
// bytes. Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier, DossierError, type DossierCaps } from "./vendor/makefun-game.ts";

const repoRoot = fileURLToPath(new URL(".", import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

// The gate's caps for this bounty: dossier text at most 160 KiB, at most 4
// screenshots of at most 256 KiB each, game/ at most 993 entries and 48 MiB
// with paths of at most 1000 bytes. Passing them to buildDossier makes a
// local run refuse exactly what the sealed gate would refuse.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function clearContents(dir: string): void {
  // Remove every child, never the directory itself: its parent may be
  // read-only in the grader, and deleting the directory would fail there.
  for (const child of readdirSync(dir)) {
    rmSync(join(dir, child), { recursive: true, force: true });
  }
}

function copyTree(from: string, to: string): void {
  mkdirSync(to, { recursive: true });
  cpSync(from, to, { recursive: true });
}

function countFiles(dir: string): number {
  let total = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    total += entry.isDirectory() ? countFiles(join(dir, entry.name)) : 1;
  }
  return total;
}

function handIn(): void {
  mkdirSync(outputDir, { recursive: true });
  clearContents(outputDir);

  copyTree(join(repoRoot, "game"), join(outputDir, "game"));
  if (existsSync(join(repoRoot, "screenshots"))) {
    copyTree(join(repoRoot, "screenshots"), join(outputDir, "screenshots"));
  } else {
    mkdirSync(join(outputDir, "screenshots"), { recursive: true });
  }

  const dossier = buildDossier(outputDir, caps);
  writeFileSync(join(outputDir, "dossier.json"), dossier);

  const gameFiles = countFiles(join(outputDir, "game"));
  const shots = readdirSync(join(outputDir, "screenshots"))
    .filter((name) => !name.startsWith("."))
    .sort();
  if (shots.length < 3 || shots.length > 4) {
    console.error(
      `main.ts: warning: ${shots.length} screenshots handed in; the gate wants 3 or 4, ` +
        "the first by name being the cover.",
    );
  }
  console.log(
    `handed in: ${gameFiles} game files, ${shots.length} screenshots ` +
      `(${shots.join(", ")}), dossier.json ${dossier.length} bytes -> ${outputDir}`,
  );
}

try {
  handIn();
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`main.ts: the dossier builder refused this entry: ${err.message}`);
    console.error("Check game/ and screenshots/ against the caps in this file, then run again.");
    process.exitCode = 1;
  } else {
    throw err;
  }
}
