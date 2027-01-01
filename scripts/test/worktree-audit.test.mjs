import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdirSync, mkdtempSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import test from 'node:test';
import {fileURLToPath} from 'node:url';

test('the worktree audit matches literal paths and finds transcripts with spaces', t => {
  const dir = mkdtempSync(join(tmpdir(), 'rstack-worktree-'));
  t.after(() => rmSync(dir, {recursive: true, force: true}));
  const main = join(dir, 'main checkout');
  const child = join(dir, 'review [one]');
  const bin = join(dir, 'bin');
  mkdirSync(bin);
  writeFileSync(join(bin, 'gh'), '#!/bin/sh\nexit 1\n', {mode: 0o755});
  writeFileSync(join(bin, 'origin'), '#!/bin/sh\nexit 1\n', {mode: 0o755});
  writeFileSync(join(bin, 'rg'), '#!/bin/sh\nexit 127\n', {mode: 0o755});
  execFileSync('git', ['init', '-q', main]);
  const git = (...args) => execFileSync('git', ['-C', main, ...args]);
  git('-c', 'user.name=Test', '-c', 'user.email=test@example.test', 'commit', '-qm', 'base', '--allow-empty');
  git('worktree', 'add', '-qb', 'review', child);
  const chats = join(dir, '.cursor', 'projects', main.slice(1).replaceAll('/', '-'), 'agent-transcripts');
  mkdirSync(chats, {recursive: true});
  writeFileSync(join(chats, 'review chat.jsonl'), JSON.stringify({cwd: child}));
  const audit = fileURLToPath(new URL('../../skills/poteto-mode/scripts/worktree-audit.sh', import.meta.url));
  const result = execFileSync('bash', [audit, '-b', 'HEAD', main], {
    encoding: 'utf8',
    env: {...process.env, HOME: dir, PATH: `${bin}:${process.env.PATH}`},
  });
  assert.ok(result.split('\n').some(line => line.endsWith(`\tverify-recent-chat\t${child}`)), result);
});
