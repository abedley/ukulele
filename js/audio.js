// Audio output and the shared microphone.
// The AudioContext is created or resumed only from click handlers (iOS requirement).
// navigator.audioSession is "playback" normally (so the silent switch doesn't mute tones)
// and "play-and-record" while the mic is open.

const iOS =
  /iP(hone|ad|od)/.test(navigator.userAgent) ||
  (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const session = t => {
  try {
    if (navigator.audioSession) navigator.audioSession.type = t;
  } catch (e) {}
};
let ctx = null;
const getCtx = () => {
  if (!mic.an) session("playback");
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
};

function pluck(f) {
  const c = getCtx(),
    t = c.currentTime,
    out = c.createGain();
  out.gain.setValueAtTime(0, t);
  out.gain.linearRampToValueAtTime(0.35, t + 0.008);
  out.gain.exponentialRampToValueAtTime(0.001, t + 2.4);
  const lp = c.createBiquadFilter();
  lp.type = "lowpass";
  lp.frequency.setValueAtTime(f * 9, t);
  lp.frequency.exponentialRampToValueAtTime(f * 2.5, t + 1.2);
  out.connect(lp).connect(c.destination);
  const re = new Float32Array(9),
    im = new Float32Array(9);
  for (let k = 1; k < 9; k++) im[k] = (1 / k ** 1.4) * (k % 2 ? 1 : 0.8);
  const o = c.createOscillator();
  o.setPeriodicWave(c.createPeriodicWave(re, im));
  o.frequency.value = f;
  o.connect(out);
  o.start(t);
  o.stop(t + 2.5);
}

// ---- shared microphone
const mic = { stream: null, an: null, buf: null, users: 0 };
async function micOn() {
  if (mic.an) {
    mic.users++;
    return "";
  }
  try {
    getCtx();
  } catch (e) {
    return "This browser can't process audio.";
  }
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia)
    return iOS
      ? "On iPhone the microphone only works when this page is opened from a website (https) in Safari."
      : "The microphone isn't available on this page. Open the downloaded file in Chrome, Edge, Firefox or Safari.";
  session("play-and-record");
  try {
    mic.stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
    });
  } catch (e) {
    session("playback");
    return e && e.name === "NotAllowedError"
      ? iOS
        ? "The microphone isn't allowed here. On iPhone, open the page from a website in Safari and tap Allow."
        : "Microphone access was blocked. Allow the mic for this page in your browser settings, or use the downloaded file."
      : "Couldn't open the microphone (" + ((e && e.name) || "error") + ").";
  }
  const src = ctx.createMediaStreamSource(mic.stream);
  mic.an = ctx.createAnalyser();
  mic.an.fftSize = FN;
  src.connect(mic.an);
  mic.buf = new Float32Array(FN);
  mic.users = 1;
  return "";
}
function micOff() {
  if (--mic.users > 0) return;
  mic.users = 0;
  if (mic.stream) mic.stream.getTracks().forEach(t => t.stop());
  mic.stream = null;
  mic.an = null;
  session("playback");
}
