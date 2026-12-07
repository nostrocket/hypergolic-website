import { createHash } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { isDigest, readSnapshot } from './contract.js';

export async function knownPublicationIds(archive, queue, week) {
  const ids = new Set();
  const json = async path => JSON.parse(await readFile(path, 'utf8'));
  function add(list) {
    if (!Array.isArray(list) || !list.every(isDigest)) throw new Error('Invalid known publication ID list');
    for (const id of list) ids.add(id);
  }
  for (const [directory, local] of [[archive, false], [queue, true]]) {
    for (const name of (await readdir(directory)).sort()) {
      if (local && name === 'known-event-ids.json') {
        add(await json(join(directory, name)));
        continue;
      }
      if (!/^\d{4}-\d\d-\d\d(?:\.approved)?\.json$/.test(name) || name.slice(0, 10) >= week) continue;
      const entry = await json(join(directory, name));
      if (local && !name.endsWith('.approved.json')) {
        // These are lookup hints. Only independently verified relay events enter the store.
        add(entry.sourceEventIds ?? entry.manifest.napplets.map(row => row.eventId));
        continue;
      }
      const verified = readSnapshot(entry.event);
      if (verified?.snapshot.weekStartUtc !== name.slice(0, 10) ||
          verified.snapshot.manifestSha256 !== createHash('sha256').update(JSON.stringify(entry.manifest)).digest('hex')) {
        throw new Error('Invalid signed Insights archive: ' + name);
      }
      add(entry.manifest.napplets.map(row => row.eventId));
    }
  }
  return ids;
}
