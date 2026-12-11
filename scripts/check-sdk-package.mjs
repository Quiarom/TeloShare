import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

execFileSync('pnpm', ['--filter', '@teloshare/sdk', 'build'], {
  cwd: new URL('..', import.meta.url),
  stdio: 'inherit',
});

const output = execFileSync('npm', ['pack', '--dry-run', '--json'], {
  cwd: new URL('../packages/sdk', import.meta.url),
  encoding: 'utf8',
  stdio: ['ignore', 'pipe', 'pipe'],
});
const jsonStart = output.indexOf('[');
if (jsonStart < 0) throw new Error('npm pack did not emit JSON output');
const [pack] = JSON.parse(output.slice(jsonStart));
const files = new Set(pack.files.map(({ path }) => path));
const required = [
  'dist/index.js',
  'dist/index.d.ts',
  'dist/encryption.js',
  'dist/encryption.d.ts',
  'README.md',
  'LICENSE',
  'package.json',
];
const missing = required.filter((path) => !files.has(path));
if (missing.length) throw new Error(`package is missing required files: ${missing.join(', ')}`);
const forbidden = [...files].filter((path) => path.startsWith('tests/') || path.includes('.env'));
if (forbidden.length) throw new Error(`package includes forbidden files: ${forbidden.join(', ')}`);
const manifest = JSON.parse(readFileSync(new URL('../packages/sdk/package.json', import.meta.url), 'utf8'));
if (!manifest.repository?.url?.includes('github.com/Quiarom/TeloShare')) throw new Error('package repository metadata is incorrect');
if (manifest.license !== 'Apache-2.0') throw new Error('package license metadata must be Apache-2.0');
if (!manifest.keywords?.includes('verifiable-delivery')) throw new Error('package keywords are incomplete');
if (pack.size > 100_000) throw new Error(`package tarball is unexpectedly large: ${pack.size} bytes`);
console.log(`SDK package check passed: ${files.size} files, ${pack.size} bytes`);
