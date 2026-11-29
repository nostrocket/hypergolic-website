import { RELAYS } from './live.js';

// Bounded Explorer observation from all three configured relays on 29 November 2026 at 09:07:51 UTC.
export const referenceSample = Object.freeze({
  release: 'v0.3.0',
  matched: 135,
  total: 153,
  relays: 3,
  observedAt: 1795943271,
});

export function selectCompatibilitySample(release, cached, now = Math.floor(Date.now() / 1000)) {
  const reference = referenceSample.release === release ? referenceSample : null;
  if (cached && cached.release === release &&
      Number.isSafeInteger(cached.total) && cached.total >= 0 &&
      Number.isSafeInteger(cached.matched) && cached.matched >= 0 && cached.matched <= cached.total &&
      Number.isInteger(cached.relays) && cached.relays >= 1 && cached.relays <= RELAYS.length &&
      Number.isSafeInteger(cached.observedAt) && cached.observedAt >= (reference?.observedAt ?? 1) &&
      cached.observedAt <= now) return cached;
  return reference;
}

const observationDate = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
  timeZone: 'UTC', timeZoneName: 'short',
});

export function describeCompatibilitySample(sample) {
  if (!sample) {
    return { percent: '—', population: 'No relay sample for this release yet.', observation: '' };
  }
  const { matched, total, relays, observedAt } = sample;
  return {
    percent: total ? String(Math.round(100 * matched / total)) : '—',
    population: total ? matched + ' of ' + total + ' sampled napplets match on required capabilities.'
      : 'No comparable napplets in this relay sample.',
    observation: relays + (relays === 1 ? ' relay · ' : ' relays · ') + observationDate.format(observedAt * 1000),
  };
}

export function countCompatibility(heads, supportedDomains) {
  const eligible = heads.filter(head => head.status === 'eligible');
  const matched = eligible.filter(({ required, optional }) => {
    if (!required.every(domain => supportedDomains.has(domain))) return false;
    // The native admission check accepts either declaration for the Lists prerequisite.
    return !required.includes('lists') || required.includes('relay') || optional.includes('relay');
  });
  return { matched: matched.length, total: eligible.length };
}
