import { expect, it } from 'vitest';
import { isAppEvent } from './events.ts';

const stage = 'letter-recognition';

it.each([
  { name: 'lesson_start', lesson_id: 'test-letters-1', stage },
  { name: 'lesson_complete', lesson_id: 'test-letters-1', stage },
  { name: 'readiness_complete', stage },
  { name: 'printable_download', printable_id: 'test-sheet', stage },
])('accepts $name', (event) => {
  expect(isAppEvent(event)).toBe(true);
});

it.each([
  ['nothing', null],
  ['an unknown event', { name: 'page_view', stage }],
  ['an inherited name', { name: 'constructor' }],
  ['a missing field', { name: 'lesson_start', stage }],
  ['a timestamp', { name: 'readiness_complete', stage, at: 1 }],
  ['a field of another event', { name: 'readiness_complete', stage, lesson_id: 'a' }],
  ['free text in an id', { name: 'lesson_start', stage, lesson_id: 'Some One' }],
  ['an unknown stage', { name: 'readiness_complete', stage: 'letters' }],
])('refuses %s', (_, event) => {
  expect(isAppEvent(event)).toBe(false);
});
