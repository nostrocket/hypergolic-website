import { createHash } from 'node:crypto';
import { access, readFile, readdir } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { cardFields, inWeek, readSnapshot, validIcon, validSnapshot } from './contract.js';
import { createPostPreview, shareImagePath } from './post.js';

export async function loadEditions() {
  const drafts = process.env.INSIGHTS_PREVIEW_DRAFTS === '1';
  const directory = resolve(process.env.INSIGHTS_DIRECTORY ?? (drafts ? '.insights-queue' : 'data/insights'));
  const names = await readdir(directory).catch(error => {
    if (error.code !== 'ENOENT') throw error;
    return [];
  });
  const editions = [];
  for (const name of names.filter(name => /^\d{4}-\d\d-\d\d\.json$/.test(name)).sort()) {
    const edition = JSON.parse(await readFile(join(directory, name), 'utf8'));
    const event = edition.event;
    if (!event && !drafts) continue;
    const snapshot = event ? readSnapshot(event)?.snapshot : JSON.parse(edition.unsigned.content);
    if (!validSnapshot(snapshot) || name !== snapshot.weekStartUtc + '.json' ||
        edition.manifest.weekStartUtc !== snapshot.weekStartUtc ||
        snapshot.manifestSha256 !== createHash('sha256').update(JSON.stringify(edition.manifest)).digest('hex')) {
      throw new Error('Invalid snapshot event, date or manifest digest: ' + name);
    }
    const weekly = edition.manifest.napplets.filter(row => snapshot.methodVersion === 2 ?
      inWeek(row.publishedAt, snapshot.weekStartUtc) : row.firstSeen);
    const cards = await Promise.all(weekly.map(async row => {
      const card = cardFields(row);
      if (!validIcon(card.icon)) return card;
      const { hash, mime } = card.icon;
      const bytes = await readFile(join(directory, 'icons', hash)).catch(error => {
        if (error.code !== 'ENOENT') throw error;
        return null;
      });
      if (!bytes || bytes.length > 131072 || createHash('sha256').update(bytes).digest('hex') !== hash) return card;
      return { ...card, iconUrl: 'data:' + mime + ';base64,' + bytes.toString('base64') };
    }));
    const imagePath = shareImagePath(snapshot.weekStartUtc);
    const hasImage = await access(resolve('public', '.' + imagePath)).then(() => true, error => {
      if (error.code !== 'ENOENT') throw error;
      return false;
    });
    editions.push({
      snapshot,
      cards,
      draft: !event,
      event,
      shareImage: hasImage ? { path: imagePath, alt: createPostPreview(snapshot).alt } : undefined,
    });
  }
  return editions;
}
