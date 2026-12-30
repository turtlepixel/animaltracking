// react-test-renderer ships with jest-expo but without types; only what
// the component tests use is declared here.
declare module 'react-test-renderer' {
  import type { ReactElement } from 'react';
  interface Instance {
    props: any;
    findByType(type: string): Instance;
    findAll(match: (x: Instance) => boolean): Instance[];
  }
  export function act(callback: () => void | Promise<void>): void | Promise<void>;
  const TestRenderer: { create(element: ReactElement): { root: Instance; unmount(): void } };
  export default TestRenderer;
}
