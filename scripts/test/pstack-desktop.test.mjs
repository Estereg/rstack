import assert from 'node:assert/strict';
import {copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {spawnSync} from 'node:child_process';
import test from 'node:test';
import {fileURLToPath} from 'node:url';

test('desktop serves pstack documents through MCP without accepting arbitrary paths', () => {
  const requests = [
    {id: 1, method: 'initialize', params: {protocolVersion: '2025-06-18'}},
    {method: 'notifications/initialized'},
    {id: 2, method: 'tools/list'},
    {id: 3, method: 'tools/call', params: {name: 'list_workflows'}},
    {id: 4, method: 'tools/call', params: {name: 'read_workflow', arguments: {path: 'skills/poteto-mode/SKILL.md'}}},
    {id: 5, method: 'tools/call', params: {name: 'read_workflow', arguments: {path: '../.git/config'}}},
  ];
  const child = spawnSync(process.execPath, [fileURLToPath(new URL('../../mcp/pstack-desktop.mjs', import.meta.url))], {
    input: requests.map(request => JSON.stringify({jsonrpc: '2.0', ...request})).join('\n') + '\n',
    encoding: 'utf8',
    timeout: 5000,
  });
  assert.equal(child.status, 0, child.stderr);
  const responses = child.stdout.trim().split('\n').map(line => JSON.parse(line));
  assert.deepEqual(responses.map(response => response.id), [1, 2, 3, 4, 5]);
  assert.equal(responses[0].result.protocolVersion, '2025-06-18');
  assert.deepEqual(responses[1].result.tools.map(tool => tool.name), ['list_workflows', 'read_workflow']);
  assert.match(responses[2].result.content[0].text, /^agents\/poteto-agent\.md$/m);
  assert.match(responses[3].result.content[0].text, /^# Poteto mode$/m);
  assert.equal(responses[4].result.isError, true);
});

test('desktop does not list local files outside the tracked workflow library', t => {
  const dir = mkdtempSync(join(tmpdir(), 'rstack-desktop-test-'));
  t.after(() => rmSync(dir, {recursive: true, force: true}));
  mkdirSync(join(dir, 'skills'));
  mkdirSync(join(dir, 'mcp'));
  const server = join(dir, 'mcp/pstack-desktop.mjs');
  copyFileSync(fileURLToPath(new URL('../../mcp/pstack-desktop.mjs', import.meta.url)), server);
  writeFileSync(join(dir, 'skills/published.md'), '# Published');
  writeFileSync(join(dir, 'skills/local.md'), '# Local-only notes');
  mkdirSync(join(dir, 'agents'));
  mkdirSync(join(dir, 'docs/guide'), {recursive: true});
  mkdirSync(join(dir, 'docs/harness'));
  for (const args of [['init', '-q'], ['add', 'skills/published.md']]) {
    assert.equal(spawnSync('git', args, {cwd: dir}).status, 0);
  }
  const child = spawnSync(process.execPath, [server], {
    input: JSON.stringify({jsonrpc: '2.0', id: 1, method: 'tools/call', params: {name: 'list_workflows'}}) + '\n',
    encoding: 'utf8',
    timeout: 5000,
  });
  assert.equal(child.status, 0, child.stderr);
  assert.equal(JSON.parse(child.stdout).result.content[0].text, 'skills/published.md');
});
