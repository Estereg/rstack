#!/usr/bin/env node
import {execFileSync} from 'node:child_process';
import {readFileSync, realpathSync} from 'node:fs';
import {isAbsolute, join, relative, sep} from 'node:path';
import {createInterface} from 'node:readline';
import {fileURLToPath} from 'node:url';

const root = realpathSync(fileURLToPath(new URL('../', import.meta.url)));
const tracked = execFileSync('git', ['ls-files', '-z', '--', 'skills', 'agents', 'docs/guide', 'docs/harness'], {
  cwd: root, encoding: 'utf8',
});
const files = new Set(tracked.split('\0').filter(name =>
  name.endsWith('.md') && !name.startsWith('skills/statechart/scripts/test/'),
));

function readWorkflow(name) {
  const path = realpathSync(join(root, name));
  const location = relative(root, path);
  if (isAbsolute(location) || location === '..' || location.startsWith(`..${sep}`)) {
    throw new Error('Workflow path leaves the checkout');
  }
  return readFileSync(path, 'utf8');
}

const tools = [
  {
    name: 'list_workflows',
    description: 'List the local rstack workflow documents, skills and agents.',
    inputSchema: {type: 'object', properties: {}, additionalProperties: false},
    annotations: {readOnlyHint: true},
  },
  {
    name: 'read_workflow',
    description: 'Read a path returned by list_workflows. Begin with skills/poteto-mode/SKILL.md.',
    inputSchema: {
      type: 'object', properties: {path: {type: 'string'}}, required: ['path'], additionalProperties: false,
    },
    annotations: {readOnlyHint: true},
  },
];
const versions = ['2025-11-25', '2025-06-18', '2025-03-26', '2024-11-05'];
const content = text => ({content: [{type: 'text', text}]});

for await (const line of createInterface({input: process.stdin})) {
  let message;
  try {
    message = JSON.parse(line);
  } catch {
    console.log(JSON.stringify({jsonrpc: '2.0', id: null, error: {code: -32700, message: 'Parse error'}}));
    continue;
  }
  if (!message || message.jsonrpc !== '2.0' || typeof message.method !== 'string') {
    console.log(JSON.stringify({jsonrpc: '2.0', id: null, error: {code: -32600, message: 'Invalid request'}}));
    continue;
  }
  if (!Object.hasOwn(message, 'id')) continue;
  const {id, method, params} = message;
  const reply = {jsonrpc: '2.0', id};
  try {
    switch (method) {
      case 'initialize':
        reply.result = {
          protocolVersion: versions.includes(params?.protocolVersion) ? params.protocolVersion : versions[0],
          capabilities: {tools: {}},
          serverInfo: {name: 'rstack-pstack', version: '1.0.0'},
        };
        break;
      case 'ping':
        reply.result = {};
        break;
      case 'tools/list':
        reply.result = {tools};
        break;
      case 'tools/call': {
        if (params?.name === 'list_workflows') {
          reply.result = content([...files.keys()].sort().join('\n'));
        } else if (params?.name === 'read_workflow' && files.has(params.arguments?.path)) {
          reply.result = content(readWorkflow(params.arguments.path));
        } else {
          reply.result = {...content('Unknown tool or workflow path.'), isError: true};
        }
        break;
      }
      default:
        reply.error = {code: -32601, message: 'Method not found'};
    }
  } catch {
    reply.error = {code: -32603, message: 'Unable to read the workflow document'};
  }
  console.log(JSON.stringify(reply));
}
