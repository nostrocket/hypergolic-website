import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { finalizeEvent, generateSecretKey, getPublicKey } from 'nostr-tools/pure';
import { cardFields, cardLimit, inWeek, prototypeKind, publisherKey, readSnapshot, selectEditions, seriesTag, validSnapshot } from '../src/insights/contract.js';
import { cardSnapshot } from '../src/insights/snapshot.js';
import { discover } from '../src/insights/discovery.js';
import { verifiedIcon } from '../src/insights/media.js';
import { editionRoute, renderInsights } from '../src/insights/view.js';

const archived = await Promise.all(['2026-11-23', '2026-11-30'].map(async week =>
  JSON.parse(await readFile(new URL('../data/insights/' + week + '.json', import.meta.url)))));
const legacy = readSnapshot(archived[1].event).snapshot;
const snapshot = cardSnapshot(legacy, archived[1].manifest);
const key = generateSecretKey(), author = getPublicKey(key);
const time = archived[1].event.created_at;

function sign(content = snapshot, changes = {}) {
  return finalizeEvent({ kind: prototypeKind, created_at: time,
    tags: [['t', seriesTag], ['d', content.weekStartUtc]], content: JSON.stringify(content), ...changes }, key);
}

test('public archives verify under the pinned key and retain both weekly methods', () => {
  const entries = archived.map(({ event }) => readSnapshot(event));
  assert.deepEqual(entries.map(e => [e.event.pubkey, e.snapshot.methodVersion, e.snapshot.totals.new]),
    [[publisherKey, 1, null], [publisherKey, 2, 20]]);
  assert.equal(readSnapshot(sign()), null);
  assert.equal(readSnapshot(sign(), author).snapshot.weeklyCards.length, 20);
});

test('rejects invalid signatures, IDs, identity, routing, dates and malformed signed content', () => {
  for (const event of [sign(snapshot, { kind: 1 }), sign(snapshot, { tags: [['d', snapshot.weekStartUtc]] }),
    sign(snapshot, { tags: [['t', seriesTag], ['d', '2026-11-23']] }), sign(snapshot, { content: '{}' }),
    sign(snapshot, { content: ' '.repeat(49153) }), { ...sign(), sig: '0'.repeat(128) },
    { ...sign(), id: '0'.repeat(64) }, { ...sign(), content: '{}' }]) assert.equal(readSnapshot(event, author), null);
  for (const fields of [{ schemaVersion: 3 }, { weekStartUtc: '2026-11-31' }, { weekEndExclusiveUtc: '2026-12-06' },
    { observedAt: '2027-02-30T12:00:00Z' }, { observedAt: '2026-11-29T12:00:00Z' }, { methodVersion: 3 },
    { totals: { ...snapshot.totals, comparable: -1 } }, { coverage: { ...snapshot.coverage, responded: 1 } },
    { capabilities: { relay: { requiredOnly: 9999, optionalOnly: 1, both: 0 } } }]) {
    assert.equal(readSnapshot(sign({ ...snapshot, ...fields }), author), null);
  }
});

test('inline cards are bounded, distinct, UTC dated and retain the independent aggregate', () => {
  const start = Date.parse(legacy.weekStartUtc) / 1000;
  const rows = Array.from({ length: 40 }, (_, i) => ({
    coordinate: '35129:' + author + ':' + i, title: 'Card ' + i, description: 'd'.repeat(200),
    publishedAt: start, publishedThisWeek: false,
  }));
  const manifest = { weekStartUtc: legacy.weekStartUtc, napplets: rows };
  assert.throws(() => cardSnapshot(legacy, manifest), /digest-matched/);
  const many = cardSnapshot({ ...legacy, totals: { ...legacy.totals, new: 40 },
    manifestSha256: createHash('sha256').update(JSON.stringify(manifest)).digest('hex') }, manifest);
  assert.equal(many.weeklyCards.length, cardLimit);
  assert.equal(many.weeklyCards[0].description.length, 140);
  assert.equal(many.totals.new, 40);
  assert.equal(validSnapshot({ ...snapshot, weeklyCards: [rows[0], rows[0]] }), false);
  const c = snapshot.weeklyCards[0];
  for (const publishedAt of [start - 1, start + 7 * 86400]) {
    assert.equal(inWeek(publishedAt, snapshot.weekStartUtc), false);
    assert.equal(validSnapshot({ ...snapshot, weeklyCards: [{ ...c, publishedAt }] }), false);
  }
  assert.equal(validSnapshot({ ...snapshot, weeklyCards: [{ ...c, coordinate: 'https://invalid.example/' }] }), false);
  assert.equal(validSnapshot({ ...snapshot, weeklyCards: [c, c] }), false);
  assert.equal(validSnapshot({ ...snapshot, weeklyCards: [{ ...c, coordinate: 'a'.repeat(64) }] }), true);
});

test('selection is independent of arrival order, refuses missing or cross-week parents and follows correction chains', () => {
  const entry = (s, t) => readSnapshot(sign(s, { created_at: t }), author);
  const first = entry(snapshot, time);
  const sameWeek = entry({ ...snapshot, observedAt: '2026-12-04T14:00:00Z' }, time + 20);
  const corrected = entry({ ...snapshot, supersedes: first.event.id }, time + 10);
  const fork = entry({ ...snapshot, supersedes: first.event.id }, time + 11);
  const final = entry({ ...snapshot, supersedes: fork.event.id }, time + 12);
  const tied = entry({ ...snapshot, weeklyCards: [], supersedes: fork.event.id }, time + 12);
  const orphan = entry({ ...snapshot, supersedes: 'b'.repeat(64) }, time + 40);
  const early = entry({ ...snapshot, supersedes: first.event.id }, time - 1);
  const otherWeek = readSnapshot(archived[0].event);
  const cross = entry({ ...snapshot, supersedes: otherWeek.event.id }, time + 41);
  const all = [first, corrected, first, fork, final, sameWeek, tied, orphan, early, otherWeek, cross];
  const winner = [final.event.id, tied.event.id].sort()[0];
  for (const inputs of [all, all.toReversed(), all.slice(3).concat(all.slice(0, 3))]) {
    assert.deepEqual(selectEditions(inputs).map(e => e.event.id), [otherWeek.event.id, winner]);
  }
  assert.deepEqual(selectEditions([orphan]), []);
});

test('read-only discovery filters on author, kind and series, resolves an older parent, and deduplicates', async t => {
  const root = sign(legacy);
  const child = sign({ ...snapshot, supersedes: root.id }, { created_at: time + 1 });
  const sent = [];
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'WebSocket');
  t.after(() => Object.defineProperty(globalThis, 'WebSocket', previous));
  Object.defineProperty(globalThis, 'WebSocket', { configurable: true, value: class {
    constructor(url) { this.url = url; queueMicrotask(() => this.onopen()); }
    close() {}
    send(raw) {
      const [type, id, filter] = JSON.parse(raw);
      sent.push(type);
      if (type === 'CLOSE') return;
      assert.deepEqual([filter.kinds, filter.authors, filter['#t']], [[7801], [author], [seriesTag]]);
      const events = id === 'parents' && this.url.endsWith('b') ? [root] :
        id === 'insights' ? [child, { ...root, sig: '' }, child] : [];
      queueMicrotask(() => {
        for (const e of events) this.onmessage({ data: JSON.stringify(['EVENT', id, e]) });
        this.onmessage({ data: JSON.stringify(['EOSE', id]) });
      });
    }
  } });
  const result = await discover({ author, relays: ['ws://a', 'ws://b'], week: snapshot.weekStartUtc });
  assert.equal(result.editions.length, 2);
  assert.equal(selectEditions(result.editions)[0].event.id, child.id);
  assert.deepEqual(new Set(sent), new Set(['REQ', 'CLOSE']));
});

test('v1 relay-only detail stays honest and v2 rendering escapes text and ignores supplied media URLs', () => {
  const e = readSnapshot(archived[1].event), week = e.snapshot.weekStartUtc;
  const legacyUrl = editionRoute(week, new Map(), e);
  assert.equal(legacyUrl, '/insights/?week=' + week + '&event=' + e.event.id);
  const view = renderInsights([e], week, new Map(), null);
  assert.match(view, /Individual cards are unavailable/);
  assert.doesNotMatch(view, /No observed publication dates/);
  const card = cardFields({ ...snapshot.weeklyCards[0], title: '<b>example</b>', iconUrl: 'https://unlisted.example/img',
    icon: { hash: 'bad', mime: 'image/svg+xml' } });
  const inline = renderInsights([{ ...e, snapshot, cards: [card] }], week, new Map(), null);
  assert.match(inline, /&lt;b&gt;example/);
  assert.doesNotMatch(inline, /unlisted\.example|data-icon=/);
  assert.match(inline, /Showing 1 of 20/);
});

test('icons require declared raster type, bounded bytes and the exact SHA-256', async () => {
  const png = Uint8Array.of(137, 80, 78, 71, 13, 10, 26, 10, 1);
  const icon = { hash: createHash('sha256').update(png).digest('hex'), mime: 'image/png' };
  const response = (data = png, headers = {}) => async (url, options) => {
    assert.equal(url, 'https://blossom.primal.net/' + icon.hash); assert.equal(options.credentials, 'omit');
    return new Response(data, { headers });
  };
  assert.equal((await verifiedIcon(icon, response())).size, png.length);
  assert.equal(await verifiedIcon(icon, response(png, { 'content-type': 'image/jpeg' })), null);
  assert.equal(await verifiedIcon(icon, response(png, { 'content-length': '131073' })), null);
  assert.equal(await verifiedIcon(icon, response(new Uint8Array(131073))), null);
  assert.equal(await verifiedIcon(icon, response(Uint8Array.from([...png, 2]))), null);
  assert.equal(await verifiedIcon({ ...icon, mime: 'image/webp' }, response()), null);
  assert.equal(await verifiedIcon({ ...icon, hash: 'https://elsewhere.example' }, () => assert.fail()), null);
  assert.equal(await verifiedIcon(icon, async () => { throw new Error('offline'); }), null);
});

test('reconstructed history shows its signed cutoff, retrieval date and historical limits', () => {
  const reconstruction = { asOfUtc: snapshot.observedAt, retrievedAtUtc: '2026-12-07T01:00:00.000Z', historicalCoverage: 'unknown' };
  const historical = { ...snapshot, observedAt: reconstruction.retrievedAtUtc, reconstruction };
  const entry = readSnapshot(sign(historical), author);
  assert.ok(entry);
  const html = renderInsights([{ ...entry, cards: historical.weeklyCards }], historical.weekStartUtc, new Set());
  assert.match(html, /Reconstructed through 2026-12-04/);
  assert.match(html, /retrieved 2026-12-07/);
  assert.match(html, /reconstructed through 2026-12-04T/);
  for (const asOfUtc of ['invalid', '2026-11-30T00:00:00.000Z', '2026-12-07T00:00:00.000Z']) {
    assert.equal(validSnapshot({ ...historical, reconstruction: { ...reconstruction, asOfUtc } }), false);
  }
});
