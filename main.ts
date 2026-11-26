// HearthLedger — the program that hands the site in.
//
// The site itself is the plain static folder app/ beside this file: HTML, CSS and ES modules a
// browser opens with no build step and no network. This program copies app/ and screenshots/
// into the output directory and writes dossier.json there with the vendored make.fun library
// (vendor/makefun-frontend.ts, left byte for byte as the kit ships it — the scorer rebuilds the
// dossier with its own copy and compares).
//
// Run it the way the grader does, or locally with an output directory of your choosing:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-frontend.ts';

const repoDir = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(outDir, { recursive: true });
cpSync(join(repoDir, 'app'), join(outDir, 'app'), { recursive: true });
mkdirSync(join(outDir, 'screenshots'), { recursive: true });
if (existsSync(join(repoDir, 'screenshots'))) {
  cpSync(join(repoDir, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });
}

// The caps are the scorer's own (see the kit's RULES.txt): the dossier text is capped, there may
// be at most 4 screenshots of at most 256 KiB each, and app/ may hold at most 993 entries and
// 16 MiB. buildDossier refuses anything past them, which is what we want at hand-in time.
writeFileSync(
  join(outDir, 'dossier.json'),
  buildDossier(outDir, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    app_max_files: 993,
    app_max_bytes: 16777216,
  }),
);
