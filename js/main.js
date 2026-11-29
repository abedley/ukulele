// Tab routing (#tuner / #songs) and start-up. Loaded last.

function showView(v) {
  const songs = v === "songs";
  $("v-tuner").hidden = songs;
  $("v-songs").hidden = !songs;
  $("tab-t").setAttribute("aria-selected", String(!songs));
  $("tab-s").setAttribute("aria-selected", String(songs));
  if (songs) stop();
  else stopRun();
}
$("tab-t").addEventListener("click", () => {
  location.hash = "tuner";
  showView("tuner");
});
$("tab-s").addEventListener("click", () => {
  location.hash = "songs";
  showView("songs");
});
addEventListener("hashchange", () => showView(location.hash === "#songs" ? "songs" : "tuner"));

{
  const m = store.get("uk_mode", "wait");
  const r0 = document.querySelector(
    `input[name=mode][value="${m === "tempo" ? "tempo" : "wait"}"]`,
  );
  r0.checked = true;
}
setModeUI();
const si = +store.get("uk_song", "0");
$("song").value = String(SONGS[si] ? si : 0);
loadSong(SONGS[si] ? si : 0);
showView(location.hash === "#songs" ? "songs" : "tuner");

renderPegs();
showTarget();
