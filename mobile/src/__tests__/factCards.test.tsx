// Review fix: read-aloud must stop when the child leaves the page, not only
// when the cards unmount (stack screens stay mounted under the next one).
import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';

let mockFocusEffect: (() => void | (() => void)) | null = null;
const mockStop = jest.fn();

jest.mock('expo-router', () => ({ useFocusEffect: (cb: () => void | (() => void)) => (mockFocusEffect = cb) }));
jest.mock('@/speech', () => ({ canSpeak: () => true, speak: jest.fn(), stopSpeaking: () => mockStop() }));

import { FactCards } from '@/components/learn/FactCards';
import { habitat } from '@/theme';

const cards = [{ id: 'c1', title: 'Big head', body: 'Strong jaws.', image: null, sourceName: 'NOAA' }];

test('leaving the page stops read-aloud', () => {
  act(() => {
    TestRenderer.create(<FactCards cards={cards} fallbackImage={null} tone={habitat.ocean} />);
  });
  expect(mockFocusEffect).not.toBeNull();
  const onBlur = mockFocusEffect!();
  mockStop.mockClear();
  act(() => {
    if (typeof onBlur === 'function') onBlur();
  });
  expect(mockStop).toHaveBeenCalled();
});
