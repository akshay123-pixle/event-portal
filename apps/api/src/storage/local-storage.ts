import { mkdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import express from 'express';
import { type Storage, UPLOADS_PATH } from './storage.js';

/** Keeps files in a folder on this computer. */
export function createLocalStorage(folder: string): Storage {
  return {
    async save(key, content) {
      await mkdir(folder, { recursive: true });
      // "wx" refuses to overwrite an existing file.
      await writeFile(path.join(folder, key), content, { flag: 'wx' });
      return `${UPLOADS_PATH}/${key}`;
    },
    async remove(key) {
      await rm(path.join(folder, key), { force: true });
    },
    // File names are random and never reused, so browsers can keep photos for good.
    serve: express.static(folder, { index: false, immutable: true, maxAge: '1y' }),
  };
}
