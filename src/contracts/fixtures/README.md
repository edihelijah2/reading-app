# Test fixtures, not curriculum

Everything here exists only to test the validator. It is not teaching material, no
one has reviewed it as such, and it must not be copied into `content/`.

- `valid/` is a complete content set that passes: `content/` plus the files it needs
  in `public/` (which are not real recordings, pictures or PDFs).
- `invalid.ts` has one entry per rule. Each makes one change to the valid set and
  states the problem the validator must report.
