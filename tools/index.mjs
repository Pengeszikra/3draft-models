#!/usr/bin/env node
// Builds index.json from the .3draft files themselves, so nobody writes the catalogue by hand.
//
//   node tools/index.mjs           write index.json
//   node tools/index.mjs --check   only check that index.json is up to date (exit 1 if not: the CI runs this)
//
// Every *.3draft in the repository root and in its folders (not authoring/, not dot folders, nothing .gitignore leaves out) is read and checked: it must be
// JSON with a `format`. Its entry:
//   kind   from the format: 3draft-scene → scene, 3draft-game → game, 3draft-sky → sky, spider-build-tutorial → story
//   value  the name the programs use: scene `name` (`folder/name` in a folder), `game:name` (the file `name-game.3draft`),
//          `sky:name` (`name-sky.3draft`), `story:name` (`name-story.3draft`)
//   label  kept from the old index when the file was there before (a hand-written label wins); else the file's own `name`,
//          `title` or `metadata.title`, else the file name
//   group  a folder's name (modular-characters → "modular characters"), or the games', skies' or stories' group
//   bytes  the size; version: the file's own `version` (for a later format change: the readers can pick what they know)
// aliases.json holds the old names of renamed models ({ old value: new value }): the index carries it as `aliases`, so old
// links still open (the programs look a missing name up there; the Pages workflow also serves the old file names).
// Order: the root's scenes, the folders' scenes, then games, skies, stories; by value inside (case does not count).
import { readdirSync, readFileSync, statSync, writeFileSync, existsSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

export const ROOT = fileURLToPath(new URL('..', import.meta.url));
const SKIP = new Set(['authoring', 'tools', 'node_modules']);
const KIND = { '3draft-scene': 'scene', '3draft-game': 'game', '3draft-sky': 'sky', 'spider-build-tutorial': 'story' };
const GROUP = { game: 'games (format 3draft-game)', sky: 'sky catalogues (format 3draft-sky: sky.md)', story: 'stories' };
const ORDER = { scene: 0, game: 2, sky: 3, story: 4 };
const HEAD = {
  format: '3draft-models',
  version: 1,
  base: 'https://pengeszikra.github.io/3draft-models/',
  about: 'Shared 3Draft models for Spider Paint, spi3der and the Rust ports. Every file is JSON with a "format" field; the extension is .3draft.',
};

/** Every .3draft file under root (relative paths, `/` separated), except what .gitignore leaves out (_locals/ and the like). */
export const modelFiles = (root = ROOT) => {
  const out = [];
  try {
    const listed = execFileSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard', '--', '*.3draft'], { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 1 << 26 });
    for (const f of listed.split('\0')) {
      const parts = f.split('/');
      if (!f || parts.some((n, i) => n.startsWith('.') || (i < parts.length - 1 && SKIP.has(n))) || !existsSync(join(root, f))) continue;
      out.push(f);
    }
    return [...new Set(out)];
  } catch {} // not a git checkout: every file below
  const walk = (dir) => {
    for (const name of readdirSync(dir)) {
      if (name.startsWith('.') || SKIP.has(name)) continue;
      const p = join(dir, name);
      if (statSync(p).isDirectory()) walk(p);
      else if (name.endsWith('.3draft')) out.push(relative(root, p).split(sep).join('/'));
    }
  };
  walk(root);
  return out;
};

const stem = (file) => file.slice(file.lastIndexOf('/') + 1).replace(/\.3draft$/, '');
const folder = (file) => (file.includes('/') ? file.slice(0, file.lastIndexOf('/')) : '');

/** One file's entry (old: its entry in the old index, if any). Throws on a file that is not a model. */
export const entryOf = (root, file, old = null) => {
  const bytes = statSync(join(root, file)).size;
  let d;
  try {
    d = JSON.parse(readFileSync(join(root, file), 'utf8'));
  } catch (e) {
    throw new Error(`${file}: not JSON (${e.message})`);
  }
  const kind = KIND[d?.format];
  if (!kind) throw new Error(`${file}: unknown format ${JSON.stringify(d?.format)} (one of ${Object.keys(KIND).join(', ')})`);
  const s = stem(file), dir = folder(file);
  const value = kind === 'scene' ? (dir ? `${dir}/${s}` : s) : `${kind}:${s.replace(new RegExp(`-${kind === 'story' ? 'story' : kind}$`), '')}`;
  const own = d.name ?? d.title ?? d.metadata?.title;
  const label = old?.label ?? (typeof own === 'string' && own.trim() ? (kind === 'story' && !/^story/i.test(own) ? `Story: ${own}` : own) : s);
  const group = old?.group ?? (kind !== 'scene' ? GROUP[kind] : dir ? dir.replace(/[-_/]+/g, ' ') : undefined);
  return { value, label, file, kind, bytes, ...(group ? { group } : {}), ...(Number.isFinite(d.version) ? { version: d.version } : {}) };
};

const sortKey = (e) => [ORDER[e.kind] + (e.kind === 'scene' && e.file.includes('/') ? 1 : 0), e.value.toLowerCase()];

/** The whole index, from the files; the old index gives the labels and groups it already had. */
export const buildIndex = (root = ROOT) => {
  const path = join(root, 'index.json');
  const old = existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : {};
  const byFile = new Map((old.scenes ?? []).map((e) => [e.file, e]));
  const errors = [];
  const scenes = [];
  for (const f of modelFiles(root)) {
    try {
      scenes.push(entryOf(root, f, byFile.get(f)));
    } catch (e) {
      errors.push(e.message);
    }
  }
  scenes.sort((a, b) => {
    const [x, y] = [sortKey(a), sortKey(b)];
    return x[0] - y[0] || (x[1] < y[1] ? -1 : x[1] > y[1] ? 1 : 0);
  });
  const values = new Map();
  for (const e of scenes) {
    if (values.has(e.value)) errors.push(`${e.file} and ${values.get(e.value)} would both be "${e.value}"`);
    values.set(e.value, e.file);
  }
  const aliasFile = join(root, 'aliases.json');
  const aliases = existsSync(aliasFile) ? JSON.parse(readFileSync(aliasFile, 'utf8')) : {};
  for (const [was, now] of Object.entries(aliases)) {
    if (values.has(was)) errors.push(`aliases.json: "${was}" is also a model of its own`);
    if (!values.has(now)) errors.push(`aliases.json: "${was}" points to "${now}", which is not in the library`);
  }
  const index = { ...HEAD, base: old.base ?? HEAD.base, about: old.about ?? HEAD.about, scenes, ...(Object.keys(aliases).length ? { aliases } : {}) };
  return { index, old, errors };
};

/** What changed between two indexes: { added, removed, changed } (file names). */
export const diff = (a, b) => {
  const A = new Map((a.scenes ?? []).map((e) => [e.file, e])), B = new Map((b.scenes ?? []).map((e) => [e.file, e]));
  return {
    added: [...B.keys()].filter((f) => !A.has(f)),
    removed: [...A.keys()].filter((f) => !B.has(f)),
    changed: [...B.keys()].filter((f) => A.has(f) && JSON.stringify(A.get(f)) !== JSON.stringify(B.get(f))),
  };
};

export const text = (index) => JSON.stringify(index, null, 2) + '\n';

if (import.meta.url === `file://${process.argv[1]}` || fileURLToPath(import.meta.url) === process.argv[1]) {
  const check = process.argv.includes('--check');
  const { index, old, errors } = buildIndex();
  if (errors.length) {
    console.error(errors.map((e) => `index: ${e}`).join('\n'));
    process.exit(1);
  }
  const now = text(index), was = existsSync(join(ROOT, 'index.json')) ? readFileSync(join(ROOT, 'index.json'), 'utf8') : '';
  const d = diff(old, index);
  if (check) {
    if (now !== was) {
      console.error(`index.json is not up to date (added ${d.added.length}, removed ${d.removed.length}, changed ${d.changed.length}): npm run index`);
      process.exit(1);
    }
    console.log(`index.json: up to date (${index.scenes.length} models)`);
  } else {
    writeFileSync(join(ROOT, 'index.json'), now);
    console.log(`index.json: ${index.scenes.length} models` + (now === was ? ' (no change)' : ` · added ${d.added.join(', ') || '–'} · removed ${d.removed.join(', ') || '–'} · changed ${d.changed.join(', ') || '–'}`));
  }
}
