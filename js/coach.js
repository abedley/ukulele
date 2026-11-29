// Song practice run: starts/stops the mic and metronome, listens, and scores each chord.
//   Wait for me:  waitTick / advanceWait advance when the right chord is heard.
//   Keep tempo:   tempoTick schedules beats; evalSeg scores each chord ~0.2 s after it ends,
//                 using the logged chroma frames and onsets.
// finish() builds the results card.

async function startRun() {
  if (listening) stop();
  stopRun();
  smsg("");
  $("results").hidden = true;
  try {
    getCtx();
  } catch (e) {
    return smsg("This browser can't process audio.");
  }
  setModeUI();
  const err = await micOn();
  RUN.hasMic = !err;
  if (err)
    smsg(
      err +
        (RUN.mode === "wait"
          ? " You can still step through the song: press Next chord after each one."
          : " The song still plays through with the click, but it can't score you."),
    );
  Object.assign(RUN, {
    on: true,
    idx: 0,
    res: new Array(P.segs.length).fill(null),
    frames: [],
    onsets: [],
    okT: 0,
    wrongT: 0,
    needOnset: false,
    evalNext: 0,
    lr: 0,
    lastOn: 0,
    mute: 0,
    shown: false,
    t0: performance.now(),
    segAt: performance.now(),
    lastT: ctx.currentTime,
  });
  P.segs.forEach(g => mark(g.i, ""));
  $("go").classList.add("on");
  $("gotxt").textContent = "Stop";
  $("skip").disabled = RUN.mode !== "wait";
  $("hearc").disabled = RUN.mode === "tempo";
  try {
    RUN.wake = navigator.wakeLock ? await navigator.wakeLock.request("screen") : null;
  } catch (e) {
    RUN.wake = null;
  }
  showSeg(0);
  if (RUN.mode === "tempo") {
    RUN.spb = 60 / +$("bpm").value;
    RUN.start = ctx.currentTime + 0.25 + song.bpb * RUN.spb;
    scheduleClicks();
  } else fb("", "Play " + P.segs[0].c + (RUN.hasMic ? "" : ", then press Next chord"));
  RUN.raf = requestAnimationFrame(tick);
}
function stopRun() {
  if (!RUN.on) return;
  RUN.on = false;
  cancelAnimationFrame(RUN.raf);
  RUN.gains.forEach(g => {
    try {
      g.disconnect();
    } catch (e) {}
  });
  RUN.gains = [];
  if (RUN.hasMic) {
    micOff();
    RUN.hasMic = false;
  }
  try {
    RUN.wake && RUN.wake.release();
  } catch (e) {}
  RUN.wake = null;
  $("go").classList.remove("on");
  $("gotxt").textContent = "Start";
  $("skip").disabled = true;
  $("hearc").disabled = false;
  $("hname").textContent = "–";
  $("hbar").style.width = "0";
  beatKey = "";
  renderBeats(0, -1);
}
function scheduleClicks() {
  const c = ctx,
    main = c.createGain(),
    cnt = c.createGain();
  main.gain.value = $("metro").checked ? 0.5 : 0;
  cnt.gain.value = 0.5;
  main.connect(c.destination);
  cnt.connect(c.destination);
  RUN.gains = [main, cnt];
  for (let b = 0; b < song.bpb + P.total; b++) {
    const t = RUN.start + (b - song.bpb) * RUN.spb,
      acc = b % song.bpb === 0;
    const o = c.createOscillator(),
      e = c.createGain();
    o.frequency.value = acc ? 2600 : 2000;
    e.gain.setValueAtTime(0, t);
    e.gain.linearRampToValueAtTime(acc ? 0.6 : 0.35, t + 0.002);
    e.gain.exponentialRampToValueAtTime(0.001, t + 0.04);
    o.connect(e).connect(b < song.bpb ? cnt : main);
    o.start(t);
    o.stop(t + 0.05);
  }
}

function analyse(now) {
  const b = mic.buf,
    sr = ctx.sampleRate;
  mic.an.getFloatTimeDomainData(b);
  const lr = lowRms(b, sr);
  let onset = false;
  if (now > RUN.mute && lr > 0.005 && lr > RUN.lr * 1.6 && now - RUN.lastOn > 0.15) {
    onset = true;
    RUN.lastOn = now;
    RUN.onsets.push(now - 512 / sr);
  }
  RUN.lr = RUN.lr * 0.8 + lr * 0.2;
  let e = 0;
  for (let i = b.length - 4096; i < b.length; i++) e += b[i] * b[i];
  const voiced = Math.sqrt(e / 4096) > 0.005 && now > RUN.mute;
  let sc = null,
    best = null;
  if (voiced) {
    sc = scoreAll(chroma(b, sr, a4));
    best = bestOf(sc);
  }
  if (best && best.s > 0.7) {
    $("hname").textContent = best.name;
    $("hbar").style.width = Math.round(Math.min(1, (best.s - 0.5) / 0.5) * 100) + "%";
  } else {
    $("hname").textContent = "–";
    $("hbar").style.width = "0";
  }
  return { voiced, sc, best, onset, t: now - FN / 2 / sr };
}
function tick() {
  if (!RUN.on) return;
  RUN.raf = requestAnimationFrame(tick);
  const now = ctx.currentTime,
    dt = Math.min(0.1, Math.max(0, now - RUN.lastT));
  RUN.lastT = now;
  const A = RUN.hasMic && mic.an ? analyse(now) : null;
  if (RUN.mode === "wait") waitTick(A, dt);
  else tempoTick(A, now);
}

function waitTick(A, dt) {
  const g = P.segs[RUN.idx];
  if (!g || !A) return;
  if (A.onset) {
    RUN.needOnset = false;
    RUN.struck = true;
  }
  if (!A.voiced || RUN.needOnset) {
    RUN.okT = Math.max(0, RUN.okT - dt);
    return;
  }
  if (accepts(A.sc, g.c)) {
    RUN.okT += dt;
    if (RUN.okT >= 0.22) advanceWait(RUN.wrongT > 0.6 ? "ok" : "hit");
  } else {
    RUN.okT = Math.max(0, RUN.okT - dt * 0.5);
    const prev = P.segs[RUN.idx - 1];
    if (
      A.best.s > 0.75 &&
      RUN.struck &&
      !(prev && A.best.name === prev.c) &&
      performance.now() - RUN.segAt > 300
    ) {
      RUN.wrongT += dt;
      if (RUN.wrongT > 0.6) fb("flat", `That sounds like ${A.best.name}. Aim for ${g.c}.`);
    }
  }
}
function advanceWait(r) {
  const i = RUN.idx,
    c = P.segs[i].c;
  RUN.res[i] = r;
  mark(i, r);
  fb(
    r === "hit" || r === "ok" ? "tuned" : "",
    r === "hit"
      ? `Nice, that's ${c}!`
      : r === "ok"
        ? `Got it: ${c}`
        : r === "self"
          ? ""
          : `Skipped ${c}`,
  );
  RUN.idx++;
  RUN.okT = 0;
  RUN.wrongT = 0;
  RUN.struck = false;
  RUN.segAt = performance.now();
  const n = P.segs[RUN.idx];
  if (!n) return finish();
  RUN.needOnset = n.c === c;
  showSeg(RUN.idx);
  const at = RUN.idx;
  setTimeout(
    () => {
      if (RUN.on && RUN.mode === "wait" && RUN.idx === at)
        fb("", "Play " + n.c + (RUN.hasMic ? "" : ", then press Next chord"));
    },
    r === "self" ? 0 : 650,
  );
}

function tempoTick(A, now) {
  if (A && A.voiced) RUN.frames.push({ t: A.t, sc: A.sc });
  const rel = (now - RUN.start) / RUN.spb;
  if (rel < 0) {
    const k = Math.ceil(-rel);
    fb("", "Get ready… " + k);
    renderBeats(song.bpb, song.bpb - k);
  } else if (rel < P.total) {
    let i = RUN.idx;
    while (P.segs[i + 1] && rel >= P.segs[i + 1].start) i++;
    if (i !== RUN.idx || !RUN.shown) {
      RUN.idx = i;
      RUN.shown = true;
      showSeg(i);
      if (!RUN.hasMic) fb("", "Play " + P.segs[i].c);
    }
    const g = P.segs[i];
    renderBeats(g.b, Math.floor(rel - g.start));
  }
  while (RUN.evalNext < P.segs.length) {
    const g = P.segs[RUN.evalNext];
    if (now < RUN.start + (g.start + g.b) * RUN.spb + 0.2) break;
    evalSeg(RUN.evalNext++);
  }
  if (RUN.evalNext >= P.segs.length) return finish();
  if (RUN.frames.length > 400 && RUN.frames[0].t < now - 12)
    RUN.frames = RUN.frames.filter(f => f.t >= now - 12);
}
function evalSeg(i) {
  if (!RUN.hasMic) {
    RUN.res[i] = "self";
    mark(i, "self");
    return;
  }
  const g = P.segs[i],
    S = RUN.start + g.start * RUN.spb,
    E = S + g.b * RUN.spb;
  let on = null,
    bd = 1e9;
  for (const t of RUN.onsets) {
    if (t < S - 0.25 || t > S + Math.min(0.6, (E - S) / 2)) continue;
    const d = Math.abs(t - S);
    if (d < bd) {
      bd = d;
      on = t;
    }
  }
  let v = 0,
    ok = 0;
  const heard = {};
  for (const f of RUN.frames) {
    if (f.t < S + 0.1 || f.t > E) continue;
    v++;
    if (accepts(f.sc, g.c)) ok++;
    else {
      const b = bestOf(f.sc);
      if (b.s > 0.75) heard[b.name] = (heard[b.name] || 0) + 1;
    }
  }
  const prevSame = i > 0 && P.segs[i - 1].c === g.c;
  let r, m;
  if (v < 3) {
    r = "missed";
    m = `Missed ${g.c}`;
  } else if (ok / v < 0.4) {
    r = "wrong";
    const h = Object.entries(heard).sort((a, b) => b[1] - a[1])[0];
    m = h ? `Heard ${h[0]}, not ${g.c}` : `That didn't sound like ${g.c}`;
  } else if (on !== null) {
    const d = on - S;
    r = Math.abs(d) <= 0.15 ? "hit" : d < 0 ? "early" : "late";
    m = r === "hit" ? `${g.c} on time` : `${g.c} a bit ${r} (${Math.round(Math.abs(d) * 1000)} ms)`;
  } else {
    r = prevSame ? "hit" : "late";
    m = prevSame ? `${g.c} held` : `${g.c} a bit late`;
  }
  RUN.res[i] = r;
  mark(i, r);
  fb(r === "hit" ? "tuned" : r === "early" || r === "late" ? "warn" : "flat", m);
}

const fmtT = s => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")}`;
function finish() {
  const mode = RUN.mode,
    res = RUN.res.slice(),
    dur = (performance.now() - RUN.t0) / 1000,
    bpm = +$("bpm").value;
  stopRun();
  const n = res.length,
    c = k => res.filter(r => r === k).length;
  let h,
    faster = false;
  if (c("self") === n)
    h = `<h2>Song complete</h2><p>You went through all ${n} chords. Open the page with the mic on to get feedback.</p>`;
  else if (mode === "wait") {
    const good = c("hit") + c("ok");
    h = `<h2>${c("hit") === n ? "Perfect run!" : "Song complete"}</h2><p class="big">${good} of ${n} chords</p><p>${c("hit")} first try · ${c("ok")} after a retry · ${c("skip")} skipped · ${fmtT(dur)}</p><p>${c("hit") / n >= 0.8 ? "Ready for Keep tempo mode? Start it slow." : "Practise the changes marked red or amber, then run it again."}</p>`;
  } else {
    const pct = Math.round(
      (res.reduce((s, r) => s + (r === "hit" ? 1 : r === "early" || r === "late" ? 0.6 : 0), 0) /
        n) *
        100,
    );
    faster = pct >= 85 && bpm < 160;
    h = `<h2>Score ${pct}%</h2><p>On time ${c("hit")} · Early ${c("early")} · Late ${c("late")} · Wrong ${c("wrong")} · Missed ${c("missed")}</p><p>${pct >= 85 ? "Great playing. Try it a little faster." : pct >= 60 ? "Getting there. Run it again at this tempo." : "Try a slower tempo, or learn the changes in Wait for me mode first."}</p>`;
  }
  $("results").innerHTML =
    h +
    `<div class="row"><button class="main" id="again">Play again</button>${faster ? `<button class="ghost" id="faster">Go to ${bpm + 10} BPM</button>` : ""}</div>`;
  $("results").hidden = false;
  fb("tuned", "Finished!");
  document.querySelectorAll("#sheet .cur").forEach(e => e.classList.remove("cur"));
  $("again").addEventListener("click", startRun);
  if (faster)
    $("faster").addEventListener("click", () => {
      $("bpm").value = bpm + 10;
      $("bpmv").textContent = bpm + 10;
      startRun();
    });
  $("results").scrollIntoView({ block: "nearest", behavior: reduceMotion ? "auto" : "smooth" });
}

$("go").addEventListener("click", () => (RUN.on ? stopRun() : startRun()));
$("skip").addEventListener("click", () => {
  if (RUN.on && RUN.mode === "wait") advanceWait(RUN.hasMic ? "skip" : "self");
});
$("hearc").addEventListener("click", () => {
  const g = P.segs[RUN.on ? RUN.idx : 0] || P.segs[0];
  strum(g.c);
  if (ctx) RUN.mute = ctx.currentTime + 2.4;
});
$("strip").addEventListener("click", e => {
  const b = e.target.closest(".sc");
  if (!b) return;
  strum(b.dataset.c);
  if (RUN.on && ctx) RUN.mute = ctx.currentTime + 2.4;
});
$("song").addEventListener("change", e => loadSong(+e.target.value));
document.querySelectorAll("input[name=mode]").forEach(x =>
  x.addEventListener("change", () => {
    stopRun();
    setModeUI();
    store.set("uk_mode", RUN.mode);
  }),
);
$("bpm").addEventListener("input", e => {
  $("bpmv").textContent = e.target.value;
});
$("metro").addEventListener("change", e => {
  if (RUN.on && RUN.gains[0]) RUN.gains[0].gain.value = e.target.checked ? 0.5 : 0;
});
