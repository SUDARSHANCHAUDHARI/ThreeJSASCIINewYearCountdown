# ThreeJSASCIINewYearCountdown Repository Instructions

## Scope

ThreeJSASCIINewYearCountdown is a single static page, `index.html`, with no build step; the page loads no local asset files. Node checks live in `checks/`, and the shared `threejs-sites` Worker answers `/api/visits` and holds the `DB` binding; `functions/api/visits.js` is the older Cloudflare Pages version of the visit counter, kept but not deployed. Its runtime is three.js r170 (ES modules from jsDelivr through an import map, pinned to an exact version) and Google Fonts. Do not add a framework, bundler, backend or analytics unless the project owner explicitly asks.

## Behavior contracts

- The timing, city, confetti and drawing live between `// SIM-START` and `// SIM-END`: plain JavaScript with no THREE or DOM use, so `checks/sim-check.mjs` can cut it out and run it. The comment there says it is shared with `PythonASCIINewYearCountdownTerminal` (same seed, layout and timing); keep the two in step.
- The count runs to the next 1 January in local time. `phase` gives `count`, `final` (the last 10 s, one big number) or `party` (the first `CELEBRATE_MS` = 60 s of the year: "HAPPY NEW YEAR", the year and 240 confetti pieces).
- On a portrait screen with days showing, the count is drawn on two rows (days:hours over minutes:seconds).
- Text uses the 5 x 7 `FONT`; a character missing from it draws as a space, so add glyphs when adding words.
- The clock block (`// ---------- clock:` to `// ---------- renderer`) is real time plus `offset`. `t=N` in the URL and the `T` key (15 s) jump to N seconds before midnight. `sim-check` runs this block too, so keep both comment markers.
- The ASCII pass draws 2 scene pixels per cell across and 3.5 down, with the glyph ramp ` .,:-~=+*vxo%#&W@`.
- Keys: `T` jump to 15 s before midnight, `Space` pause, `S` screenshot. Keys pressed with Cmd, Ctrl or Alt, and key repeats, are ignored.
- When WebGL 2 is unavailable or three.js cannot be loaded, the page shows the `#nogl` message.
- The visit counter (site name `newyearcountdown`) POSTs to `/api/visits` until a count comes back, then only GETs for the rest of that UTC day (localStorage key `newyearcountdown-visit-day`; with storage blocked it POSTs on every load). It stays hidden when it cannot be reached.
- Change the look only when the project owner asks, one part at a time.

## Verification

Syntax-check the module script before committing:

```sh
awk '/<script type="module"/{f=1;next}/<\/script>/{f=0}f' index.html > /tmp/asciinewyearcountdown-check.mjs && node --check /tmp/asciinewyearcountdown-check.mjs
```

The Node checks live in `checks/`. Run everything below from `checks/`. First fetch the vendor file into `checks/vendor/` (ignored by Git):

```sh
curl --create-dirs -fsSLo vendor/three.module.js https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js
```

Then run each check and its control:

```sh
node sim-check.mjs      # exit 0: phases around midnight, count text, glyphs, city, confetti, drawing in both orientations, the ?t clock and a jump while paused
node control-sim.mjs    # exit 1: same check with the new year party switched off
node api-check.mjs      # exit 0: import map pins three@0.170.0, vendor is r170, every THREE.* name the page uses exists in r170
node control-api.mjs    # exit 1: same check with a removed API (THREE.sRGBEncoding) added to the page
```

A shader or WebGL error does not show up in these checks, and neither do the key handlers and the frame loop. Serve the folder (`python3 -m http.server -b 127.0.0.1`) and ask the owner to confirm the render. The bind address is not optional: without it `http.server` listens on every interface and serves the whole folder. Do not use browser automation, screenshots, recordings or traces unless the project owner explicitly authorizes that exact action in the current request.

## Repository safety

- Use `SUDARSHANCHAUDHARI <sunny.sudarshan@gmail.com>` for Git operations.
- Stage files explicitly; do not use `git add .`.
- Never commit `.env*`, credentials, private keys, host-local state, or generated caches.
- Do not add GitHub Actions workflows.
