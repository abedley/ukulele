// Songs tab: parsing, chord diagrams, the song sheet and the "now playing" card.
// The practice run itself (listening and scoring) lives in coach.js.

function parseSong(sg) {
  const segs = [],
    lines = [];
  let beat = 0;
  sg.lines.forEach((ln, li) => {
    const re = /\[([^\]\/]+)\/(\d+)\]([^\[]*)/g;
    let m;
    const L = [];
    while ((m = re.exec(ln))) {
      const g = { i: segs.length, c: m[1], b: +m[2], w: m[3].trim(), start: beat, line: li };
      beat += g.b;
      segs.push(g);
      L.push(g);
    }
    lines.push(L);
  });
  return { segs, lines, total: beat };
}
function dia(name) {
  const f = SHAPES[name];
  if (!f) return "";
  const x = i => 18 + i * 20,
    y = j => 22 + j * 22;
  let s = `<svg viewBox="0 0 96 130" role="img" aria-label="${name} chord: frets ${f.join(" ")} on strings G C E A"><rect x="16" y="19" width="64" height="4" rx="1" fill="currentColor"/>`;
  for (let j = 1; j <= 4; j++)
    s += `<line x1="18" x2="78" y1="${y(j)}" y2="${y(j)}" stroke="currentColor" stroke-opacity=".35" stroke-width="1.5"/>`;
  for (let i = 0; i < 4; i++)
    s += `<line x1="${x(i)}" x2="${x(i)}" y1="22" y2="${y(4)}" stroke="currentColor" stroke-width="1.6"/>`;
  f.forEach((v, i) => {
    s +=
      v === 0
        ? `<circle cx="${x(i)}" cy="10" r="4.5" fill="none" stroke="currentColor" stroke-width="1.6"/>`
        : `<circle cx="${x(i)}" cy="${y(v) - 11}" r="7.5" fill="#e4334e"/>`;
  });
  "GCEA"
    .split("")
    .forEach(
      (l, i) =>
        (s += `<text x="${x(i)}" y="126" text-anchor="middle" font-size="11" font-family="Outfit,sans-serif" fill="currentColor" opacity=".6">${l}</text>`),
    );
  return s + "</svg>";
}
function strum(name) {
  const f = SHAPES[name];
  if (!f) return;
  try {
    getCtx();
  } catch (e) {
    return;
  }
  f.forEach((v, i) => setTimeout(() => pluck(freqOf(SOPEN[i] + v)), i * 30));
}

let song = SONGS[0],
  P = parseSong(song);
const RUN = {
  on: false,
  mode: "wait",
  idx: 0,
  raf: 0,
  hasMic: false,
  res: [],
  frames: [],
  onsets: [],
  gains: [],
};
$("song").innerHTML = SONGS.map(
  (x, i) => `<option value="${i}">${esc(x.title)} · ${esc(x.level)}</option>`,
).join("");

function fb(cls, t) {
  const e = $("fb");
  if (e.textContent !== t) e.textContent = t;
  const c = "status " + cls;
  if (e.className !== c) e.className = c;
}
function smsg(t) {
  const m = $("smsg");
  m.textContent = t;
  m.classList.toggle("show", !!t);
}
function mark(i, r) {
  const el = $("sg" + i);
  if (!el) return;
  el.className = "sg" + (el.classList.contains("cur") ? " cur" : "") + (r ? " r-" + r : "");
}
let beatKey = "";
function renderBeats(n, k) {
  const key = n + ":" + k;
  if (key === beatKey) return;
  beatKey = key;
  $("beats").innerHTML =
    RUN.mode === "tempo"
      ? Array.from(
          { length: Math.min(n, 16) },
          (_, j) => `<i class="${j === k ? "on" : j < k ? "past" : ""}"></i>`,
        ).join("")
      : "";
}
function showSeg(i) {
  const g = P.segs[i],
    n = P.segs[i + 1];
  $("cname").textContent = g ? g.c : "–";
  $("cdia").innerHTML = g ? dia(g.c) : "";
  $("nname").textContent = n ? n.c : "End";
  $("ndia").innerHTML = n ? dia(n.c) : "";
  document.querySelectorAll("#sheet .cur").forEach(e => e.classList.remove("cur"));
  const el = $("sg" + i);
  if (el) {
    el.classList.add("cur");
    const sh = $("sheet");
    sh.scrollTo({
      top: Math.max(0, el.offsetTop - sh.clientHeight / 2 + el.offsetHeight / 2),
      behavior: reduceMotion ? "auto" : "smooth",
    });
  }
}
function setModeUI() {
  RUN.mode = document.querySelector("input[name=mode]:checked").value;
  $("tempoRow").hidden = RUN.mode !== "tempo";
  $("mnote").textContent =
    RUN.mode === "wait"
      ? "The app shows each chord and waits until it hears you play it, then moves on. Take your time."
      : "After a one-bar count-in, play each chord on its beat. Every change is scored for the right chord and for timing. Headphones keep the click out of the mic.";
  beatKey = "";
  renderBeats(0, -1);
}
function loadSong(i) {
  stopRun();
  song = SONGS[i] || SONGS[0];
  P = parseSong(song);
  store.set("uk_song", String(i));
  const def = Math.max(40, Math.round((song.bpm * 0.75) / 5) * 5);
  $("bpm").value = def;
  $("bpmv").textContent = def;
  $("stitle").textContent = song.title;
  $("sheet").innerHTML = P.lines
    .map(
      L =>
        `<div class="line">${L.map(g => `<span class="sg" id="sg${g.i}"><b>${esc(g.c)}</b><span>${esc(g.w) || "&nbsp;"}</span></span>`).join("")}</div>`,
    )
    .join("");
  $("strip").innerHTML = [...new Set(P.segs.map(g => g.c))]
    .map(
      c =>
        `<button class="sc" data-c="${esc(c)}" aria-label="Hear ${esc(c)} chord"><span>${esc(c)}</span>${dia(c)}</button>`,
    )
    .join("");
  $("results").hidden = true;
  smsg("");
  showSeg(0);
  fb("", "Press Start, then play the first chord");
}
