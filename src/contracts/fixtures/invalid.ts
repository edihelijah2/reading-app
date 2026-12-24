/** Test fixtures, not curriculum. See README.md in this folder. */
export interface InvalidFixture {
  rule: string;
  /** The file to change, or to add if `add` is given. */
  file: string;
  replace?: [from: string, to: string];
  add?: string;
  /** A second change, where one alone would break another rule first. */
  also?: { file: string; replace: [from: string, to: string] };
  /** The problem that must be reported, as `file: where: message`. */
  expected: string;
}

const LETTERS_1 = 'lessons/letter-recognition/test-letters-1.json';
const LETTERS_2 = 'lessons/letter-recognition/test-letters-2.json';
const BLENDING = 'lessons/blending-decoding/test-blending-1.json';
const BOOK = 'lessons/decodable-books/test-book-1.json';
const FLUENCY = 'lessons/reading-fluency/test-fluency-1.json';

const inMatch = `${LETTERS_1}: lesson "test-letters-1", activity "match-m"`;
const inBlend = `${BLENDING}: lesson "test-blending-1", activity "blend-mat"`;
const inBuild = `${BLENDING}: lesson "test-blending-1", activity "build-make"`;
const inBook = `${BOOK}: lesson "test-book-1", activity "book"`;

export const INVALID_FIXTURES: InvalidFixture[] = [
  // One file on its own
  {
    rule: 'a file must be valid JSON',
    file: 'sounds.json',
    replace: ['[', ''],
    expected: 'sounds.json: is not valid JSON',
  },
  {
    rule: 'only known files are allowed',
    file: 'lessons/stray.json',
    add: '{}',
    expected: 'lessons/stray.json: is not a content file',
  },
  {
    rule: 'required fields must be present',
    file: LETTERS_1,
    replace: ['"title": "Test letters 1",', ''],
    expected: `${LETTERS_1}: "test-letters-1", title: is missing`,
  },
  {
    rule: 'unknown fields are refused',
    file: LETTERS_1,
    replace: ['"promptAudioId"', '"timeLimit": 30, "promptAudioId"'],
    expected: `${LETTERS_1}: "test-letters-1", "match-m": has a field that is not allowed: timeLimit`,
  },
  {
    rule: 'fields must have the right type',
    file: LETTERS_1,
    replace: ['"order": 1', '"order": "1"'],
    expected: `${LETTERS_1}: "test-letters-1", order: must be of type number`,
  },
  {
    rule: 'ids must be well formed',
    file: 'sounds.json',
    replace: ['"id": "m"', '"id": "M 1"'],
    expected: 'sounds.json: "M 1", id: must be lowercase words joined by hyphens',
  },
  {
    rule: 'the stage must exist',
    file: LETTERS_1,
    replace: ['"stage": "letter-recognition"', '"stage": "letters"'],
    expected: `${LETTERS_1}: "test-letters-1", stage: must be one of letter-recognition,`,
  },
  {
    rule: 'the activity type must exist',
    file: LETTERS_1,
    replace: ['"sound-match"', '"quiz"'],
    expected: `${LETTERS_1}: "test-letters-1", "match-m", type: is missing or is not one of`,
  },
  {
    rule: 'an instruction needs visible text',
    file: LETTERS_1,
    replace: ['"text": "Test: pick the match."', '"text": " "'],
    expected: `${LETTERS_1}: "test-letters-1", "match-m", instruction.text: must not be blank`,
  },
  {
    rule: 'an instruction needs audio',
    file: LETTERS_1,
    replace: [',\n        "audioId": "say-match"', ''],
    expected: `${LETTERS_1}: "test-letters-1", "match-m", instruction.audioId: is missing`,
  },
  {
    rule: 'a clip needs a transcript',
    file: 'audio.json',
    replace: ['"transcript": "mat"', '"transcript": ""'],
    expected: 'audio.json: "word-mat", transcript: must not be blank',
  },
  {
    rule: 'a recorded clip needs a source',
    file: 'audio.json',
    replace: ['"status": "placeholder"', '"status": "recorded"'],
    expected: 'audio.json: "sound-t", source: is missing',
  },
  {
    rule: 'a picture needs alt text',
    file: 'pictures.json',
    replace: ['"alt": "Test picture of a mat",', ''],
    expected: 'pictures.json: "mat", alt: is missing',
  },
  {
    rule: 'file paths must stay inside public/',
    file: 'printables.json',
    replace: ['"printables/test-sheet.pdf"', '"../test-sheet.pdf"'],
    expected:
      'printables.json: "test-sheet", path: must be a lowercase path inside public/',
  },

  // Ids and files
  {
    rule: 'ids must be unique in a file',
    file: 'sounds.json',
    replace: ['"id": "k"', '"id": "t"'],
    expected: 'sounds.json: sound id "t" is used more than once',
  },
  {
    rule: 'lesson ids must be unique across stages',
    file: BOOK,
    replace: ['"id": "test-book-1"', '"id": "test-blending-1"'],
    expected: `${BOOK}: lesson "test-blending-1": has the same id as ${BLENDING}`,
  },
  {
    rule: 'activity ids must be unique in a lesson',
    file: BLENDING,
    replace: ['"build-make"', '"blend-mat"'],
    expected: `${BLENDING}: lesson "test-blending-1": activity id "blend-mat" is used more`,
  },
  {
    rule: 'choice ids must be unique in an activity',
    file: LETTERS_1,
    replace: ['"id": "second"', '"id": "first"'],
    expected: `${inMatch}: choice id "first" is used more than once`,
  },
  {
    rule: 'tile ids must be unique in an activity',
    file: BLENDING,
    replace: ['"id": "four"', '"id": "one"'],
    expected: `${inBuild}: tile id "one" is used more than once`,
  },
  {
    rule: 'an audio file must exist',
    file: 'audio.json',
    replace: ['test-m.mp3', 'gone.mp3'],
    expected: 'audio.json: clip "sound-m": the file public/audio/gone.mp3 does not exist',
  },
  {
    rule: 'a picture file must exist',
    file: 'pictures.json',
    replace: ['test-mat.png', 'gone.png'],
    expected: 'pictures.json: picture "mat": the file public/art/gone.png does not exist',
  },
  {
    rule: 'a printable file must exist',
    file: 'printables.json',
    replace: ['test-sheet.pdf', 'gone.pdf'],
    expected:
      'printables.json: printable "test-sheet": the file public/printables/gone.pdf',
  },
  {
    rule: 'a thumbnail file must exist',
    file: 'printables.json',
    replace: ['test-sheet.png', 'gone.png'],
    expected:
      'printables.json: printable "test-sheet": the file public/printables/gone.png',
  },
  {
    rule: 'a printable must state its real size',
    file: 'printables.json',
    replace: ['"byteSize": 22', '"byteSize": 23'],
    expected: 'printable "test-sheet": byteSize is 23, but the file has 22 bytes',
  },

  // Lessons
  {
    rule: 'a lesson must be in its stage folder',
    file: BLENDING,
    replace: ['"stage": "blending-decoding"', '"stage": "advanced-decoding"'],
    expected: `${BLENDING}: lesson "test-blending-1": is in folder "blending-decoding", but`,
  },
  {
    rule: 'a lesson file must be named after its id',
    file: BOOK,
    replace: ['"id": "test-book-1"', '"id": "test-book-9"'],
    expected: `${BOOK}: lesson "test-book-9": the file must be named test-book-9.json`,
  },
  {
    rule: 'lesson order must have no gaps',
    file: LETTERS_2,
    replace: ['"order": 2', '"order": 3'],
    expected: `${LETTERS_2}: lesson "test-letters-2": has order 3, but "letter-recognition" has 2`,
  },
  {
    rule: 'lesson order must have no repeats',
    file: LETTERS_2,
    replace: ['"order": 2', '"order": 1'],
    expected: 'has order 1, the same as lesson "test-letters-',
  },
  {
    rule: 'a new sound must exist',
    file: LETTERS_2,
    replace: ['"k"', '"zz"'],
    expected: `${LETTERS_2}: lesson "test-letters-2": uses sound "zz", which does not exist`,
  },
  {
    rule: 'a reviewed sound must have been taught',
    file: LETTERS_1,
    replace: ['"reviewSoundIds": []', '"reviewSoundIds": ["t"]'],
    expected: `${LETTERS_1}: lesson "test-letters-1": reviews sound "t", which no earlier`,
  },
  {
    rule: 'a sound is new only once',
    file: LETTERS_2,
    replace: ['"k"', '"a"'],
    expected: `${LETTERS_2}: lesson "test-letters-2": lists sound "a" as new, but lesson`,
  },
  {
    rule: 'a new irregular word must be irregular',
    file: BLENDING,
    replace: ['["the"]', '["mat"]'],
    expected: `${BLENDING}: lesson "test-blending-1": lists "mat" as irregular, but`,
  },
  {
    rule: 'a linked printable must exist',
    file: LETTERS_1,
    replace: ['"test-sheet"', '"gone"'],
    expected: `${LETTERS_1}: lesson "test-letters-1": uses printable "gone", which does not`,
  },
  {
    rule: 'a linked printable must be for the same stage',
    file: 'printables.json',
    replace: ['"letter-recognition"', '"reading-fluency"'],
    expected: `${LETTERS_1}: lesson "test-letters-1": links to printable "test-sheet", which is`,
  },

  // Sounds and words
  {
    rule: 'a sound needs an existing clip',
    file: 'sounds.json',
    replace: ['"sound-k"', '"gone"'],
    expected: 'sounds.json: sound "k": uses audio clip "gone", which does not exist',
  },
  {
    rule: 'a word must be spelled by its sounds',
    file: 'words.json',
    replace: ['"text": "make"', '"text": "made"'],
    expected: 'words.json: word "make": its sounds spell m + a_e + k, not "made"',
  },

  // Activities
  {
    rule: 'an audio clip used by an activity must exist',
    file: LETTERS_1,
    replace: ['"promptAudioId": "sound-m"', '"promptAudioId": "gone"'],
    expected: `${inMatch}: uses audio clip "gone", which does not exist`,
  },
  {
    rule: 'a clip must be of the right kind',
    file: LETTERS_1,
    replace: ['"promptAudioId": "sound-m"', '"promptAudioId": "well-done"'],
    expected: `${inMatch}: needs a clip of kind phoneme or word, but "well-done" is of kind`,
  },
  {
    rule: 'visible text must match the transcript',
    file: LETTERS_1,
    replace: ['Test: pick the match.', 'Test: pick one.'],
    expected: `${inMatch}: the text "Test: pick one." differs from the transcript of "say-match"`,
  },
  {
    rule: 'a picture used by an activity must exist',
    file: BLENDING,
    replace: ['"pictureId": "mat"', '"pictureId": "gone"'],
    expected: `${inBlend}: uses picture "gone", which does not exist`,
  },
  {
    rule: 'the answer must be among the choices',
    file: LETTERS_1,
    replace: ['"answerId": "first"', '"answerId": "fifth"'],
    expected: `${inMatch}: the answer "fifth" is not among the choices`,
  },
  {
    rule: 'choices must look different',
    file: LETTERS_2,
    replace: ['"soundId": "k"', '"soundId": "t"'],
    expected: 'activity "match-t": choice "second" looks the same as another choice',
  },
  {
    rule: 'a blended word must exist',
    file: BLENDING,
    replace: ['"wordId": "mat"', '"wordId": "gone"'],
    expected: `${inBlend}: uses word "gone", which does not exist`,
  },
  {
    rule: 'a blended word must be decodable',
    file: BLENDING,
    replace: ['"wordId": "mat"', '"wordId": "the"'],
    expected: `${inBlend}: "the" is irregular, so it cannot be blended or built`,
  },
  {
    rule: 'a blended word needs audio',
    file: BLENDING,
    replace: ['"wordId": "mat"', '"wordId": "tam"'],
    expected: `${inBlend}: word "tam" needs an audioId in words.json`,
  },
  {
    rule: 'a blended word needs two or more sounds',
    file: 'sounds.json',
    replace: [
      '[\n',
      '[{"id":"mat","grapheme":"mat","phoneme":"m","audioId":"sound-m"},\n',
    ],
    also: {
      file: 'words.json',
      replace: ['"soundIds": ["m", "a", "t"]', '"soundIds": ["mat"]'],
    },
    expected: `${inBlend}: "mat" has only one sound, so it cannot be blended or built`,
  },
  {
    rule: 'the tiles must be able to build the word',
    file: BLENDING,
    replace: ['"soundId": "a-e"', '"soundId": "a"'],
    expected: `${inBuild}: "make" cannot be built: a tile for sound "a-e" is missing`,
  },
  {
    rule: 'book-reader belongs only in Decodable Books',
    file: FLUENCY,
    replace: ['"type": "read-along"', '"type": "book-reader"'],
    also: { file: FLUENCY, replace: [',\n      "suggestedReadings": 3', ''] },
    expected: 'activity "passage": book-reader belongs only in stage "decodable-books"',
  },
  {
    rule: 'read-along belongs only in Reading Fluency',
    file: BOOK,
    replace: ['"type": "book-reader"', '"type": "read-along", "suggestedReadings": 3'],
    expected: `${inBook}: read-along belongs only in stage "reading-fluency"`,
  },
  {
    rule: 'wordIds must have one entry per word',
    file: BOOK,
    replace: ['Make the mat, Tam!', 'Make mat, Tam!'],
    expected: `${inBook}, page 1: the text has 3 words, but wordIds has 4`,
  },
  {
    rule: 'wordIds must match the text',
    file: BOOK,
    replace: ['Make the mat, Tam!', 'Make the mat, Mam!'],
    expected: `${inBook}, page 1: word 4 of the text is "mam", but wordIds has "tam"`,
  },
];
