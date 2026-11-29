// Chord-detection DSP. Pure functions only: no DOM, no Web Audio.
// tests/chord-detector.test.js loads this file directly in Node, so keep it DOM-free.
//
//   fftMag(buf)            radix-2 FFT magnitude of the last FN samples, Hann window
//   chroma(buf, sr, a4)    peak-picked 12-bin chroma over 100–2000 Hz
//   CHORDS / CIDX          major, minor and dominant-7 templates for all 12 roots
//   scoreAll(chroma)       cosine similarity against every template
//   bestOf(scores)         highest-scoring chord
//   accepts(scores, name)  target >= 0.70 and within 0.02 of the best
//   lowRms(buf, sr)        600 Hz low-pass energy for onset detection (ignores the metronome click)

const FN = 8192;
const fftTabs = (() => {
  const rev = new Uint32Array(FN),
    bits = Math.log2(FN);
  for (let i = 0; i < FN; i++) {
    let r = 0,
      x = i;
    for (let b = 0; b < bits; b++) {
      r = (r << 1) | (x & 1);
      x >>= 1;
    }
    rev[i] = r;
  }
  const cos = new Float32Array(FN / 2),
    sin = new Float32Array(FN / 2);
  for (let i = 0; i < FN / 2; i++) {
    cos[i] = Math.cos((2 * Math.PI * i) / FN);
    sin[i] = -Math.sin((2 * Math.PI * i) / FN);
  }
  const win = new Float32Array(FN);
  for (let i = 0; i < FN; i++) win[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (FN - 1));
  return { rev, cos, sin, win };
})();
const RE = new Float32Array(FN),
  IM = new Float32Array(FN),
  MAG = new Float32Array(FN / 2);
function fftMag(buf) {
  const { rev, cos, sin, win } = fftTabs,
    off = buf.length - FN;
  for (let i = 0; i < FN; i++) {
    RE[rev[i]] = buf[off + i] * win[i];
    IM[rev[i]] = 0;
  }
  for (let size = 2; size <= FN; size <<= 1) {
    const h = size >> 1,
      step = FN / size;
    for (let i = 0; i < FN; i += size)
      for (let j = 0, k = 0; j < h; j++, k += step) {
        const a = i + j,
          b = a + h,
          tr = RE[b] * cos[k] - IM[b] * sin[k],
          ti = RE[b] * sin[k] + IM[b] * cos[k];
        RE[b] = RE[a] - tr;
        IM[b] = IM[a] - ti;
        RE[a] += tr;
        IM[a] += ti;
      }
  }
  for (let k = 0; k < FN / 2; k++) MAG[k] = Math.hypot(RE[k], IM[k]);
  return MAG;
}
function chroma(buf, sr, a4) {
  const m = fftMag(buf),
    df = sr / FN,
    k0 = Math.ceil(100 / df),
    k1 = Math.min(FN / 2 - 2, Math.floor(2000 / df));
  let mx = 0;
  for (let k = k0; k <= k1; k++) if (m[k] > mx) mx = m[k];
  const c = new Float32Array(12);
  if (mx <= 0) return c;
  for (let k = k0; k <= k1; k++) {
    const v = m[k];
    if (v < mx * 0.03 || v < m[k - 1] || v < m[k + 1]) continue;
    const a = m[k - 1],
      g = m[k + 1],
      d = a - 2 * v + g,
      p = d ? (0.5 * (a - g)) / d : 0,
      f = (k + p) * df,
      midi = 12 * Math.log2(f / a4) + 69,
      r = Math.round(midi);
    if (Math.abs(midi - r) > 0.35) continue;
    const w = f < 700 ? 1 : 700 / f;
    c[((r % 12) + 12) % 12] += Math.sqrt(v) * w;
  }
  let n = 0;
  for (const x of c) n += x * x;
  n = Math.sqrt(n) || 1;
  for (let i = 0; i < 12; i++) c[i] /= n;
  return c;
}
const PCN = ["C", "C#", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B"];
const QUAL = [
  ["", [0, 4, 7]],
  ["m", [0, 3, 7]],
  ["7", [0, 4, 7, 10]],
];
const CHORDS = [];
for (let r = 0; r < 12; r++)
  for (const [q, iv] of QUAL) {
    const t = new Float32Array(12);
    iv.forEach((x, j) => (t[(r + x) % 12] = j === 0 ? 1.2 : j === 3 ? 0.85 : 1));
    let n = 0;
    for (const v of t) n += v * v;
    n = Math.sqrt(n);
    CHORDS.push({ name: PCN[r] + q, t: t.map(v => v / n) });
  }
const CIDX = Object.fromEntries(CHORDS.map((c, i) => [c.name, i]));
function scoreAll(c) {
  const out = new Float32Array(CHORDS.length);
  CHORDS.forEach((ch, j) => {
    let s = 0;
    for (let i = 0; i < 12; i++) s += ch.t[i] * c[i];
    out[j] = s;
  });
  return out;
}
function bestOf(sc) {
  let bi = 0;
  for (let i = 1; i < sc.length; i++) if (sc[i] > sc[bi]) bi = i;
  return { name: CHORDS[bi].name, s: sc[bi] };
}
function accepts(sc, name) {
  const st = sc[CIDX[name]];
  let b = 0;
  for (const s of sc) if (s > b) b = s;
  return st >= 0.7 && st >= b - 0.02;
}
function lowRms(buf, sr) {
  const n = buf.length,
    a = 1 - Math.exp((-2 * Math.PI * 600) / sr);
  let y1 = 0,
    y2 = 0,
    s = 0;
  for (let i = n - 1536; i < n; i++) {
    y1 += a * (buf[i] - y1);
    y2 += a * (y1 - y2);
    if (i >= n - 1024) s += y2 * y2;
  }
  return Math.sqrt(s / 1024);
}
