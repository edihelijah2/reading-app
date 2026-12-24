import { isId } from './ids.ts';
import { isStageId, type StageId } from './stages.ts';

export const PROGRESS_SCHEMA_VERSION = 1;

/** Everything the app stores: four fields plus the schema version. */
export interface Progress {
  schema_version: typeof PROGRESS_SCHEMA_VERSION;
  current_stage: StageId;
  completed_lesson_ids: string[];
  audio_muted: boolean;
  readiness_completed: boolean;
}

export type ProgressRejection =
  | 'empty'
  | 'not-json'
  | 'not-an-object'
  | 'unsupported-version'
  | 'unexpected-field'
  | 'invalid-field';

export type ProgressParseResult =
  | { ok: true; progress: Progress }
  | { ok: false; reason: ProgressRejection; message: string };

const FIELD_CHECKS: Record<keyof Progress, (value: unknown) => boolean> = {
  schema_version: (value) => value === PROGRESS_SCHEMA_VERSION,
  current_stage: isStageId,
  completed_lesson_ids: (value) => Array.isArray(value) && value.every(isId),
  audio_muted: (value) => typeof value === 'boolean',
  readiness_completed: (value) => typeof value === 'boolean',
};

export function createInitialProgress(): Progress {
  return {
    schema_version: PROGRESS_SCHEMA_VERSION,
    current_stage: 'letter-recognition',
    completed_lesson_ids: [],
    audio_muted: false,
    readiness_completed: false,
  };
}

/** Copies only the known fields, so nothing else can reach storage. */
export function serializeProgress(progress: Progress): string {
  return JSON.stringify(progress, Object.keys(FIELD_CHECKS));
}

/**
 * Reads the stored text. Never throws. Messages name the field at fault but never
 * repeat the stored value. Lesson ids are checked for shape only: they may name a
 * lesson that no longer exists, and repeats are dropped.
 */
export function parseProgress(stored: unknown): ProgressParseResult {
  if (stored === null || stored === undefined || stored === '') {
    return reject('empty', 'Nothing is stored.');
  }
  if (typeof stored !== 'string') {
    return reject('not-json', 'The stored value is not text.');
  }

  let data: unknown;
  try {
    data = JSON.parse(stored);
  } catch {
    return reject('not-json', 'The stored text is not valid JSON.');
  }
  if (typeof data !== 'object' || data === null || Array.isArray(data)) {
    return reject('not-an-object', 'The stored JSON is not an object.');
  }

  const fields = data as Record<string, unknown>;
  if (!FIELD_CHECKS.schema_version(fields.schema_version)) {
    return reject(
      'unsupported-version',
      `schema_version is missing or is not ${PROGRESS_SCHEMA_VERSION}.`,
    );
  }
  if (Object.keys(fields).some((name) => !Object.hasOwn(FIELD_CHECKS, name))) {
    return reject('unexpected-field', 'There is a field that progress does not have.');
  }
  for (const [name, isValid] of Object.entries(FIELD_CHECKS)) {
    if (!isValid(fields[name])) {
      return reject(
        'invalid-field',
        `${name} is missing or has the wrong kind of value.`,
      );
    }
  }

  const progress = fields as unknown as Progress;
  return {
    ok: true,
    progress: {
      ...progress,
      completed_lesson_ids: [...new Set(progress.completed_lesson_ids)],
    },
  };
}

function reject(reason: ProgressRejection, message: string): ProgressParseResult {
  return { ok: false, reason, message };
}
