import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const packageJson = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
const workflow = readFileSync(new URL('../.github/workflows/build.yml', import.meta.url), 'utf8');

test('Vite dependency range excludes releases before the patched 6.4.6 line', () => {
  assert.equal(packageJson.devDependencies.vite, '^6.4.6');
});

test('CI audits installed npm dependencies', () => {
  assert.match(workflow, /npm audit --audit-level=moderate/);
});
