import { test } from 'node:test';
import assert from 'node:assert/strict';
import { composeStory } from './story.mjs';

const full = {
  name: 'Diego', common_name: 'Galápagos tortoise', tagged_place: 'Santa Cruz Island',
  tagged_on: '2009-06-01', tracker_type: 'Satellite telemetry', total_days: 1310,
};

test('two sentences from recorded fields', () => {
  assert.equal(
    composeStory(full),
    'Diego is a Galápagos tortoise tagged by researchers in Santa Cruz Island on June 1, 2009 (Satellite telemetry). ' +
      'Researchers followed Diego for 1,310 days.',
  );
});

test('missing fields drop their clauses', () => {
  assert.equal(
    composeStory({ name: 'Kai', common_name: null, tagged_place: null, tagged_on: null, tracker_type: null, total_days: 0 }),
    'Kai was tagged by researchers.',
  );
});

test('never prints null, undefined or NaN', () => {
  const s = composeStory({ name: 'Luna', common_name: 'Gray wolf', tagged_place: '', tagged_on: 'bad', tracker_type: undefined, total_days: NaN });
  assert.doesNotMatch(s, /null|undefined|NaN|Invalid/);
});
