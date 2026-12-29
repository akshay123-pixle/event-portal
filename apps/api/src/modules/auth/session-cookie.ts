import type { IncomingMessage } from 'node:http';
import { parseCookie } from 'cookie';
import type { CookieOptions, Response } from 'express';

const COOKIE_NAME = 'event_portal_session';

const cookieOptions = (secure: boolean): CookieOptions => ({
  httpOnly: true,
  sameSite: 'lax',
  secure,
  path: '/',
});

/** Works for both API requests and Socket.IO handshakes. */
export function readSessionToken(req: IncomingMessage): string | undefined {
  return parseCookie(req.headers.cookie ?? '')[COOKIE_NAME];
}

export function setSessionCookie(res: Response, token: string, expires: Date, secure: boolean) {
  res.cookie(COOKIE_NAME, token, { ...cookieOptions(secure), expires });
}

export function clearSessionCookie(res: Response, secure: boolean) {
  res.clearCookie(COOKIE_NAME, cookieOptions(secure));
}
