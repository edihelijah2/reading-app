import { expect, it, vi } from 'vitest';

vi.mock('zod', () => {
  throw new Error('The app must not load the build-time validation library');
});

it('gives the app nothing that needs the validation library', async () => {
  const contracts = await import('./index.ts');
  expect(contracts.STAGES).toHaveLength(5);
});
