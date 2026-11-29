import { countCompatibility, describeCompatibilitySample, selectCompatibilitySample } from './compatibility.js';
import { LIVE_LIMITS, startLive } from './live.js';
import { createStore } from './model.js';

const publicationKinds = Object.keys(LIVE_LIMITS.perKind).length;

function readSample(key, release) {
  let cached;
  try {
    cached = JSON.parse(localStorage.getItem(key));
  } catch { /* Storage can be disabled or contain an outdated observation. */ }
  return selectCompatibilitySample(release, cached);
}

export function mountCompatibilityHero(root) {
  const supported = new Set(root.dataset.supportedDomains.split(' ').filter(Boolean));
  const release = root.dataset.release;
  const key = 'hypergolic:compatibility:' + release + ':' + [...supported].sort().join(',');
  const percent = root.querySelector('[data-percent]');
  const sign = root.querySelector('[data-percent-sign]');
  const population = root.querySelector('[data-population]');
  const observation = root.querySelector('[data-observation]');
  let sample = readSample(key, release);
  let stopSession;

  function render(label) {
    const display = describeCompatibilitySample(sample);
    percent.textContent = display.percent;
    sign.hidden = !sample?.total;
    population.textContent = display.population;
    observation.textContent = [label, display.observation].filter(Boolean).join(' · ');
  }

  function start() {
    stopSession?.();
    if (!navigator.onLine) {
      render(sample ? 'Offline · Last observation' : 'Offline');
      return;
    }
    const store = createStore();
    let coverage;
    let firstObservation = true;
    let disposed = false;
    const timer = setInterval(refresh, 30_000);
    function refresh() {
      if (disposed || !coverage) return;
      if (coverage.stoppedAt !== null) clearInterval(timer);
      const rows = coverage.relays;
      const pending = rows.some(row => row.state === 'connecting' || row.state === 'loading');
      const completed = rows.filter(row => row.eose.length === publicationKinds);
      if (pending || !completed.length) {
        const status = pending ? 'Checking relays' : 'Relays unavailable';
        render(sample ? status + ' · Last observation' : status);
        return;
      }

      const live = rows.some(row => row.state === 'live');
      const now = Math.floor(Date.now() / 1000);
      const { matched, total } = countCompatibility(store.snapshot(now).heads, supported);
      // Include peers that supplied publications even if they missed the end-of-history marker.
      const relays = rows.filter(row => row.received > 0 || row.eose.length === publicationKinds).length;
      if (firstObservation || matched !== sample.matched || total !== sample.total || relays !== sample.relays) {
        firstObservation = false;
        sample = { release, matched, total, relays, observedAt: now };
        try { localStorage.setItem(key, JSON.stringify(sample)); } catch { /* Private browsing. */ }
      }
      render(live ? 'Live sample' : 'Last observation');
    }
    const stop = startLive({
      onEvent: store.ingest,
      onChange(value) { coverage = value; refresh(); },
    });
    stopSession = () => {
      stopSession = undefined;
      disposed = true;
      clearInterval(timer);
      stop();
    };
  }

  window.addEventListener('pagehide', () => stopSession?.());
  window.addEventListener('pageshow', event => { if (event.persisted) start(); });
  window.addEventListener('online', start);
  window.addEventListener('offline', () => {
    stopSession?.();
    render(sample ? 'Offline · Last observation' : 'Offline');
  });
  start();
}
