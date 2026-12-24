import { spawnSync } from 'node:child_process';
import { cpSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, expect, it } from 'vitest';

/** @type {string} */
let folder;
beforeEach(() => {
  folder = mkdtempSync(join(tmpdir(), 'content-'));
  cpSync('src/contracts/fixtures/valid', folder, { recursive: true });
});
afterEach(() => rmSync(folder, { recursive: true }));

/** @param {string} contentDir */
function run(contentDir) {
  return spawnSync(
    process.execPath,
    ['scripts/validate-content.mjs', contentDir, join(folder, 'public')],
    { encoding: 'utf8' },
  );
}

it('exits with 0 for valid content and for no content', () => {
  const valid = run(join(folder, 'content'));
  expect(valid.stderr).not.toContain('problem');
  expect(valid.status).toBe(0);
  expect(run(join(folder, 'missing')).status).toBe(0);
});

it('exits with 1 and names the file when content is invalid', () => {
  writeFileSync(join(folder, 'content', 'words.json'), '[{ "id": "mat" }]');
  const result = run(join(folder, 'content'));
  expect(result.status).toBe(1);
  expect(result.stderr).toContain('words.json');
});
