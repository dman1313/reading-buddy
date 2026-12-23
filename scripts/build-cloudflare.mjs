#!/usr/bin/env node
/*
 * Build the static frontend into dist/ for Cloudflare Workers Static Assets.
 * Run: node scripts/build-cloudflare.mjs
 * Only public browser files are copied. Backend code, secrets, docs and tests stay out.
 */
import { cp, mkdir, rm, stat } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');

const FILES = [
  'index.html',
  'styles.css',
  'tokens.css',
  'base.css',
  'app.js',
  'config.js',
  'sw.js',
  'manifest.webmanifest',
];

const DIRS = ['content', 'assets'];

async function main() {
  await rm(dist, { recursive: true, force: true });
  await mkdir(dist, { recursive: true });

  for (const file of FILES) {
    const from = path.join(root, file);
    await stat(from);
    await cp(from, path.join(dist, file));
  }
  for (const dir of DIRS) {
    const from = path.join(root, dir);
    const info = await stat(from);
    if (!info.isDirectory()) throw new Error(dir + ' is not a directory');
    await cp(from, path.join(dist, dir), { recursive: true });
  }

  // Never ship secrets or server code in the public asset bundle.
  const forbidden = ['backend', 'scripts', 'node_modules', '.git', '.dev.vars', '.env'];
  for (const name of forbidden) {
    const target = path.join(dist, name);
    const exists = await stat(target).then(() => true).catch(() => false);
    if (exists) throw new Error('Refusing to build: dist contains ' + name);
  }

  console.log('Cloudflare assets built in dist/ (' + FILES.length + ' files + ' + DIRS.join(', ') + ').');
}

main().catch((error) => {
  console.error('Build failed:', error.message);
  process.exit(1);
});
