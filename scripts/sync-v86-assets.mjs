#!/usr/bin/env node
import { copyFile, mkdir, stat } from 'node:fs/promises';
import path from 'node:path';

const ROOT = process.cwd();
const SRC_DIR = path.join(ROOT, 'node_modules', 'v86', 'build');
const DEST_DIR = path.join(ROOT, 'public', 'assets', 'v86');
const FILES = ['libv86.js', 'v86.wasm', 'v86-fallback.wasm'];

async function ensureSourceFiles() {
  await Promise.all(
    FILES.map(async (file) => {
      const fullPath = path.join(SRC_DIR, file);
      try {
        await stat(fullPath);
      } catch (err) {
        throw new Error(`Arquivo não encontrado: ${fullPath}. Instale dependências antes de sincronizar.`);
      }
    }),
  );
}

async function copyAssets() {
  await ensureSourceFiles();
  await mkdir(DEST_DIR, { recursive: true });

  for (const file of FILES) {
    const from = path.join(SRC_DIR, file);
    const to = path.join(DEST_DIR, file);
    await copyFile(from, to);
    console.log(`Copiado ${file}`);
  }
}

copyAssets().catch((err) => {
  console.error('Falha ao sincronizar assets do v86:', err);
  process.exitCode = 1;
});
