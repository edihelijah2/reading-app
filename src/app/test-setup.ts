import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, vi } from 'vitest';

// jsdom does not implement scrolling.
vi.stubGlobal('scrollTo', () => {});

afterEach(() => {
  cleanup();
  document.body.replaceChildren();
});
