/** Checks a whole content folder. Build time only. */
import { z } from 'zod';
import { STAGE_IDS } from '../stages.ts';
import * as schemas from './schemas.ts';
import type {
  Activity,
  AudioClip,
  AudioKind,
  Lesson,
  Narration,
  Picture,
  Printable,
  ReadingPage,
  Sound,
  Word,
} from './schemas.ts';

export interface ContentFile {
  /** Relative to the content folder, with forward slashes. */
  path: string;
  text: string;
}

export interface Problem {
  file: string;
  /** What in the file is wrong, such as `lesson "x", activity "y"`. */
  where?: string;
  message: string;
}

export interface Content {
  sounds: Sound[];
  words: Word[];
  audio: AudioClip[];
  pictures: Picture[];
  printables: Printable[];
  lessons: { file: string; lesson: Lesson }[];
}

export interface ValidationResult {
  problems: Problem[];
  /** Missing if a file is malformed; checks between files are then skipped. */
  content?: Content;
}

/** Size in bytes of a file under `public/`, or undefined if there is none. */
export type FileSize = (path: string) => number | undefined;

type Report = (file: string, where: string | undefined, message: string) => void;

const LESSON_PATH = /^lessons\/([^/]+)\/([^/]+)\.json$/;

export function validateContent(
  files: readonly ContentFile[],
  fileSize: FileSize,
): ValidationResult {
  const problems: Problem[] = [];
  const report: Report = (file, where, message) => {
    problems.push({ file, ...(where && { where }), message });
  };

  const content = parseFiles(files, report);
  if (problems.length > 0) return { problems };

  checkReferences(content, fileSize, report);
  return { problems, content };
}

// Step 1: each file on its own

function parseFiles(files: readonly ContentFile[], report: Report): Content {
  const content: Content = {
    sounds: [],
    words: [],
    audio: [],
    pictures: [],
    printables: [],
    lessons: [],
  };

  for (const { path, text } of files) {
    let data: unknown;
    const read = <T>(schema: z.ZodType<T>): T | undefined => {
      try {
        data = JSON.parse(text);
      } catch (error) {
        report(path, undefined, `is not valid JSON: ${(error as Error).message}`);
        return undefined;
      }
      const result = schema.safeParse(data);
      if (result.success) return result.data;
      for (const issue of result.error.issues) {
        report(path, describeLocation(data, issue.path), describeIssue(issue));
      }
      return undefined;
    };

    if (path === 'sounds.json') content.sounds = read(z.array(schemas.sound)) ?? [];
    else if (path === 'words.json') content.words = read(z.array(schemas.word)) ?? [];
    else if (path === 'audio.json')
      content.audio = read(z.array(schemas.audioClip)) ?? [];
    else if (path === 'pictures.json')
      content.pictures = read(z.array(schemas.picture)) ?? [];
    else if (path === 'printables.json')
      content.printables = read(z.array(schemas.printable)) ?? [];
    else if (LESSON_PATH.test(path)) {
      const lesson = read(schemas.lesson);
      if (lesson) content.lessons.push({ file: path, lesson });
    } else {
      report(
        path,
        undefined,
        'is not a content file. Expected sounds.json, words.json, audio.json, pictures.json, printables.json or lessons/<stage>/<lesson-id>.json',
      );
    }
  }
  return content;
}

/** Names every object with an id on the way to the problem, then the field. */
function describeLocation(data: unknown, path: readonly PropertyKey[]) {
  const names: string[] = [];
  let field = '';
  let value: unknown = data;
  const visit = () => {
    if (typeof value === 'object' && value !== null && 'id' in value) {
      if (typeof value.id === 'string') {
        names.push(`"${value.id}"`);
        field = '';
      }
    }
  };
  visit();
  for (const key of path) {
    field += typeof key === 'number' ? `[${key}]` : `${field && '.'}${String(key)}`;
    value = (value as Record<PropertyKey, unknown> | undefined)?.[key];
    visit();
  }
  if (field) names.push(field);
  return names.join(', ') || undefined;
}

function describeIssue(issue: z.core.$ZodIssue): string {
  switch (issue.code) {
    case 'unrecognized_keys':
      return `has a field that is not allowed: ${issue.keys.join(', ')}`;
    case 'invalid_type':
      return issue.message.endsWith('received undefined')
        ? 'is missing'
        : `must be ${issue.expected === 'int' ? 'a whole number' : `of type ${issue.expected}`}`;
    case 'invalid_value':
      return `must be ${issue.values.length > 1 ? 'one of ' : ''}${issue.values.join(', ')}`;
    case 'invalid_union':
      return 'is missing or is not one of the allowed values';
    case 'too_small':
      return issue.origin === 'array'
        ? `needs at least ${issue.minimum} item(s)`
        : `must be ${issue.inclusive ? 'at least' : 'more than'} ${issue.minimum}`;
    default:
      return issue.message;
  }
}

// Step 2: between files

function checkReferences(content: Content, fileSize: FileSize, report: Report) {
  const sounds = indexById(content.sounds, 'sound', 'sounds.json', report);
  const words = indexById(content.words, 'word', 'words.json', report);
  const audio = indexById(content.audio, 'clip', 'audio.json', report);
  const pictures = indexById(content.pictures, 'picture', 'pictures.json', report);
  const printables = indexById(
    content.printables,
    'printable',
    'printables.json',
    report,
  );

  /** Looks an id up in another file and reports it if it is not there. */
  function find<T>(
    items: Map<string, T>,
    id: string,
    what: string,
    file: string,
    where: string,
  ): T | undefined {
    const item = items.get(id);
    if (!item) report(file, where, `uses ${what} "${id}", which does not exist`);
    return item;
  }

  function checkClip(id: string, kinds: AudioKind[], file: string, where: string) {
    const clip = find(audio, id, 'audio clip', file, where);
    if (clip && !kinds.includes(clip.kind)) {
      report(
        file,
        where,
        `needs a clip of kind ${kinds.join(' or ')}, but "${id}" is of kind ${clip.kind}`,
      );
    }
    return clip;
  }

  function checkFile(path: string, file: string, where: string) {
    const size = fileSize(path);
    if (size === undefined) report(file, where, `the file public/${path} does not exist`);
    return size;
  }

  for (const sound of content.sounds) {
    checkClip(sound.audioId, ['phoneme'], 'sounds.json', `sound "${sound.id}"`);
  }

  for (const word of content.words) {
    const where = `word "${word.id}"`;
    if (word.audioId) checkClip(word.audioId, ['word'], 'words.json', where);
    if (word.kind === 'irregular') continue;
    const graphemes = word.soundIds.map(
      (id) => find(sounds, id, 'sound', 'words.json', where)?.grapheme,
    );
    if (
      graphemes.every((grapheme) => grapheme !== undefined) &&
      !spells(word.text.toLowerCase().replace(/[^a-z]/g, ''), graphemes)
    ) {
      report(
        'words.json',
        where,
        `its sounds spell ${graphemes.join(' + ')}, not "${word.text}"`,
      );
    }
  }

  for (const clip of content.audio) {
    if (clip.source) checkFile(clip.source.path, 'audio.json', `clip "${clip.id}"`);
  }

  for (const picture of content.pictures) {
    if (picture.status === 'ready') {
      checkFile(picture.path, 'pictures.json', `picture "${picture.id}"`);
    }
  }

  for (const printable of content.printables) {
    const where = `printable "${printable.id}"`;
    const size = checkFile(printable.path, 'printables.json', where);
    if (size !== undefined && size !== printable.byteSize) {
      report(
        'printables.json',
        where,
        `byteSize is ${printable.byteSize}, but the file has ${size} bytes`,
      );
    }
    checkFile(printable.thumbnail.path, 'printables.json', where);
  }

  checkLessonOrder(content.lessons, report);
  for (const { file, lesson } of content.lessons) checkLesson(file, lesson);

  function checkLesson(file: string, lesson: Lesson) {
    const where = `lesson "${lesson.id}"`;
    const [, folder, name] = LESSON_PATH.exec(file) ?? [];
    if (folder !== lesson.stage) {
      report(file, where, `is in folder "${folder}", but its stage is "${lesson.stage}"`);
    }
    if (name !== lesson.id) {
      report(file, where, `the file must be named ${lesson.id}.json`);
    }

    for (const id of [...lesson.newSoundIds, ...lesson.reviewSoundIds]) {
      find(sounds, id, 'sound', file, where);
    }
    for (const id of lesson.newIrregularWordIds) {
      if (find(words, id, 'word', file, where)?.kind === 'decodable') {
        report(file, where, `lists "${id}" as irregular, but words.json says decodable`);
      }
    }
    if (lesson.printableId) {
      const printable = find(printables, lesson.printableId, 'printable', file, where);
      if (printable && printable.stage !== lesson.stage) {
        report(
          file,
          where,
          `links to printable "${printable.id}", which is for stage "${printable.stage}"`,
        );
      }
    }

    reportRepeats(lesson.activities, 'activity', file, where, report);
    for (const activity of lesson.activities) {
      checkActivity(activity, lesson, file, `${where}, activity "${activity.id}"`);
    }
  }

  function checkActivity(
    activity: Activity,
    lesson: Lesson,
    file: string,
    where: string,
  ) {
    checkNarration(activity.instruction, 'instruction', file, where);
    if ('pictureId' in activity && activity.pictureId) {
      find(pictures, activity.pictureId, 'picture', file, where);
    }

    switch (activity.type) {
      case 'sound-match': {
        checkClip(activity.promptAudioId, ['phoneme', 'word'], file, where);
        reportRepeats(activity.choices, 'choice', file, where, report);
        if (!activity.choices.some((choice) => choice.id === activity.answerId)) {
          report(
            file,
            where,
            `the answer "${activity.answerId}" is not among the choices`,
          );
        }
        const shown = new Set<string>();
        for (const choice of activity.choices) {
          let key: string;
          if (choice.kind === 'grapheme') {
            const sound = find(sounds, choice.soundId, 'sound', file, where);
            key = `grapheme ${sound?.grapheme ?? choice.soundId} ${choice.uppercase ?? false}`;
          } else if (choice.kind === 'word') {
            const word = find(words, choice.wordId, 'word', file, where);
            key = `word ${word?.text ?? choice.wordId}`;
          } else {
            find(pictures, choice.pictureId, 'picture', file, where);
            key = `picture ${choice.pictureId}`;
          }
          if (shown.has(key)) {
            report(file, where, `choice "${choice.id}" looks the same as another choice`);
          }
          shown.add(key);
        }
        break;
      }
      case 'blending-slider':
        checkTargetWord(activity.wordId, file, where);
        break;
      case 'word-building': {
        const needed = checkTargetWord(activity.wordId, file, where);
        reportRepeats(activity.tiles, 'tile', file, where, report);
        const available = activity.tiles.map((tile) => tile.soundId);
        for (const id of available) find(sounds, id, 'sound', file, where);
        for (const id of needed) {
          const index = available.indexOf(id);
          if (index === -1) {
            report(
              file,
              where,
              `"${activity.wordId}" cannot be built: a tile for sound "${id}" is missing`,
            );
          } else {
            available.splice(index, 1);
          }
        }
        break;
      }
      case 'book-reader':
        checkStage('decodable-books');
        checkPages(activity.pages, file, where);
        break;
      case 'read-along':
        checkStage('reading-fluency');
        checkPages(activity.pages, file, where);
        break;
    }

    function checkStage(stage: Lesson['stage']) {
      if (lesson.stage !== stage) {
        report(file, where, `${activity.type} belongs only in stage "${stage}"`);
      }
    }
  }

  /** A word to blend or build. Returns its sounds. */
  function checkTargetWord(id: string, file: string, where: string): string[] {
    const word = find(words, id, 'word', file, where);
    if (!word) return [];
    if (word.kind === 'irregular') {
      report(file, where, `"${id}" is irregular, so it cannot be blended or built`);
      return [];
    }
    if (word.soundIds.length < 2) {
      report(file, where, `"${id}" has only one sound, so it cannot be blended or built`);
    }
    if (!word.audioId) report(file, where, `word "${id}" needs an audioId in words.json`);
    return word.soundIds;
  }

  function checkPages(pages: ReadingPage[], file: string, where: string) {
    for (const [index, page] of pages.entries()) {
      const pageWhere = `${where}, page ${index + 1}`;
      checkNarration(page, 'sentence', file, pageWhere);
      if (page.pictureId) find(pictures, page.pictureId, 'picture', file, pageWhere);

      const written = splitWords(page.text);
      const listed = page.wordIds.map((id) => find(words, id, 'word', file, pageWhere));
      if (written.length !== listed.length) {
        report(
          file,
          pageWhere,
          `the text has ${written.length} words, but wordIds has ${listed.length}`,
        );
        continue;
      }
      for (const [position, word] of listed.entries()) {
        if (word && word.text.toLowerCase() !== written[position]) {
          report(
            file,
            pageWhere,
            `word ${position + 1} of the text is "${written[position]}", but wordIds has "${word.id}"`,
          );
        }
      }
    }
  }

  function checkNarration(
    { text, audioId }: Narration,
    kind: AudioKind,
    file: string,
    where: string,
  ) {
    const clip = checkClip(audioId, [kind], file, where);
    if (clip && clip.transcript !== text) {
      report(
        file,
        where,
        `the text "${text}" differs from the transcript of "${audioId}", "${clip.transcript}"`,
      );
    }
  }
}

/** Lesson ids, positions, and what each lesson may call new or review. */
function checkLessonOrder(lessons: Content['lessons'], report: Report) {
  const fileById = new Map<string, string>();
  for (const { file, lesson } of lessons) {
    const first = fileById.get(lesson.id);
    if (first) report(file, `lesson "${lesson.id}"`, `has the same id as ${first}`);
    else fileById.set(lesson.id, file);
  }

  const introducedBy = new Map<string, string>();
  for (const stage of STAGE_IDS) {
    const inStage = lessons
      .filter(({ lesson }) => lesson.stage === stage)
      .sort((a, b) => a.lesson.order - b.lesson.order);
    const idByOrder = new Map<number, string>();

    for (const { file, lesson } of inStage) {
      const where = `lesson "${lesson.id}"`;
      const sameOrder = idByOrder.get(lesson.order);
      if (sameOrder) {
        report(
          file,
          where,
          `has order ${lesson.order}, the same as lesson "${sameOrder}"`,
        );
      } else if (lesson.order > inStage.length) {
        report(
          file,
          where,
          `has order ${lesson.order}, but "${stage}" has ${inStage.length} lesson(s), so order must run from 1 to ${inStage.length} without gaps`,
        );
      }
      idByOrder.set(lesson.order, lesson.id);

      for (const id of lesson.reviewSoundIds) {
        if (!introducedBy.has(`sound "${id}"`)) {
          report(file, where, `reviews sound "${id}", which no earlier lesson teaches`);
        }
      }
      for (const item of [
        ...lesson.newSoundIds.map((id) => `sound "${id}"`),
        ...lesson.newIrregularWordIds.map((id) => `irregular word "${id}"`),
      ]) {
        const earlier = introducedBy.get(item);
        if (earlier) {
          report(
            file,
            where,
            `lists ${item} as new, but lesson "${earlier}" already does`,
          );
        } else {
          introducedBy.set(item, lesson.id);
        }
      }
    }
  }
}

function indexById<T extends { id: string }>(
  items: T[],
  what: string,
  file: string,
  report: Report,
): Map<string, T> {
  reportRepeats(items, what, file, undefined, report);
  return new Map(items.map((item) => [item.id, item]));
}

function reportRepeats(
  items: { id: string }[],
  what: string,
  file: string,
  where: string | undefined,
  report: Report,
) {
  const seen = new Set<string>();
  for (const { id } of items) {
    if (seen.has(id)) report(file, where, `${what} id "${id}" is used more than once`);
    seen.add(id);
  }
}

/** The words of a text in lowercase, without the punctuation around them. */
function splitWords(text: string): string[] {
  return text
    .toLowerCase()
    .replaceAll('’', "'")
    .split(/\s+/)
    .map((token) => token.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, ''))
    .filter(Boolean);
}

/**
 * Whether the graphemes, in order, spell the letters. The second half of a split
 * grapheme comes after at least one later grapheme: m + a_e + k spells "make".
 */
function spells(letters: string, graphemes: string[], pending: string[] = []): boolean {
  const [tail, ...laterTails] = pending;
  if (
    tail !== undefined &&
    letters.startsWith(tail) &&
    spells(letters.slice(tail.length), graphemes, laterTails)
  ) {
    return true;
  }
  const [grapheme, ...rest] = graphemes;
  if (grapheme === undefined) return letters === '' && pending.length === 0;

  const [head = '', newTail] = grapheme.split('_');
  if (!letters.startsWith(head)) return false;
  const remaining = letters.slice(head.length);
  if (newTail === undefined) return spells(remaining, rest, pending);
  const [next, ...afterNext] = rest;
  return (
    next !== undefined &&
    !next.includes('_') &&
    remaining.startsWith(next) &&
    spells(remaining.slice(next.length), afterNext, [...pending, newTail])
  );
}
