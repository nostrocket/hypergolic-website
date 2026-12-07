import { capabilityRows, editionLabel } from './post.js';
import { validIcon } from './contract.js';

// Both the static Pages build and the live reader use this markup. Only template
// literals create fragments. Every scalar interpolation (including attributes) is escaped.
class Fragment {
  constructor(value) { this.value = value; }
}
function escape(value) {
  if (Array.isArray(value)) return value.map(escape).join('');
  if (value instanceof Fragment) return value.value;
  if (value == null || value === false) return '';
  return String(value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}
function html(strings, ...values) {
  return new Fragment(strings.reduce((out, s, i) => out + s + escape(values[i]), ''));
}
const shades = ['#ffb964', '#b97849', '#795343', '#424d62', '#20344a'];

export function editionRoute(week, archived, entry) {
  if (archived.has(week)) return `/insights/${week}/`;
  const query = new URLSearchParams({ week });
  // Legacy events predate the week index. Preserve an exact lookup for old shares.
  if (entry?.snapshot.schemaVersion === 1) query.set('event', entry.event.id);
  return '/insights/?' + query;
}

function chart(heading, entries, route, format = String) {
  const width = 460, height = 140;
  const max = Math.max(1, ...entries.map(e => e.value ?? 0));
  const x = i => entries.length === 1 ? width / 2 : 42 + i * (width - 60) / (entries.length - 1);
  const y = v => height - 25 - (height - 45) * v / max;
  return html`<section class="insight-chart"><h3>${heading}</h3>
    <svg viewBox="0 0 460 140" aria-hidden="true">
      <line x1="42" y1="115" x2="442" y2="115" stroke="#59626f"/>
      <text x="36" y="24" text-anchor="end">${format(max)}</text><text x="36" y="118" text-anchor="end">${format(0)}</text>
      ${entries.map(({ value, partial }, i) => value === null ? null : html`
        ${entries[i - 1]?.value != null && html`<line x1="${x(i-1)}" y1="${y(entries[i-1].value)}" x2="${x(i)}" y2="${y(value)}"
          stroke="#ffb964" stroke-width="2" stroke-dasharray="${partial || entries[i-1].partial ? '4 4' : 'none'}"/>`}
        <circle cx="${x(i)}" cy="${y(value)}" r="4" fill="${partial ? '#090d13' : '#ffb964'}" stroke="#ffb964"/>`)}
      <text x="42" y="140">${entries[0].date}</text>
      ${entries.length > 1 && html`<text x="442" y="140" text-anchor="end">${entries.at(-1).date}</text>`}
    </svg>
    <details><summary>Chart data</summary><ul>${entries.map(({ date, value, partial, cutoff }) =>
      html`<li><a href="${route(date)}">${date}</a> · ${value === null ? 'Unavailable' : format(value)}${partial && ' · partial coverage'}${cutoff && html` · reconstructed through ${cutoff}`}</li>`)}</ul></details>
  </section>`;
}

function trends(editions, method, weeklyLabel, route) {
  const history = editions.slice(-12).map(e => e.snapshot);
  const domains = [...new Set(history.flatMap(s => Object.keys(s.capabilities)))].sort();
  const series = value => history.map(s => ({ date: s.weekStartUtc, partial: s.coverage.status === 'partial' || Boolean(s.reconstruction), cutoff: s.reconstruction?.asOfUtc, value: value(s) }));
  const activity = series(s => s.methodVersion === method ? s.totals.new : null);
  function count(s, domain) {
    if (!s.totals.comparable) return null;
    const row = Object.hasOwn(s.capabilities, domain) && s.capabilities[domain];
    return row ? row.requiredOnly + row.optionalOnly + row.both : 0;
  }
  return html`<section class="trends" aria-labelledby="trends-title"><div class="trends-heading">
    <h2 id="trends-title">Trends</h2>${domains.length > 0 && html`<form class="capability-picker" aria-label="Capability chart filters">
    <label>Capability <select name="domain">${domains.map(d => html`<option>${d}</option>`)}</select></label>
    <label>Measure <select name="measure"><option value="count">Count</option><option value="share">Share</option></select></label></form>`}</div>
    <div class="trend-grid"><div class="growth-trends">
    ${chart('Napplet growth', series(s => s.totals.observed), route)}
    ${activity.some(e => e.value !== null) && chart(weeklyLabel, activity, route)}</div>
    ${domains.length > 0 && html`<div class="capability-trends">${domains.map((domain, i) => html`
      <div data-capability="${domain}" ${i > 0 && 'hidden'}>
      <div data-measure="count">${chart('Capability declarations', series(s => count(s, domain)), route)}</div>
      <div data-measure="share" hidden>${chart('Capability declarations', series(s => s.totals.comparable ?
        100 * count(s, domain) / s.totals.comparable : null), route, v => Math.round(v) + '%')}</div></div>`)}</div>`}</div>
    <p class="muted">Open dots and dotted lines indicate partial relay coverage.</p></section>`;
}

function card(item) {
  const href = '/explorer/?view=publications&publication=' + encodeURIComponent(item.coordinate);
  return html`<li><a href="${href}"><span class="app-icon" ${validIcon(item.icon) ?
    html`data-icon="${item.icon.hash}" data-mime="${item.icon.mime}"` : null}>
    ${item.iconUrl ? html`<img src="${item.iconUrl}" alt="" loading="lazy" referrerpolicy="no-referrer"/>` : [...item.title][0]}
    </span><span><strong>${item.title}</strong>${item.description && html`<small>${item.description.slice(0, 140)}</small>`}</span></a></li>`;
}

export function renderInsights(editions, selectedWeek, archived, snapshotUrl) {
  const edition = selectedWeek ? editions.find(e => e.snapshot.weekStartUtc === selectedWeek) : editions.at(-1);
  const routes = new Map(editions.map(entry => [entry.snapshot.weekStartUtc, editionRoute(entry.snapshot.weekStartUtc, archived, entry)]));
  const route = date => routes.get(date);
  const archive = html`<section aria-labelledby="archive-title"><h2 id="archive-title">Edition archive</h2>
    <ul class="edition-archive">${editions.toReversed().map(({ snapshot: s }) =>
      html`<li><a href="${route(s.weekStartUtc)}">${editionLabel(s)}</a>${s.reconstruction && ' · reconstructed'}</li>`)}</ul></section>`;
  if (!edition) return html`<p>${selectedWeek ? 'This edition is unavailable from the current sources.' : 'No published editions yet.'}</p>${archive}`.value;
  const { snapshot: s, cards = [], draft } = edition;
  const dates = s.methodVersion === 2;
  const weekly = dates ? 'Published or updated' : 'New napplets';
  const idx = editions.indexOf(edition);
  const nav = (other, label, mark) => other ? html`<a href="${route(other.snapshot.weekStartUtc)}" aria-label="${label} published edition">${mark}</a>` :
    html`<span aria-hidden="true">${mark}</span>`;
  const rows = capabilityRows(s).slice(0, 5);
  return html`<section aria-labelledby="edition-title"><div class="edition-heading">
    <h2 id="edition-title">${selectedWeek ? 'Weekly edition' : 'Latest edition'}</h2><nav aria-label="Edition date">
    ${nav(editions[idx - 1], 'Previous', '‹')}<time datetime="${s.weekStartUtc}">${editionLabel(s)}</time>${nav(editions[idx + 1], 'Next', '›')}</nav></div>
    ${draft && html`<p class="notice">Unsigned draft preview</p>`}
    <p class="muted">${s.reconstruction ? html`Reconstructed through ${s.reconstruction.asOfUtc.slice(0, 16).replace('T', ' ')} UTC
    from records retrieved ${s.observedAt.slice(0, 10)}. Some historical versions may be missing.` :
    html`Observed ${new Date(s.observedAt).toLocaleDateString('en', { timeZone: 'UTC', dateStyle: 'medium' })} UTC.` }
    ${dates ? 'Weekly activity uses the latest signed publication date for each observed napplet.' : 'New napplets are first seen by Explorer.'}
    ${s.coverage.status === 'partial' && 'Relay coverage was partial this week.'}</p>
    <dl class="edition-totals"><div><dt>Napplets observed</dt><dd>${s.totals.observed}</dd></div>
    <div><dt>${cards.length ? html`<a href="#new-napplets">${weekly}</a>` : weekly}</dt><dd>${s.totals.new ?? '—'}</dd></div>
    <div><dt>Relays returned data</dt><dd>${s.coverage.responded}/${s.coverage.attempted}</dd></div></dl>
    <h3>Capabilities declared</h3>${rows.length ? html`<ul class="heat-tiles">${rows.map(({ name, count }, i) => html`
      <li style="--tile: ${shades[i]}; --tile-ink: ${i < 2 ? '#090d13' : '#fff7e8'}"><span>${name}</span><strong>${count}</strong></li>`)}</ul>` :
      html`<p class="muted">No declarations in this edition’s comparable sample.</p>`}
    <details class="relay-coverage"><summary>Relay coverage</summary>
      ${s.coverage.known && html`<p>Checked ${s.coverage.known.total} known publication IDs. Broad queries missed ${s.coverage.known.queried}. Exact lookups recovered ${s.coverage.known.recovered}, leaving ${s.coverage.known.unresolved} unresolved.</p>`}
      <ul>${s.coverage.relays.map(r => html`<li>${r.url} · ${r.status}${r.issues?.length ? html`<ul>${r.issues.map(issue => html`<li>${issue}</li>`)}</ul>` : null}</li>`)}</ul></details>
    ${snapshotUrl && html`<a href="${snapshotUrl}">View signed snapshot</a>`}</section>
    ${trends(editions, s.methodVersion, weekly, route)}
    <section id="new-napplets" aria-labelledby="new-title"><h2 id="new-title">${dates ? 'Published or Updated This Week' : 'New Napplets'}</h2>
    ${cards.length > 0 && html`<ul class="napplet-cards">${cards.slice(0, 3).map(card)}</ul>`}
    ${cards.length > 3 && html`<details><summary>View all ${cards.length}</summary><ul class="napplet-cards">${cards.slice(3).map(card)}</ul></details>`}
    ${s.totals.new > cards.length && html`<p class="muted">${cards.length ? `Showing ${cards.length} of ${s.totals.new} weekly publications.` :
      'Individual cards are unavailable for this edition.'}</p>`}
    ${!cards.length && !s.totals.new && html`<p class="muted">${s.totals.new === null ? 'This edition did not record a weekly activity count.' :
      dates ? 'No observed publication dates fell in this edition’s week.' : 'No new napplets observed this week.'}</p>`}</section>${archive}`.value;
}
