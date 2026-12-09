// Read-aloud must be invisible and harmless on a dev build without expo-speech,
// and must stop the previous card before reading the next.
let mockNative: object | null = null;
const mockStop = jest.fn();
const mockSpeak = jest.fn();

jest.mock('expo-modules-core', () => ({ requireOptionalNativeModule: () => mockNative }));
jest.mock('expo-speech', () => ({ stop: (...a: unknown[]) => mockStop(...a), speak: (...a: unknown[]) => mockSpeak(...a) }));

function load() {
  let m: typeof import('../speech') | undefined;
  jest.isolateModules(() => {
    m = require('../speech');
  });
  return m!;
}

beforeEach(() => {
  mockStop.mockClear();
  mockSpeak.mockClear();
});

test('without the native module there is no read-aloud and nothing throws', () => {
  mockNative = null;
  const s = load();
  expect(s.canSpeak()).toBe(false);
  expect(() => s.speak('Hello')).not.toThrow();
  expect(() => s.stopSpeaking()).not.toThrow();
  expect(mockSpeak).not.toHaveBeenCalled();
});

test('speaking stops what was being read first', () => {
  mockNative = {};
  const s = load();
  expect(s.canSpeak()).toBe(true);
  s.speak('A turtle fact');
  expect(mockStop).toHaveBeenCalledTimes(1);
  expect(mockSpeak).toHaveBeenCalledWith('A turtle fact', expect.objectContaining({ rate: 0.95 }));
  expect(mockStop.mock.invocationCallOrder[0]).toBeLessThan(mockSpeak.mock.invocationCallOrder[0]);
});

test('stopSpeaking stops the voice', () => {
  mockNative = {};
  const s = load();
  s.stopSpeaking();
  expect(mockStop).toHaveBeenCalledTimes(1);
});
