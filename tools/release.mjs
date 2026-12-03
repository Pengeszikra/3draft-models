#!/usr/bin/env node
// One command after working on the models: brings the checkout up to date, rebuilds index.json from the files, puts the big
// files into Git LFS, commits and pushes. GitHub Pages then serves the new library in a minute or two.
//
//   npm run release                    (node tools/release.mjs)
//   npm run release -- -m "message"    with your own commit message (else: what was added, removed, changed)
//   npm run release -- --dry           only tell what it would do
//   npm run release -- --no-push       commit, but do not push
//
// Big files: GitHub refuses a plain git file over 100 MB, so every model over LFS_MB (95 MB) is tracked by Git LFS (2 GB a
// file on the free plan); the Pages workflow (.github/workflows/pages.yml) checks them out as real files. The published site
// may be at most 1 GB: the release warns from 900 MB.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, existsSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, buildIndex, modelFiles, diff, text } from './index.mjs';

const LFS_MB = 95;
const SITE_WARN_MB = 900;
const args = process.argv.slice(2);
const dry = args.includes('--dry');
let push = !args.includes('--no-push');
const mi = args.findIndex((a) => a === '-m' || a === '--message');
const message = mi >= 0 ? args[mi + 1] : null;

const git = (...a) => execFileSync('git', a, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
const say = (m) => console.log(`release: ${m}`);
const fail = (m) => {
  console.error(`release: ${m}`);
  process.exit(1);
};
const mb = (b) => `${(b / 1048576).toFixed(1)} MB`;

// 1. the newest state from GitHub first (your own changes are kept: --autostash)
let upstream = true;
try {
  git('rev-parse', '--abbrev-ref', '@{u}');
} catch {
  upstream = false;
  say('this branch follows no GitHub branch: no pull, no push');
}
if (!dry && upstream) {
  try {
    git('pull', '--rebase', '--autostash');
  } catch (e) {
    fail(`git pull did not go through: ${e.stderr || e.message}\nsort it out (git status), then run the release again`);
  }
}

// 2. the index, from the files
if (!upstream) push = false;
const { index, old, errors } = buildIndex();
if (errors.length) fail(`fix these first:\n  ${errors.join('\n  ')}`);
const d = diff(old, index);

// 3. the big files into Git LFS
const sizes = new Map(modelFiles().map((f) => [f, statSync(join(ROOT, f)).size]));
const big = [...sizes].filter(([, b]) => b > LFS_MB * 1048576).map(([f]) => f);
const attrs = existsSync(join(ROOT, '.gitattributes')) ? readFileSync(join(ROOT, '.gitattributes'), 'utf8') : '';
const untracked = big.filter((f) => !attrs.split('\n').some((l) => l.split(/\s+/)[0] === f.replace(/ /g, '[[:space:]]') && l.includes('filter=lfs')));
if (untracked.length) {
  try {
    git('lfs', 'version');
  } catch {
    fail(`these are over ${LFS_MB} MB and need Git LFS, which is not installed:\n  ${untracked.map((f) => `${f} (${mb(sizes.get(f))})`).join('\n  ')}\ninstall it (macOS: brew install git-lfs · Debian/Ubuntu: apt install git-lfs · Windows: it comes with Git for Windows), run git lfs install once, then the release again`);
  }
}
const total = [...sizes.values()].reduce((a, b) => a + b, 0);
if (total > SITE_WARN_MB * 1048576) say(`warning: the models are ${mb(total)} together; GitHub Pages serves at most 1 GB a site`);

if (dry) {
  say(`index.json: ${index.scenes.length} models · added ${d.added.join(', ') || '–'} · removed ${d.removed.join(', ') || '–'} · changed ${d.changed.join(', ') || '–'}`);
  if (untracked.length) say(`would put into Git LFS: ${untracked.join(', ')}`);
  say(`would commit${push ? ' and push' : ''}: ${git('status', '--short') || '(nothing else)'}`.replace(/\n/g, '\n  '));
  process.exit(0);
}

for (const f of untracked) {
  git('lfs', 'track', '--filename', f);
  say(`${f} (${mb(sizes.get(f))}) goes into Git LFS`);
}
writeFileSync(join(ROOT, 'index.json'), text(index));

// 4. commit and push
git('add', '-A');
if (untracked.length) git('add', '--renormalize', '.');
const staged = git('diff', '--cached', '--name-only');
if (!staged) {
  say('nothing to release: no change since the last commit');
  if (push && git('rev-list', '--count', '@{u}..HEAD') !== '0') git('push'), say('pushed the commits that were waiting');
  process.exit(0);
}
const list = (xs) => (xs.length > 6 ? `${xs.slice(0, 5).join(', ')} and ${xs.length - 5} more` : xs.join(', '));
const auto = [d.added.length && `+ ${list(d.added)}`, d.removed.length && `− ${list(d.removed)}`, d.changed.length && `~ ${list(d.changed)}`].filter(Boolean).join(' · ') || 'models and files';
git('commit', '-m', message ?? `models: ${auto}`.slice(0, 600));
say(`committed: ${message ?? auto}`);
if (push) {
  try {
    git('push');
  } catch (e) {
    fail(`the push did not go through: ${e.stderr || e.message}`);
  }
  say('pushed; GitHub Pages serves it in a minute or two: https://pengeszikra.github.io/3draft-models/index.json');
}
