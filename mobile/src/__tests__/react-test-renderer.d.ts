// react-test-renderer ships with jest-expo but without types; only the two
// calls the component tests use are declared here.
declare module 'react-test-renderer' {
  import type { ReactElement } from 'react';
  export function act(callback: () => void): void;
  const TestRenderer: { create(element: ReactElement): { unmount(): void } };
  export default TestRenderer;
}
