# Build plan: single-child phonics web app

Status: **approved. Phase 0 paused.**

- 0.1 done, CI passing in Chromium, Firefox and WebKit.
- 0.2 draft saved. Still to do: finish, prove invalid content fails the build, review.
- 0.3 and 0.4 not started. They follow 0.2.
- Before launch: `/lesson/*` must return 200, not 404 (pre-render the lesson ids or add a host rewrite).

Repository: `edihelijah2/reading-app`

## 1. Decisions you have made

| Topic | Decision | Effect on the build |
|---|---|---|
| Audio | Commission voice talent | Recording is a tracked workstream. Marked placeholders are used until files arrive. |
| Curriculum | Agents draft it, you review it | No lesson ships without your sign-off. |
| Brand | Not affiliated with Reading.com | Original name, logo, look and content. The Reading.com name appears nowhere in the product. |
| Stack | React + TypeScript + Vite | Static app with pre-rendered pages. |
| Progression | All lessons open, next one highlighted | No locking logic. |
| Telemetry | Event hooks only | Four events fire inside the app and are sent nowhere. |
| Hosting | Undecided | Portable static build with one host-neutral list of required headers. |

## 2. Decisions still needed

Phase 0 needs none of these. Each has a recommendation, but none will be applied without your answer.

| ID | Question | Recommendation | Needed before |
|---|---|---|---|
| D1 | How many lessons per stage at launch? | 6 per stage, 30 in total | Phase 1 content |
| D2 | Which English accent and spelling? It changes the sounds, recordings and word lists. | General American | Phase 1 content |
| D3 | Placement: the BRD's three inputs (letters, blending, short words) cannot separate stages 3, 4 and 5. Add a fourth question? | Yes: longer words and reading aloud. Still within the 4-step limit. | Phase 1 readiness |
| D4 | The BRD's example URL is `?stage=decoding`, but both stage 2 and stage 4 contain "Decoding". Which slugs? | `letters`, `blending`, `books`, `advanced`, `fluency` | Phase 1 printables |
| D5 | How many printables, and who makes them? | 2 per stage, drafted by agents, reviewed by you | Phase 2 printables |
| D6 | Is reading fluency assessed? Doing so would need microphone access, which the BRD never mentions. | No microphone. Read-along and repeated reading at the child's own pace. | Phase 2 stage 5 |
| D7 | Include the optional offline mode (PWA)? | Yes, but last, and droppable | Phase 3 |
| D8 | What is the product name? | Placeholder in one config file until you choose | Launch |
| D9 | Who reviews phonics accuracy, and who reviews COPPA and privacy wording? | A reading specialist and a lawyer. Agents cannot give either sign-off. | Recording / launch |
| D10 | Which host and domain? | Any static host with custom response headers | Launch |

## 3. Problems in the BRD to settle in the design

1. **Progress can disappear in Safari.** Safari can delete a site's local storage after 7 days of browser use without a visit to that site. "Persists across reloads" (AC-3) is achievable; "saved permanently" is not. The privacy page must say so.
2. **Drag needs more than a keyboard fallback.** WCAG 2.2 also requires a single-pointer alternative to dragging. Every drag activity will also work by tap-to-pick, tap-to-place.
3. **Strict CSP conflicts with inline critical CSS.** The build will generate CSP hashes for inlined styles rather than allow `unsafe-inline`.
4. **Audio sprites can drift.** Compressed audio adds padding that shifts clip timing, which could cut off short sounds. A Phase 0 spike compares sprites with separate clips.
5. **KPIs will not be measurable at launch,** because events are not sent anywhere. The hooks allow a destination to be added later.
6. **Security headers depend on the host.** HTTPS, CSP and `Content-Disposition` can be tested locally but only confirmed after D10.
7. **"Start Learning" needs one rule.** Proposed: first unfinished lesson in the current stage, then the next stage. First-time visitors go to Readiness, with a visible option to skip to stage 1.

## 4. Agent assignment by difficulty

| Tier | Used for |
|---|---|
| Hard | Architecture, audio, lesson engine, curriculum, final review |
| Medium | Well-specified features with clear acceptance tests |
| Easy | Mechanical work that scripts can check |

Working rules:

- The main session coordinates, merges, and runs the checks at each phase gate.
- Each agent works in its own git worktree and edits only the folders it owns.
- Shared types are frozen at the end of Phase 0. Only the coordinator changes them afterwards.
- At most 4 agents run at once.
- An agent never reviews its own work.
- A task that fails its checks twice moves up one tier.

## 5. Work breakdown

### Phase 0: Foundation (in sequence)

| ID | Task | Tier | Owns | Done when |
|---|---|---|---|---|
| 0.1 | First commit, Vite/React/TypeScript scaffold, routes, pre-rendering, lint, tests, CI | Medium | root config, `src/app` | Build and CI pass; every route opens directly |
| 0.2 | Contracts: lesson, activity, audio, printable, progress and event types, with validation | Hard | `src/contracts` | Invalid sample content fails the build |
| 0.3 | Audio spike: first-tap unlock, mute, clip timing, iOS silent switch | Hard | `src/audio` | Written result and working player in Chromium and WebKit |
| 0.4 | Original visual identity, design tokens, core components | Hard | `src/ui` | Contrast, focus, target-size and 200% text checks pass |

**Gate 0:** you review the look and one clickable sample activity.

### Phase 1: Core features (in parallel)

| ID | Task | Tier | Depends on | Owns | Done when |
|---|---|---|---|---|---|
| 1.1 | Lesson runner and activities: sound match, blending slider, word building, book reader | Hard | 0.2-0.4 | `src/lesson` | Each activity works by mouse, touch, tap-only and keyboard |
| 1.2 | Progress store: 4 BRD fields, versioning, corrupt or blocked storage, reset | Medium | 0.2 | `src/progress` | Unit tests cover each failure case |
| 1.3 | Header, footer, 5-stage map, Start Learning rule | Medium | 0.4, 1.2 | `src/pages/learn`, `src/shell` | Map updates after completion and reload |
| 1.4 | Readiness wizard | Medium | 0.4, 1.2, D3 | `src/pages/readiness` | Every answer combination maps to a tested stage |
| 1.5 | Curriculum scope and sequence, then stage 1 lessons | Hard | 0.2, D1, D2 | `content/` | Script confirms each word uses only sounds already taught |
| 1.6 | Event hooks with an allowlist of fields | Easy | 0.2 | `src/events` | Four events fire once each; no network request is made |

**Gate 1:** you play stage 1 from start to finish and approve the scope and sequence.

### Phase 2: Content and remaining pages (in parallel)

| ID | Task | Tier | Depends on | Owns | Done when |
|---|---|---|---|---|---|
| 2.1 | Lessons and original stories for stages 2-5 | Hard | Gate 1, D6 | `content/` | Decodability script passes; second agent reviews |
| 2.2 | Illustrations with alt text | Medium | 0.4, 2.1 | `assets/art` | No missing art or alt text; sizes set |
| 2.3 | Printables: PDF generation, thumbnails, file sizes | Medium | D5, 2.1 | `printables/` | Every PDF opens and prints on Letter and A4 |
| 2.4 | Printables page: filters, URL sync, downloads | Medium | 0.4, D4 | `src/pages/printables` | Filter under 100 ms with no layout shift |
| 2.5 | Privacy & Safety page and clear-data flow | Medium | 1.2 | `src/pages/privacy` | Clearing removes all storage and caches |
| 2.6 | Recording script, pronunciation notes, file list | Hard | 2.1 approved | `audio-script/` | Every clip used in a lesson appears exactly once |
| 2.7 | Audio import: loudness, trimming, naming, missing-clip report | Easy | 0.3 | `tools/audio` | Runs on placeholder files |

**Gate 2:** you and the reading specialist approve all content. **Recording must not start before this gate,** since later wording changes mean paying for re-records.

### Phase 3: Hardening

| ID | Task | Tier | Done when |
|---|---|---|---|
| 3.1 | End-to-end tests for AC-1 to AC-7 in Chromium, Firefox and WebKit | Medium | All pass |
| 3.2 | Accessibility audit: automated plus scripted keyboard run | Hard | No critical or serious issues |
| 3.3 | Performance: image, font and script size, layout shift | Medium | Lighthouse targets in AC-7 met |
| 3.4 | CSP, header list, SVG safety, dependency audit | Hard | Local server test passes with headers on |
| 3.5 | Connection-loss handling; optional offline mode (D7) | Medium | A loaded lesson can be finished offline |
| 3.6 | Out-of-scope scan and copy check | Easy | No app-store, QR, pricing, school, SSO or Reading.com references |
| 3.7 | Independent review of the full codebase | Hard | All serious findings fixed |

### Phase 4: Launch (needs people)

1. Voice talent records the approved script. *(you)*
2. Import recordings; the specialist checks every letter sound. *(Easy agent, then specialist)*
3. Lawyer approves the privacy wording. *(you)*
4. Test on a real iPhone, iPad and Android device, and with a screen reader. *(you; agents only have desktop browser engines)*
5. Choose name, host and domain, then apply and verify the headers. *(you, then Medium agent)*

## 6. Acceptance criteria coverage

| Criterion | Built in | Verified in |
|---|---|---|
| AC-1 Web-only scope | all | 3.6 |
| AC-2 Browser lessons | 0.3, 1.1, 1.3 | 3.1, Phase 4 devices |
| AC-3 Local progress | 1.2, 1.3 | 3.1 |
| AC-4 Readiness | 1.4 | 3.1, 3.2 |
| AC-5 Printables | 2.3, 2.4 | 3.1, 3.3 |
| AC-6 Privacy controls | 1.2, 2.5 | 3.1 |
| AC-7 Accessibility and speed | 0.4, all pages | 3.2, 3.3 |

## 7. Main risks

| Risk | Response |
|---|---|
| Incorrect phonics teaching | Decodability script, second-agent review, specialist sign-off |
| Recording delays launch | Build with placeholders; a release build fails while any remain |
| Content changes after recording | Content freeze at Gate 2 |
| iPhone audio behaves differently from test browsers | Early spike, then real-device test before launch |
| Too similar to Reading.com | Original identity and content; no copying of its lessons, stories or artwork |
