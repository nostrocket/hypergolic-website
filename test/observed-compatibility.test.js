import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';

const observations = JSON.parse(readFileSync(new URL('../src/data/observed-compatibility.json', import.meta.url)));

test('published journeys identify their tested revision, artifact, shell build and platform', () => {
  assert.ok(observations.length);
  const observed = new Set();
  for (const row of observations) {
    assert.match(row.coordinate, /^(?:5129|15129|35129):[a-f0-9]{64}:.*$/);
    assert.match(row.eventId, /^[a-f0-9]{64}$/);
    assert.match(row.htmlSha256, /^[a-f0-9]{64}$/);
    if (row.shellArtifactSha256 !== undefined) assert.match(row.shellArtifactSha256, /^[a-f0-9]{64}$/);
    assert.match(row.date, /^\d{4}-\d{2}-\d{2}$/);
    assert.match(row.commit, /^[a-f0-9]{8,40}$/);
    assert.match(row.release, /^\d+\.\d+\.\d+/);
    assert.match(row.platform, /^(?:Android|iOS) /);
    assert.ok(['Functional', 'Partial', 'Blocked'].includes(row.status));
    assert.ok(row.title.trim() && row.result.trim());
    const key = JSON.stringify([row.eventId, row.commit, row.platform, row.result]);
    assert.ok(!observed.has(key), 'duplicate journey observation for ' + row.title);
    observed.add(key);
  }
});
