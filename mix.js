// Makes the whole one-minute soundtrack as plain numbers: booms, crackles, the
// dragon's roar and the music. Runs in a background worker, so the page stays smooth.
function renderMix({ shells, fires, len, rate }) {
  const n = Math.ceil(len * rate), L = new Float32Array(n), R = new Float32Array(n), send = new Float32Array(n), TAU = Math.PI * 2;
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, white = () => rnd() * 2 - 1;
  const make = (sec, f) => { const b = new Float32Array(sec * rate | 0); for (let i = 0; i < b.length; i++) b[i] = f(i / rate, i); return b; };
  function add(b, t, gain, pan = 0, wet = .3) {
    const a = (Math.max(-.8, Math.min(.8, pan)) + 1) * Math.PI / 4, gl = Math.cos(a) * gain, gr = Math.sin(a) * gain, o = Math.max(0, t * rate | 0), m = Math.min(b.length, n - o);
    for (let i = 0; i < m; i++) { const v = b[i]; L[o + i] += v * gl; R[o + i] += v * gr; send[o + i] += v * gain * wet; }
  }
  // ── sounds ──
  const boom = big => { let a = 0, b = 0, ph = 0; return make(big ? 2.4 : 1.1, t => { const cut = (big ? 1700 : 2800) * Math.exp(-t * 4.5) + 70, k = 1 - Math.exp(-TAU * cut / rate); a += k * (white() - a); b += k * (a - b); ph += TAU * ((big ? 62 : 90) * Math.exp(-t * 7) + (big ? 31 : 46)) / rate; const e = Math.min(1, t * 400); return e * (b * 2.6 * Math.exp(-t * (big ? 2.6 : 5)) + Math.sin(ph) * .85 * Math.exp(-t * (big ? 5 : 9)) + white() * .35 * Math.exp(-t * 90)); }); };
  const bigs = [boom(1), boom(1), boom(1)], smalls = [boom(0), boom(0), boom(0)];
  const crackle = (() => { const b = new Float32Array(1.7 * rate | 0); let prev = 0; for (let k = 0; k < 190; k++) { const at = (.03 + rnd() * 1.5) * rate | 0, amp = .25 + rnd() * .75; for (let i = 0; i < 300 && at + i < b.length; i++) b[at + i] += white() * amp * Math.exp(-i / 40); } for (let i = 0; i < b.length; i++) { const x = b[i]; b[i] = x - prev; prev = x; } return b; })();
  const lift = (() => { let a = 0, b = 0; return make(1.2, t => { const k = 2 * Math.sin(Math.PI * (500 + 1300 * t) / rate); a += k * b; const h = white() * .5 - a - .18 * b; b += k * h; return b * Math.sin(Math.min(1, t / 1.15) * Math.PI) * .5; }); })();
  const drum = (() => { let ph = 0; return make(.5, t => { ph += TAU * (48 + 85 * Math.exp(-t * 26)) / rate; return Math.sin(ph) * Math.exp(-t * 11) * Math.min(1, t * 500); }); })();
  // ── notes ──
  const SIZE = 4096, table = h => { const w = new Float32Array(SIZE); h.forEach((v, k) => { for (let i = 0; i < SIZE; i++) w[i] += v * Math.sin(TAU * i * (k + 1) / SIZE); }); return w; };
  const bell = table([1, .18, .12, .03, .03]), sine = table([1]), warm = table([1, .5, .33, .22, .14, .08]), hz = m => 440 * 2 ** ((m - 69) / 12);
  function note(t, midi, l, vol, w = bell, pan = 0) {
    const o = t * rate | 0, m = Math.min(l * rate | 0, n - o), step = hz(midi) / rate * SIZE, dec = Math.exp(-5.5 / (l * rate)), gl = .7 * (1 - pan * .5), gr = .7 * (1 + pan * .5); let p = 0, e = vol;
    for (let i = 0; i < m; i++) { const v = w[p | 0] * e * (i < 300 ? i / 300 : 1) * (m - i < 400 ? (m - i) / 400 : 1); p += step; if (p >= SIZE) p -= SIZE; e *= dec; L[o + i] += v * gl; R[o + i] += v * gr; send[o + i] += v * .4; }
  }
  function pad(t, notes, l, vol) {
    const o = t * rate | 0, m = Math.min((l + .7) * rate | 0, n - o), up = l * .3 * rate, down = l * .8 * rate;
    for (const q of notes) for (const d of [-1, 1]) { const step = hz(q + d * .06) / rate * SIZE; let p = rnd() * SIZE; for (let i = 0; i < m; i++) { const v = warm[p | 0] * vol * (i < up ? i / up : i > down ? Math.max(0, (m - i) / (m - down)) : 1); p += step; if (p >= SIZE) p -= SIZE; if (d < 0) { L[o + i] += v; R[o + i] += v * .35; } else { R[o + i] += v; L[o + i] += v * .35; } send[o + i] += v * .5; } }
  }
  // ── the music, in D major ──
  for (let i = 0; i < 5; i++) { add(drum, 1 + i, .5 + i * .08); note(1 + i, 74, .8, .16); note(1 + i, 86, .6, .06); }
  const D = [50, 57, 62, 66], Bm = [47, 54, 62, 66], Gm = [43, 55, 59, 62], A = [45, 57, 61, 64], prog = [D, A, Bm, Gm, D, A, Bm, Gm, Gm, A, D, A];
  pad(.2, [38, 50, 57], 5.4, .035);
  prog.forEach((ch, i) => { const t = 6 + i * 4; pad(t, ch, i === 11 ? 1.2 : 3.9, i === 7 ? .022 : .03);
    for (let b = 0; b < 8; b++) { const at = t + b * .5; if (at >= 50.9) break; const up = ch.concat(ch.map(v => v + 12)), q = up[[4, 5, 6, 7, 6, 5, 7, 6][b]] + 12;
      note(at, q, .9, .09, bell, b % 2 ? .6 : -.6); if (i > 1) note(at + .25, q + (b % 2 ? 0 : 12), .5, .045, bell, b % 2 ? -.6 : .6);
      if (b % 2 === 0) note(at, ch[0], .95, .2, sine); if (i > 1 && i !== 7) add(drum, at, b % 2 ? .2 : .45); if (i > 8) add(drum, at + .25, .2); } });
  [[14, 81, 1], [15, 78, .5], [15.5, 76, .5], [16, 74, 1.5], [18, 76, 1], [19, 78, .5], [19.5, 81, .5], [20, 83, 1.5], [22, 86, 1], [23, 83, .5], [23.5, 81, .5], [24, 78, 1.5], [26, 81, 1], [27, 78, .5], [27.5, 76, .5], [28, 76, 1.7],
    [34, 78, 1.8], [36, 81, 1.8], [38, 83, 1], [39, 81, 1], [40, 78, 1.8], [42, 81, .5], [42.5, 83, .5], [43, 86, 1], [44, 83, .5], [44.5, 86, .5], [45, 88, 1], [46, 90, 1], [47, 88, .5], [47.5, 86, .5], [48, 88, 1], [49, 90, 1], [50, 93, 1]].forEach(([t, q, l]) => { note(t, q, l + .8, .17); note(t, q - 12, l + .6, .06, warm); });
  pad(51.2, [38, 50, 57, 62, 66], 4.2, .032); pad(55.4, [43, 50, 59, 62, 66], 2.2, .03); pad(57.6, [38, 50, 57, 62, 66, 74], 4, .032);
  [[51.3, 74], [51.8, 78], [52.3, 81], [52.8, 86], [53.8, 85], [54.3, 81], [55.4, 83], [55.9, 81], [56.4, 78], [57.6, 81], [58.1, 86], [58.6, 90], [59.4, 93]].forEach(([t, q]) => { note(t, q, 2.4, .2); note(t + .01, q + 12, 1.4, .045); });
  // ── the fireworks ──
  shells.forEach((s, i) => { const x = s.x * .7;
    if (s.lift > .8) add(lift, s.t - s.lift, .07, x);
    if (s.vol) add((s.vol > .34 ? bigs : smalls)[i % 3], s.t + .05, s.vol * .62, x, .45);
    if (s.crackle) add(crackle, s.t + s.crackle, .17, x); });
  for (const [a, z] of fires) { let p = 0, q = 0; const l = z - a; add(make(l + .6, t => { const k = 1 - Math.exp(-TAU * (240 + 900 * Math.sin(Math.min(1, t / l) * Math.PI)) / rate); p += k * (white() - p); q += k * (p - q); return q * Math.min(1, t * 5) * Math.min(1, Math.max(0, (l + .6 - t) * 2)); }), a, 1.5, .5); }
  // ── reverb, then an even, safe loudness ──
  [[L, [1557, 1617, 1491, 1422], [225, 556]], [R, [1580, 1640, 1514, 1445], [248, 579]]].forEach(([out, combs, alls]) => {
    const wet = new Float32Array(n);
    for (const d of combs) { const b = new Float32Array(d); let j = 0, lp = 0; for (let i = 0; i < n; i++) { const y = b[j]; lp += .65 * (y - lp); b[j] = send[i] + lp * .86; if (++j === d) j = 0; wet[i] += y * .25; } }
    for (const d of alls) { const b = new Float32Array(d); let j = 0; for (let i = 0; i < n; i++) { const y = b[j], x = wet[i]; b[j] = x + y * .5; wet[i] = y - x; if (++j === d) j = 0; } }
    for (let i = 0; i < n; i++) out[i] += wet[i] * .55; });
  let env = 0; const at = Math.exp(-1 / (.003 * rate)), re = Math.exp(-1 / (.25 * rate)), end = (len - 1) * rate;
  for (let i = 0; i < n; i++) { const x = Math.max(Math.abs(L[i]), Math.abs(R[i])), k = x > env ? at : re; env = x + (env - x) * k; const g = (env > .38 ? (.38 + (env - .38) * .3) / env : 1) * 1.45 * (i > end ? Math.max(0, 1 - (i - end) / rate) : 1); L[i] = Math.tanh(L[i] * g); R[i] = Math.tanh(R[i] * g); }
  return { L, R, boom: bigs[0], rate };
}
if (typeof document === 'undefined') onmessage = e => { const m = renderMix(e.data); postMessage(m, [m.L.buffer, m.R.buffer, m.boom.buffer]); };
