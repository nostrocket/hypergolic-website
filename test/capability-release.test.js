import assert from 'node:assert/strict';
import test from 'node:test';
import { featureSummary } from '../src/explorer/feature-summaries.js';
import { capabilities, capabilityRelease } from '../src/data/capabilities.ts';
import { releases } from '../src/data/releases.ts';

test('the capability audit covers the Android release linked from Home', () => {
  assert.equal(capabilityRelease, releases[0].tag, 'Review the capability table against the new release tag.');
});

test('each capability in the Explorer has a feature description', () => {
  for (const { domain } of capabilities) {
    assert.ok(featureSummary(domain)?.trim(), domain);
  }
});
