import { spawnSync } from 'node:child_process';
import { access, mkdtemp, rm, mkdir, link, readFile, readdir, writeFile } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createHash, randomBytes } from 'node:crypto';
import { parseArgs } from 'node:util';
import { generateSecretKey, getEventHash, getPublicKey, nip19, SimplePool } from 'nostr-tools';
import { BunkerSigner, createNostrConnectURI } from 'nostr-tools/nip46';
import { RELAYS } from '../src/explorer/live.js';
import { knownPublicationIds } from '../src/insights/known.js';
import { discover } from '../src/insights/discovery.js';
import { readSnapshot, selectEditions } from '../src/insights/contract.js';
import { collectWeekly } from '../src/insights/collect.js';
import { createEdition, observationWeek, prototypeKind, publisherKey, verifyApproval } from '../src/insights/snapshot.js';
import { capabilityRows, createPostPreview, editionLabel, publicEditionUrl, shareImagePath } from '../src/insights/post.js';
import { probeSnapshotRelays, publishSnapshot, readBackEvent } from '../src/insights/relay-publication.js';

const { positionals: [command, editionDate, ...additionalDates], values } = parseArgs({
  allowPositionals: true,
  options: {
    queue: { type: 'string', default: '.insights-queue' },
    relay: { type: 'string' },
    chrome: { type: 'string' },
    'test-npub': { type: 'string' },
  },
});
const queue = resolve(values.queue);

async function within(task, milliseconds) {
  let timer;
  try {
    return await Promise.race([
      task,
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error('Timed out waiting for Amber. Open the signer and try again.')), milliseconds);
      }),
    ]);
  } finally {
    clearTimeout(timer);
  }
}

async function queueEdition() {
  await mkdir(queue, { recursive: true, mode: 0o700 });
  const week = observationWeek();
  const file = join(queue, week.weekStartUtc + '.json');
  const existing = await loadJson(file).catch(error => {
    if (error.code === 'ENOENT') return null;
    throw error;
  });
  if (existing) {
    await writePost(file, existing);
    console.log('Existing draft:', file);
    return;
  }
  const archive = fileURLToPath(new URL('../data/insights/', import.meta.url));
  const known = await knownPublicationIds(archive, queue, week.weekStartUtc);
  const observation = await collectWeekly(known);
  let edition = { ...createEdition({ ...observation, week, kind: prototypeKind }),
    sourceEventIds: observation.sourceEventIds, unresolvedEventIds: observation.unresolved };
  const scratch = await mkdtemp(join(queue, 'write-'));
  try {
    const candidate = join(scratch, 'edition.json');
    await writeFile(candidate, JSON.stringify(edition, null, 2) + '\n', { mode: 0o600 });
    await link(candidate, file);
  } catch (error) {
    if (error.code !== 'EEXIST') throw error;
    edition = JSON.parse(await readFile(file, 'utf8'));
  } finally {
    await rm(scratch, { recursive: true, force: true });
  }
  await writePost(file, edition);
  console.log('Unsigned draft:', file);
  const { new: publishedOrUpdated, ...totals } = edition.snapshot.totals;
  console.log(JSON.stringify({ ...totals, publishedOrUpdated, coverage: edition.snapshot.coverage }, null, 2));
}

async function writePost(file, edition) {
  const backdrop = await readFile(new URL('../public/assets/launch-wide-1600.webp', import.meta.url));
  const { image, alt, text } = createPostPreview(edition.snapshot, backdrop);
  await Promise.all([
    writeFile(file.replace(/\.json$/, '.svg'), image),
    writeFile(file.replace(/\.json$/, '.txt'), text),
    writeFile(file.replace(/\.json$/, '.alt.txt'), alt + '\n'),
  ]);
}

function editionFile(suffix = '', date = editionDate) {
  if (!/^\d{4}-\d\d-\d\d$/.test(date ?? '')) throw new Error('Specify an edition date as YYYY-MM-DD.');
  return join(queue, date + suffix + '.json');
}

async function loadJson(file) {
  return JSON.parse(await readFile(file, 'utf8'));
}

async function writeJson(file, value, flag = 'w') {
  await writeFile(file, JSON.stringify(value, null, 2) + '\n', { flag, mode: 0o600 });
}

async function checkPublicationRelays() {
  const draft = await loadJson(editionFile());
  const bytes = Buffer.byteLength(draft.unsigned.content);
  const results = await probeSnapshotRelays(RELAYS, prototypeKind, bytes);
  await writeJson(editionFile('.relay-check'), { kind: prototypeKind, bytes, checkedAt: new Date().toISOString(), results });
  console.log(JSON.stringify(results, null, 2));
  if (!results.some(row => row.write.status === 'accepted' && row.read?.status === 'verified')) {
    throw new Error('No candidate relay accepted the probe and served it back.');
  }
}

async function previouslyPublishedRelays(unsigned, targetDate) {
  const dates = (await readdir(queue)).flatMap(name => {
    const match = /^([0-9]{4}-[0-9]{2}-[0-9]{2})\.publication\.json$/.exec(name);
    return match && match[1] !== targetDate ? [match[1]] : [];
  }).sort().reverse();
  const wireSize = event => Buffer.byteLength(JSON.stringify(['EVENT', event]));
  const size = wireSize({ ...unsigned, pubkey: publisherKey, id: '0'.repeat(64), sig: '0'.repeat(128) });

  for (const date of dates) {
    const [receipt, approval, prior] = await Promise.all([
      loadJson(editionFile('.publication', date)),
      loadJson(editionFile('.approved', date)),
      loadJson(editionFile('.release', date)),
    ]);
    const { event } = approval;
    if (receipt.id !== event.id || event.kind !== unsigned.kind || !verifyApproval(event, prior.unsigned, publisherKey)) continue;
    const candidates = RELAYS.filter(url => receipt.results.some(row => row.url === url && row.read.status === 'verified'));
    const verified = await Promise.all(candidates.map(async url => {
      if (size > wireSize(event) || Buffer.byteLength(unsigned.content) > Buffer.byteLength(event.content)) {
        try {
          const response = await fetch(url.replace(/^wss:/, 'https:'), {
            headers: { Accept: 'application/nostr+json' },
            signal: AbortSignal.timeout(7000),
          });
          if (!response.ok) return false;
          const { limitation } = await response.json();
          if (!(limitation?.max_message_length >= size) ||
              (limitation.max_content_length != null && limitation.max_content_length < Array.from(unsigned.content).length)) return false;
        } catch {
          return false;
        }
      }
      return (await readBackEvent(url, event)).status === 'verified';
    }));
    const relays = candidates.filter((_, index) => verified[index]);
    if (relays.length) return { relays, checkedAt: new Date().toISOString(), priorEventId: event.id };
  }
  return { relays: [] };
}

async function queueRelease(date = editionDate) {
  const draft = await loadJson(editionFile('', date));
  const releaseFile = editionFile('.release', date);
  const queued = await loadJson(releaseFile).catch(error => {
    if (error.code !== 'ENOENT') throw error;
    return null;
  });
  if (queued) {
    if (queued.expectedPubkey !== publisherKey ||
        getEventHash({ ...queued.unsigned, pubkey: publisherKey }) !== getEventHash({ ...draft.unsigned, pubkey: publisherKey })) {
      throw new Error('The existing release has a different event ID. Review the saved release before continuing.');
    }
    console.log('Already queued for Exosquare approval:', releaseFile);
    return;
  }
  if (draft.unsigned.kind !== prototypeKind) throw new Error('Unexpected kind for the queued snapshot.');
  const check = await loadJson(editionFile('.relay-check', date)).catch(error => {
    if (error.code === 'ENOENT') return null;
    throw error;
  });
  const checkedAt = Date.parse(check?.checkedAt);
  const fresh = check?.kind === prototypeKind &&
    check.bytes >= Buffer.byteLength(draft.unsigned.content) &&
    Number.isFinite(checkedAt) && Math.abs(Date.now() - checkedAt) < 86400000;
  const probeRelays = fresh ? RELAYS.filter(url => check.results.some(row =>
    row.url === url && row.write.status === 'accepted' && row.read?.status === 'verified')) : [];
  const verification = probeRelays.length
    ? { relays: probeRelays, checkedAt: check.checkedAt }
    : await previouslyPublishedRelays(draft.unsigned, date);
  if (!verification.relays.length) throw new Error('No verified publishing relays for this snapshot.');
  await writeJson(releaseFile, {
    ...draft,
    expectedPubkey: publisherKey,
    relays: verification.relays,
    relayCheck: verification.checkedAt,
    ...(verification.priorEventId && { priorRelayEvidence: verification.priorEventId }),
  }, 'wx');
  console.log('Queued for Exosquare approval:', releaseFile);
  console.log('Verified publishing relays:', verification.relays.join(', '));
}

async function confirmDiscoverable(event) {
  const entry = readSnapshot(event);
  if (!entry) throw new Error('Invalid official snapshot.');
  const week = entry.snapshot.weekStartUtc;
  const { editions } = await discover({ week });
  const winner = selectEditions(editions).find(e => e.snapshot.weekStartUtc === week);
  if (winner?.event.id !== event.id) throw new Error('The reader has not selected the approved event for ' + week +
    '. Review the publication receipt and the edition history before retrying.');
  return publicEditionUrl(entry.snapshot);
}

async function publishRelease() {
  const release = await loadJson(editionFile('.release'));
  const { event } = await loadJson(editionFile('.approved'));
  if (!verifyApproval(event, release.unsigned, publisherKey)) {
    throw new Error('The approved event does not match the queued Exosquare release.');
  }
  if (!release.relays.length || release.relays.some(url => !RELAYS.includes(url))) {
    throw new Error('The release has invalid publication destinations.');
  }
  const results = await publishSnapshot(release.relays, event);
  await writeJson(editionFile('.publication'), { id: event.id, results, checkedAt: new Date().toISOString() });
  console.log(JSON.stringify(results, null, 2));
  if (results.some(row => row.read.status !== 'verified')) {
    throw new Error('Some relays could not serve the snapshot. See the publication receipt before retrying.');
  }
  console.log('Verified the Exosquare snapshot on every queued publishing relay.');
  if (JSON.parse(event.content).schemaVersion === 2) console.log('Discoverable edition:', await confirmDiscoverable(event));
}

function announcementImage(snapshot, url, png) {
  const { alt } = createPostPreview(snapshot);
  return ['imeta', 'url ' + url, 'm image/png',
    'dim ' + png.readUInt32BE(16) + 'x' + png.readUInt32BE(20), 'alt ' + alt,
    'x ' + createHash('sha256').update(png).digest('hex')];
}

async function queuePost() {
  const approved = await loadJson(editionFile('.approved'));
  const release = await loadJson(editionFile('.release'));
  const receipt = await loadJson(editionFile('.publication'));
  if (!verifyApproval(approved.event, release.unsigned, publisherKey) ||
      receipt.id !== approved.event.id || !receipt.results.some(row => row.read.status === 'verified')) {
    throw new Error('The official edition must be signed and verified on a relay before queuing the post.');
  }

  const snapshot = JSON.parse(approved.event.content);
  if (snapshot.schemaVersion === 2) {
    const url = await confirmDiscoverable(approved.event);
    const draft = await readFile(editionFile('', editionDate).replace(/\.json$/, '.nostr-post.txt'), 'utf8');
    if (!draft.trim().endsWith(url)) throw new Error('The announcement must end with ' + url);
    const unsigned = { kind: 1, created_at: Math.floor(Date.now() / 1000), content: draft.trim(), tags: [] };
    const imagePath = shareImagePath(editionDate);
    const local = await readFile(resolve('public', '.' + imagePath)).catch(error => {
      if (error.code === 'ENOENT') return null;
      throw error;
    });
    if (local) {
      const imageUrl = new URL(imagePath, url).href;
      const response = await fetch(imageUrl, { redirect: 'error', signal: AbortSignal.timeout(12000) });
      if (!response.ok || response.headers.get('content-type')?.split(';')[0] !== 'image/png' ||
          !local.equals(Buffer.from(await response.arrayBuffer()))) {
        throw new Error('The hosted share image did not match the prepared PNG.');
      }
      unsigned.content += '\n\n' + imageUrl;
      unsigned.tags.push(announcementImage(snapshot, imageUrl, local));
    }
    await writeJson(editionFile('.post-queued'), { expectedPubkey: publisherKey, unsigned }, 'wx');
    console.log('Queued Exosquare Nostr post:', editionFile('.post-queued'));
    console.log(unsigned.content);
    return;
  }

  const base = 'https://hypergolic.sh';
  const editionUrl = base + '/insights/' + editionDate + '/';
  const imagePath = shareImagePath(editionDate);
  const imageUrl = base + imagePath;
  const getLive = async url => {
    const response = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(12000) });
    if (!response.ok) throw new Error('The edition or its asset is not live at ' + url);
    return response;
  };

  const [page, event, png, localImage, draft] = await Promise.all([
    getLive(editionUrl).then(response => response.text()),
    getLive(editionUrl + 'snapshot.json').then(response => response.json()),
    getLive(imageUrl).then(async response => {
      if (response.headers.get('content-type')?.split(';')[0] !== 'image/png') throw new Error('Expected a live PNG share card.');
      return Buffer.from(await response.arrayBuffer());
    }),
    readFile(resolve('public', '.' + imagePath)),
    readFile(join(queue, editionDate + '.nostr-post.txt'), 'utf8'),
  ]);
  if (event.id !== approved.event.id || !verifyApproval(event, release.unsigned, publisherKey) ||
      !page.includes('content="' + imageUrl + '"') || !png.equals(localImage)) {
    throw new Error('The live edition, signed snapshot, and share card did not match the prepared release.');
  }
  if (!draft.trim().endsWith(editionUrl)) throw new Error('The prepared post must end with its dated edition URL.');
  const unsigned = {
    kind: 1,
    created_at: Math.floor(Date.now() / 1000),
    content: draft.trim() + '\n\n' + imageUrl,
    tags: [announcementImage(snapshot, imageUrl, png)],
  };
  await writeJson(editionFile('.post-queued'), { expectedPubkey: publisherKey, unsigned }, 'wx');
  console.log('Queued Exosquare Nostr post:', editionFile('.post-queued'));
  console.log(unsigned.content);
}

async function previewOfficial(social, date = editionDate) {
  const base = editionFile('', date);
  const suffix = social ? '.post-preview' : '.snapshot-preview';
  const source = social ? editionFile('.post-queued', date) : base;
  const { unsigned } = await loadJson(source);
  const template = { ...unsigned, pubkey: publisherKey };
  const id = getEventHash(template);
  const publisher = nip19.npubEncode(publisherKey);
  const lines = [
    social ? 'Exosquare Nostr post' : 'Exosquare weekly snapshot',
    'Edition ' + date,
    'Publisher ' + publisher,
    'Expected event ID ' + id,
    'Kind ' + unsigned.kind,
    '',
  ];
  if (social) {
    lines.push(unsigned.content);
  } else {
    const snapshot = JSON.parse(unsigned.content);
    const { observed, new: newNapplets, comparable } = snapshot.totals;
    lines.push(
      editionLabel(snapshot),
      'Observed at ' + snapshot.observedAt,
      observed + ' napplets observed · ' + comparable + ' comparable',
      newNapplets === null ? 'Baseline edition' : newNapplets + (snapshot.methodVersion >= 2 ? ' published or updated this week' : ' new napplets'),
      'Relay coverage: ' + snapshot.coverage.status,
      ...snapshot.coverage.relays.map(({ url, status, issues }) => '  ' + url + ' · ' + status + (issues?.length ? ' · ' + issues.join(', ') : '')),
      '',
      'Top capability declarations',
      ...capabilityRows(snapshot).slice(0, 4).map(({ name, count }) => '  ' + name + ' · ' + count),
    );
    if (snapshot.schemaVersion === 2) {
      const k = snapshot.coverage.known;
      if (k) lines.push('', 'Checked ' + k.total + ' known publication IDs. Broad queries missed ' + k.queried +
        '. Exact lookups: ' + k.recovered + ' recovered, ' + k.unresolved + ' unresolved.');
      if (k?.queried) lines.push('Broad relay results had gaps. Unknown publication IDs may also be missing.');
      if (snapshot.reconstruction) lines.push('Historical cutoff ' + snapshot.reconstruction.asOfUtc,
        'Reconstructed from surviving records retrieved ' + snapshot.reconstruction.retrievedAtUtc + '. Historical coverage is unknown.');
      lines.push('Weekly cards: ' + snapshot.weeklyCards.length + ' of ' + newNapplets,
        ...snapshot.weeklyCards.map(card => '  ' + card.title), 'Edition link: ' + publicEditionUrl(snapshot));
    }
    const png = base.replace(/\.json$/, '.png');
    const svg = base.replace(/\.json$/, '.svg');
    for (const image of [png, svg]) {
      try { await access(image); } catch (error) {
        if (error.code !== 'ENOENT') throw error;
        continue;
      }
      lines.push('', 'Share image preview ' + image);
      break;
    }
  }
  lines.push('', 'Exact event template', JSON.stringify(template, null, 2), '');

  const preview = join(queue, date + suffix + '.txt');
  await writeFile(preview, lines.join('\n'), { mode: 0o600 });
  await writeJson(editionFile(suffix, date), { eventId: id, template });
  console.log('Review before signing:', preview);
  console.log('Exact event:', editionFile(suffix, date));
}

async function assertReviewed(unsigned, social, date) {
  const preview = await loadJson(editionFile(social ? '.post-preview' : '.snapshot-preview', date)).catch(error => {
    if (error.code === 'ENOENT') throw new Error('Generate and review the official preview before requesting a signature.');
    throw error;
  });
  if (preview.eventId !== getEventHash({ ...unsigned, pubkey: publisherKey })) {
    throw new Error('The queued event changed after preview. Generate and review a fresh preview.');
  }
}

async function prepareWeekly() {
  const date = observationWeek().weekStartUtc;
  const published = await loadJson(editionFile('.publication', date)).catch(error => {
    if (error.code === 'ENOENT') return null;
    throw error;
  });
  if (published?.results.some(row => row.read.status === 'verified')) {
    console.log('Edition ' + date + ' is already published. No new draft was queued.');
    return;
  }
  await queueEdition();
  const draft = await loadJson(editionFile('', date));
  if (draft.snapshot.schemaVersion !== 2 || !draft.snapshot.coverage.known) {
    throw new Error('Existing draft predates v2 collection. The saved draft and any approval are preserved for review.');
  }
  await previewOfficial(false, date);
  await queueRelease(date);
  try {
    await renderPost(date);
  } catch (error) {
    console.error(error.message);
    console.error('The unsigned draft, exact event preview and SVG are ready. PNG rendering can be retried.');
    process.exitCode = 1;
    return;
  }
  await previewOfficial(false, date);
}

async function signEdition({ production = false, social = false } = {}) {
  if (!values.relay || new URL(values.relay).protocol !== 'wss:') throw new Error('Specify a secure signing relay.');
  const expected = values['test-npub'];
  const fingerprint = expected?.match(/^(npub1[023456789acdefghjklmnpqrstuvwxyz]{3,}):([023456789acdefghjklmnpqrstuvwxyz]{8,})$/);
  const account = production || fingerprint ? null : nip19.decode(expected ?? '');
  if (!production && account && (account.type !== 'npub' || account.data === publisherKey)) {
    throw new Error('Use a throwaway npub for test-sign.');
  }
  const pending = [];
  for (const date of new Set([editionDate, ...additionalDates])) {
    const edition = await loadJson(editionFile(social ? '.post-queued' : production ? '.release' : '', date));
    if (production) {
      if (edition.expectedPubkey !== publisherKey || edition.unsigned.kind !== (social ? 1 : prototypeKind)) {
        throw new Error('The queued release does not match the configured official publisher and kind.');
      }
      await assertReviewed(edition.unsigned, social, date);
      const existing = await loadJson(editionFile(social ? '.post-approved' : '.approved', date)).catch(error => {
        if (error.code !== 'ENOENT') throw error;
        return null;
      });
      if (existing) {
        if (!verifyApproval(existing.event, edition.unsigned, publisherKey)) throw new Error('Approval mismatch for ' + date);
        console.log('Existing verified signature for', date);
        continue;
      }
    }
    pending.push({ date, edition });
  }
  if (!pending.length) return;
  const label = social ? 'Nostr post' : 'snapshot';
  const key = generateSecretKey();
  const uri = createNostrConnectURI({
    clientPubkey: getPublicKey(key), relays: [values.relay],
    secret: randomBytes(16).toString('hex'),
    name: social ? 'Exosquare Insights post' : production ? 'Exosquare Napplet Insights' : 'Napplet Insights throwaway test',
  });
  const pairingDirectory = await mkdtemp(join(queue, 'pairing-'));
  const qr = join(pairingDirectory, 'amber.png');
  const pool = new SimplePool();
  let signer;
  try {
    if (process.platform === 'darwin') {
      const swift = fileURLToPath(new URL('./insights-qr.swift', import.meta.url));
      const cache = join(queue, 'swift-cache');
      await mkdir(cache, { recursive: true });
      const rendered = spawnSync('swift', ['-module-cache-path', cache, swift, qr], { input: uri + '\n', encoding: 'utf8' });
      if (rendered.status !== 0) throw new Error('Unable to render the Amber pairing QR with Swift.');
      console.log('Scan the private Amber pairing QR:', qr);
    } else {
      console.log('Open this one-time connection in Amber:\n' + uri);
    }
    const pairingTimeout = AbortSignal.timeout(180000);
    try {
      signer = await BunkerSigner.fromURI(key, uri, { pool }, pairingTimeout);
    } catch (error) {
      if (pairingTimeout.aborted) throw new Error('Amber pairing expired before approval.');
      throw error;
    }
    const signerKey = await within(signer.getPublicKey(), 15000);
    const signerNpub = nip19.npubEncode(signerKey);
    const matchesTest = !production && signerKey !== publisherKey && (fingerprint
      ? signerNpub.startsWith(fingerprint[1]) && signerNpub.endsWith(fingerprint[2])
      : signerKey === account.data);
    if (production ? signerKey !== publisherKey : !matchesTest) throw new Error('Amber selected a different account.');
    console.log((production ? 'Official Exosquare' : 'Throwaway') + ' account matched. Review and approve the ' + label + ' in Amber.');
    for (const { date, edition } of pending) {
      console.log('Requesting approval for', date);
      const signed = await within(signer.signEvent(edition.unsigned), 180000);
      if (!verifyApproval(signed, edition.unsigned, signerKey)) throw new Error('Signer response did not match the queued ' + label + '.');
      if (production) {
        const file = editionFile(social ? '.post-approved' : '.approved', date);
        await writeJson(file, social ? { event: signed } : { event: signed, manifest: edition.manifest }, 'wx');
        console.log('Saved verified Exosquare signature for', date, signed.id);
      } else {
        await writeJson(editionFile('.test-signed', date), signed);
        console.log('Throwaway signature verified and saved locally.');
      }
    }
  } finally {
    await signer?.close();
    pool.destroy();
    await rm(pairingDirectory, { recursive: true, force: true });
  }
  // Some relay clients can retain reconnect timers after their sockets close.
  await new Promise(resolve => process.stdout.write('', resolve));
  process.exit(0);
}

async function renderPost(date = editionDate) {
  const base = editionFile('', date);
  const input = base.replace(/\.json$/, '.svg');
  await readFile(input);
  const output = base.replace(/\.json$/, '.png');
  const profile = await mkdtemp(join(queue, 'render-'));
  const chrome = values.chrome ?? (process.platform === 'darwin'
    ? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' : 'chromium');
  try {
    const result = spawnSync(chrome, [
      '--headless', '--disable-gpu', '--disable-background-networking', '--no-first-run',
      '--hide-scrollbars', '--window-size=1200,630', '--user-data-dir=' + profile,
      '--screenshot=' + output, pathToFileURL(input).href,
    ], { encoding: 'utf8', timeout: 30000 });
    if (result.error || result.status !== 0) throw new Error('Share image render failed: ' + (result.error?.message ?? result.stderr));
    const image = await readFile(output);
    if (image.readUInt32BE(16) !== 1200 || image.readUInt32BE(20) !== 630) throw new Error('Expected a 1200×630 share image.');
    console.log(output);
  } finally {
    await rm(profile, { recursive: true, force: true });
  }
}

try {
  if (additionalDates.length && command !== 'approve') throw new Error('Multiple edition dates are supported only for snapshot approval.');
  if (command === 'collect') await queueEdition();
  else if (command === 'prepare-weekly') await prepareWeekly();
  else if (command === 'preview-snapshot') await previewOfficial(false);
  else if (command === 'preview-post') await previewOfficial(true);
  else if (command === 'test-sign') await signEdition();
  else if (command === 'probe-relays') await checkPublicationRelays();
  else if (command === 'queue-release') await queueRelease();
  else if (command === 'approve') await signEdition({ production: true });
  else if (command === 'queue-post') await queuePost();
  else if (command === 'approve-post') await signEdition({ production: true, social: true });
  else if (command === 'publish') await publishRelease();
  else if (command === 'render-post') await renderPost();
  else throw new Error('Commands: collect, prepare-weekly, preview-snapshot, preview-post, render-post, test-sign, probe-relays, queue-release, approve, publish, queue-post, approve-post');
} catch (error) {
  console.error(error.message);
  process.exit(1);
}
