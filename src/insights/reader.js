import { cardFields, readSnapshot, selectEditions, validWeek } from './contract.js';
import { discover } from './discovery.js';
import { verifiedIcon } from './media.js';
import { editionLabel } from './post.js';
import { editionRoute, renderInsights } from './view.js';

function enablePicker(root) {
  root.addEventListener('change', event => {
    const picker = event.target.closest('.capability-picker');
    if (!picker) return;
    const fields = new FormData(picker);
    for (const section of root.querySelectorAll('[data-capability]')) {
      section.hidden = section.dataset.capability !== fields.get('domain');
      for (const measure of section.querySelectorAll('[data-measure]')) {
        measure.hidden = measure.dataset.measure !== fields.get('measure');
      }
    }
  });
}

async function loadIcons(root) {
  const groups = new Map();
  for (const slot of root.querySelectorAll('[data-icon]')) {
    if (slot.querySelector('img')) continue;
    const key = slot.dataset.icon + ':' + slot.dataset.mime;
    if (!groups.has(key) && groups.size >= 32) continue;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(slot);
  }
  const jobs = groups.values();
  async function worker() {
    for (const slots of jobs) {
      const { icon: hash, mime } = slots[0].dataset;
      const blob = await verifiedIcon({ hash, mime });
      if (!blob) continue;
      const url = URL.createObjectURL(blob);
      for (const slot of slots) {
        const initial = slot.textContent.trim();
        const image = new Image();
        image.alt = '';
        image.onerror = () => { slot.textContent = initial; };
        image.src = url;
        slot.replaceChildren(image);
      }
    }
  }
  await Promise.all([worker(), worker(), worker()]);
}

export async function startReader() {
  const root = document.querySelector('.insights');
  enablePicker(root);
  if (!root.hasAttribute('data-archive')) return;
  const status = document.querySelector('#insights-status');
  const seed = JSON.parse(root.dataset.archive);
  const candidates = new Map();
  const archived = new Map();
  for (const { event, cards } of seed) {
    const entry = readSnapshot(event);
    if (!entry) continue;
    candidates.set(event.id, { ...entry, cards });
    archived.set(entry.snapshot.weekStartUtc, event.id);
  }
  const requested = root.dataset.week ?? new URLSearchParams(location.search).get('week');
  if (requested !== null && !validWeek(requested)) {
    root.textContent = 'Invalid edition date.';
    return;
  }
  const before = selectEditions(candidates.values());
  const selected = editions => requested ? editions.find(e => e.snapshot.weekStartUtc === requested) : editions.at(-1);
  function render(editions) {
    const entry = selected(editions);
    let snapshotUrl;
    if (entry) {
      const week = entry.snapshot.weekStartUtc;
      const route = editionRoute(week, archived, entry);
      snapshotUrl = archived.get(week) === entry.event.id ? route + 'snapshot.json' :
        URL.createObjectURL(new Blob([JSON.stringify(entry.event, null, 2)], { type: 'application/json' }));
      if (requested) {
        document.title = 'Napplet Insights · ' + editionLabel(entry.snapshot) + ' · Hypergolic';
        document.querySelector('link[rel=canonical]').href = new URL(route, 'https://hypergolic.sh');
      }
    }
    root.innerHTML = renderInsights(editions, requested, archived, snapshotUrl);
  }
  if (requested && !root.dataset.week) {
    if (selected(before)) render(before);
    else root.textContent = 'Looking for the requested edition…';
  }
  const fixtureKey = import.meta.env.DEV && import.meta.env.PUBLIC_INSIGHTS_FIXTURE_KEY;
  const options = fixtureKey ? { author: fixtureKey, relays: ['ws://127.0.0.1:4482'] } : {};
  const { editions, results } = await discover({ ...options, week: requested, eventId: new URLSearchParams(location.search).get('event') });
  for (const entry of editions) {
    if (!candidates.has(entry.event.id)) candidates.set(entry.event.id,
      { ...entry, cards: entry.snapshot.schemaVersion === 2 ? entry.snapshot.weeklyCards.map(cardFields) : [] });
  }
  const after = selectEditions(candidates.values());
  if (after.map(e => e.event.id).join() !== before.map(e => e.event.id).join() || !selected(after)) render(after);
  const complete = results.filter(r => r.status === 'complete').length;
  status.textContent = complete === 0 ? 'Relay lookup incomplete. Showing available verified editions.' :
    complete < results.length ? `Verified editions from available sources. ${complete} of ${results.length} relays completed the lookup.` : '';
  void loadIcons(root);
}
