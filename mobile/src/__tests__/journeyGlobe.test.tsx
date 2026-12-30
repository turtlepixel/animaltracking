// Following an animal opens on the globe. Mapbox draws a flat map unless told
// otherwise, and a young journey is a few km wide: fitted to the screen, even a
// globe looks flat. So the path is only zoomed to when you play it.
import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';

const mockSetCamera = jest.fn();

jest.mock('@rnmapbox/maps', () => {
  const { createElement, forwardRef, useImperativeHandle } = jest.requireActual('react');
  const part = (name: string) => (props: object) => createElement(name, props);
  const Camera = forwardRef((props: object, ref: unknown) => {
    useImperativeHandle(ref, () => ({ setCamera: mockSetCamera }));
    return createElement('Camera', props);
  });
  const parts = ['Atmosphere', 'LineLayer', 'MapView', 'MarkerView', 'RasterDemSource', 'ShapeSource', 'SkyLayer', 'StyleImport', 'Terrain'];
  return { __esModule: true, default: { setAccessToken: jest.fn() }, Camera, ...Object.fromEntries(parts.map((p) => [p, part(p)])) };
});
jest.mock('expo-router', () => ({ router: {}, useFocusEffect: jest.fn(), useLocalSearchParams: () => ({ id: 'koda' }) }));
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) }));
jest.mock('@/api', () => ({
  getAdoption: async () => null, // not yours: the whole record shows
  getAnimal: async () => null,
  getFollowerRank: async () => null,
}));
jest.mock('@/useReplays', () => ({
  loadJourney: async () => ({
    points: [
      { t: 0, lng: -115, lat: 55 },
      { t: 1, lng: -115.1, lat: 55.1 },
    ],
    milestones: [{ t: 1, title: 'New den' }],
  }),
}));
jest.mock('@/prefs', () => ({ usePrefs: () => ({ mapSkin: 'satellite', units: 'km' }) }));
jest.mock('@/useImpactProgress', () => ({ useImpactProgress: () => ({ progress: {} }) }));
jest.mock('@/impact', () => ({ unlockedSkins: () => [] }));
jest.mock('@/guessStore', () => ({ getGuessData: async () => ({ predictions: {} }) }));
jest.mock('@/lastVisit', () => ({}));
jest.mock('@/dialog', () => ({ Dialog: { alert: jest.fn() } }));
jest.mock('@/components/TrackingSheet', () => ({ TrackingSheet: () => null }));
jest.mock('@/components/AboutTab', () => ({ AboutTab: () => null }));
jest.mock('@/components/UpdatesTab', () => ({ UpdatesTab: () => null }));

import JourneyMap from '../../app/journey/[id]';

let screen: ReturnType<typeof TestRenderer.create>;
async function openJourney() {
  await act(async () => {
    screen = TestRenderer.create(<JourneyMap />);
  });
  await act(async () => screen.root.findByType('MapView').props.onDidFinishLoadingMap());
}
const press = (label: string) => act(async () => screen.root.findAll((x) => x.props.accessibilityLabel === label && x.props.onPress)[0].props.onPress());
const pins = () => screen.root.findAll((x) => String(x.props.accessibilityLabel).startsWith('Stop '));

beforeEach(() => {
  mockSetCamera.mockClear();
});
// The replay runs on a timer, so close the screen even when a check fails.
afterEach(() => {
  act(() => screen.unmount());
});

test('opens on the whole globe, turned to the animal, with no pins piled on it', async () => {
  await openJourney();
  expect(screen.root.findByType('MapView').props.projection).toBe('globe');
  const opening = mockSetCamera.mock.lastCall[0];
  expect(opening.zoomLevel).toBeLessThan(1.5);
  expect(opening.centerCoordinate[0]).toBeCloseTo(-115.1);
  expect(pins()).toHaveLength(0);
});

test('playing the journey zooms to its path, and the stops appear up close', async () => {
  await openJourney();
  await press('Replay journey');
  expect(mockSetCamera.mock.lastCall[0].bounds).toBeDefined();
  await act(async () => screen.root.findByType('MapView').props.onCameraChanged({ properties: { zoom: 9 } }));
  expect(pins().length).toBeGreaterThan(0);
});

test('3D from the globe goes to the path: tilting the globe itself hides the animal behind the horizon', async () => {
  await openJourney();
  jest.useFakeTimers();
  await press('Toggle 3D');
  expect(mockSetCamera.mock.lastCall[0]).toEqual(expect.objectContaining({ bounds: expect.anything() }));
  expect(mockSetCamera.mock.lastCall[0].pitch).toBeUndefined(); // fitted flat first: a tilted fit crops the animal
  jest.runOnlyPendingTimers();
  expect(mockSetCamera.mock.lastCall[0].pitch).toBeGreaterThan(0);
  jest.useRealTimers();
});
