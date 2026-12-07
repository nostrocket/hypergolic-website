import { RELAYS } from '../explorer/live.js';
import { isDigest, prototypeKind, publisherKey, readSnapshot, seriesTag, validWeek } from './contract.js';

const encoder = new TextEncoder();
const limit = 128;

function readRelay(url, requests, author, onEdition, timeout) {
  return new Promise(resolve => {
    let socket, timer, frames = 0, bytes = 0, done = false;
    function finish(status) {
      if (done) return;
      done = true;
      clearTimeout(timer);
      socket?.close();
      resolve({ url, status });
    }

    try {
      socket = new WebSocket(url);
      timer = setTimeout(() => finish('timeout'), timeout);
      socket.onopen = () => {
        for (const [id, filter] of requests) socket.send(JSON.stringify(['REQ', id, filter]));
      };
      socket.onerror = socket.onclose = () => finish('unavailable');
      socket.onmessage = ({ data }) => {
        if (done) return;
        if (++frames > 320 || typeof data !== 'string' || data.length > 96 * 1024 ||
            (bytes += encoder.encode(data).length) > 4 * 1024 * 1024) return finish('limited');
        let frame;
        try { frame = JSON.parse(data); } catch { return; }
        if (!Array.isArray(frame)) return;
        const [type, id, event] = frame;
        if (!requests.has(id)) return;
        if (type === 'CLOSED') return finish('closed');
        if (type === 'EOSE') {
          socket.send(JSON.stringify(['CLOSE', id]));
          requests.delete(id);
          if (!requests.size) finish('complete');
        } else if (type === 'EVENT') {
          const filter = requests.get(id);
          if (filter.ids && !filter.ids.includes(event?.id)) return;
          const entry = readSnapshot(event, author);
          if (entry && (!filter['#d'] || filter['#d'].includes(entry.snapshot.weekStartUtc))) onEdition(entry);
        }
      };
    } catch { finish('unavailable'); }
  });
}

export async function discover({ week, eventId, relays = RELAYS, author = publisherKey } = {}) {
  const editions = new Map();
  const requested = new Set();
  const deadline = Date.now() + 9000;
  const base = { kinds: [prototypeKind], authors: [author], '#t': [seriesTag], limit };
  const filters = [['insights', base]];
  if (validWeek(week)) filters.push(['edition', { ...base, '#d': [week] }]);
  if (isDigest(eventId)) filters.push(['shared', { ...base, ids: [eventId], limit: 1 }]);
  function query(filters) {
    return Promise.all(relays.map(url => readRelay(url, new Map(filters), author,
      entry => editions.set(entry.event.id, entry), Math.max(1, deadline - Date.now()))));
  }
  const results = await query(filters);
  // Older corrections can reference parents outside the recent window or on a different relay.
  for (let depth = 0; depth < 4 && Date.now() < deadline; depth++) {
    const missing = [...new Set([...editions.values()].map(e => e.snapshot.supersedes)
      .filter(id => id && !editions.has(id) && !requested.has(id)))].sort().slice(0, 32);
    if (!missing.length) break;
    for (const id of missing) requested.add(id);
    await query([['parents', { ...base, ids: missing, limit: missing.length }]]);
  }
  return { editions: [...editions.values()], results };
}
