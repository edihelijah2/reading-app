import { isId } from './ids.ts';
import { isStageId, type StageId } from './stages.ts';

/**
 * The only events, with every field they may carry. Ids here name content, never a
 * person, device or visit, and there are no timestamps.
 */
export type AppEvent =
  | { name: 'lesson_start'; lesson_id: string; stage: StageId }
  | { name: 'lesson_complete'; lesson_id: string; stage: StageId }
  | { name: 'readiness_complete'; stage: StageId }
  | { name: 'printable_download'; printable_id: string; stage: StageId };

export type AppEventName = AppEvent['name'];

type FieldChecks = {
  [Name in AppEventName]: Record<
    Exclude<keyof Extract<AppEvent, { name: Name }>, 'name'>,
    (value: unknown) => boolean
  >;
};

const FIELD_CHECKS: FieldChecks = {
  lesson_start: { lesson_id: isId, stage: isStageId },
  lesson_complete: { lesson_id: isId, stage: isStageId },
  readiness_complete: { stage: isStageId },
  printable_download: { printable_id: isId, stage: isStageId },
};

/** True only if the event is known and has exactly its allowed fields. */
export function isAppEvent(value: unknown): value is AppEvent {
  if (typeof value !== 'object' || value === null) return false;
  const { name, ...fields } = value as Record<string, unknown>;
  if (typeof name !== 'string' || !Object.hasOwn(FIELD_CHECKS, name)) return false;

  const checks = Object.entries(FIELD_CHECKS[name as AppEventName]);
  return (
    Reflect.ownKeys(fields).length === checks.length &&
    checks.every(
      ([field, isValid]) => Object.hasOwn(fields, field) && isValid(fields[field]),
    )
  );
}
