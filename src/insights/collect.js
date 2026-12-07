import { RELAYS } from '../explorer/live.js';
import { createStore } from '../explorer/model.js';

const kinds = [15129, 35129];
const limits = Object.freeze({
  page: 100,
  boundary: 500,
  requests: 180,
  frames: 12000,
  bytes: 16 * 1024 * 1024,
  frameBytes: 384 * 1024,
  eventBytes: 256 * 1024,
  queryBytes: 12000,
  targets: 40,
  timeout: 7000,
  deadline: 55000,
});

function reader(url, deadline) {
  const socket = new WebSocket(url);
  let opened = false, disconnected = false, pending, requests = 0, frames = 0, bytes = 0;
  let replies = 0, largestSkippedFrame = 0;
  const issues = new Set();

  function finish(result) {
    if (!pending) return;
    const request = pending;
    pending = undefined;
    clearTimeout(request.timer);
    if (socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify(['CLOSE', request.id]));
    request.resolve({ events: [...request.events.values()], ...result });
  }

  function disconnect(reason) {
    if (disconnected) return;
    disconnected = true;
    issues.add(reason);
    finish({ ok: false });
    socket.close();
  }

  socket.onopen = () => {
    opened = true;
    if (pending) socket.send(JSON.stringify(['REQ', pending.id, pending.filter]));
  };
  socket.onerror = () => disconnect('WebSocket connection failed');
  socket.onclose = () => disconnect('Relay disconnected');
  socket.onmessage = ({ data }) => {
    if (++frames > limits.frames) return disconnect('Relay frame budget reached');
    if (typeof data !== 'string') return disconnect('Unexpected non-text relay frame');
    if (data.length > limits.bytes - bytes) return disconnect('Relay byte budget reached');
    const size = Buffer.byteLength(data);
    bytes += size;
    if (bytes > limits.bytes) return disconnect('Relay byte budget reached');
    if (size > limits.frameBytes) {
      largestSkippedFrame = Math.max(largestSkippedFrame, size);
      issues.add('Oversized relay frame skipped');
      return;
    }
    let frame;
    try { frame = JSON.parse(data); } catch { return disconnect('Invalid relay JSON'); }
    if (!Array.isArray(frame)) return;
    const [type, id, value] = frame;
    if (!pending || id !== pending.id) return;
    if (type === 'CLOSED') {
      issues.add(/^rate-limited:/.test(value) ? 'Relay rate limited a request' : 'Relay closed a request');
      return finish({ ok: false });
    }
    if (type === 'EOSE') {
      replies++;
      const hints = Array.isArray(value) ? value : [];
      if (hints.includes('auth')) issues.add('Relay reports additional events require authentication');
      return finish({
        ok: true,
        more: hints.includes('more'),
        complete: hints.includes('finish') && !hints.includes('auth'),
      });
    }
    if (type !== 'EVENT') return;
    const filter = pending.filter;
    const time = value?.created_at;
    const tag = filter['#e'] ? 'e' : filter['#a'] ? 'a' : null;
    const matches = !tag || (Array.isArray(value?.tags) && value.tags.some(
      item => Array.isArray(item) && item[0] === tag && filter['#' + tag].includes(item[1]),
    ));
    if (!value || !/^[a-f0-9]{64}$/.test(value.id) || !filter.kinds.includes(value.kind) ||
        (filter.ids && !filter.ids.includes(value.id)) ||
        !Number.isSafeInteger(time) || time < (filter.since ?? 0) || time > filter.until || !matches) {
      issues.add('Relay returned an event outside the requested filter');
      return;
    }
    if (pending.events.size >= filter.limit && !pending.events.has(value.id)) {
      issues.add('Relay exceeded the requested page limit');
      return finish({ ok: false });
    }
    pending.events.set(value.id, value);
  };

  function query(filter) {
    if (disconnected) return Promise.resolve({ ok: false, events: [] });
    const time = Math.min(limits.timeout, deadline - Date.now());
    if (time <= 0 || requests >= limits.requests) {
      issues.add('Relay query budget reached');
      return Promise.resolve({ ok: false, events: [] });
    }
    const id = 'insights-' + ++requests;
    return new Promise(resolve => {
      pending = {
        id, filter, resolve, events: new Map(),
        timer: setTimeout(() => disconnect('Relay request timed out'), time),
      };
      if (opened) socket.send(JSON.stringify(['REQ', id, filter]));
    });
  }

  return {
    url, issues, query,
    get replies() { return replies; },
    get largestSkippedFrame() { return largestSkippedFrame; },
    close() {
      disconnected = true;
      socket.onopen = socket.onerror = socket.onclose = socket.onmessage = null;
      socket.close();
    },
  };
}

export async function paginate(query, filter, cutoff, ingest, issues) {
  let until = cutoff;
  while (until >= 0) {
    const page = await query({ ...filter, limit: limits.page, until });
    for (const event of page.events) ingest(event);
    if (!page.ok || (page.complete && !page.more)) return page.ok;
    if (!page.events.length) {
      if (page.more) issues.add('Relay reported more events without a pagination cursor');
      return !page.more;
    }

    const oldest = Math.min(...page.events.map(event => event.created_at));
    if (oldest < until) {
      // until is inclusive. Revisit the boundary to keep events that share the same second.
      until = oldest;
      continue;
    }

    // A timestamp-only cursor can stall when a whole page falls within the same second.
    const boundary = await query({ ...filter, limit: limits.boundary, since: until, until });
    for (const event of boundary.events) ingest(event);
    if (!boundary.ok) return false;
    if (boundary.more || (!boundary.complete && (boundary.events.length >= limits.boundary ||
        page.events.length >= limits.page || boundary.events.length !== page.events.length || boundary.events.length > 1 || page.more))) {
      issues.add('Possible truncation at a shared timestamp (same-second event limit)');
    }
    until--;
  }
  return true;
}

function deletionFilters(heads, peers) {
  const filters = [];
  const sources = [
    ['#e', heads.map(head => head.event.id)],
    ['#a', heads.map(head => head.key).filter(key => /^(15129|35129):/.test(key))],
  ];
  for (const [tag, values] of sources) {
    let batch = [], bytes = 0;
    for (const value of new Set(values)) {
      const size = Buffer.byteLength(JSON.stringify(value)) + 1;
      if (size > limits.queryBytes) {
        for (const peer of peers) peer.issues.add('Oversized deletion address skipped');
        continue;
      }
      if (batch.length >= limits.targets || bytes + size > limits.queryBytes) {
        filters.push({ kinds: [5], [tag]: batch });
        batch = [];
        bytes = 0;
      }
      batch.push(value);
      bytes += size;
    }
    if (batch.length) filters.push({ kinds: [5], [tag]: batch });
  }
  return filters;
}

// Some relays serve older versions only when addressed by event ID. Split partial
// batches so a relay's internal limit cannot hide the remaining explicit targets.
export async function checkKnownIds(peer, ids, cutoff, ingest) {
  async function check(batch) {
    const page = await peer.query({ kinds, ids: batch, until: cutoff, limit: batch.length });
    for (const event of page.events) ingest(event);
    if (!page.ok) return false;
    if ((page.complete && !page.more) || (!page.events.length && !page.more)) return true;
    const returned = new Set(page.events.map(e => e.id));
    const missing = batch.filter(id => !returned.has(id));
    if (!missing.length) return true;
    if (missing.length === 1 && !returned.size) {
      peer.issues.add('Relay reported more data for an unresolved exact ID');
      return false;
    }
    const middle = Math.ceil(missing.length / 2);
    if (!await check(missing.slice(0, middle))) return false;
    return middle === missing.length || await check(missing.slice(middle));
  }
  for (let i = 0; i < ids.length; i += limits.targets) {
    if (!await check(ids.slice(i, i + limits.targets))) return false;
  }
  return true;
}

export async function collectWeekly(knownIds = new Set()) {
  const observedAt = new Date().toISOString();
  const cutoff = Math.floor(Date.parse(observedAt) / 1000);
  const deadline = Date.now() + limits.deadline;
  const store = createStore({ maxEvents: 10000, maxBytes: 24 * 1024 * 1024, maxEventBytes: limits.eventBytes });
  const peers = RELAYS.map(url => reader(url, deadline));
  const sourceIds = new Set();
  const ingest = peer => event => {
    const result = store.ingest(event, peer.url, cutoff);
    if ((result === 'accepted' || result === 'duplicate') && kinds.includes(event.kind)) sourceIds.add(event.id);
    if (result === 'limited') peer.issues.add('Shared event store budget reached');
    if (result === 'oversized') peer.issues.add('Oversized event skipped');
    if (result === 'rejected') peer.issues.add('Invalid signed event skipped');
  };
  try {
    const heads = await Promise.all(peers.map(async peer => {
      let complete = true;
      for (const kind of kinds) {
        if (!await paginate(peer.query, { kinds: [kind] }, cutoff, ingest(peer), peer.issues)) complete = false;
      }
      return { complete, pages: peer.replies };
    }));
    const missing = [...knownIds].filter(id => !sourceIds.has(id)).sort();
    const checks = await Promise.all(peers.map(async peer => ({
      complete: await checkKnownIds(peer, missing, cutoff, ingest(peer)),
      pages: peer.replies,
    })));
    const unresolved = missing.filter(id => !sourceIds.has(id));
    const known = { total: knownIds.size, queried: missing.length,
      recovered: missing.length - unresolved.length, unresolved: unresolved.length };
    const filters = deletionFilters(store.snapshot(cutoff).heads, peers);
    const relays = await Promise.all(peers.map(async (peer, index) => {
      let complete = heads[index].complete && checks[index].complete;
      if (peer.replies > 0) {
        for (const filter of filters) {
          if (!await paginate(peer.query, filter, cutoff, ingest(peer), peer.issues)) {
            complete = false;
            break;
          }
        }
      }
      const status = !peer.replies ? 'failed' : complete && !peer.issues.size ? 'complete' : 'limited';
      return {
        url: peer.url,
        status,
        publicationPages: heads[index].pages,
        knownIdPages: checks[index].pages - heads[index].pages,
        deletionPages: peer.replies - checks[index].pages,
        ...(peer.largestSkippedFrame && { largestSkippedFrame: peer.largestSkippedFrame }),
        ...(peer.issues.size && { issues: [...peer.issues] }),
      };
    }));
    return { store, coverage: { relays, known }, observedAt, sourceEventIds: [...sourceIds].sort(), unresolved };
  } finally {
    for (const peer of peers) peer.close();
  }
}
