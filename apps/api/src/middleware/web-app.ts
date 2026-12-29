import { existsSync } from 'node:fs';
import path from 'node:path';
import express, { Router } from 'express';

/** A missing API route, photo or script must stay a 404 instead of becoming a page. */
const NOT_A_PAGE = /^\/(api|uploads|assets|socket\.io)(\/|$)/;

/** Serves the built web app, if there is one, so the whole portal runs at one address. */
export function webApp(folder: string): Router {
  const router = Router();
  const indexFile = path.join(folder, 'index.html');
  // During development Vite serves the web app instead.
  if (!existsSync(indexFile)) return router;

  // The names of built files change with their content, so browsers can keep them for good.
  router.use(
    '/assets',
    express.static(path.join(folder, 'assets'), { index: false, immutable: true, maxAge: '1y' }),
  );
  router.use(express.static(folder, { index: false }));

  // The browser decides which page to show, so every page address gets the same file.
  router.get('/{*page}', (req, res, next) => {
    if (NOT_A_PAGE.test(req.path)) {
      next();
      return;
    }
    res.set('Cache-Control', 'no-cache');
    res.sendFile(indexFile, { cacheControl: false });
  });
  return router;
}
