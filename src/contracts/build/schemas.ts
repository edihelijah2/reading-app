/**
 * The shape of every content file, and the types the app uses. Build time only: the
 * app imports the types from `src/contracts`, never this file.
 */
import { z } from 'zod';
import { isId } from '../ids.ts';
import { STAGE_IDS } from '../stages.ts';

const id = z.string().refine(isId, {
  error: 'must be lowercase words joined by hyphens, at most 64 characters',
});
const text = z.string().regex(/\S/, { error: 'must not be blank' });
const stage = z.enum(STAGE_IDS);
const count = z.int().positive();

/** A file under `public/`, written without a leading slash. */
function filePath(...extensions: string[]) {
  return z
    .string()
    .regex(new RegExp(`^([a-z0-9_-]+/)*[a-z0-9_-]+\\.(${extensions.join('|')})$`), {
      error: `must be a lowercase path inside public/ ending in ${extensions.join(', ')}`,
    });
}
const imagePath = filePath('svg', 'png', 'jpg', 'webp', 'avif');
const audioPath = filePath('mp3', 'm4a', 'ogg', 'opus', 'webm', 'wav');

// Audio

const audioKind = z.enum(['phoneme', 'word', 'sentence', 'instruction', 'feedback']);

/** A clip is a whole file or a slice of a sprite. Lessons only know clip ids. */
const audioSource = z.discriminatedUnion('type', [
  z.strictObject({ type: z.literal('file'), path: audioPath }),
  z.strictObject({
    type: z.literal('sprite'),
    path: audioPath,
    startMs: z.number().nonnegative(),
    durationMs: z.number().positive(),
  }),
]);

const clipFields = { id, kind: audioKind, transcript: text };
export const audioClip = z.discriminatedUnion('status', [
  /** Not recorded yet. It may have a stand-in sound, or none. */
  z.strictObject({
    ...clipFields,
    status: z.literal('placeholder'),
    source: audioSource.optional(),
  }),
  z.strictObject({ ...clipFields, status: z.literal('recorded'), source: audioSource }),
]);

// Pictures and printables

const pictureFields = { id, alt: text };
export const picture = z.discriminatedUnion('status', [
  z.strictObject({ ...pictureFields, status: z.literal('placeholder') }),
  z.strictObject({
    ...pictureFields,
    status: z.literal('ready'),
    path: imagePath,
    width: count,
    height: count,
  }),
]);

export const printable = z.strictObject({
  id,
  stage,
  title: text,
  path: filePath('pdf'),
  byteSize: count,
  thumbnail: z.strictObject({ path: imagePath, width: count, height: count, alt: text }),
});

// Sounds and words

/** One spelling of one sound: `f`, `ff` and `ph` are three entries. */
export const sound = z.strictObject({
  id,
  /** Lowercase letters. `_` marks the gap in a split spelling, as in `a_e`. */
  grapheme: z.string().regex(/^[a-z]+(_[a-z]+)?$/, {
    error: 'must be lowercase letters, with at most one _ for a split spelling',
  }),
  /**
   * A name for the sound, such as `short-a`, shared by every spelling of it. It is a
   * label, not a phonetic symbol: how it is said is decided by the recording.
   */
  phoneme: id,
  audioId: id,
});

const wordFields = {
  id,
  text: z.string().regex(/^[A-Za-z]+(['-][A-Za-z]+)*$/, {
    error: "must be one word, using only letters, ' and -",
  }),
  /** Needed for words that are blended or built; optional elsewhere. */
  audioId: id.optional(),
};
export const word = z.discriminatedUnion('kind', [
  /** `soundIds` spell the word, in order. */
  z.strictObject({
    ...wordFields,
    kind: z.literal('decodable'),
    soundIds: z.array(id).min(1),
  }),
  /** Learned as a whole, and introduced by a lesson's `newIrregularWordIds`. */
  z.strictObject({ ...wordFields, kind: z.literal('irregular') }),
]);

// Activities. None has a score, a timer or a microphone.

/** Visible text and the clip that says exactly the same. */
const narration = z.strictObject({ text, audioId: id });
const activityFields = { id, instruction: narration };

const soundMatchChoice = z.discriminatedUnion('kind', [
  /** Shows the sound's grapheme, in capitals if `uppercase` is true. */
  z.strictObject({
    id,
    kind: z.literal('grapheme'),
    soundId: id,
    uppercase: z.boolean().optional(),
  }),
  z.strictObject({ id, kind: z.literal('word'), wordId: id }),
  z.strictObject({ id, kind: z.literal('picture'), pictureId: id }),
]);

/** Hear the prompt, then pick the one choice that matches. */
const soundMatch = z.strictObject({
  ...activityFields,
  type: z.literal('sound-match'),
  promptAudioId: id,
  choices: z.array(soundMatchChoice).min(2),
  answerId: id,
});

/** Slide through a decodable word. The steps are the word's `soundIds`. */
const blendingSlider = z.strictObject({
  ...activityFields,
  type: z.literal('blending-slider'),
  wordId: id,
  pictureId: id.optional(),
});

/**
 * Put tiles in order to spell a decodable word. There is one slot per entry in the
 * word's `soundIds`, and a slot takes any tile with that sound. Extra tiles distract.
 */
const wordBuilding = z.strictObject({
  ...activityFields,
  type: z.literal('word-building'),
  wordId: id,
  tiles: z.array(z.strictObject({ id, soundId: id })).min(2),
  pictureId: id.optional(),
});

/** `wordIds` has one entry per word of `text`, in order. */
const readingPage = z.strictObject({
  ...narration.shape,
  wordIds: z.array(id).min(1),
  pictureId: id.optional(),
});
const pages = z.array(readingPage).min(1);

const bookReader = z.strictObject({
  ...activityFields,
  type: z.literal('book-reader'),
  title: text,
  pages,
});

/** The child sets the pace. `suggestedReadings` is an invitation, not a target. */
const readAlong = z.strictObject({
  ...activityFields,
  type: z.literal('read-along'),
  title: text,
  pages,
  suggestedReadings: count,
});

const activity = z.discriminatedUnion('type', [
  soundMatch,
  blendingSlider,
  wordBuilding,
  bookReader,
  readAlong,
]);

export const lesson = z.strictObject({
  id,
  stage,
  /** Position within the stage, from 1. */
  order: count,
  title: text,
  newSoundIds: z.array(id),
  reviewSoundIds: z.array(id),
  newIrregularWordIds: z.array(id),
  activities: z.array(activity).min(1),
  printableId: id.optional(),
});

export type AudioKind = z.infer<typeof audioKind>;
export type AudioSource = z.infer<typeof audioSource>;
export type AudioClip = z.infer<typeof audioClip>;
export type Picture = z.infer<typeof picture>;
export type Printable = z.infer<typeof printable>;
export type Sound = z.infer<typeof sound>;
export type Word = z.infer<typeof word>;
export type Narration = z.infer<typeof narration>;
export type SoundMatchChoice = z.infer<typeof soundMatchChoice>;
export type SoundMatchActivity = z.infer<typeof soundMatch>;
export type BlendingSliderActivity = z.infer<typeof blendingSlider>;
export type WordBuildingActivity = z.infer<typeof wordBuilding>;
export type ReadingPage = z.infer<typeof readingPage>;
export type BookReaderActivity = z.infer<typeof bookReader>;
export type ReadAlongActivity = z.infer<typeof readAlong>;
export type Activity = z.infer<typeof activity>;
export type Lesson = z.infer<typeof lesson>;
