#!/usr/bin/env node
import {readdirSync, readFileSync} from 'node:fs';
import {join, relative} from 'node:path';
import {createInterface} from 'node:readline';
import {fileURLToPath} from 'node:url';

const root = new URL('../', import.meta.url);
const files = new Map();
for (const directory of ['skills/', 'agents/', 'docs/guide/', 'docs/harness/']) {
  for (const entry of readdirSync(new URL(directory, root), {recursive: true, withFileTypes: true})) {
    if (!entry.isFile() || !entry.name.endsWith('.md')) continue;
    const path = join(entry.parentPath, entry.name);
    const name = relative(fileURLToPath(root), path).replaceAll('\\', '/');
    if (name.split('/').some(component => component === 'node_modules' || component.startsWith('.'))) continue;
    if (name.startsWith('skills/statechart/scripts/test/')) continue;
    files.set(name, path);
  }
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
          reply.result = content(readFileSync(files.get(params.arguments.path), 'utf8'));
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
