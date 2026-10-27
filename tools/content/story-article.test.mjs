import { test } from 'node:test';
import assert from 'node:assert/strict';
import { composeStory } from './story.mjs';

const base = { tagged_place: null, tagged_on: null, tracker_type: null, total_days: 0 };

test('uses "an" before a vowel sound', () => {
  assert.equal(composeStory({ ...base, name: 'Tembo', common_name: 'African elephant' }), 'Tembo is an African elephant tagged by researchers.');
  assert.equal(composeStory({ ...base, name: 'Sky', common_name: 'Osprey' }), 'Sky is an osprey tagged by researchers.');
});

test('keeps "a" before a consonant, lowercasing a common noun', () => {
  assert.equal(composeStory({ ...base, name: 'Luna', common_name: 'Gray wolf' }), 'Luna is a gray wolf tagged by researchers.');
});
