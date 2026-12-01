// The package loads from both module systems (diosc-ai#1715 P0). The DioscHub hub is a CommonJS
// webpack bundle that loads this package with require(), which works on Node 20.19+ / 22.12+
// (require(esm)) only when the exports map has a condition require() matches.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const EXPECTED = ['createMcpServer', 'MemoryArtifactStore', 'RedisArtifactStore', 'HubBindError'];

function load(kind: 'cjs' | 'esm'): string[] {
  const code =
    kind === 'cjs'
      ? "const m = require('@dioschub/mcp-server'); process.stdout.write(JSON.stringify(Object.keys(m)))"
      : "const m = await import('@dioschub/mcp-server'); process.stdout.write(JSON.stringify(Object.keys(m)))";
  const args = kind === 'cjs' ? ['-e', code] : ['--input-type=module', '-e', code];
  return JSON.parse(execFileSync(process.execPath, args, { encoding: 'utf8' }));
}

test('require() from CommonJS returns the same named exports as import', () => {
  const cjs = load('cjs');
  const esm = load('esm');
  for (const name of EXPECTED) {
    assert.ok(cjs.includes(name), `require() is missing ${name}`);
    assert.ok(esm.includes(name), `import is missing ${name}`);
  }
});

test('the exports map keeps types and import, and adds a default condition last', () => {
  const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
  const entry = pkg.exports['.'];
  assert.deepEqual(Object.keys(entry), ['types', 'import', 'default']);
  assert.equal(entry.import, './dist/index.js');
  assert.equal(entry.default, './dist/index.js');
});
