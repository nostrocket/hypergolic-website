import { verifyEvent } from 'nostr-tools/pure';
import { decode } from 'nostr-tools/nip19';

export const publisher = 'npub1r6rs2v9s3lsw6ta6y6gst4f3ad903s208gwkmw4zs0nsd0cpe5ysmu8ac4';
export const publisherKey = decode(publisher).data;
export const prototypeKind = 7801;
export const seriesTag = 'hypergolic-napplet-insights';
export const cardLimit = 32;
export const contentLimit = 48 * 1024;
export const imageTypes = ['image/png', 'image/jpeg', 'image/webp'];
export const isDigest = value => typeof value === 'string' && /^[0-9a-f]{64}$/.test(value);
const record = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const count = value => Number.isSafeInteger(value) && value >= 0;
const text = (value, max) => typeof value === 'string' && value.length <= max;
const encoder = new TextEncoder();
const day = 86400000;

export function validWeek(date) {
  if (typeof date !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(date)) return false;
  const start = new Date(date + 'T00:00:00Z');
  return start.getUTCDay() === 1 && start.toISOString().slice(0, 10) === date;
}

export function validIcon(icon) {
  return record(icon) && isDigest(icon.hash) && imageTypes.includes(icon.mime);
}

export function cardFields({ coordinate, title, description, publishedAt, icon }) {
  return { coordinate, title, description, publishedAt,
    ...(validIcon(icon) ? { icon: { hash: icon.hash, mime: icon.mime } } : {}) };
}

export function inWeek(seconds, week) {
  const start = Date.parse(week + 'T00:00:00Z');
  return count(seconds) && seconds * 1000 >= start && seconds * 1000 < start + 7 * day;
}

export function coverageStatus(relays, known) {
  if (relays.every(r => r.status === 'failed')) return 'failed';
  return relays.every(r => r.status === 'complete') && !known?.queried ? 'complete' : 'partial';
}

function validCoverage(c) {
  if (!record(c) || !Array.isArray(c.relays) || !c.relays.length || c.relays.length > 32) return false;
  if (c.relays.some(r => !record(r) || !text(r.url, 256) || !/^wss:\/\/[^\s]+$/.test(r.url) ||
    !['complete', 'limited', 'failed'].includes(r.status))) return false;
  if (c.relays.some(r => r.issues !== undefined && (!Array.isArray(r.issues) ||
      r.issues.length > 32 || !r.issues.every(issue => text(issue, 256))))) return false;
  const k = c.known;
  if (k !== undefined && (!record(k) || ![k.total, k.queried, k.recovered, k.unresolved].every(count) ||
      k.queried > k.total || k.queried !== k.recovered + k.unresolved)) return false;
  const responded = c.relays.filter(r => r.status !== 'failed').length;
  return responded > 0 && c.responded === responded && c.attempted === c.relays.length &&
    new Set(c.relays.map(r => r.url)).size === c.relays.length &&
    c.status === coverageStatus(c.relays, k);
}

export function validCoordinate(value) {
  return text(value, 512) && value.isWellFormed() && (isDigest(value) ||
    /^(35129|15129):[0-9a-f]{64}:[^\u0000-\u001f\u007f]*$/u.test(value));
}

function validCards(s) {
  if (s.methodVersion !== 2 || !Array.isArray(s.weeklyCards) ||
      s.weeklyCards.length > Math.min(s.totals.new, cardLimit)) return false;
  const coordinates = new Set();
  for (const c of s.weeklyCards) {
    if (!record(c) || !validCoordinate(c.coordinate) || coordinates.has(c.coordinate) || !text(c.title, 160) || !c.title.trim() ||
        !text(c.description, 140) || !inWeek(c.publishedAt, s.weekStartUtc)) return false;
    coordinates.add(c.coordinate);
  }
  return true;
}

export function validSnapshot(s) {
  if (!record(s) || ![1, 2].includes(s.schemaVersion) || ![1, 2].includes(s.methodVersion) ||
      !validWeek(s.weekStartUtc) || !isDigest(s.manifestSha256) || !(s.supersedes === null || isDigest(s.supersedes))) return false;
  const start = Date.parse(s.weekStartUtc + 'T00:00:00Z');
  if (s.weekEndExclusiveUtc !== new Date(start + 7 * day).toISOString().slice(0, 10) ||
      !text(s.observedAt, 32) || !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{3})?Z$/.test(s.observedAt) ||
      !(Date.parse(s.observedAt) >= start) ||
      new Date(s.observedAt).toISOString() !== s.observedAt.replace(/(\d\d:\d\d:\d\d)Z$/, '$1.000Z') ||
      !validCoverage(s.coverage)) return false;
  if (s.reconstruction !== undefined) {
    const r = s.reconstruction;
    if (s.schemaVersion !== 2 || !record(r) || r.historicalCoverage !== 'unknown' ||
        r.retrievedAtUtc !== s.observedAt || !text(r.asOfUtc, 32)) return false;
    const cutoff = Date.parse(r.asOfUtc);
    if (!Number.isFinite(cutoff) || new Date(cutoff).toISOString() !== r.asOfUtc ||
        cutoff < start || cutoff >= start + 7 * day || cutoff > Date.parse(s.observedAt)) return false;
    if (!Array.isArray(s.weeklyCards) || s.weeklyCards.some(c => !record(c) || c.publishedAt * 1000 > cutoff)) return false;
  }
  const t = s.totals;
  if (!record(t) || !count(t.observed) || !count(t.comparable) || t.comparable > t.observed ||
      !count(t.withNoDeclarations) || t.withNoDeclarations > t.comparable ||
      !(s.methodVersion === 1 && t.new === null || count(t.new) && t.new <= t.observed)) return false;
  if (!record(s.capabilities) || Object.keys(s.capabilities).length > 128 ||
      !Object.entries(s.capabilities).every(([name, c]) => /^[a-z][a-z0-9.-]{0,63}$/.test(name) && record(c) &&
        [c.requiredOnly, c.optionalOnly, c.both].every(count) &&
        c.requiredOnly + c.optionalOnly + c.both <= t.comparable)) return false;
  return s.schemaVersion === 1 || validCards(s);
}

export function readSnapshot(event, author = publisherKey) {
  try {
    if (!record(event) || event.pubkey !== author || event.kind !== prototypeKind || !isDigest(event.id) ||
        !count(event.created_at) || typeof event.sig !== 'string' || !/^[0-9a-f]{128}$/.test(event.sig) ||
        !text(event.content, contentLimit) || encoder.encode(event.content).length > contentLimit ||
        !Array.isArray(event.tags) || event.tags.length > 32 ||
        !event.tags.every(t => Array.isArray(t) && t.length <= 8 && t.every(v => text(v, 512))) ||
        !event.tags.some(([k, v]) => k === 't' && v === seriesTag)) return null;
    // Verify the received wire fields, independent of any library verification cache.
    const wire = { id: event.id, pubkey: author, kind: event.kind, created_at: event.created_at,
      tags: event.tags.map(t => [...t]), content: event.content, sig: event.sig };
    if (!verifyEvent(wire)) return null;
    const snapshot = JSON.parse(wire.content);
    if (!validSnapshot(snapshot)) return null;
    if (snapshot.schemaVersion === 2 && !wire.tags.some(([k, v]) => k === 'd' && v === snapshot.weekStartUtc)) return null;
    return { event: wire, snapshot };
  } catch {
    return null;
  }
}

// The first original owns a week. Corrections must name a known same-week, same-author parent.
// At each fork take the newest direct child, breaking timestamp ties with the lowest ID.
export function selectEditions(candidates) {
  const weeks = new Map();
  for (const entry of candidates) {
    const week = entry.snapshot.weekStartUtc;
    if (!weeks.has(week)) weeks.set(week, new Map());
    weeks.get(week).set(entry.event.id, entry);
  }
  const byId = (a, b) => a.event.id < b.event.id ? -1 : a.event.id > b.event.id ? 1 : 0;
  const editions = [];
  for (const group of weeks.values()) {
    const entries = [...group.values()];
    let head = entries.filter(e => e.snapshot.supersedes === null)
      .sort((a, b) => a.event.created_at - b.event.created_at || byId(a, b))[0];
    if (!head) continue;
    while (true) {
      const children = entries.filter(e => e.snapshot.supersedes === head.event.id &&
        e.event.pubkey === head.event.pubkey && e.event.created_at >= head.event.created_at);
      if (!children.length) break;
      head = children.sort((a, b) => b.event.created_at - a.event.created_at || byId(a, b))[0];
    }
    editions.push(head);
  }
  return editions.sort((a, b) => a.snapshot.weekStartUtc.localeCompare(b.snapshot.weekStartUtc));
}
