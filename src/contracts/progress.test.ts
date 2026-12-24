import { expect, it } from 'vitest';
import { createInitialProgress, parseProgress, serializeProgress } from './progress.ts';

const saved = {
  schema_version: 1,
  current_stage: 'blending-decoding',
  completed_lesson_ids: ['test-letters-1'],
  audio_muted: true,
  readiness_completed: true,
} as const;

it('reads back what it writes', () => {
  const progress = { ...saved, completed_lesson_ids: [...saved.completed_lesson_ids] };
  expect(parseProgress(serializeProgress(progress))).toEqual({ ok: true, progress });
  expect(parseProgress(serializeProgress(createInitialProgress())).ok).toBe(true);
});

it('stores exactly the four fields and the version', () => {
  const extra = { ...createInitialProgress(), child_name: 'x' };
  expect(Object.keys(JSON.parse(serializeProgress(extra)) as object).sort()).toEqual([
    'audio_muted',
    'completed_lesson_ids',
    'current_stage',
    'readiness_completed',
    'schema_version',
  ]);
});

it('drops repeated lesson ids', () => {
  const result = parseProgress(
    JSON.stringify({ ...saved, completed_lesson_ids: ['a', 'b', 'a'] }),
  );
  expect(result.ok && result.progress.completed_lesson_ids).toEqual(['a', 'b']);
});

it.each([
  ['empty', null],
  ['empty', undefined],
  ['empty', ''],
  ['not-json', 42],
  ['not-json', '{"schema_version":1'],
  ['not-json', '['.repeat(1_000_000)],
  ['not-an-object', 'null'],
  ['not-an-object', '[]'],
  ['not-an-object', '"text"'],
  ['unsupported-version', '{}'],
  ['unsupported-version', JSON.stringify({ ...saved, schema_version: 2 })],
  ['unexpected-field', JSON.stringify({ ...saved, child_name: 'x' })],
  ['unexpected-field', JSON.stringify(saved).replace('{', '{"__proto__":{"a":1},')],
  ['invalid-field', JSON.stringify({ ...saved, current_stage: 'letters' })],
  ['invalid-field', JSON.stringify({ ...saved, completed_lesson_ids: 'a' })],
  ['invalid-field', JSON.stringify({ ...saved, completed_lesson_ids: [1] })],
  ['invalid-field', JSON.stringify({ ...saved, audio_muted: 'yes' })],
  ['invalid-field', JSON.stringify({ ...saved, readiness_completed: undefined })],
])('rejects as %s without throwing (case %#)', (reason, stored) => {
  expect(parseProgress(stored)).toMatchObject({ ok: false, reason });
});
