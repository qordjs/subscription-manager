#!/usr/bin/env node
// Verification gate for Claude Code (Stop hook) and manual use.
//
//   Manual:     node scripts/verify.mjs          (checks every target)
//   Stop hook:  node scripts/verify.mjs --hook   (checks only targets with changed files)
//
// In hook mode:
//   - exit 2 + stderr  -> Claude is told the failure and keeps working
//   - exit 0           -> Claude may finish
//   - The same working tree is not re-checked after it has passed once.
//   - After MAX_BLOCKS consecutive failures it stops blocking and lets Claude report.
//
// Edit TARGETS for another project.

import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const isWin = process.platform === 'win32';
const TARGETS = [
  { name: 'api', dir: 'api', commands: [isWin ? '.\\gradlew.bat test' : './gradlew test'] },
  { name: 'web', dir: 'web', commands: ['npm run build', 'npm run lint', 'npm test'] },
];
const MAX_BLOCKS = 3;
const TAIL_LINES = 60;

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const hookMode = process.argv.includes('--hook');

function readHookInput() {
  if (!hookMode) return {};
  try { return JSON.parse(readFileSync(0, 'utf8') || '{}'); } catch { return {}; }
}

function changedFiles() {
  const r = spawnSync('git', ['status', '--porcelain', '-uall'], { cwd: root, encoding: 'utf8' });
  if (r.status !== 0) return null;
  return r.stdout.split('\n').filter(Boolean).map((l) => l.slice(3).replace(/^"|"$/g, '').split(' -> ').pop());
}

function fingerprint(files) {
  const h = createHash('sha1');
  for (const f of files.sort()) {
    h.update(f);
    try { h.update(String(statSync(join(root, f)).mtimeMs)); } catch { h.update('deleted'); }
  }
  return h.digest('hex');
}

function run(cmd, cwd) {
  const r = spawnSync(cmd, { cwd, shell: true, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  const out = `${r.stdout || ''}${r.stderr || ''}`.trimEnd().split('\n');
  return { ok: r.status === 0, tail: out.slice(-TAIL_LINES).join('\n') };
}

const input = readHookInput();
const stateFile = join(tmpdir(), `claude-verify-${createHash('sha1').update(root).digest('hex').slice(0, 10)}-${input.session_id || 'manual'}.json`);
const state = existsSync(stateFile) ? JSON.parse(readFileSync(stateFile, 'utf8')) : { blocks: 0, passed: null };
const save = () => writeFileSync(stateFile, JSON.stringify(state));

let targets = TARGETS;
let fp = null;
if (hookMode) {
  const files = changedFiles();
  if (files === null) process.exit(0); // not a git repo: do nothing
  targets = TARGETS.filter((t) => files.some((f) => f.startsWith(`${t.dir}/`)));
  if (targets.length === 0) process.exit(0);
  fp = fingerprint(files.filter((f) => targets.some((t) => f.startsWith(`${t.dir}/`))));
  if (state.passed === fp) process.exit(0); // already verified this exact state
}

const failures = [];
for (const t of targets) {
  for (const cmd of t.commands) {
    const r = run(cmd, join(root, t.dir));
    console.error(`[verify] ${t.name}: ${cmd} -> ${r.ok ? 'PASS' : 'FAIL'}`);
    if (!r.ok) { failures.push({ t, cmd, tail: r.tail }); break; }
  }
}

if (failures.length === 0) {
  state.blocks = 0; state.passed = fp; save();
  process.exit(0);
}

const report = failures.map((f) => `## ${f.t.name}: \`${f.cmd}\` failed (cwd: ${f.t.dir}/)\n${f.tail}`).join('\n\n');

if (!hookMode) { console.error(report); process.exit(1); }

state.blocks += 1; save();
if (state.blocks > MAX_BLOCKS) {
  state.blocks = 0; save();
  process.exit(0); // stop blocking; global rules tell Claude to report the stuck point
}
console.error(`Verification failed (attempt ${state.blocks}/${MAX_BLOCKS}). Fix the cause and do not edit or delete existing tests to make them pass.\n\n${report}`);
process.exit(2);
