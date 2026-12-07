import { createHash } from 'node:crypto';
import { aggregate } from '../explorer/model.js';
import { getEventHash, verifyEvent } from 'nostr-tools/pure';
import { cardFields, cardLimit, contentLimit, coverageStatus, inWeek, publisher, seriesTag, validCoordinate, validSnapshot } from './contract.js';
export { publisher, publisherKey, prototypeKind, seriesTag } from './contract.js';

const day = 86400000;

export function observationWeek(now = new Date()) {
  const midnight = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const start = midnight - ((now.getUTCDay() + 6) % 7) * day;
  return {
    weekStartUtc: new Date(start).toISOString().slice(0, 10),
    weekEndExclusiveUtc: new Date(start + 7 * day).toISOString().slice(0, 10),
  };
}

export function createEdition({ store, coverage, observedAt, week, kind }) {
  const records = store.snapshot(Date.parse(observedAt) / 1000);
  const heads = records.heads.filter(({ status }) => !['deleted', 'expired', 'schema-invalid'].includes(status));
  const comparable = heads.filter(({ status }) => status === 'eligible');
  const weekStart = Date.parse(week.weekStartUtc + 'T00:00:00Z') / 1000;
  const weekEnd = Date.parse(week.weekEndExclusiveUtc + 'T00:00:00Z') / 1000;

  const napplets = heads.map(record => {
    const icons = record.event.tags.filter(([tag]) => tag === 'icon');
    const [, hash, mime] = icons.length === 1 && icons[0].length === 3 ? icons[0] : [];
    const icon = /^[0-9a-f]{64}$/.test(hash) && ['image/png', 'image/jpeg', 'image/webp'].includes(mime)
      ? { hash, mime } : null;
    return {
      coordinate: record.key,
      eventId: record.event.id,
      title: record.title,
      status: record.status,
      description: record.schema === 'current' ? record.event.content : '',
      icon,
      publishedAt: record.event.created_at,
      publishedThisWeek: record.event.created_at >= weekStart && record.event.created_at < weekEnd,
    };
  }).sort((a, b) => a.title.localeCompare(b.title, 'en') || a.coordinate.localeCompare(b.coordinate, 'en'));
  const manifest = { weekStartUtc: week.weekStartUtc, napplets };
  const manifestJson = JSON.stringify(manifest);

  const relays = coverage.relays.map(relay => records.limited && relay.status === 'complete'
    ? { ...relay, status: 'limited', issues: [...(relay.issues ?? []), 'Shared event store was limited'] }
    : relay);
  const attempted = relays.length;
  const responded = relays.filter(relay => relay.status !== 'failed').length;
  const status = coverageStatus(relays, coverage.known);
  if (status === 'failed') throw new Error('No relay returned a complete response for any publication kind. Existing drafts were preserved.');
  const snapshot = cardSnapshot({
    schemaVersion: 2,
    methodVersion: 2,
    ...week,
    observedAt,
    coverage: { ...coverage, status, attempted, responded, relays },
    totals: {
      observed: napplets.length,
      new: napplets.filter(record => record.publishedThisWeek).length,
      comparable: comparable.length,
      withNoDeclarations: comparable.filter(record => !record.required.length && !record.optional.length).length,
    },
    capabilities: Object.fromEntries(aggregate(heads).map(row => [
      row.domain, { requiredOnly: row.required - row.both, optionalOnly: row.optionalOnly, both: row.both },
    ])),
    manifestSha256: createHash('sha256').update(manifestJson).digest('hex'),
    supersedes: null,
  }, manifest);

  return {
    publisher,
    snapshot,
    manifest,
    unsigned: {
      kind,
      created_at: Math.floor(Date.parse(observedAt) / 1000),
      tags: [['t', seriesTag], ['d', week.weekStartUtc]],
      content: JSON.stringify(snapshot),
    },
  };
}

export function cardSnapshot(snapshot, manifest) {
  if (manifest.weekStartUtc !== snapshot.weekStartUtc ||
      createHash('sha256').update(JSON.stringify(manifest)).digest('hex') !== snapshot.manifestSha256) {
    throw new Error('Inline cards require the digest-matched weekly manifest.');
  }
  if (snapshot.methodVersion !== 2) throw new Error('Inline cards require UTC publication dates.');
  const result = { ...snapshot, schemaVersion: 2, weeklyCards: [] };
  for (const row of manifest.napplets) {
    if (!inWeek(row.publishedAt, snapshot.weekStartUtc) || !validCoordinate(row.coordinate)) continue;
    const card = cardFields({ ...row,
      title: (row.title.trim() || row.coordinate).slice(0, 160).toWellFormed(),
      description: (row.description ?? '').slice(0, 140).toWellFormed(),
    });
    result.weeklyCards.push(card);
    if (new TextEncoder().encode(JSON.stringify(result)).length > contentLimit) {
      result.weeklyCards.pop();
      break;
    }
    if (result.weeklyCards.length === cardLimit) break;
  }
  if (!validSnapshot(result)) throw new Error('Invalid weekly snapshot or inline cards.');
  return result;
}

export function verifyApproval(event, unsigned, expectedPubkey) {
  return event.pubkey === expectedPubkey &&
    event.id === getEventHash({ ...unsigned, pubkey: expectedPubkey }) &&
    verifyEvent(structuredClone(event));
}
