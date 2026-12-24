# Contracts

The shapes of lessons, sounds, words, audio, pictures, printables, saved progress and
events. Shared by the whole app, and frozen after Phase 0.

- **App code** imports from `src/contracts` (`index.ts`): the content types, the stage
  list, progress and events.
- **`build/`** holds the content schemas and checks. They use a development-only
  library, so app code must never import from `build/`.
- **`fixtures/`** is test data, not curriculum.

## Writing content

Content is JSON in the top-level `content/` folder. Run `npm run validate:content`
after each change. `npm run check` and `npm run build` run it too, and fail if it does.
Every file is optional while content is empty.

```text
content/
  sounds.json       every sound and its spelling
  words.json        every word used in a blending, building or reading activity
  audio.json        every clip
  pictures.json     every picture
  printables.json   every printable
  lessons/<stage id>/<lesson id>.json
```

The first five are lists. The stage ids are `letter-recognition`, `blending-decoding`,
`decodable-books`, `advanced-decoding` and `reading-fluency`. The only other files
allowed are `README.md` and names that start with a dot.

**Ids** are lowercase words joined by hyphens. Lesson ids are saved in the child's
progress and appear in the lesson's address, so do not change one after release.

**File paths** are relative to `public/`, such as `audio/words.mp3`, and the file must
exist there.

### Sounds

One entry per spelling of a sound.

```json
[
  { "id": "f", "grapheme": "f", "phoneme": "f", "audioId": "sound-f" },
  { "id": "ff", "grapheme": "ff", "phoneme": "f", "audioId": "sound-f" },
  { "id": "a-e", "grapheme": "a_e", "phoneme": "long-a", "audioId": "sound-long-a" }
]
```

`phoneme` is a label shared by every spelling of the sound, not a phonetic symbol. How
it is pronounced depends on the recording. `_` marks the gap in a split spelling.

### Words

```json
[
  {
    "id": "make",
    "text": "make",
    "kind": "decodable",
    "soundIds": ["m", "a-e", "k"],
    "audioId": "word-make"
  },
  { "id": "the", "text": "the", "kind": "irregular" }
]
```

`soundIds` must spell the word, in order. `audioId` is needed only for words that are
blended or built. Two words with the same spelling, such as "read" and "read", are two
entries with different ids.

### Audio

`kind` is `phoneme`, `word`, `sentence`, `instruction` or `feedback`. The transcript is
what the clip says. Start with placeholders, which need no file:

```json
[
  {
    "id": "say-build",
    "kind": "instruction",
    "transcript": "Build the word.",
    "status": "placeholder"
  }
]
```

A recorded clip has `"status": "recorded"` and a `source`: either a whole file or part
of a sprite. Lessons use only the clip id, so they do not change either way.

```json
{ "type": "file", "path": "audio/say-build.mp3" }
```

```json
{ "type": "sprite", "path": "audio/words.mp3", "startMs": 1200, "durationMs": 640 }
```

### Pictures

```json
[
  { "id": "mat", "alt": "A striped mat", "status": "placeholder" },
  {
    "id": "sun",
    "alt": "A yellow sun",
    "status": "ready",
    "path": "art/sun.svg",
    "width": 320,
    "height": 240
  }
]
```

### Printables

```json
[
  {
    "id": "letter-m",
    "stage": "letter-recognition",
    "title": "Trace the letter m",
    "path": "printables/letter-m.pdf",
    "byteSize": 48213,
    "thumbnail": {
      "path": "printables/letter-m.png",
      "width": 340,
      "height": 440,
      "alt": "A page of dotted letter m shapes to trace"
    }
  }
]
```

`byteSize` must be the real size of the file.

### Lessons

`order` runs from 1 within each stage, without gaps. `printableId` is optional. A sound
or irregular word is new in one lesson only, and a review sound must be new in an
earlier one.

```json
{
  "id": "build-a-word",
  "stage": "blending-decoding",
  "order": 1,
  "title": "Build a word",
  "newSoundIds": [],
  "reviewSoundIds": ["m", "a-e", "k"],
  "newIrregularWordIds": ["the"],
  "activities": [
    {
      "id": "build-make",
      "type": "word-building",
      "instruction": { "text": "Build the word.", "audioId": "say-build" },
      "wordId": "make",
      "tiles": [
        { "id": "tile-1", "soundId": "k" },
        { "id": "tile-2", "soundId": "m" },
        { "id": "tile-3", "soundId": "a-e" },
        { "id": "tile-4", "soundId": "f" }
      ]
    }
  ]
}
```

### Activities

Every activity has an `id`, a `type` and an `instruction`. The instruction's text is
shown on screen and must be exactly the transcript of its clip.

| `type`            | Other fields                                          | Stage                |
| ----------------- | ----------------------------------------------------- | -------------------- |
| `sound-match`     | `promptAudioId`, `choices`, `answerId`                | any                  |
| `blending-slider` | `wordId`, optional `pictureId`                        | any                  |
| `word-building`   | `wordId`, `tiles`, optional `pictureId`               | any                  |
| `book-reader`     | `title`, `pages`                                      | Decodable Books only |
| `read-along`      | `title`, `pages`, `suggestedReadings` (an invitation) | Reading Fluency only |

A `sound-match` choice shows a letter or spelling, a word, or a picture:

```json
[
  { "id": "one", "kind": "grapheme", "soundId": "m", "uppercase": true },
  { "id": "two", "kind": "word", "wordId": "make" },
  { "id": "three", "kind": "picture", "pictureId": "mat" }
]
```

A page lists its words in order, so that a script can check them against the sounds
taught so far:

```json
{
  "text": "Make the mat, Tam!",
  "audioId": "page-1",
  "wordIds": ["make", "the", "mat", "tam"],
  "pictureId": "mat"
}
```

The validator does not check that words use only sounds already taught. That is the
curriculum script's job, using `soundIds`, `newSoundIds` and `newIrregularWordIds`.

## Progress and events

```ts
const result = parseProgress(storedText); // never throws
if (!result.ok) console.warn(result.reason, result.message);
```

`serializeProgress` writes only the four fields and the schema version. `isAppEvent`
accepts only the four events, each with exactly its allowed fields.
