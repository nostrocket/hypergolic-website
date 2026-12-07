import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { finalizeEvent, generateSecretKey, getPublicKey } from 'nostr-tools/pure';
import { createStore } from '../src/explorer/model.js';
import { createEdition, observationWeek, prototypeKind, verifyApproval } from '../src/insights/snapshot.js';
import { createPostPreview } from '../src/insights/post.js';

const relay = 'wss://example.com';
const coverage = { relays: [{ url: relay, status: 'limited' }] };
const observedAt = '2026-11-27T04:00:00.000Z';

test('queues a UTC edition, counts publication coordinates across relays, and binds the manifest', () => {
  const key = generateSecretKey();
  const store = createStore();
  const publication = finalizeEvent({
    kind: 35129, created_at: 1795737600, content: 'Example description',
    tags: [['d', 'relay-scout'], ['x', 'a'.repeat(64)], ['title', 'Relay Scout'], ['R', 'relay'], ['O', 'relay'], ['icon', 'b'.repeat(64), 'image/png']],
  }, key);
  assert.equal(store.ingest(publication, relay), 'accepted');
  assert.equal(store.ingest(publication, 'wss://other.example'), 'duplicate');
  const week = observationWeek(new Date(observedAt));
  assert.deepEqual(week, { weekStartUtc: '2026-11-23', weekEndExclusiveUtc: '2026-11-30' });
  const draft = createEdition({ store, coverage, observedAt, week, kind: prototypeKind });
  assert.equal(draft.snapshot.totals.observed, 1);
  assert.equal(draft.snapshot.totals.new, 1);
  assert.equal(draft.manifest.napplets[0].publishedThisWeek, true);
  assert.equal(draft.snapshot.coverage.status, 'partial');
  assert.deepEqual(draft.snapshot.capabilities.relay, { requiredOnly: 0, optionalOnly: 0, both: 1 });
  assert.deepEqual(draft.manifest.napplets[0].icon, { hash: 'b'.repeat(64), mime: 'image/png' });
  assert.equal(draft.snapshot.manifestSha256, createHash('sha256').update(JSON.stringify(draft.manifest)).digest('hex'));
  assert.equal(draft.unsigned.sig, undefined);
  const next = createEdition({
    store, coverage, week: observationWeek(new Date('2026-12-01')), observedAt: '2026-12-01T04:00:00.000Z',
    kind: prototypeKind,
  });
  assert.equal(next.snapshot.totals.new, 0);
  assert.equal(next.manifest.napplets[0].publishedThisWeek, false);
  assert.equal(draft.snapshot.schemaVersion, 2);
  assert.deepEqual(draft.unsigned.tags, [['t', 'hypergolic-napplet-insights'], ['d', week.weekStartUtc]]);
  assert.deepEqual(JSON.parse(draft.unsigned.content), draft.snapshot);
  assert.equal(draft.snapshot.weeklyCards[0].title, 'Relay Scout');
  const post = createPostPreview(draft.snapshot);
  assert.match(post.text, /https:\/\/hypergolic\.sh\/insights\/\?week=2026-11-23/);
  assert.match(post.image, /partial coverage/);
});

test('checks the exact queued payload and account with a disposable signing key', () => {
  const key = generateSecretKey();
  const unsigned = { kind: prototypeKind, created_at: 1795737600, tags: [], content: '{"edition":"fixture"}' };
  const signed = finalizeEvent(unsigned, key);
  assert.equal(verifyApproval(signed, unsigned, getPublicKey(key)), true);
  assert.equal(verifyApproval(signed, { ...unsigned, content: '{}' }, getPublicKey(key)), false);
  assert.equal(verifyApproval(signed, unsigned, getPublicKey(generateSecretKey())), false);
  assert.equal(verifyApproval({ ...signed, sig: '0'.repeat(128) }, unsigned, getPublicKey(key)), false);
});

test('relay submission matches the event ID and read-back verifies its signature', async t => {
  const { submitEvent, readBackEvent, publishSnapshot } = await import('../src/insights/relay-publication.js');
  const event = finalizeEvent({
    kind: prototypeKind, created_at: 1795737600, content: 'snapshot test', tags: [],
  }, generateSecretKey());
  let frames;
  let writes = 0;
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'WebSocket');
  t.after(() => Object.defineProperty(globalThis, 'WebSocket', descriptor));
  Object.defineProperty(globalThis, 'WebSocket', { configurable: true, value: class FakeSocket {
    constructor() { queueMicrotask(() => this.onopen()); }
    close() {}
    send(packet) {
      const [type, request] = JSON.parse(packet);
      if (type === 'EVENT') writes++;
      queueMicrotask(() => {
        for (const frame of frames(type, request)) this.onmessage({ data: JSON.stringify(frame) });
      });
    }
  } });

  frames = () => [['OK', event.id, false, 'blocked: unsupported kind']];
  assert.equal((await submitEvent(relay, event)).status, 'rejected');

  frames = (_, request) => [
    ['EVENT', request, { ...event, sig: '0'.repeat(128) }],
    ['EOSE', request],
  ];
  assert.equal((await readBackEvent(relay, event)).status, 'missing');

  frames = (_, request) => [['EVENT', request, structuredClone(event)]];
  const [result] = await publishSnapshot([relay], event);
  assert.equal(result.write.status, 'already_present');
  assert.equal(result.read.status, 'verified');
  assert.equal(writes, 1);
});

test('weekly pagination preserves ties at the inclusive cursor and continues past an older boundary', async () => {
  const { paginate } = await import('../src/insights/collect.js');
  const records = [
    { id: 'a', created_at: 12 }, { id: 'b', created_at: 10 },
    { id: 'c', created_at: 10 }, { id: 'd', created_at: 7 },
  ];
  const requested = [], saved = new Set(), issues = new Set();
  const query = async filter => {
    requested.push([filter.since, filter.until]);
    const matching = records.filter(row => row.created_at <= filter.until && row.created_at >= (filter.since ?? 0));
    return { ok: true, events: matching.slice(0, filter.since === undefined ? 2 : 500) };
  };
  assert.equal(await paginate(query, { kinds: [35129] }, 13, event => saved.add(event.id), issues), true);
  assert.deepEqual([...saved], ['a', 'b', 'c', 'd']);
  assert.deepEqual(requested, [[undefined, 13], [undefined, 10], [10, 10], [undefined, 9],
    [undefined, 7], [7, 7], [undefined, 6]]);
  assert.match([...issues].join(), /Possible truncation/);
});

test('weekly pagination records a capped same-second gap and retains older data', async () => {
  const { paginate } = await import('../src/insights/collect.js');
  const issues = new Set(), saved = new Set();
  const query = async ({ until, since }) => {
    if (since === 15) return { ok: true, more: true, events: [{ id: 'tied', created_at: 15 }] };
    if (until === 15) return { ok: true, events: [{ id: 'newer', created_at: 15 }] };
    return { ok: true, complete: true, events: [{ id: 'older', created_at: 14 }] };
  };
  assert.equal(await paginate(query, { kinds: [5] }, 15, event => saved.add(event.id), issues), true);
  assert.deepEqual([...saved], ['newer', 'tied', 'older']);
  assert.match([...issues].join(), /Possible truncation/);
});

test('weekly activity uses the latest signed timestamp and an exclusive UTC week end', () => {
  const store = createStore();
  const key = generateSecretKey();
  const week = observationWeek(new Date('2026-12-04'));
  const start = Date.parse(week.weekStartUtc) / 1000;
  const end = Date.parse(week.weekEndExclusiveUtc) / 1000;
  for (const [name, created_at] of [
    ['older-only', start - 1],
    ['updated', start - 60],
    ['updated', start],
    ['next-week', end],
  ]) {
    const event = finalizeEvent({
      kind: 35129, created_at, content: 'Example',
      tags: [['d', name], ['x', 'c'.repeat(64)]],
    }, key);
    assert.equal(store.ingest(event, relay), 'accepted');
  }
  const edition = createEdition({
    store, coverage, observedAt: '2026-12-07T00:00:01.000Z', week, kind: prototypeKind,
  });
  assert.equal(edition.snapshot.totals.observed, 3);
  assert.equal(edition.snapshot.totals.new, 1);
  assert.deepEqual(
    edition.manifest.napplets.filter(row => row.publishedThisWeek).map(row => [row.title, row.publishedAt]),
    [['updated', start]],
  );
});

test('silent low relay cap at a shared second flags partial history and keeps older records', async () => {
  const { paginate } = await import('../src/insights/collect.js');
  const events = Array.from({ length: 14 }, (_, id) => ({ id, created_at: id < 13 ? 10 : 5 }));
  const found = new Set(), issues = new Set();
  await paginate(async f => ({ ok: true, events: events.filter(e => e.created_at <= f.until &&
    e.created_at >= (f.since ?? 0)).slice(0, 10) }), { kinds: [35129] }, 15, e => found.add(e.id), issues);
  assert.equal(found.size, 11);
  assert.ok(found.has(13));
  assert.match([...issues].join(), /Possible truncation/);
});

test('weekly collector recovers missing signed IDs, then applies deletions before preparing cards', async t => {
  const { collectWeekly } = await import('../src/insights/collect.js');
  const key = generateSecretKey(), now = Math.floor(Date.now() / 1000);
  const make = title => finalizeEvent({ kind: 35129, created_at: now, content: title,
    tags: [['d', title], ['title', title], ['x', 'a'.repeat(64)]] }, key);
  const [broad, missing, removed] = ['Broad', 'Recovered', 'Deleted'].map(make);
  const deletion = finalizeEvent({ kind: 5, created_at: now, tags: [['e', removed.id]], content: '' }, key);
  const unavailable = 'c'.repeat(64);
  const known = new Set([broad.id, missing.id, removed.id, unavailable]);
  const before = Object.getOwnPropertyDescriptor(globalThis, 'WebSocket');
  t.after(() => Object.defineProperty(globalThis, 'WebSocket', before));
  const exactRequests = [];
  Object.defineProperty(globalThis, 'WebSocket', { configurable: true, value: class {
    static OPEN = 1;
    constructor() { this.readyState = 1; queueMicrotask(() => this.onopen()); }
    close() {}
    send(packet) {
      const [type, id, f] = JSON.parse(packet);
      if (type === 'CLOSE') return;
      assert.equal(type, 'REQ');
      let events = [], hints = ['finish'];
      if (f.ids) {
        exactRequests.push(f.ids);
        // A silent one-event cap on exact-ID batches requires another request.
        events = [missing, removed].filter(e => f.ids.includes(e.id)).slice(0, 1);
        hints = [];
      } else if (f.kinds.includes(35129)) events = [broad];
      else if (f['#e']?.includes(removed.id)) events = [deletion];
      queueMicrotask(() => {
        for (const event of events) this.onmessage({ data: JSON.stringify(['EVENT', id, event]) });
        this.onmessage({ data: JSON.stringify(['EOSE', id, hints]) });
      });
    }
  } });
  const obs = await collectWeekly(known);
  assert.deepEqual(obs.coverage.known, { total: 4, queried: 3, recovered: 2, unresolved: 1 });
  assert.deepEqual(obs.unresolved, [unavailable]);
  assert.ok(exactRequests.every(ids => !ids.includes(broad.id)));
  assert.deepEqual(obs.sourceEventIds, [broad.id, missing.id, removed.id].sort());
  const draft = createEdition({ ...obs, week: observationWeek(new Date(obs.observedAt)), kind: prototypeKind });
  assert.deepEqual(draft.snapshot.weeklyCards.map(c => c.title), ['Broad', 'Recovered']);
  assert.deepEqual(draft.snapshot.coverage.known, obs.coverage.known);
  assert.equal(draft.snapshot.coverage.status, 'partial');
});
