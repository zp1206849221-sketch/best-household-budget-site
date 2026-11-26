// HearthLedger — the hand-in program, rewritten by hand for the post-open revision.
//
// What this program is for: the entry is a plain static site living in app/ (HTML, CSS and
// ES modules, no build step, nothing fetched from the network). My job here is only to hand
// it in — copy app/ and screenshots/ into the output directory, then ask the vendored
// make.fun library to write dossier.json over the result. The vendor file
// (vendor/makefun-frontend.ts) is compared byte for byte by the scorer, so it is imported
// exactly as shipped and never touched.
//
// How to run it:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// With no MAKEFUN_OUTPUT_DIR the output goes to /output, which is where the grader looks.
//
// I copy file by file instead of with one recursive copy call, on purpose: every file is
// hashed before and after the copy, so a truncated or half-written hand-in fails loudly
// here instead of being discovered by the scorer.

import { createHash } from 'node:crypto';
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-frontend.ts';

// — Paths —

const repoDir = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The caps come from the kit's RULES.txt and are the scorer's own: dossier text is capped,
// at most 4 screenshots of at most 256 KiB each, and app/ may hold at most 993 entries and
// 16 MiB in total. buildDossier refuses anything past them, which is what we want.
const DOSSIER_CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  app_max_files: 993,
  app_max_bytes: 16777216,
};

// — Small helpers —

function fail(message: string): never {
  console.error(`main.ts: ${message}`);
  process.exit(1);
}

function sha256(bytes: Buffer): string {
  return createHash('sha256').update(bytes).digest('hex');
}

// Every file under dir, as paths relative to dir, in a stable sorted order so the copy
// (and its log) is the same on every run. Directories themselves are not listed; the copy
// recreates them as needed.
function listFiles(dir: string): string[] {
  const found: string[] = [];
  const walk = (current: string) => {
    for (const name of readdirSync(current).sort()) {
      const full = join(current, name);
      if (statSync(full).isDirectory()) walk(full);
      else found.push(relative(dir, full));
    }
  };
  walk(dir);
  return found;
}

// Copy every file from srcDir to dstDir, verifying each one afterwards: the copy must hash
// to exactly what the source hashed to, or the whole hand-in stops. Returns what was moved
// so the caller can log it.
function copyTreeVerified(srcDir: string, dstDir: string): { files: number; bytes: number } {
  let files = 0;
  let bytes = 0;
  for (const rel of listFiles(srcDir)) {
    const from = join(srcDir, rel);
    const to = join(dstDir, rel);
    mkdirSync(dirname(to), { recursive: true });
    const before = readFileSync(from);
    copyFileSync(from, to);
    const after = readFileSync(to);
    if (after.length !== before.length || sha256(after) !== sha256(before)) {
      fail(`copy of ${rel.split(sep).join('/')} did not survive verification`);
    }
    files += 1;
    bytes += before.length;
  }
  return { files, bytes };
}

// — The hand-in itself —

function main(): void {
  const appSrc = join(repoDir, 'app');
  if (!existsSync(appSrc)) fail('app/ is missing — there is no site to hand in');
  mkdirSync(outDir, { recursive: true });

  // 1. The site.
  const app = copyTreeVerified(appSrc, join(outDir, 'app'));
  console.log(`app/: ${app.files} files, ${app.bytes} bytes, copied and verified`);

  // 2. The screenshots. The output folder is created either way (the dossier builder
  //    expects it to exist); the pictures themselves are copied when the repo has them.
  const shotsSrc = join(repoDir, 'screenshots');
  const shotsDst = join(outDir, 'screenshots');
  mkdirSync(shotsDst, { recursive: true });
  if (existsSync(shotsSrc)) {
    const shots = copyTreeVerified(shotsSrc, shotsDst);
    console.log(`screenshots/: ${shots.files} files, ${shots.bytes} bytes, copied and verified`);
  } else {
    console.log('screenshots/: none in the repo, empty folder handed in');
  }

  // 3. The dossier, written by the vendored library over the copied tree.
  const dossierPath = join(outDir, 'dossier.json');
  writeFileSync(dossierPath, buildDossier(outDir, DOSSIER_CAPS));

  // Read it back and prove it is well-formed JSON before declaring success — a dossier
  // that does not parse is worth nothing to anyone downstream.
  const written = readFileSync(dossierPath);
  try {
    JSON.parse(written.toString('utf8'));
  } catch {
    fail('dossier.json was written but does not parse as JSON');
  }
  console.log(`dossier.json: ${written.length} bytes, parses cleanly`);
  console.log(`hand-in complete: ${outDir}`);
}

main();
