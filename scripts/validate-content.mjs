// Checks the content folder and exits with 1 if anything in it is wrong.
// Usage: node scripts/validate-content.mjs [content folder] [public folder]
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateContent } from '../src/contracts/build/validate.ts';

const root = fileURLToPath(new URL('..', import.meta.url));
const contentDir = resolve(process.argv[2] ?? join(root, 'content'));
const publicDir = resolve(process.argv[3] ?? join(root, 'public'));

// A missing folder means no content has been written yet.
const files = existsSync(contentDir)
  ? readdirSync(contentDir, { recursive: true, withFileTypes: true })
      .filter((entry) => !entry.isDirectory())
      .filter(({ name }) => name !== 'README.md' && !name.startsWith('.'))
      .map((entry) => join(entry.parentPath, entry.name))
      .sort()
      .map((file) => ({
        path: relative(contentDir, file).split(sep).join('/'),
        text: readFileSync(file, 'utf8'),
      }))
  : [];

const { problems, content } = validateContent(
  files,
  (path) => statSync(join(publicDir, path), { throwIfNoEntry: false })?.size,
);

if (problems.length > 0) {
  const folder = relative(process.cwd(), contentDir) || '.';
  for (const { file, where, message } of problems) {
    console.error(`${folder}/${file}: ${where ? `${where}: ` : ''}${message}`);
  }
  console.error(`\nContent check failed: ${problems.length} problem(s).`);
  if (!content) console.error('Checks between files run once these are fixed.');
  process.exitCode = 1;
} else if (files.length === 0) {
  console.log('Content check passed: there is no content yet.');
} else if (content) {
  const waiting = [...content.audio, ...content.pictures].filter(
    ({ status }) => status === 'placeholder',
  ).length;
  console.log(
    `Content check passed: ${content.lessons.length} lesson(s), ${waiting} placeholder(s) for audio or pictures.`,
  );
}
