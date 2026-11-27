# Ukulele tuner + song coach

A single-file web app (`index.html`, no build step, no dependencies) with two tabs:

- **Tuner**: mic pitch detection with a needle gauge, plus tap-to-play reference tones on a drawn headstock. Tunings: standard high-G, low-G, D tuning, baritone. A4 is adjustable from 415 to 466 Hz.
- **Songs**: shows each chord (with a fingering diagram) over the lyrics and listens for you to play it.
  - *Wait for me*: advances when it hears the right chord.
  - *Keep tempo*: count-in and metronome; each chord change is scored hit, early, late, wrong or missed.

The owner's main device is an **iPhone 13 Pro** (390×844 CSS px). Phone layout is a first-class requirement, not an afterthought.

## Layout of `index.html`

Everything lives in one `<script>` wrapped in a `{ }` block (block-scoped, no globals). In order:

1. `/*DSP*/ … /*END DSP*/`: a self-contained block with no DOM access. `tests/chord-detector.test.js` extracts it by these markers, so keep the markers and keep the block free of DOM calls.
   - `fftMag`: radix-2 FFT, N=8192, Hann window
   - `chroma(buf, sr, a4)`: peak-picked 12-bin chroma over 100–2000 Hz
   - `CHORDS`: major, minor and dominant-7 templates for all 12 roots
   - `scoreAll` (cosine similarity), `bestOf`, `accepts(scores, name)` (target ≥ 0.70 and within 0.02 of the best)
   - `lowRms`: 600 Hz two-pole low-pass energy used for onset detection, so the 2–2.6 kHz metronome click is ignored
2. Tuner: the `TUNINGS` table, headstock pegs (`POS` percentages match the SVG), the gauge SVG, and `pluck(f)` (an exact-pitch PeriodicWave tone, not Karplus-Strong, because KS rounds the period and lands up to ~4 cents off).
3. Shared mic: `micOn()` / `micOff()` are reference-counted. There is one `AnalyserNode` with `fftSize = FN` (8192). The tuner reads the last 4096 samples, and its autocorrelation `detect()` is accurate to about ±1 cent.
4. Songs (`// ================= SONGS =================`):
   - `SHAPES`: fret numbers per string, G C E A order
   - `SONGS`: lines in a ChordPro-like syntax, `[Chord/beats]lyric`
   - `parseSong`, `dia()` (SVG chord diagram)
   - the run state object `RUN`: wait mode in `waitTick` / `advanceWait`; tempo mode in `tempoTick` / `evalSeg`, which runs about 0.2 s after each chord ends using logged frames and onsets
   - `finish()` builds the results card
   - hash routing: `#tuner` / `#songs`

Theming: CSS custom properties with a `prefers-color-scheme` media query, plus a `[data-theme=light|dark]` override set by the host page. Phone breakpoint: `@media (max-width: 600px)`.

## Platform constraints (important)

- `getUserMedia` needs a secure context. On iPhone it only works when the page is served over **https in Safari**. It does not work when opened from the Files app or inside the claude.ai artifact frame, which blocks the mic. Without a mic the app falls back to ear-tuning and step-through or play-along with no scoring. Keep those fallbacks working.
- iOS: `navigator.audioSession.type` is set to `"playback"` (so the silent switch doesn't mute tones) and to `"play-and-record"` while the mic is open. The AudioContext is created or resumed only inside click handlers.
- A Screen Wake Lock is held during a song run.
- No external requests except Google Fonts. Keep it a single self-contained file unless there's a strong reason to change that.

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

Any static https host works (GitHub Pages, Netlify, Cloudflare Pages). Serving over https is what makes the mic work on iPhone.
