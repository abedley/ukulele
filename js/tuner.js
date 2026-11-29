// Tuner tab: tunings, headstock pegs, needle gauge, reference tones and pitch detection.

const TUNINGS = {
  std: { name: "Standard G C E A (high G)", notes: ["G4", "C4", "E4", "A4"] },
  low: { name: "Low G  G C E A", notes: ["G3", "C4", "E4", "A4"] },
  d: { name: "D tuning  A D F♯ B", notes: ["A4", "D4", "F#4", "B4"] },
  bari: { name: "Baritone  D G B E", notes: ["D3", "G3", "B3", "E4"] },
};
const NAMES = ["C", "C♯", "D", "D♯", "E", "F", "F♯", "G", "G♯", "A", "A♯", "B"];
// prettier-ignore
const IDX = { C: 0, "C#": 1, D: 2, "D#": 3, E: 4, F: 5, "F#": 6, G: 7, "G#": 8, A: 9, "A#": 10, B: 11 };
const midiOf = n => {
  const m = n.match(/^([A-G]#?)(\d)$/);
  return IDX[m[1]] + 12 * (+m[2] + 1);
};

let tuning = store.get("uk_tuning", "std");
if (!TUNINGS[tuning]) tuning = "std";
let a4 = +store.get("uk_a4", 440) || 440;
let sel = 0,
  done = [false, false, false, false];
const freqOf = midi => a4 * 2 ** ((midi - 69) / 12);
const strings = () =>
  TUNINGS[tuning].notes.map(n => {
    const m = midiOf(n);
    return { label: NAMES[m % 12], oct: Math.floor(m / 12) - 1, midi: m, f: freqOf(m) };
  });

// tuning select
$("tuning").innerHTML = Object.entries(TUNINGS)
  .map(([k, t]) => `<option value="${k}">${t.name}</option>`)
  .join("");
$("tuning").value = tuning;
$("a4").value = a4;

// pegs: positions match headstock drawing (string order G C E A → pegs bottom-left, top-left, top-right, bottom-right)
const POS = [
  [11, 58],
  [11, 28],
  [89, 28],
  [89, 58],
];
const head = $("head");
function renderPegs() {
  head.querySelectorAll(".peg").forEach(p => p.remove());
  strings().forEach((s, i) => {
    const b = document.createElement("button");
    b.className = "peg" + (i === sel ? " sel" : "") + (done[i] ? " done" : "");
    b.style.left = POS[i][0] + "%";
    b.style.top = POS[i][1] + "%";
    b.setAttribute("aria-label", `String ${4 - i}: ${s.label}${s.oct}, play reference tone`);
    b.innerHTML = `<span>${s.label}<small>${s.oct}</small></span>`;
    b.addEventListener("click", () => pegClick(i));
    head.appendChild(b);
  });
  document
    .querySelectorAll("#strs path")
    .forEach(p => p.setAttribute("stroke", +p.dataset.i === sel ? "#ff6b80" : "#f7f1e4"));
}
function setSel(i) {
  if (i === sel) return;
  sel = i;
  renderPegs();
  if (!listening) showTarget();
}

// needle gauge (drawn once; only the needle rotates)
{
  const g = $("g"),
    CX = 160,
    CY = 166,
    R = 138;
  const pt = (c, r) => {
    const a = ((c / 50) * 60 * Math.PI) / 180;
    return [CX + r * Math.sin(a), CY - r * Math.cos(a)];
  };
  function arc(c1, c2, r) {
    const [a, b] = pt(c1, r),
      [x, y] = pt(c2, r);
    return `M${a.toFixed(1)} ${b.toFixed(1)} A${r} ${r} 0 0 1 ${x.toFixed(1)} ${y.toFixed(1)}`;
  }
  let ticks = "";
  for (let c = -50; c <= 50; c += 5) {
    const big = c % 25 === 0,
      [a, b] = pt(c, R - 4),
      [x, y] = pt(c, R - (big ? 22 : 12));
    ticks += `<line x1="${a}" y1="${b}" x2="${x}" y2="${y}" stroke="currentColor" stroke-opacity="${big ? 0.8 : 0.35}" stroke-width="${big ? 3 : 2}" stroke-linecap="round"/>`;
  }
  const lab = (c, t) => {
    const [x, y] = pt(c, R - 40);
    return `<text x="${x}" y="${y + 5}" text-anchor="middle" font-size="14" font-weight="600" fill="currentColor" opacity=".65">${t}</text>`;
  };
  g.innerHTML = `<path d="${arc(-50, 50, R)}" stroke="currentColor" stroke-opacity=".12" stroke-width="18" fill="none"/>
  <path d="${arc(-50, -5, R)}" stroke="var(--off)" stroke-opacity=".35" stroke-width="18" fill="none"/>
  <path d="${arc(5, 50, R)}" stroke="var(--off)" stroke-opacity=".35" stroke-width="18" fill="none"/>
  <path d="${arc(-5, 5, R)}" stroke="var(--ok)" stroke-width="18" fill="none"/>
  ${ticks}${lab(-50, "−50")}${lab(-25, "−25")}${lab(25, "+25")}${lab(50, "+50")}
  <text x="18" y="176" font-size="13" font-weight="600" fill="currentColor" opacity=".7">flat</text>
  <text x="302" y="176" font-size="13" font-weight="600" fill="currentColor" opacity=".7" text-anchor="end">sharp</text>
  <g id="needle" style="transition:transform .12s linear;transform-origin:${CX}px ${CY}px"><line x1="${CX}" y1="${CY}" x2="${CX}" y2="${CY - R + 6}" stroke="currentColor" stroke-width="4" stroke-linecap="round"/></g>
  <circle cx="${CX}" cy="${CY}" r="10" fill="currentColor"/><circle cx="${CX}" cy="${CY}" r="4" fill="var(--panel)"/>`;
  g.style.color = "var(--ink)";
}
const needle = $("needle");
const setNeedle = c => {
  c = Math.max(-50, Math.min(50, c));
  needle.style.transform = `rotate(${(c / 50) * 60}deg)`;
};
setNeedle(0);

function showTarget() {
  const s = strings()[sel];
  $("note").innerHTML = `${s.label}<sub>${s.oct}</sub>`;
  $("hz").textContent = "— Hz";
  $("cents").textContent = `target ${s.f.toFixed(2)} Hz`;
}

let ringTimer = null,
  ringIdx = -1;
function stopRing() {
  clearInterval(ringTimer);
  ringTimer = null;
  ringIdx = -1;
  head.querySelectorAll(".peg").forEach(p => p.classList.remove("ring"));
}
function pegClick(i) {
  try {
    getCtx();
  } catch (e) {
    return msg("This browser can't play audio.");
  }
  setSel(i);
  if ($("auto").checked && listening) {
    $("auto").checked = false;
  }
  if ($("ring").checked) {
    if (ringIdx === i) {
      stopRing();
      return;
    }
    stopRing();
    ringIdx = i;
    const f = strings()[i].f;
    pluck(f);
    ringTimer = setInterval(() => pluck(strings()[ringIdx].f), 2200);
    head.querySelectorAll(".peg")[i].classList.add("ring");
  } else {
    stopRing();
    pluck(strings()[i].f);
  }
}

// ---- tuner pitch detection
let listening = false,
  raf = 0,
  hist = [],
  lastHeard = 0,
  okSince = 0;
function msg(t) {
  const m = $("msg");
  m.textContent = t;
  m.classList.toggle("show", !!t);
}
async function start() {
  msg("");
  const err = await micOn();
  if (err) return msg(err + " Meanwhile, tap the pegs to tune by ear.");
  listening = true;
  $("listen").classList.add("on");
  $("ltxt").textContent = "Stop listening";
  setStatus("", "Pluck a string…");
  loop();
}
function stop() {
  if (!listening) return;
  listening = false;
  cancelAnimationFrame(raf);
  micOff();
  $("listen").classList.remove("on");
  $("ltxt").textContent = "Start listening";
  setStatus("", "Not listening");
  setNeedle(0);
  showTarget();
}
$("listen").addEventListener("click", () => (listening ? stop() : start()));

function detect(b, sr) {
  let n = b.length,
    rms = 0;
  for (let i = 0; i < n; i++) rms += b[i] * b[i];
  rms = Math.sqrt(rms / n);
  if (rms < 0.008) return -1;
  const minLag = Math.floor(sr / 1100),
    maxLag = Math.min(Math.floor(sr / 70), n >> 1);
  const c = new Float32Array(maxLag + 2);
  for (let l = minLag - 1; l <= maxLag + 1; l++) {
    let s = 0;
    for (let i = 0; i < n - l; i++) s += b[i] * b[i + l];
    c[l] = (s * n) / (n - l);
  }
  let e0 = 0;
  for (let i = 0; i < n; i++) e0 += b[i] * b[i];
  let best = -1,
    bv = 0;
  for (let l = minLag; l <= maxLag; l++) {
    if (c[l] > c[l - 1] && c[l] >= c[l + 1] && c[l] > bv) {
      bv = c[l];
      best = l;
    }
  }
  if (best < 0 || bv / e0 < 0.5) return -1;
  // prefer the shortest lag whose peak is close to the best (avoids octave-low errors)
  for (let l = minLag; l < best; l++) {
    if (c[l] > c[l - 1] && c[l] >= c[l + 1] && c[l] > 0.9 * bv) {
      best = l;
      break;
    }
  }
  const a = c[best - 1],
    m = c[best],
    z = c[best + 1],
    d = a - 2 * m + z,
    sh = d ? (a - z) / (2 * d) : 0;
  return sr / (best + sh);
}
function setStatus(cls, t) {
  const s = $("status");
  s.className = "status " + cls;
  s.textContent = t;
}
function loop() {
  raf = requestAnimationFrame(loop);
  if (!mic.an) return;
  mic.an.getFloatTimeDomainData(mic.buf);
  const f = detect(mic.buf.subarray(FN - 4096), ctx.sampleRate),
    now = performance.now();
  if (f > 0) {
    hist.push(f);
    if (hist.length > 5) hist.shift();
    lastHeard = now;
  } else if (now - lastHeard > 900) {
    hist = [];
    okSince = 0;
    setStatus("", "Pluck a string…");
    setNeedle(0);
    return;
  }
  if (!hist.length || f <= 0) return;
  const fm = [...hist].sort((x, y) => x - y)[hist.length >> 1];
  const ss = strings();
  if ($("auto").checked) {
    let bi = 0,
      bd = 1e9;
    ss.forEach((s, i) => {
      const d = Math.abs(1200 * Math.log2(fm / s.f));
      if (d < bd) {
        bd = d;
        bi = i;
      }
    });
    setSel(bi);
  }
  const s = ss[sel],
    cents = 1200 * Math.log2(fm / s.f);
  const mid = Math.round(12 * Math.log2(fm / a4) + 69);
  $("note").innerHTML = `${NAMES[((mid % 12) + 12) % 12]}<sub>${Math.floor(mid / 12) - 1}</sub>`;
  $("hz").textContent = fm.toFixed(1) + " Hz";
  const cr = Math.round(cents);
  $("cents").textContent =
    `${cr > 0 ? "+" : cr < 0 ? "−" : "±"}${Math.abs(cr)} cents · target ${s.label}${s.oct} ${s.f.toFixed(1)}`;
  setNeedle(cents);
  if (Math.abs(cents) > 300) {
    okSince = 0;
    setStatus(
      cents < 0 ? "flat" : "sharp",
      `Way ${cents < 0 ? "below" : "above"} ${s.label}${s.oct}. Is this the right string?`,
    );
    return;
  }
  if (Math.abs(cents) <= 5) {
    if (!okSince) okSince = now;
    setStatus("tuned", `${s.label}${s.oct} is in tune`);
    if (now - okSince > 400 && !done[sel]) {
      done[sel] = true;
      renderPegs();
    }
  } else {
    okSince = 0;
    setStatus(
      cents < 0 ? "flat" : "sharp",
      cents < 0
        ? `Flat by ${Math.abs(cr)} cents: tighten the peg`
        : `Sharp by ${cr} cents: loosen the peg`,
    );
  }
}

$("tuning").addEventListener("change", e => {
  tuning = e.target.value;
  store.set("uk_tuning", tuning);
  done = [false, false, false, false];
  stopRing();
  renderPegs();
  if (!listening) showTarget();
});
$("a4").addEventListener("change", e => {
  let v = Math.round(+e.target.value);
  if (!(v >= 415 && v <= 466)) v = 440;
  e.target.value = v;
  a4 = v;
  store.set("uk_a4", v);
  done = [false, false, false, false];
  renderPegs();
  if (!listening) showTarget();
});
$("ring").addEventListener("change", e => {
  if (!e.target.checked) stopRing();
});
