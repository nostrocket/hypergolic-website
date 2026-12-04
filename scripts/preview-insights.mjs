// Local-only fixture source. Generates a disposable key in memory and accepts read requests only.
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { dev } from 'astro';
import { once } from 'node:events';
import { WebSocketServer } from 'ws';
import { finalizeEvent, generateSecretKey, getPublicKey } from 'nostr-tools/pure';
import { cardSnapshot } from '../src/insights/snapshot.js';
import { prototypeKind, seriesTag } from '../src/insights/contract.js';

const key = generateSecretKey();
const author = getPublicKey(key);
const week = '2026-12-07';
const sample = JSON.parse(await readFile(new URL('../data/insights/2026-11-30.json', import.meta.url)));
const rows = sample.manifest.napplets.filter(r => r.publishedThisWeek);
const original = makeEdition(rows.slice(0, 19), null);
const correction = makeEdition(rows, original.id);

function makeEdition(rows, parent) {
  const s = JSON.parse(sample.event.content);
  const manifest = { weekStartUtc: week, napplets: rows.map(r => ({ ...r, publishedAt: r.publishedAt + 7 * 86400 })) };
  const snapshot = cardSnapshot({ ...s, weekStartUtc: week, weekEndExclusiveUtc: '2026-12-14',
    observedAt: '2026-12-11T13:41:30.000Z', totals: { observed: rows.length, new: rows.length,
      comparable: 0, withNoDeclarations: 0 }, capabilities: {},
    manifestSha256: createHash('sha256').update(JSON.stringify(manifest)).digest('hex'), supersedes: parent }, manifest);
  return finalizeEvent({ kind: prototypeKind, created_at: Date.parse(snapshot.observedAt) / 1000 + Number(Boolean(parent)),
    tags: [['t', seriesTag], ['d', week]], content: JSON.stringify(snapshot) }, key);
}

const server = new WebSocketServer({ host: '127.0.0.1', port: 4482, maxPayload: 4096 });
await once(server, 'listening');
server.on('connection', socket => socket.on('message', data => {
  let frame;
  try { frame = JSON.parse(data); } catch { return socket.close(); }
  if (!Array.isArray(frame)) return socket.close();
  const [type, id, filter] = frame;
  if (type === 'CLOSE') return;
  if (type !== 'REQ' || typeof id !== 'string' || !filter) return socket.close();
  if (filter.kinds?.includes(prototypeKind) && filter.authors?.includes(author) &&
      filter['#t']?.includes(seriesTag) && (!filter['#d'] || filter['#d'].includes(week))) {
    for (const event of [correction, original, original]) socket.send(JSON.stringify(['EVENT', id, event]));
  }
  socket.send(JSON.stringify(['EOSE', id]));
}));
console.log('Signed fixture (including a correction): http://127.0.0.1:4481/insights/?week=' + week);
process.env.PUBLIC_INSIGHTS_FIXTURE_KEY = author;
const site = await dev({ server: { host: '127.0.0.1', port: 4481 }, devToolbar: { enabled: false },
  vite: { server: { strictPort: true } } });
for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, async () => {
  for (const socket of server.clients) socket.terminate();
  server.close();
  await site.stop();
});
