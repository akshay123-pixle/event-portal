import { mkdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { Storage } from './storage.js';

export const UPLOADS_PATH = '/uploads';

/** Keeps files in a folder that the API serves at /uploads. */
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
  };
}
