// Run the countdown that ../index.html runs: the block between // SIM-START and // SIM-END and the clock block are cut
// out of the page and evaluated here, so these checks exercise the page's own code.
// Usage: node sim-check.mjs
//        control: node control-sim.mjs (same check with the new year party switched off; must fail)
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const page = () => readFileSync(fileURLToPath(new URL('../index.html', import.meta.url)), 'utf8');
const cut = (re, what) => { const m = page().match(re); assert.ok(m, `${what} not found in index.html`); return m[0]; };
export const pageSim = () => cut(/\/\/ SIM-START[\s\S]*?\/\/ SIM-END/, 'SIM-START ... SIM-END block');
export const pageClock = () => cut(/\/\/ ---------- clock:[\s\S]*?(?=\/\/ ---------- renderer)/, 'clock block');

export function check(code) {
  const S = new Function(`${code}
    return { phase, countText, makeCity, spawnConfetti, stepConfetti, drawScene, drawText, FONT, CELEBRATE_MS };`)();
  const newYear = new Date(2027, 0, 1).getTime();

  const mid = S.phase(new Date(2026, 5, 15, 12).getTime());
  assert.equal(mid.mode, 'count');
  assert.equal(mid.year, 2027);
  assert.equal(mid.left, (newYear - new Date(2026, 5, 15, 12).getTime()) / 1000);
  assert.equal(S.phase(newYear - 11000).mode, 'count');
  assert.equal(S.phase(newYear - 10000).mode, 'final');
  assert.equal(S.phase(newYear - 10000).left, 10);
  assert.equal(S.phase(newYear - 1).left, 1);
  assert.equal(S.phase(newYear).mode, 'party', 'midnight did not start the party');
  assert.equal(S.phase(newYear).year, 2027);
  assert.equal(S.phase(newYear + S.CELEBRATE_MS - 1).mode, 'party');
  assert.equal(S.phase(newYear + S.CELEBRATE_MS).mode, 'count');
  assert.equal(S.phase(newYear + S.CELEBRATE_MS).year, 2028);
  assert.equal(S.countText(5), '00:00:05');
  assert.equal(S.countText(3661), '01:01:01');
  assert.equal(S.countText(90061), '1:01:01:01');
  for (const ch of '0123456789:HAPPY NEW YEAR') assert.ok(S.FONT[ch], `no glyph for "${ch}"`);

  assert.deepEqual(S.makeCity(), S.makeCity(), 'same seed gave different cities');
  const one = [], again = [], other = [];
  S.spawnConfetti(one, 1); S.spawnConfetti(again, 1); S.spawnConfetti(other, 2);
  assert.equal(one.length, 240);
  assert.deepEqual(one, again);
  assert.notDeepEqual(one, other, 'two bursts were identical');
  for (let i = 0; i < 9 * 30; i++) S.stepConfetti(one, 1 / 30);
  assert.equal(one.length, 0, `${one.length} pieces of confetti never left`);

  const city = S.makeCity();
  const draw = (ph, W, H, confetti = []) => {
    const rects = [];
    S.drawScene({ rect: (x, y, w, h, c) => {
      assert.ok(Number.isFinite(x + y + w + h + c[0] + c[1] + c[2]) && w >= 0 && h >= 0, `bad rect ${[x, y, w, h, c]}`);
      rects.push({ x, y, w, h, c });
    } }, W, H, city, ph, 1, confetti);
    return rects;
  };
  const gold = (rects) => rects.filter((r) => String(r.c) === '255,195,55');
  const count = S.phase(new Date(2026, 5, 15, 12).getTime());
  for (const [W, H] of [[320, 180], [90, 334]]) {
    const g = gold(draw(count, W, H));
    assert.ok(g.length > 30, `no countdown digits at ${W}x${H}`);
    for (const r of g) assert.ok(r.x >= 0 && r.x + r.w <= W, `a digit runs off a ${W}x${H} screen`);
    const rows = new Set(g.map((r) => (r.y + r.h / 2 < H * 0.36 ? 'top' : 'bottom')));
    assert.equal(rows.size, 2);
    const middle = g.filter((r) => Math.abs(r.y + r.h / 2 - H * 0.36) < H * 0.005);
    if (W < H) assert.equal(middle.length, 0, 'portrait did not split the count into two rows');
    else assert.ok(middle.length > 0, 'landscape did not draw one row');
    const bits = [];
    S.spawnConfetti(bits, 1);
    assert.ok(draw(S.phase(newYear - 3000), W, H).length > 100);
    assert.equal(draw(S.phase(newYear + 1000), W, H, bits).length - draw(S.phase(newYear + 1000), W, H).length, 240);
  }

  const clock = (search, now) => new Function('location', 'Date', `${pageClock()}
    return { offset: () => offset, jumpBeforeMidnight, pause: () => { paused = true; pausedAt = Date.now(); } };`)(
    { search }, class extends Date { static now() { return now; } });
  const now = new Date(2026, 11, 23, 9).getTime();
  assert.equal(clock('', now).offset(), 0);
  assert.equal(clock('?t=abc', now).offset(), 0);
  assert.equal(clock('?t=-5', now).offset(), 0);
  assert.equal(now + clock('?t=15', now).offset(), newYear - 15000, '?t=15 did not jump to 15 s before midnight');
  const paused = clock('', now);
  paused.pause();
  paused.jumpBeforeMidnight(15);
  assert.equal(now + paused.offset(), newYear - 15000, 'the jump while paused missed');
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  check(pageSim());
  console.log('ok: phases, count text, city, confetti, drawing in both orientations and the ?t clock');
}
