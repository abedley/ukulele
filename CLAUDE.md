# Ukulele tuner + song coach

A small static web app (`index.html` + `css/` + `js/`, no build step, no dependencies) with two tabs:

- **Tuner**: mic pitch detection with a needle gauge, plus tap-to-play reference tones on a drawn headstock. Tunings: standard high-G, low-G, D tuning, baritone. A4 is adjustable from 415 to 466 Hz.
- **Songs**: shows each chord (with a fingering diagram) over the lyrics and listens for you to play it.
  - *Wait for me*: advances when it hears the right chord.
  - *Keep tempo*: count-in and metronome; each chord change is scored hit, early, late, wrong or missed.

The owner's main device is an **iPhone 13 Pro** (390×844 CSS px). Phone layout is a first-class requirement, not an afterthought.

## Git workflow

Always commit and push directly to `main`. Don't create feature branches or pull requests unless asked.

## Layout

```
index.html          markup only; links the stylesheet and the scripts below
css/style.css       all styles
js/common.js        $, store (try/catch localStorage), esc, reduceMotion
js/dsp.js           chord-detection DSP (pure, no DOM)
js/audio.js         AudioContext, iOS audio session, pluck(), shared mic
js/tuner.js         Tuner tab
js/songs-data.js    SHAPES and SONGS (song content)
js/songs.js         Songs tab display: parsing, chord diagrams, sheet, now-playing card
js/coach.js         Songs practice run: listening and scoring
js/main.js          tab routing and start-up (loaded last)
```

The scripts are **classic `<script>` tags, not ES modules**, so the page still works when opened straight from disk (`file://`), where browsers refuse to load modules. They share one global scope and load in the order listed in `index.html`: a file may use anything from an earlier file at load time, and anything at all from inside functions that run later. Put file-private helpers in a `{ }` block (as the gauge drawing in `tuner.js` does) to keep them out of the shared scope. Code is formatted with Prettier (`.prettierrc`): `prettier --write css js`.

1. `js/dsp.js`: no DOM or Web Audio access. `tests/chord-detector.test.js` loads it directly in Node, so keep it that way.
   - `fftMag`: radix-2 FFT, N=8192, Hann window
   - `chroma(buf, sr, a4)`: peak-picked 12-bin chroma over 100–2000 Hz
   - `CHORDS`: major, minor and dominant-7 templates for all 12 roots
   - `scoreAll` (cosine similarity), `bestOf`, `accepts(scores, name)` (target ≥ 0.70 and within 0.02 of the best)
   - `lowRms`: 600 Hz two-pole low-pass energy used for onset detection, so the 2–2.6 kHz metronome click is ignored
2. `js/audio.js`: `getCtx()`, `pluck(f)` (an exact-pitch PeriodicWave tone, not Karplus-Strong, because KS rounds the period and lands up to ~4 cents off), and the shared mic. `micOn()` / `micOff()` are reference-counted. There is one `AnalyserNode` with `fftSize = FN` (8192).
3. `js/tuner.js`: the `TUNINGS` table, `a4` / `freqOf` (also used by the songs), headstock pegs (`POS` percentages match the SVG in `index.html`), the gauge SVG, and pitch detection. The tuner reads the last 4096 samples, and its autocorrelation `detect()` is accurate to about ±1 cent.
4. Songs:
   - `js/songs-data.js`: `SHAPES` (fret numbers per string, G C E A order) and `SONGS` (lines in a ChordPro-like syntax, `[Chord/beats]lyric`)
   - `js/songs.js`: `parseSong`, `dia()` (SVG chord diagram), the run state object `RUN`, `loadSong`, `showSeg`
   - `js/coach.js`: wait mode in `waitTick` / `advanceWait`; tempo mode in `tempoTick` / `evalSeg`, which runs about 0.2 s after each chord ends using logged frames and onsets. `finish()` builds the results card.
5. `js/main.js`: hash routing (`#tuner` / `#songs`) and start-up.

Theming: CSS custom properties with a `prefers-color-scheme` media query, plus a `[data-theme=light|dark]` override set by the host page. Phone breakpoint: `@media (max-width: 600px)`.

## Platform constraints (important)

- `getUserMedia` needs a secure context. On iPhone it only works when the page is served over **https in Safari**. It does not work when opened from the Files app or inside the claude.ai artifact frame, which blocks the mic. Without a mic the app falls back to ear-tuning and step-through or play-along with no scoring. Keep those fallbacks working.
- iOS: `navigator.audioSession.type` is set to `"playback"` (so the silent switch doesn't mute tones) and to `"play-and-record"` while the mic is open. The AudioContext is created or resumed only inside click handlers.
- A Screen Wake Lock is held during a song run.
- No external requests except Google Fonts. Keep it a plain static site: no build step, no bundler, no runtime dependencies.

## Tests

```bash
node tests/chord-detector.test.js             # 280 synthetic strums, 14 chords: expect 280/280
pip install playwright && playwright install chromium
python tests/e2e_songs.py wait                # fake mic → expects 7 first-try, 2 retries
python tests/e2e_songs.py tempo               # fake mic → expects one wrong chord and one late strum caught
```

The e2e test overrides `navigator.mediaDevices.getUserMedia` with synthesized strums scheduled relative to the moment the run starts. Set `CHROME_PATH` to use a system Chrome.

## Known gaps and good next steps

- **Not yet tested with a real ukulele and mic.** All thresholds were tuned on synthetic audio and may need adjusting on a real instrument and phone mic:
  - `accepts`: 0.70 / 0.02
  - voiced gate: RMS 0.005
  - onset: 1.6× ratio, 150 ms debounce
  - timing tolerance: ±150 ms
- No input-latency calibration. Tempo mode assumes roughly zero mic latency; a "tap along to calibrate" step would help on iPhone.
- Songs assume standard tuning, and the chord list covers only major, minor and 7th chords.
- Possible additions: more public-domain songs, strumming patterns, PWA manifest and offline support, per-song progress saved in `localStorage` (wrap it in try/catch the way `store` does).
- Song content must stay **public domain or traditional**. Do not add copyrighted lyrics.

## Hosting

Live at **https://abedley.github.io/ukulele/** via GitHub Pages. `.github/workflows/pages.yml` runs the chord-detector test and then deploys `index.html`, `css/` and `js/` on every push to `main`. The repo's Settings → Pages → Source must be set to **GitHub Actions**. Serving over https is what makes the mic work on iPhone. Any other static https host (Netlify, Cloudflare Pages) also works.
