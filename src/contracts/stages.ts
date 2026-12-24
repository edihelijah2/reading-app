/**
 * The five stages, in teaching order. The ids are internal: they are stored in
 * progress and name the content folders, so they never change.
 *
 * They are not URL slugs. Those are undecided (plan D4); once chosen, add them as
 * one `Record<StageId, string>` beside this list and use it wherever URLs are made.
 */
export const STAGES = [
  { id: 'letter-recognition', title: 'Letter Recognition' },
  { id: 'blending-decoding', title: 'Blending & Decoding' },
  { id: 'decodable-books', title: 'Decodable Books' },
  { id: 'advanced-decoding', title: 'Advanced Decoding' },
  { id: 'reading-fluency', title: 'Reading Fluency' },
] as const;

export type StageId = (typeof STAGES)[number]['id'];

export const STAGE_IDS: readonly StageId[] = STAGES.map((stage) => stage.id);

export function isStageId(value: unknown): value is StageId {
  return STAGE_IDS.some((id) => id === value);
}
