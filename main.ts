// Starlight Survey — the hand-in program (Node 22, standard library only).
//
// It copies this repository's game/ and screenshots/ into the output
// directory and writes /output/dossier.json with the vendored make.fun
// library, so the gate can check the entry and the judge can read it.
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// The program must run twice and write the same bytes both times; it does
// nothing time-dependent, so it does.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { lstatSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The caps the scorer enforces (see the kit's RULES.txt): the dossier text
// is capped at 160 KiB, at most 4 screenshots of 256 KiB each, game/ holds
// at most 993 files totalling 48 MiB, and no path under game/ is over
// 1,000 bytes. buildDossier refuses anything over them; the report below
// lists every refusal instead of only the first.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  for (const line of listRefusals(out, caps)) console.error(line);
  process.exitCode = 1;
}

// ---- refusal report -------------------------------------------------------

function fmt(n: number): string {
  return n.toLocaleString('en-US');
}

function isDir(path: string): boolean {
  try {
    return lstatSync(path).isDirectory();
  } catch {
    return false;
  }
}

function readDir(path: string, shown: string, found: string[]): { name: string; isDirectory(): boolean }[] {
  try {
    return readdirSync(path, { withFileTypes: true });
  } catch {
    found.push(`dossier: ${shown} cannot be read`);
    return [];
  }
}

/** Walk `dir` and collect every dossier refusal, one line each. */
function listRefusals(outDir: string, caps: DossierCaps): string[] {
  const found: string[] = [];
  const gameDir = join(outDir, 'game');
  const shotDir = join(outDir, 'screenshots');

  let fileCount = 0;
  let byteTotal = 0;
  const walk = (dir: string, rel: string) => {
    for (const entry of readDir(dir, rel || 'game', found)) {
      const childRel = rel ? `${rel}/${entry.name}` : entry.name;
      if (Buffer.byteLength(childRel, 'utf8') > caps.game_path_max_bytes) {
        found.push(`dossier cap: game/${childRel} path is ${fmt(Buffer.byteLength(childRel, 'utf8'))} bytes, over ${fmt(caps.game_path_max_bytes)}`);
      }
      if (entry.isDirectory()) {
        fileCount += 1;
        walk(join(dir, entry.name), childRel);
      } else {
        fileCount += 1;
        try {
          byteTotal += lstatSync(join(dir, entry.name)).size;
        } catch {
          found.push(`dossier: game/${childRel} cannot be read`);
        }
      }
    }
  };
  walk(gameDir, '');
  if (fileCount > caps.game_max_files) {
    found.push(`dossier cap: game holds ${fmt(fileCount)} files, over ${fmt(caps.game_max_files)}`);
  }
  if (byteTotal > caps.game_max_bytes) {
    found.push(`dossier cap: game totals ${fmt(byteTotal)} bytes, over ${fmt(caps.game_max_bytes)}`);
  }

  const indexSize = (() => {
    try {
      return lstatSync(join(gameDir, 'index.html')).size;
    } catch {
      found.push('dossier: game/index.html is missing');
      return 0;
    }
  })();
  if (indexSize > 1048576) {
    found.push(`dossier cap: game/index.html is ${fmt(indexSize)} bytes, over 1,048,576`);
  }

  for (const entry of readDir(shotDir, 'screenshots', found)) {
    if (entry.isDirectory()) continue;
    if (/^[.]/.test(entry.name)) continue;
    const size = lstatSync(join(shotDir, entry.name)).size;
    if (size > caps.screenshots.max_bytes) {
      found.push(`dossier cap: screenshots/${entry.name} is ${fmt(size)} bytes, over ${fmt(caps.screenshots.max_bytes)}`);
    }
  }
  const shots = readDir(shotDir, 'screenshots', found).filter((e) => !/^[.]/.test(e.name) && !e.isDirectory());
  if (shots.length > caps.screenshots.max) {
    found.push(`dossier cap: ${shots.length} screenshots, over ${caps.screenshots.max}`);
  }
  if (shots.length < 3) {
    found.push(`dossier: ${shots.length} screenshots, need 3 or 4`);
  }

  if (!isDir(gameDir)) found.push('dossier: game/ is missing');
  return found.length ? found : ['dossier: buildDossier refused the entry (see its error above)'];
}
