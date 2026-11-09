# Phase 3: hardware gate, then Pocket Dojo

Builds SPEC §6.3. First the owner runs the hardware checklist in one
session, which a small diagnostics step makes readable from a bug report.
Then Module 3 (Pocket Dojo: calibration B0, levels B1–B5, recipe cards B6)
and the mic input it needs (`MicInput`, transients only) are built as two
lanes on a spine step, followed by an integration step and the owner's exit
gate. Written 2026-11-08.

The phase's goal is SPEC §5.5's Module 3 row: offsets within ±3 ms of ground
truth with `FakeMidiPort` in tests, and on the real Field over USB the owner
confirms the "snare late" drill feels right.

| Row | Name | Kind | Model | Branch | Merge order | Status | Commit |
| --- | --- | --- | --- | --- | --- | --- | --- |
| S1 | Diagnostics for the gate | step | Opus 5.5 | `main` | — | done 2026-11-08 | |
| G1 | Hardware gate (**attended**) | step | — | `main` | — | **Next** | |
| S2 | Spine for Module 3 | step | Opus 5.5 | `phase-3-pocket-dojo` | — | | |
| L1 | Mic input | lane | Opus 5.5 | `phase-3-pocket-dojo-mic` | 1 | | |
| L2 | Module 3, Pocket Dojo | lane | Opus 5.5 | `phase-3-pocket-dojo-module-3` | 2 | | |
| S3 | Integration | step | Opus 5.5 | `phase-3-pocket-dojo` | — | | |
| G2 | Exit gate (**attended**) | step | — | `main` | — | | |

### Carried forward

- **S1:** the burst summary counts `midi` note-ons from the bus, so it sees
  notes only while a MIDI input is selected (the bus forwards started sources
  only). G1's session selects the Field's port first, so that's fine.
- **S1:** the burst summary isn't checked in the pane (no MIDI device);
  G1's report is its first real run.

### Process notes

- **S1:** the Done-when items quote the header as `battery 80% …`; the
  report writes header rows as `key: value`, so it reads `battery: 80% …`.
- **S1:** the pane (Chromium on Windows) has `navigator.getBattery`, so its
  header shows a real reading, not `n/a`.

## Where the last plans' leftovers go

- **Silent first start** (Phase 2 G, bug report plan): waits for a phone
  report that shows which shape it is. G1's session may catch one; if its
  report shows it, the fix is a new row the owner asks for, not part of this
  plan.
- **`openAppDb()` and `versionchange`** (Phase 2 S2): S2, decision 9.
- **V6 with clock out inside Module 1** (Phase 2 G): G1, check 3.
- **Drum patterns for the three styles other than `chillhop-rhodes`**
  (bug report retro): S2, decision 10.
- **The 4-track template card** (Phase 2 L1): S2, as a card in
  `src/curriculum/lessons/c3.json` and `docs/CURRICULUM.md`.
- **`fast` reads `0:11 left`** (Phase 2 run): waits for the next row that
  touches Module 1; none here.
- **`content.test.ts`'s copy of `usableFor`**: waits for a change to
  Module 1's `usableFor`; none here.
- **The end-of-drill blip and `TransportEngine.stop(atAudioTime?)`**:
  dropped at the Phase 2 review; reopens only if heard.
- **The Field answered Module 1 only after `/dev/spine`**: left alone at the
  Phase 2 review; the owner says if it happens again.
- **Placeholders in `COPY.bug` and `REPORT_TEXT`**: the owner asks for
  changes later.
- **Login-redirect cut near `MAX_ISSUE_URL`**: dropped (the phone is signed
  in).

## How this plan runs

- **S1 runs with `/step` on `main`**, and the owner pushes it so the Pages
  URL has it. **G1 is attended**: the owner runs it on the phone with the
  Field, then `/step` reads the report and fills in `docs/HARDWARE_NOTES.md`.
- **`/run-steps` runs S2, L1, L2 and S3 unattended**, then stops before G2.
  S2 is a step on `phase-3-pocket-dojo`, cut from `main` after G1's commit.
  The two lanes start together, each in its own worktree cut from the plan
  branch **after** S2's commit (the orchestrator confirms `git merge-base
  --is-ancestor <S2 commit> HEAD` in each worktree before checking it). They
  merge into the plan branch in the order above (`--no-ff`, `npm run check`
  after each). S3 runs on the merged plan branch.
- **Each lane checks in the browser on its own Vite server**, started from its
  worktree as the `step` skill says: L1 on 5174, L2 on 5175. Steps use `dev`
  (5173). Another port is another origin with its own IndexedDB, so a check
  that reads it first runs `indexedDB.deleteDatabase('op-1-school')` and
  reloads (with decision 9 in, the delete no longer waits on other tabs).
- **G2 is attended.** After `/retro` and after the owner merges the plan
  branch into `main` and pushes, the owner runs G2 with `/step` on the phone.
- **No lane needs the other's files to build or test.** Both read S2's
  contracts: L2 reaches the mic only through `useSpine().mic` (a
  `NoteInputSource` whose `available()` resolves `false` until L1 lands) and
  the `NoteBus`; its tests use its own fake sources. L1 never imports the
  Dojo.
- **Nothing in this plan adds a dependency.** The onset detector and the
  worklet are hand-written (the processor declares the few worklet globals
  it uses; no `@types/audioworklet`); the radar is a canvas.
- **Shared files.** `package.json`, the lockfile, `AGENTS.md`, `SPEC.md`,
  `docs/HARDWARE_NOTES.md`, `docs/MODULE_CONTRACT.md`, `src/ui/spine.tsx`,
  `src/ui/copy.ts`, `src/state/diagnostics.ts` and
  `src/input/__tests__/stubs.test.ts` belong to no lane, except where a row
  names one. S1, S2 and S3 edit them; a lane reports the change it needs.

## Decisions this plan makes

Technical calls. They win over SPEC where they differ.

1. **G1 reads numbers, not ears, where it can** (S1). The diagnostics log
   gains a MIDI note summary and the battery, so checklist items 3, 4 and 5
   come from one bug report. A burst of `midi` notes (each less than 2 s
   after the last) writes one `midi` line 2 s after its last note:
   `notes 8 vel 127-127 (1 distinct)`, the count of `on` events and their
   raw velocities (`round(velocity × 127)`), min-max and how many distinct
   values. No note numbers; `touch` notes write nothing. Battery, when
   `navigator.getBattery` exists: a `battery` line (`83% not charging`) when
   capture starts, every 60 s, and on each `levelchange` /
   `chargingchange`. The ring keeps only the last 400 lines and the issue URL
   about a minute of them, so the report header carries the first reading
   too: `battery 83% not charging (first 91% not charging, 31 min ago)`, or
   `battery n/a`. The formatting and the burst logic live in a new pure file,
   `src/ui/gateDiagnostics.ts`, with the battery and the timer injected
   (`diagnosticsCapture.ts` imports Tone through `VirtualPushSynth`, so it
   can't be tested). ASCII only, nothing personal.
2. **Calibration (B0)** follows SPEC §3.3. The player picks the source to
   calibrate from the available ones: `touch` (the Dojo's pads), `midi` when
   an input is selected, `mic` once `mic.available()` is true. With MIDI
   denied or unsupported, `midi` isn't offered and `MidiConnect` shows its
   own message. The transport runs at 90 BPM, swing 0, 4/4, `bars: 4`, with
   the click (decision 6) on every beat, always on in B0, and no backing.
   Hits during the first two bars of click are ignored. Then the first 16
   hits from the chosen source, each within a quarter of a beat (166.7 ms at
   90 BPM) of its nearest beat, are kept, uncalibrated:
   `offsetMs(perfTs, tBeat, clock)`. A hit farther than that, a second hit
   on a beat that already has one, and hits from other sources are dropped.
   After the 16th the transport stops, and the view shows the median and the
   IQR. `save` stores `computeCalibration(...)` with `device` =
   `defaultDevice(source)`, or the selected MIDI input's name for `midi`,
   and `outputLatencyMs = clock.outputLatencySec() × 1000`, writes one
   unscored `Attempt` (`data: { source, device, offsetMs, iqrMs, hits,
   outputLatencyMs, step? }`), and goes back to the source picker, which
   marks the sources calibrated; the player can calibrate another in the
   same launch (each save is its own `Attempt`). `again` throws the run away
   and restarts. Worked: taps 30 ms before each heard click give a median of
   −30.0, stored as `offsetMs: −30`; a later tap 30 ms before the heard beat
   then reads `−30 − (−30) = 0`. B0 has no time limit (its launch's
   `minutes` is ignored). Leaving before any `save` writes nothing. If the
   MIDI input goes away during a `midi` run, the run stops and the view says
   so (placeholder copy); the picker no longer offers `midi`.
3. **No ms numbers without calibration.** B1–B5 score a hit only from a
   source with a calibration for its device. Hits from an uncalibrated source
   are ignored, and the view shows one line per such source that has
   delivered a hit, with a link to B0 (launched with `returnTo` the current
   drill's path and query). When a drill starts, and again on each MIDI
   connection change, the Dojo re-reads the calibrations and compares each
   one's `outputLatencyMs` with `clock.outputLatencySec() × 1000`: more than
   5 ms apart, it still scores, with a line saying to calibrate again (the
   Field attached as USB audio changes the output). A `midi` calibration is
   looked up by the selected input's name (VERIFY V7: Chrome renamed it
   between 155 and 156, so an update can lose it; the line then says to
   calibrate). With the Field unplugged mid-drill, `midi` hits stop, the
   drill keeps running for the other sources, and the latency line shows if
   the output changed.
4. **Offsets and matching** (B1–B5). Every target position is on the
   straight grid: the transport runs with swing 0, whatever the
   progression's swing. A hit's offset is SPEC §3.3's, through `offsetMs()`
   with the source's calibration. A hit of voice `v` matches the nearest
   target position of `v` (across the loop boundary too) whose offset is
   within half a sixteenth (83.3 ms at 90 BPM); a position takes its first
   matched hit, and every other hit of `v` (unmatched, or a second on a
   position) is an **extra**. Hits in the first bar (the count-in) aren't
   scored. Zones are inclusive: kick ±10 ms, snare +15 to +30 ms and hat
   swing 54–62% from SPEC §4.2; the ghost kick's ±10 ms is this plan's
   (SPEC says "scored by placement"), a placeholder. They live in one
   constant in the Dojo with a comment citing SPEC §4.2. `tapWindow` isn't
   used by the Dojo (S2 says so in `docs/MODULE_CONTRACT.md`, next to "never
   pick a tolerance of your own"). Worked, B2 at 90 BPM with a touch
   calibration of −20: a snare heard-beat time `P = clock.audibleAt(tAudio)`,
   tapped at `P + 5`, reads `5 − (−20) = +25`, inside +15..+30; tapped at
   `P + 47` it reads +67, matched (within 83.3) and **late**.
5. **Scores** (0..1, the Runner's gate at 0.7 applies). B1, B2, B3: in-zone
   positions ÷ (target positions + extras), over the scored bars. Worked, B1
   four-on-the-floor over 4 scored bars: 16 positions, 12 in zone, 2 out of
   zone, 2 missed, 1 extra → 12 ÷ 17 = 0.706. B4: a pair is an even 16th and
   the odd 16th after it, both matched; its swing is
   `(s + o_odd − o_even) ÷ 2s` with `s` the sixteenth's length. Worked at
   90 BPM (`s` = 166.7 ms): even +3, odd +33 → (166.7 + 30) ÷ 333.3 = 59.0%,
   in range; 54% is an odd hit 13.3 ms later than its even one, 62% is
   40.0 ms. Score = in-range pairs ÷ (target pairs + extras); the view also
   shows the median swing. B5: the mean of its kick score (B1's rule), snare
   score (B2's) and hat score (B4's). B3 also shows each matched ghost kick's
   velocity when it's below 1 (VERIFY V4 doesn't change the code: it's
   shown, never scored). A drill writes one `Attempt` as
   `docs/MODULE_CONTRACT.md` **Drills** says (time up at the loop end, or
   `finish` after one full loop), with `offsets` (`targetTick` the
   position's absolute tick; `note` the MIDI note, or `PAD_NOTE` for pads and
   the mic) and `data: { bpm, progression, voices, perVoice, unmapped,
   swingMedian?, step? }`: `voices` is each offset's voice, in `offsets`'
   order; `perVoice[v]` is `{ targets, inZone, early, late, missed, extra }`,
   where for the hat `targets` counts pairs, `inZone` in-range pairs,
   `early` / `late` pairs below 54% / above 62%, and `missed` pairs lacking a
   hit; `unmapped` counts `midi` notes outside the layout. A practice launch
   with no `minutes` runs 4 minutes (the B lessons' drill length).
6. **Sound.** The backing for B1–B6 is the launch's progression (default
   `pop-c-major`, 90 BPM, placeholder) with drums masked, so the player's
   drums are the drums; an unknown `progression` shows an error line and
   doesn't start, as Module 1 does. A click on every beat is on by default
   in B1–B5 and can be turned off (placeholder). S2 builds `ToneDrumKit` in
   `src/audio/DrumKit.ts`: voices `kick`, `snare`, `hat`, `click`,
   `hit(voice, velocity, audioTime?)` (now when `audioTime` is absent) and
   `dispose()`. Its kick, snare and hat use the backing's patch settings,
   moved into a new Tone-free `src/audio/drumPatches.ts` that both import (the
   backing's sound doesn't change); `click` is a short placeholder blip,
   accented on beat 1. The click's schedule is pure: `clickHits(beat,
   timeSig)` in `src/audio/click.ts`. The Dojo's pads call its controller
   directly with the pointer event's `timeStamp`, as Module 1's A0 pad does
   (never through `TouchInput`, or `NoteVoice` would sound them), and sound
   through the kit at once. The Field's keys sound on the Field.
7. **Voices.** B0, B1 and B4 have one voice, and any hit from any source is
   it. B2, B3 and B5 need three: touch hits come from the Dojo's three pads;
   `midi` notes map through the `drumLayout` setting (S2: `{ kick, snare,
   hat }`, each a `MidiNote` or `null`, default all `null`: VERIFY V2, the
   factory layout, is open, so nothing is guessed; read with
   `settings.get` / `subscribe`, since `useSetting` takes primitives). With a
   MIDI input selected and any `null` in the layout, a multi-voice level
   shows a learn step first ("press your kick key", then snare, then hat;
   placeholder copy) and saves the layout; a key already learned for another
   voice is refused with a line; `relearn keys` repeats it. With no MIDI
   input there's no learn step: the pads play. If the input goes away during
   learn, the step waits and says so. A `midi` note outside the layout counts
   in `unmapped` and in no voice's score. `mic` hits can't name a voice, so
   the mic plays only B0, B1 and B4; in the others they're ignored, with one
   line as soon as the mic is on.
8. **Patterns** (Dojo data, typed by the spine's `DrumPattern`; placeholders
   except where SPEC fixes them). B1: four-on-the-floor kick `[0, 4, 8, 12]`
   for the first half of the drill, then a boom-bap kick `[0, 7, 10]` from
   the first loop boundary after half the time (no transport restart). B2:
   kick `[0, 8]`, snare `[4, 12]`. B3: B2 plus a ghost kick on step 7 (the
   `a` of 2); kick and ghost are both the kick voice, matched by decision 4
   (steps 7 and 8 are one sixteenth apart, so the nearest wins). B4: hat on
   all 16. B5: B2's kick and snare, B4's hats.
9. **`openAppDb()` closes on `versionchange`** (S2). Each connection it
   returns closes itself on `versionchange` and reloads the page (a reload
   mid-drill reopens the same drill, Phase 2 decision 1). Before the reload
   it puts `db closed: versionchange` in `sessionStorage`, and diagnostics
   capture writes it as a `warn` line when the page starts again, so the
   reason survives. An `openAppDb()` that is `blocked` writes a `warn` line.
   A console `deleteDatabase` then goes through with other tabs open.
10. **Drum patterns for the other styles** (S2, placeholders):
    `boombap-soul` kick `[0, 3, 10]`, snare `[4, 12]`, hats on the 8ths;
    `lofi-house` kick on every beat, snare `[4, 12]`, hats on the off 8ths;
    `dorian-synth` kick `[0, 10]`, snare `[4, 12]`, hats on all 16. The
    warning `No drum pattern for style …` then never fires for a known style;
    `drumPatternFor` keeps it for an unknown one.
11. **The mic** (L1, SPEC §2.2.2, §3.3). Transients only; pitch
    (`PitchWorklet`) waits for Module 2 in Phase 4, its only consumer. An
    `AudioWorkletProcessor` runs a pure onset detector
    (`src/audio/onsetDetector.ts`, Tone-free, tested on synthetic buffers):
    an energy envelope that rises past an adaptive threshold, a 60 ms
    refractory period, and the onset's time at the first sample past the
    threshold, not when it's detected. `getUserMedia` turns off
    `echoCancellation`, `noiseSuppression` and `autoGainControl`. A hit is a
    `NoteEvent` `{ kind: 'on', note: PAD_NOTE, velocity: 1, perfTs,
    source: 'mic', confidence }`, with no `off`; `perfTs =
    clock.audioToPerf(onsetContextTime)`. That carries a constant bias of
    input plus output latency (on the output-timestamp path `audioToPerf` is
    heard time), which calibration takes out, as SPEC §3.3 says; the mic
    plays only calibrated. Worked: a clap exactly on a heard click with 29 ms
    output and 15 ms input latency reads +44 ms uncalibrated, and 0 after a
    calibration of +44. On start, `MicInput` writes a `mic` diagnostics line
    with the track's `sampleRate` and `latency` from `getSettings()` and the
    input's kind (VERIFY V12: which input Android captures with the Field
    attached), and the report header carries the latest one. The Dojo (L2)
    asks the player to confirm headphones before the mic starts, shows the
    mic's precision as `±~10 ms` (SPEC §3.3), and stops the mic when it
    unmounts (Module 1 scores every bus note, so a mic left on would reach
    it); the dev panel's `stop` stops it too.
12. **`PAD_NOTE` on the bus** (S2). A `NoteEvent` with `note: PAD_NOTE` is a
    hit with no pitch (the mic's). `Keyboard24` ignores it (no light, no
    `onOutOfRange`); `src/types/drills.ts` and `docs/MODULE_CONTRACT.md`
    say so. `useSpine()` gains `mic`: S2 builds it as
    `new MicInput({ clock, context: getNativeAudioContext })` and registers
    it on the bus, never started. The stub's `available()` resolves `false`,
    `onNote` returns a no-op unsubscribe (`NoteBus.register` calls it at
    once), `stop()` does nothing, and `start()` still throws
    `NotImplementedError` (L1 replaces all four). `stubs.test.ts` follows.
13. **B6** shows the recipes named by the launch's `params.recipeIds` (all of
    them when absent; an unknown id is skipped with a line), each as a card
    of its steps, with the backing running and a `clock out` toggle
    (`midi.clockOut`) so the Field's sequencers can follow; the Dojo turns
    clock out off on unmount if it turned it on. SPEC's "visualizer" needs
    pattern data the recipe schema doesn't have, so it waits (see
    Pre-flight answers). Time up, or `finish` after one loop, writes an
    unscored `Attempt`.
14. **Lifecycle.** The Dojo's drill runs through its own Tone-free
    `DrillController` in `src/modules/pocket-dojo/` (the pattern of Module
    1's, which it can't import), with the backing and the kit injected, and
    pauses when the page is hidden like Module 1's. A restart is only `again`
    or a new drill: no mid-drill restarts, so V6 doesn't arise here.
15. **Calibration changes are announced** (S2). `calibration.ts` gains
    `onCalibrationChange(cb)`, fired by `putCalibration`; the `StatusBar`
    subscribes, so it reads calibrated right after a `save`. Module 1
    already reads `touch` and `midi` calibrations
    (`progression-trainer/View.tsx`), so once B0 saves one, A0 and A6 score
    that source with the calibrated window centred on 0. That's SPEC §3.3's
    intent; S3 checks it.

## Placeholders

Neutral and marked `placeholder` in code. The owner changes any of them later.

- Every string the Dojo shows: source names on the calibrate screen, the
  learn prompts and the duplicate-key line, `relearn keys`, the
  calibrate-first and calibrate-again lines, the MIDI-gone lines, the
  headphones confirm, `±~10 ms`, the mic-ignored line, the unknown-recipe
  line, result labels, `save` / `again` / `finish`.
- The radar: per voice, a horizontal strip from −83 to +83 ms (at the drill's
  BPM, half a sixteenth), the zone shaded, the last 16 hits as marks; in zone
  is filled `ok`, out of zone hollow `bad`; early and late counts in words.
  B4's swing meter: the median swing on a 50–67% bar with the 54–62% band.
  No red vs green, never hue alone.
- The pads: three across (`kick`, `snare`, `hat`), one in single-voice levels.
- The click's sound and the kit's sounds (the backing's patches).
- Patterns in decisions 8 and 10, the ghost kick's zone, and `pop-c-major`
  as the default backing.
- The 4-track template card's wording (from SPEC v1's track roles).
- The diagnostics line formats in decisions 1, 9 and 11.

## Rows

### S1: Diagnostics for the gate

**Owns:** `src/ui/gateDiagnostics.ts` (new) and its test,
`src/ui/diagnosticsCapture.ts`, `src/state/diagnostics.ts` (a `battery`
kind), `src/ui/spine.tsx` (passing the bus to `watchSpine`),
`src/ui/bugReportText.ts` only if the header needs it,
`docs/HARDWARE_NOTES.md` (the checklist's how-to, below).

Builds decision 1. Rewrites **Phase 3 hardware checklist** in
`docs/HARDWARE_NOTES.md` as G1's one session (G1's steps below), each item
saying where its result comes from.

**Done when**

1. `gateDiagnostics.test.ts`: 8 `midi` notes at velocity 1 and 3 at 0.5,
   spread over 1.5 s, give one line `notes 11 vel 64-127 (2 distinct)`,
   2 s after the last; two groups 3 s apart give two lines; `touch` notes
   give none.
2. Same test file, with a fake battery (`level 0.83`, not charging) and an
   injected clock: `battery 83% not charging` at start, again after 60 s, and
   on a `levelchange`; after the level drops to 0.80, the header reads
   `battery 80% not charging (first 83% not charging, 1 min ago)`; with no
   `getBattery`, the header reads `battery n/a` and no line is written.
3. On `/dev/spine?dev` in the pane, after `tap to start audio` and `start`,
   the bug button's report header has a `battery` entry (`n/a` is fine: the
   pane may have no battery API).
4. `npm run check` exits 0.

### G1: Hardware gate (attended)

The owner on the phone with the Field, from the Pages URL after S1 is pushed.
One session without reloading the page, then one bug report. `/step` reads
the report and writes each result into **Phase 3 hardware checklist** and the
VERIFY log.

| # | Check | Result |
| --- | --- | --- |
| 1 | `[field]` `[ear]` Field in **sync**, plugged in. On `/dev/spine?dev`: request MIDI, pick the port, `clock out` on, `start`, tape running on the Field. Leave it 30 minutes. Does the tape play at the app's tempo the whole time (checklist 2)? | |
| 2 | `[ear]` During the same run: does the backing come out of the Field, with the phone's speaker silent (checklist 6)? | |
| 3 | `[field]` Tap `chords` (the status bar still reads `clock out`), run an A0 drill to its first stage change. When the drill restarts, does the Field start again on bar 1 in time, or lurch (V6)? | |
| 4 | `[field]` Velocity off (Shift+Tempo): play 8 keys, some hard, some gently. Wait 5 seconds. Soft: the same. Wait 5 seconds. Hard: the same. Then tap the bug button and send the report. | |

The agent's check, from the report: the header's battery entry gives drain
over the run (checklist 5, % per hour); the three `notes` lines give velocity
off (127 only, checklist 3) and soft and hard (more than one value,
checklist 4). Each goes in its blank, with the date and the Chrome and
Android versions from the header. V6 moves to `resolved` if check 3 is
clean, else stays `stubbed` with what happened. V3 gets the drain number in
its Result (charging stays open). If the report shows a silent start, its
shape goes in **Carried forward**.

### S2: Spine for Module 3

**Owns:** `src/audio/DrumKit.ts`, `src/audio/drumPatches.ts` and
`src/audio/click.ts` (new), `src/audio/drumPatterns.ts`,
`src/audio/VirtualPushSynth.ts` (moving its drum patch literals into
`drumPatches.ts` only), `src/audio/PitchWorklet.ts` (`REPLACED_BY` only),
`src/state/settings.ts`, `src/state/db.ts`, `src/state/calibration.ts`,
`src/state/diagnostics.ts` (a `mic` kind), `src/ui/diagnosticsCapture.ts`
(the carried reload line), `src/input/MicInput.ts` (the stub), `src/ui/spine.tsx`,
`src/ui/keyboardLayout.ts`, `src/ui/StatusBar.tsx`, `src/types/drills.ts`,
their tests (including `src/input/__tests__/stubs.test.ts` and
`src/audio/__tests__/drumPatterns.test.ts`), `src/curriculum/lessons/c3.json`,
`docs/CURRICULUM.md`, `docs/MODULE_CONTRACT.md`, `docs/HARDWARE_NOTES.md`,
`AGENTS.md` (the `versionchange` line in **Repo conventions**).

Builds decisions 6 (the kit, the patches, the click), 7 (the `drumLayout`
setting; `sanitizeSettings` treats a note outside 0..127, a missing voice or
a note used twice as bad), 9, 10, 12 and 15, and the 4-track template card:
a card in `c3.json` before the resample loop, with SPEC v1's four track roles
(drums and percussion; bass and sub; sample chops and chord stabs; live lead,
quotes and resample scratchpad), plus `docs/CURRICULUM.md`.
`PitchWorklet`'s `REPLACED_BY` becomes `Phase 4, Module 2`.
`MODULE_CONTRACT.md` gains, under `useSpine()` and the spine pieces: `mic`,
`ToneDrumKit`, `clickHits`, `drumLayout`, `onCalibrationChange`, `PAD_NOTE`
on the bus, and that the Dojo's zones are SPEC §4.2's, not `tapWindow`'s.
`AGENTS.md`'s `versionchange` line says what's true after decision 9. The
VERIFY log gets V2's stub (`drumLayout` default `null`, the Dojo's learn
step) and a new open V12 (decision 11).

**Done when**

1. `click.test.ts`: `clickHits` at 4/4 accents beat 1 and not beats 2–4, and
   at 3/4 accents beat 1 of each 3. `drumPatterns.test.ts` (rewritten):
   `drumPatternFor` returns each of the four styles' own pattern with no
   warning, and an unknown style still warns once.
2. `drumPatches.test.ts` pins every value in `drumPatches.ts` to the
   literals `VirtualPushSynth.ts` has today, and
   `git grep -n --untracked "MembraneSynth\|NoiseSynth" -- src/audio/VirtualPushSynth.ts`
   shows constructors only, with options from `drumPatches.ts`.
3. `sanitizeSettings` keeps a valid `drumLayout`, turns a bad one (a note
   outside 0..127, a missing voice, a note used twice) into all `null`, and a
   stored settings object from before S2 (no `drumLayout`) reads all `null`.
4. A test over the extracted `versionchange` handler: it closes the
   connection, puts the line in an injected storage and calls the injected
   reload; the capture writes the stored line as a `warn` on start and clears
   it; `blocked` writes a `warn`.
5. In the pane on `dev`, with two tabs open on the app: in tab A's console,
   `const r = indexedDB.deleteDatabase('op-1-school'); r.onblocked = () => sessionStorage.setItem('blocked', '1')`.
   Both tabs reload; tab B's diagnostics (its bug report) has the
   `db closed: versionchange` warn, and tab A's `sessionStorage.getItem('blocked')`
   is `null`.
6. `keyboardLayout.test.ts`: a `PAD_NOTE` event lights nothing and isn't
   out of range.
7. `stubs.test.ts`: `new MicInput(...).available()` resolves `false`,
   `onNote` returns a function, `stop()` doesn't throw, `start()` throws
   `NotImplementedError`. The app loads on `dev` with no console error.
8. A `calibration.test.ts` case: `putCalibration` fires `onCalibrationChange`
   once.
9. `content.test.ts` passes with the new c3 card, and the card shows in the
   library at `/runner?view=library&open=c3` in the pane.
10. `npm run check` exits 0.

### L1: Mic input (lane)

**Owns:** `src/input/MicInput.ts`, `src/audio/onsetDetector.ts` (new),
`src/audio/onsetWorklet.ts` and its processor file (new), their tests, the
`MicInput` cases in `src/input/__tests__/stubs.test.ts`,
`src/modules/dev-spine/` (a mic panel), and `vite.config.ts` only if the
worklet can't load without a change there (the base and the PWA precache stay
as they are for everything else).
**Consumes:** `NoteInputSource`, `NoteBus`, `ClockBridge`,
`getNativeAudioContext()`, `diagnostics` (the `mic` kind), `PAD_NOTE`,
S2's constructor shape `{ clock, context }`.
**Merge order:** 1.

Builds decision 11. The worklet module loads under the `/op-1-school/` base
and from the PWA build. `MicInput` also takes an injected `AudioNode` instead
of `getUserMedia` (for the dev panel's click test and for tests);
`available()` is `true` when `mediaDevices.getUserMedia` and
`AudioWorkletNode` exist. Denied permission makes `start()` reject with a
readable error and `available()` stays `true` (the view says it's blocked).
The `mic` line names the input's kind (`built-in`, `usb`, `bluetooth` or
`other`, from the track label), never the label itself (see Pre-flight
answers). The `/dev/spine` mic panel: `start mic` / `stop`, a hit counter,
the last hit's `perfTs` and confidence, the `mic` diagnostics line, and `test
with clicks`, which feeds a click train from a `ConstantSourceNode` at known
context times into the detector and lists each detected onset's error.

**Done when**

1. `onsetDetector` tests, at 48 kHz: 8 clicks in −40 dBFS noise at known
   sample positions are each detected within 48 samples (1 ms) of the
   click; a second click 40 ms after one is suppressed (refractory) and one
   70 ms after is detected; 2 s of noise alone gives none.
2. A test with `FakeClockBridge` (40 ms latency) maps an onset at context
   time 2.000 s to `perfTs = audioToPerf(2.000)`, and the event has
   `note: PAD_NOTE`, `source: 'mic'`, a `confidence` in 0..1, and no `off`.
3. `getUserMedia` is called with `echoCancellation`, `noiseSuppression` and
   `autoGainControl` all `false` (a fake `mediaDevices`); a label of
   `USB audio` writes kind `usb` and the label appears nowhere in the line.
4. In the pane on 5174: `/dev/spine?dev`, `tap to start audio`, `test with
   clicks` lists 8 onsets, each within 3 ms of its click (median and max
   shown). `start mic` either starts or shows the readable error, and `stop`
   stops it; nothing throws to the console.
5. `npm run check` exits 0.

### L2: Module 3, Pocket Dojo (lane)

**Owns:** `src/modules/pocket-dojo/`.
**Consumes:** `useSpine()` (`clock`, `transport`, `bus`, `midi`, `mic`,
`settings`, `audio`), `ToneBackingSynth`, `ToneDrumKit`, `clickHits`,
`DrumPattern`, `offsetMs`, calibration (`getCalibration`, `putCalibration`,
`computeCalibration`, `defaultDevice`, `onCalibrationChange`),
`parseLaunch`, `PAD_NOTE`, `AudioGate`, `MidiConnect`,
`COPY.moduleTitles` / `moduleIcons` (`pocket-dojo`), `progressionById`,
`sequencerRecipes()`, the fakes.
**Merge order:** 2.

Builds decisions 2–8, 11's Dojo side (the headphones confirm, `±~10 ms`,
stopping the mic on unmount), 13 and 14: `module.ts` (`id: 'pocket-dojo'`,
route `/pocket-dojo`, `phase: 3`), the view for B0–B6 launched by URL, the
calibration screen, the learn step, pads, radar, B4's swing meter, results,
and the `Attempt` / practice `Session` writes. Mic hits come through the bus
like any other; with `mic.available()` false the mic button isn't shown.

**Done when**

1. B1 with `createFakeTransport()`, `FakeClockBridge(origin, 0.040)` and the
   real `WebMidiBridge` over `fakeMidiNavigator`, at 90 BPM and a `midi`
   calibration of −20: notes emitted at `audibleAt(target) + k` for `k` in
   −30, −10, 0, +10, +25, +47 ms give offsets `k + 20`, each within ±3 ms
   (SPEC §5.5's ground-truth check).
2. B0: hits in the 2 click bars are ignored; then 16 hits at heard beat
   −30 ms store a calibration with `offsetMs` −30 and `hits` 16; a 17th hit
   isn't counted; a hit 200 ms from its beat, a second hit on one beat and a
   hit from another source are dropped; two saves (two sources) write two
   `Attempt`s; leaving before `save` writes none; the MIDI input going away
   mid-run stops it.
3. Decision 4 and 5's worked numbers as tests: the B2 snare at `P + 5` with
   calibration −20 reads +25 and in zone; at `P + 47`, +67 and late; B1's
   12 ÷ 17 = 0.706; B4's pair (+3, +33) reads 59.0% and in range; B5 is the
   mean of its three parts; first-bar hits aren't scored; `data.voices`
   lines up with `offsets`.
4. Decision 3: a hit from an uncalibrated source scores nothing and raises
   the calibrate line once; a calibration 6 ms off the current output latency
   raises the calibrate-again line and still scores; a MIDI connection change
   re-reads them.
5. Decision 7: in B2 with a MIDI input and `drumLayout` all `null`, the learn
   step comes first, a key learned twice is refused, and three learned notes
   are saved; with no MIDI input there's no learn step; a note outside the
   layout counts in `unmapped`; mic hits in B2 are ignored with the line, and
   in B1 they score.
6. Decision 8: B1 switches to the boom-bap pattern at the first loop boundary
   after half the drill, with no transport stop.
7. In the pane on 5175, with the database deleted and reloaded:
   `/pocket-dojo?mode=B0` → audio gate → `touch` → wait out the 2 click bars
   → 16 pad clicks (any timing) → `save`. In the console,
   `(await import('/op-1-school/src/state/calibration.ts')).listCalibrations()`
   shows one `touch` record with `hits: 16`, and the status bar reads
   calibrated without a reload. Then `/pocket-dojo?mode=B2` shows the pads
   and the radar and scores pad clicks; `finish` after a loop writes a `B2`
   attempt with `offsets` (read the `attempts` store the same way). Both
   themes readable (screenshot each).
8. `/pocket-dojo?mode=B6` shows the five recipes of `b6.json`'s `recipeIds`
   with the backing running; a bad `mode` shows `parseLaunch`'s error; an
   unknown `progression` shows the error line and doesn't start.
9. `importRule.test.ts` passes; `npm run check` exits 0.

### S3: Integration

**Owns:** anything the merge needs to fit, plus `AGENTS.md`,
`docs/MODULE_CONTRACT.md`, `docs/HARDWARE_NOTES.md`, `src/ui/copy.ts`.

On the merged branch, checks the Dojo with L1's real `MicInput` and the
Runner with the Dojo registered, and writes the docs: `AGENTS.md` **Repo
conventions** gains a line for the Dojo's controller and the mic;
`MODULE_CONTRACT.md`'s **Fakes for Module 3** says what the Dojo uses.

**Done when**

1. On `dev`, database deleted: from `/` (sesh) the daily session's B segment
   launches a Dojo drill (B0, the lowest B level), and its result returns to
   the session with `back to session`; the session's summary lists the B0
   step as `not scored`.
2. `/pocket-dojo?mode=B2`, audio started: the mic button shows (L1's
   `available()` is true in the pane); after the headphones confirm,
   `start mic` either starts the mic, and the mic-ignored line shows, or shows
   the readable error. Leaving the page stops it (the dev panel's hit counter
   on `/dev/spine?dev` doesn't move).
3. Decision 15: after a `touch` save in B0, an A0 drill's attempt in the
   `attempts` store has `calibrated: true` on its pad offsets.
4. Library: `/runner?view=library&open=b2` shows B2 locked without `?dev`
   and open with it.
5. `npm run check` exits 0 on the merged branch.

### G2: Exit gate (attended)

The owner on the phone with the Field, from the Pages URL after the merge is
pushed. `/step` reads the report and the attempts.

| # | Check | Result |
| --- | --- | --- |
| 1 | `[field]` `[phone]` `/pocket-dojo?mode=B0`: calibrate the Field's source, then the pads, saving each. | |
| 2 | `[field]` `[ear]` `/pocket-dojo?mode=B2` with the Field's keys (learn kick, snare, hat when asked): play a few loops with the snare behind the beat. Does "snare late" read right on the radar for what you played? | |
| 3 | `[phone]` Headphones on, Field unplugged: `/pocket-dojo?mode=B0`, calibrate the mic by tapping the table near the phone. Then plug the Field in, start the mic once more, and send a bug report straight away. | |

The agent's check, from the report and the attempts: two calibrations
stored with their medians (into **Tap offsets** as calibrated rows only if
the owner wants them there); the `mic` lines (and the header's latest one)
say which kind of input was captured with and without the Field (V12's
Result); the B2 attempt has `offsets` and a score.

## Exit criteria

SPEC §5.5 Module 3 and §6.3:

- `npm run check` green on `main`, deployed.
- L2 Done when 1 passes (offsets within ±3 ms of ground truth with
  `FakeMidiPort`).
- G2 check 2: the owner confirms the "snare late" drill reads right on the
  real Field over USB.
- The hardware checklist (G1) has a result in every blank, and V6, V12 and
  V3's drain are written in the VERIFY log.

## Pre-flight answers (2026-11-08)

The owner took every suggested answer. This section wins over anything in the
plan that reads differently.

### The owner's calls

1. **The hardware gate runs first** (G1 before S2), as SPEC §6.3 says, so a
   V6 lurch at a restart is fixed before the Dojo builds on it.
2. **`PitchWorklet` moves to Phase 4**, with Module 2, its only consumer
   (decision 11). S2 sets its `REPLACED_BY` to `Phase 4, Module 2`.
3. **The mic is in this phase**, transients only, as lane L1; it plays B0,
   B1 and B4, calibrated only (decisions 7 and 11).
4. **B6 has no visualizer yet**: recipe cards over the backing with a
   `clock out` toggle (decision 13). The visualizer waits for pattern data in
   `sequencerRecipes.json`.
5. **Zones stay SPEC §4.2's** (kick ±10 ms, snare +15 to +30 ms, hat swing
   54–62%) with the Runner's 0.7 gate. Rejected: widening to ±20 ms. The
   radar shows every hit, so progress shows before the score moves.
6. **One `touch` calibration** (`device: 'screen'`) for the Dojo's sounding
   pads and Module 1's keys and silent pad. Rejected: a separate `pads` key
   (the ~14 ms voiced-vs-silent difference is small against Module 1's ±36 ms
   window).
7. **The Runner's gate rule stays**: an unscored finish counts, so B1 opens
   after two B0 saves from any source, and B6's drill opens after B5 passes
   twice. Every lesson's cards stay readable in the library.
8. **Reload on `versionchange`** (decision 9), accepting that a drill in
   progress loses its hits; it only happens on a database upgrade or a manual
   delete.
9. **The `mic` line logs the input's kind** (`built-in`, `usb`, `bluetooth`,
   `other`), the sample rate and the latency, never the device label: reports
   are public.
10. **`/run-steps` keeps everything local**: no push, no PRs. The owner merges
    the plan branch into `main` and pushes.

Placeholders: all of them stay as listed under **Placeholders**; the owner
asks for changes later.

### Technical answers

- The grill's fixes are in the rows: S1's pure `gateDiagnostics.ts` and the
  header's first battery reading; S2's no-op `onNote` stub, the Tone-free
  `drumPatches.ts`, `onCalibrationChange` and the carried reload line; the
  pads calling the controller directly; the Dojo stopping the mic on
  unmount.

### Check notes

- **The owner's Windows PC and the pane:** lane ports are L1 5174, L2 5175;
  read IndexedDB from the console with a dynamic
  `import('/op-1-school/src/state/…')`, since hooks and the spine aren't
  reachable there. The pane may have no battery API or mic: `battery n/a`
  and the mic's readable error are passes there.
- **The phone (G1, G2):** a session must not reload the page before the bug
  report, or the header's first battery reading restarts.
