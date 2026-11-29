import test from 'node:test';
import assert from 'node:assert/strict';
import { finalizeEvent } from 'nostr-tools/pure';
import { countCompatibility, describeCompatibilitySample, referenceSample, selectCompatibilitySample } from '../src/explorer/compatibility.js';
import { createStore } from '../src/explorer/model.js';

// Synthetic publications signed with a fixture key.
const key = new Uint8Array(32).fill(1);
const supported = new Set(['storage', 'relay', 'fs', 'lists']);
const hash = 'f'.repeat(64);
function storeEvent(store, kind, tags, time = 100) {
  const event = finalizeEvent({ kind, tags, content: 'Synthetic publication', created_at: time }, key);
  assert.equal(store.ingest(event, 'wss://relay.example', time), 'accepted');
  return event;
}

test('counts only eligible heads and compares every exact required domain', () => {
  const store = createStore();
  assert.deepEqual(countCompatibility(store.snapshot(100).heads, supported), { matched: 0, total: 0 });
  const cases = [
    ['full-partial', ['R', 'storage'], ['R', 'relay'], ['O', 'unlisted']],
    ['optional-only', ['O', 'git']],
    ['no-declarations'],
    ['none-required', ['R', 'storage'], ['R', 'git']],
    ['unknown-required', ['R', 'relay-other']],
  ];
  for (const [id, ...tags] of cases) storeEvent(store, 35129, [['d', id], ['x', hash], ...tags]);
  storeEvent(store, 15129, [['x', hash], ['R', 'relay'], ['O', 'relay']]);
  storeEvent(store, 35129, [['d', 'unknown-schema']]);
  storeEvent(store, 5129, [['x', hash]]);
  assert.deepEqual(countCompatibility(store.snapshot(100).heads, supported), { matched: 4, total: 6 });
});

test('recomputes matches when the selected head changes, expires or is deleted', () => {
  const store = createStore();
  const base = [['d', 'changing'], ['x', hash]];
  storeEvent(store, 35129, [...base, ['R', 'storage']], 100);
  storeEvent(store, 35129, [...base, ['R', 'git']], 110);
  storeEvent(store, 35129, [...base, ['expiration', '130']], 120);
  const newer = storeEvent(store, 35129, base, 140);
  storeEvent(store, 5, [['e', newer.id]], 150);
  for (const [time, matched, total] of [[100, 1, 1], [110, 0, 1], [120, 1, 1], [130, 0, 0], [140, 1, 1], [150, 0, 0]]) {
    assert.deepEqual(countCompatibility(store.snapshot(time).heads, supported), { matched, total });
  }
});

test('required Lists needs a Relay declaration and optional Lists never blocks a match', () => {
  const cases = [
    [[['R', 'lists']], 0],
    [[['R', 'lists'], ['R', 'relay']], 1],
    [[['R', 'lists'], ['O', 'relay']], 1],
    [[['R', 'lists'], ['O', 'outbox']], 0],
    [[['O', 'lists']], 1],
    [[['R', 'fs'], ['O', 'lists']], 1],
  ];
  for (const [tags, matched] of cases) {
    const store = createStore();
    storeEvent(store, 35129, [['d', 'example'], ['x', hash], ...tags]);
    assert.deepEqual(countCompatibility(store.snapshot(100).heads, supported), { matched, total: 1 });
  }
});

test('selects only measurements for this release and validates cached observations', () => {
  const release = referenceSample.release;
  const reference = selectCompatibilitySample(release, null);
  assert.equal(reference.release, release);
  const cached = { release, matched: 0, total: 1, relays: 1, observedAt: reference.observedAt + 1 };
  assert.equal(selectCompatibilitySample(release, cached, cached.observedAt), cached);
  for (const changed of [
    { release: 'other-test-release' }, { release: undefined }, { matched: 2 }, { total: -1 },
    { relays: 0 }, { relays: 4 }, { observedAt: reference.observedAt - 1 }, { observedAt: cached.observedAt + 1 },
  ]) {
    assert.equal(selectCompatibilitySample(release, { ...cached, ...changed }, cached.observedAt), reference);
  }
  assert.equal(selectCompatibilitySample('future-test-release', cached), null);
  assert.equal(selectCompatibilitySample('future-test-release', null), null);
});

test('distinguishes unmeasured, empty, and zero-percent samples', () => {
  assert.match(describeCompatibilitySample(null).population, /No relay sample/);
  const empty = { release: 'test', matched: 0, total: 0, relays: 1, observedAt: 100 };
  const display = describeCompatibilitySample(empty);
  assert.equal(display.percent, '—');
  assert.match(display.population, /No comparable napplets/);
  assert.match(display.observation, /1 relay ·/);
  assert.equal(describeCompatibilitySample({ ...empty, total: 1 }).percent, '0');
});
