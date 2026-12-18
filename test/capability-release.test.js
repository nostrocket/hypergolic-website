import assert from 'node:assert/strict';
import test from 'node:test';
import { featureSummary } from '../src/explorer/feature-summaries.js';
import { auditedDraft, capabilities, capabilityRelease, capabilityReviewDate, releaseSource } from '../src/data/capabilities.ts';
import { releases } from '../src/data/releases.ts';

test('the capability audit covers the Android release linked from Home', () => {
  assert.equal(capabilityRelease, releases[0].tag, 'Review the capability table against the new release tag.');
  assert.ok(capabilityReviewDate >= releases[0].date, 'The audit must cover the published build.');
});

test('each capability in the Explorer has a feature description', () => {
  for (const { domain } of capabilities) {
    assert.ok(featureSummary(domain)?.trim(), domain);
  }
});

test('each supported domain links to its own pinned draft and the audited release', () => {
  const domains = new Set();
  for (const row of capabilities) {
    const { domain, status, references } = row;
    assert.ok(!domains.has(domain), `Duplicate capability: ${domain}`);
    domains.add(domain);
    if (status === 'none') continue;
    assert.ok(references.some(({ url }) => url.startsWith(`${releaseSource}/`)), domain);
    assert.match(auditedDraft(row) ?? '', /\/blob\/[a-f0-9]{40}\/naps\//, domain);
  }
});
