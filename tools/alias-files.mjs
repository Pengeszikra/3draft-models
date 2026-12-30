#!/usr/bin/env node
// node tools/alias-files.mjs <site folder>: the published site also serves the renamed models under their old file names
// (aliases.json), so links and embeds made with the old addresses keep working. The repository itself holds no copies.
import { copyFileSync, existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const site = process.argv[2];
if (!site) throw new Error('usage: node tools/alias-files.mjs <site folder>');
const { scenes, aliases = {} } = JSON.parse(readFileSync(join(site, 'index.json'), 'utf8'));
const files = new Map(scenes.map((s) => [s.value, s.file]));
for (const [was, now] of Object.entries(aliases)) {
  const to = join(site, `${was}.3draft`);
  if (existsSync(to)) throw new Error(`${to} exists already`);
  copyFileSync(join(site, files.get(now)), to);
}
console.log(`alias-files: ${Object.keys(aliases).length} old names`);
