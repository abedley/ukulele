// Small helpers shared by every other script.
// All scripts are classic <script> tags (not ES modules) so the app still works when opened
// straight from disk (file://). They share one global scope and must load in the order
// listed in index.html.
const $ = id => document.getElementById(id);
const store = {
  get(k, d) {
    try {
      return localStorage.getItem(k) ?? d;
    } catch (e) {
      return d;
    }
  },
  set(k, v) {
    try {
      localStorage.setItem(k, v);
    } catch (e) {}
  },
};
const esc = t =>
  String(t).replace(
    /[&<>"']/g,
    c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
  );
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
