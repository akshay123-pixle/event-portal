import { once } from 'node:events';
import type { AddressInfo } from 'node:net';
import { setTimeout as wait } from 'node:timers/promises';
import request from 'supertest';
import { io as connect, type Socket } from 'socket.io-client';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  createTestPrisma,
  createTestServer,
  createTestUser,
  PASSWORD,
  resetDatabase,
} from './helpers.js';

const prisma = createTestPrisma();
const { server, io } = createTestServer(prisma);
let url: string;
let sockets: Socket[] = [];

beforeAll(async () => {
  server.listen(0);
  await once(server, 'listening');
  url = `http://localhost:${(server.address() as AddressInfo).port}`;
});
beforeEach(async () => {
  await resetDatabase(prisma);
  await createTestUser(prisma, 'asha');
  await createTestUser(prisma, 'ben');
});
afterEach(() => {
  sockets.forEach((socket) => socket.close());
  sockets = [];
});
afterAll(async () => {
  await io.close();
  await prisma.$disconnect();
});

async function login(username: string, cookie = ''): Promise<string> {
  const res = await request(url)
    .post('/api/v1/auth/login')
    .set('Cookie', cookie)
    .send({ username, password: PASSWORD });
  return String(res.headers['set-cookie']).split(';')[0] ?? '';
}

/** Opens a socket the way a browser tab does, and records what it is told. */
function openTab(cookie: string, headers: Record<string, string> = {}) {
  const socket = connect(url, {
    extraHeaders: { cookie, ...headers },
    transports: ['websocket'],
    forceNew: true,
    reconnection: false,
  });
  sockets.push(socket);
  const replaced: { replacedAt: string }[] = [];
  socket.on('session:replaced', (message: { replacedAt: string }) => replaced.push(message));
  return { socket, replaced };
}

const connected = (socket: Socket) =>
  new Promise<void>((resolve, reject) => {
    if (socket.connected) resolve();
    socket.once('connect', resolve);
    socket.once('connect_error', reject);
  });
const disconnected = (socket: Socket) =>
  new Promise<string>((resolve) => socket.once('disconnect', resolve));

describe('real-time logout', () => {
  it('tells every tab of the old browser, and nobody else', async () => {
    const safariCookie = await login('asha');
    const tabs = [openTab(safariCookie), openTab(safariCookie)];
    const ben = openTab(await login('ben'));
    await Promise.all([...tabs, ben].map((tab) => connected(tab.socket)));

    const closed = Promise.all(tabs.map((tab) => disconnected(tab.socket)));
    const chrome = openTab(await login('asha'));
    await connected(chrome.socket);
    await closed;

    for (const tab of tabs) {
      expect(tab.replaced).toEqual([{ replacedAt: expect.any(String) as string }]);
    }
    await wait(200);
    for (const other of [chrome, ben]) {
      expect(other.replaced).toEqual([]);
      expect(other.socket.connected).toBe(true);
    }
  });

  it('tells a browser that reconnects after being offline why it was logged out', async () => {
    const oldCookie = await login('asha');
    await login('asha');
    await expect(connected(openTab(oldCookie).socket)).rejects.toMatchObject({
      data: { code: 'SESSION_REPLACED' },
    });
  });

  it('closes other tabs on logout without claiming another browser logged in', async () => {
    const cookie = await login('asha');
    const tab = openTab(cookie);
    await connected(tab.socket);
    const closed = disconnected(tab.socket);
    await request(url).post('/api/v1/auth/logout').set('Cookie', cookie);
    await closed;
    expect(tab.replaced).toEqual([]);
  });

  it('refuses sockets without a login or from another website', async () => {
    await expect(connected(openTab('').socket)).rejects.toMatchObject({
      data: { code: 'UNAUTHENTICATED' },
    });
    const cookie = await login('asha');
    await expect(
      connected(openTab(cookie, { origin: 'https://evil.example' }).socket),
    ).rejects.toThrow();
  });
});
