import { expect, it } from 'vitest';
import { INVALID_FIXTURES } from '../fixtures/invalid.ts';
import { validateContent, type Problem } from './validate.ts';

const FOLDER = '../fixtures/valid/';
const load = (files: Record<string, string>, folder: string) =>
  new Map(Object.entries(files).map(([path, text]) => [path.slice(folder.length), text]));

const validFiles = load(
  import.meta.glob<string>('../fixtures/valid/content/**/*.json', {
    query: '?raw',
    import: 'default',
    eager: true,
  }),
  `${FOLDER}content/`,
);
const publicFiles = new Map([
  ['audio/test-m.mp3', 21],
  ['audio/test-sprite.mp3', 21],
  ['art/test-mat.png', 19],
  ['printables/test-sheet.png', 19],
  ['printables/test-sheet.pdf', 22],
]);

function check(files: Map<string, string>) {
  return validateContent(
    [...files].map(([path, text]) => ({ path, text })),
    (path) => publicFiles.get(path),
  );
}

const asLine = ({ file, where, message }: Problem) =>
  [file, where, message].filter(Boolean).join(': ');

it('accepts empty content', () => {
  expect(check(new Map()).problems).toEqual([]);
});

it('accepts the valid fixtures, which use every activity type', () => {
  const { problems, content } = check(validFiles);
  expect(problems.map(asLine)).toEqual([]);
  const types = content?.lessons.flatMap(({ lesson }) =>
    lesson.activities.map(({ type }) => type),
  );
  expect(new Set(types)).toEqual(
    new Set([
      'sound-match',
      'blending-slider',
      'word-building',
      'book-reader',
      'read-along',
    ]),
  );
});

it.each(INVALID_FIXTURES)('$rule', ({ file, replace, add, also, expected }) => {
  const files = new Map(validFiles);
  if (add !== undefined) files.set(file, add);
  const edits = [...(replace ? [{ file, replace }] : []), ...(also ? [also] : [])];
  for (const edit of edits) {
    const text = files.get(edit.file) ?? '';
    expect(text).toContain(edit.replace[0]);
    files.set(
      edit.file,
      text.replace(edit.replace[0], () => edit.replace[1]),
    );
  }
  expect(check(files).problems.map(asLine)).toContainEqual(
    expect.stringContaining(expected),
  );
});
