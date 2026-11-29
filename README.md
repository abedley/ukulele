# Ukulele tuner + song coach

A small static web app (no build step): a microphone tuner with reference tones, and a song coach that listens for your chords in two modes, "wait for me" and "keep tempo".

**Use it:** go to https://abedley.github.io/ukulele/ (in Safari on iPhone for the mic), or open `index.html` in a desktop browser, or host the whole folder (`index.html`, `css/`, `js/`) on any https static host (GitHub Pages, Netlify, Cloudflare Pages) and open that link in Safari on iPhone. The mic only works over https or from a local file on desktop.

**Tests:**

```bash
node tests/chord-detector.test.js
python tests/e2e_songs.py wait     # needs: pip install playwright && playwright install chromium
python tests/e2e_songs.py tempo
```

See `CLAUDE.md` for how the code is organized, the platform constraints, and next steps.
