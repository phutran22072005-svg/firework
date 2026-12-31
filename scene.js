// Still artwork, painted once with Canvas 2D: the city, and the Dragon Bridge.
// Both are painted over the sky area only (the bottom edge is the waterline).
const Scene = (() => {
  const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };

  // Where the bridge sits. Tall screens zoom in on the head and the two big arches.
  function layout(W, H) {
    const tall = W < H * 1.15, L = tall ? W * 1.22 : Math.min(W * .9, H * 2.7);
    const x1 = tall ? W * .8 : (W + L) / 2 - W * .012;
    return { L, x0: x1 - L, deck: L * (tall ? .046 : .036), A: L * (tall ? .118 : .088), T: L * (tall ? .0125 : .0098), head: L * (tall ? .078 : .058), slab: L * .0105 };
  }
  // The real bridge: three separate arches [from, to, height], growing towards the river's middle.
  const ARCH = [[.105, .235, .5], [.295, .55, 1], [.61, .8, .76]], PIERS = [.075, .265, .58, .832];
  const rise = (u, h) => h * (1 - Math.abs(2 * u - 1) ** 2.15);

  function city(W, H) {
    const [c, g] = mk(W, H), r = rng(77), B = layout(W, H), u = Math.min(W, H) / 100;
    // Son Tra mountains
    for (const [base, amp, col, f] of [[.075, .06, '#0a1230', 3.1], [.05, .035, '#080e26', 5.3]]) {
      g.fillStyle = col; g.beginPath(); g.moveTo(0, H);
      for (let x = 0; x <= W; x += 3) {
        const t = x / W;
        g.lineTo(x, H - Math.min(W, H) * (base + amp * (Math.sin(t * f + .6) + .35 * Math.sin(t * f * 3.7) + .1 * Math.sin(t * f * 11))));
      }
      g.lineTo(W, H); g.fill();
    }
    const lit = ['#ffd892', '#ffc163', '#fff0cf', '#a9d4ff', '#ffb04a'];
    const tower = (x, w, h, crown) => {
      const gr = g.createLinearGradient(x, 0, x + w, 0);
      gr.addColorStop(0, '#0c1430'); gr.addColorStop(.6, '#121c40'); gr.addColorStop(1, '#090f26');
      g.fillStyle = gr; g.fillRect(x, H - h, w, h);
      const p = Math.max(u * .62, 2.6), tone = lit[r() * lit.length | 0];
      for (let yy = H - h + p; yy < H - p; yy += p * 1.25)
        for (let xx = x + p * .5; xx < x + w - p * .6; xx += p)
          if (r() < .4) { g.globalAlpha = .18 + r() * .55; g.fillStyle = r() < .8 ? tone : lit[r() * 5 | 0]; g.fillRect(xx, yy, p * .55, p * .55); }
      g.globalAlpha = 1;
      if (crown) { g.fillStyle = crown; g.globalAlpha = .9; g.fillRect(x, H - h, w, Math.max(1.5, u * .3)); g.fillRect(x, H - h, Math.max(1, u * .18), h); g.fillRect(x + w - Math.max(1, u * .18), H - h, Math.max(1, u * .18), h); g.globalAlpha = 1; }
    };
    for (let x = -u * 3; x < W;) {
      const w = u * (3 + r() * 5), edge = Math.abs(x / W - .5) * 2;
      tower(x, w, u * (4 + r() * 8 + edge * r() * 13), r() < .3 ? ['#ff5f8a', '#4fd4ff', '#ffc95c', '#9d7bff'][r() * 4 | 0] : 0);
      x += w * (.85 + r() * .5);
    }
    // The round administration tower
    { const x = W * .2, w = u * 7, h = u * 27, n = 26;
      for (let i = 0; i < n; i++) {
        const k = i / n, ww = w * (.72 + .3 * Math.sin(k * 2.5 + .35)), y = H - h * k;
        g.fillStyle = '#101b3c'; g.fillRect(x - ww / 2, y - h / n, ww, h / n + 1);
        const gr = g.createLinearGradient(x - ww / 2, 0, x + ww / 2, 0);
        gr.addColorStop(0, '#3a7bd800'); gr.addColorStop(.4, '#8fd0ff'); gr.addColorStop(1, '#3a7bd800');
        g.globalAlpha = .55; g.fillStyle = gr; g.fillRect(x - ww / 2, y - h / n, ww, h / n * .35); g.globalAlpha = 1;
      }
    }
    // The Sun Wheel
    { const R = u * 8, x = W * .83, y = H - R * 1.35; g.lineWidth = Math.max(1, u * .16);
      g.strokeStyle = '#1b2a55'; g.beginPath(); g.moveTo(x - R * .5, H); g.lineTo(x, y); g.lineTo(x + R * .5, H); g.stroke();
      for (let i = 0; i < 36; i++) { const a = i / 36 * 6.2832, X = x + Math.cos(a) * R, Y = y + Math.sin(a) * R;
        g.strokeStyle = `hsla(${i * 10},90%,65%,.22)`; g.beginPath(); g.moveTo(x, y); g.lineTo(X, Y); g.stroke();
        g.fillStyle = `hsl(${i * 10},95%,68%)`; g.beginPath(); g.arc(X, Y, Math.max(1, u * .24), 0, 7); g.fill(); }
    }
    // Trees and lamps along the bank
    g.fillStyle = '#050a18'; for (let x = 0; x < W; x += u * 1.1) { g.beginPath(); g.arc(x, H - u * .4, u * (.7 + r() * .8), 0, 7); g.fill(); }
    for (let x = u; x < W; x += u * 2.6) { g.fillStyle = r() < .8 ? '#ffcf86' : '#ff8a5c'; g.beginPath(); g.arc(x, H - u * .75, Math.max(1, u * .2), 0, 7); g.fill(); }

    // Piers, washed in blue light
    const dy = H - B.deck, th = B.slab, X = s => B.x0 + s * B.L;
    for (const s of PIERS) {
      const x = X(s), w = B.L * .021, y = dy + th, gr = g.createLinearGradient(0, y, 0, H);
      gr.addColorStop(0, '#2b6ae0'); gr.addColorStop(.35, '#1f3a8f'); gr.addColorStop(1, '#0d1436');
      g.fillStyle = gr; g.beginPath(); g.moveTo(x - w * 1.12, y - 1); g.lineTo(x + w * 1.12, y - 1); g.lineTo(x + w, H); g.lineTo(x - w, H); g.fill();
      g.fillStyle = '#0b1230'; g.globalAlpha = .45; g.fillRect(x - w * .06, y, w * .12, H - y); g.globalAlpha = 1;
    }
    // Hangers: crossed steel ties inside every arch
    g.lineWidth = Math.max(.8, B.L * .0008);
    for (const [a, b, h] of ARCH) { const n = Math.round((b - a) / .0135);
      for (let i = 1; i < n; i++) for (const d of [-.55, .55]) { const u = i / n, v = u + d / n; if (v <= .02 || v >= .98) continue; const y = rise(v, h) * B.A; if (y < B.A * .07) continue;
        const gr = g.createLinearGradient(0, dy, 0, dy - y); gr.addColorStop(0, '#ffe6b8b0'); gr.addColorStop(1, '#ffb65c40'); g.strokeStyle = gr;
        g.beginPath(); g.moveTo(X(a + (b - a) * u), dy); g.lineTo(X(a + (b - a) * v), dy - y); g.stroke(); } }
    // Road deck: a dark slab that deepens over the piers
    const gr = g.createLinearGradient(0, dy, 0, dy + th * 1.6); gr.addColorStop(0, '#3a3d57'); gr.addColorStop(.35, '#1a1e38'); gr.addColorStop(1, '#0a0e22');
    g.fillStyle = gr; g.beginPath(); g.moveTo(0, dy); g.lineTo(W, dy);
    for (let x = W; x >= 0; x -= 2) { let k = 0; for (const p of PIERS) k = Math.max(k, Math.exp(-(((x - X(p)) / (B.L * .03)) ** 2))); g.lineTo(x, dy + th * (.78 + .75 * k)); } g.fill();
    for (let x = X(-1); x < W; x += B.L * .012) { g.fillStyle = '#3f8cff'; g.globalAlpha = .8; g.fillRect(x, dy + th * .56, B.L * .0065, Math.max(1, th * .13)); } g.globalAlpha = 1;
    // Railing, lamps, traffic
    g.fillStyle = '#ffdca0'; g.fillRect(0, dy - Math.max(1, th * .1), W, Math.max(1, th * .13));
    for (let x = 0; x < W; x += B.L * .006) if (r() < .55) { g.fillStyle = r() < .5 ? '#ff4a3f' : '#fff3d6'; g.globalAlpha = .5 + r() * .5; g.fillRect(x, dy - th * .42, th * .34, th * .2); }
    g.globalAlpha = 1; g.lineWidth = Math.max(.8, B.L * .0007);
    for (let s = -.6; s < 1.6; s += .0345) { const x = X(s), k = B.L * .021; g.strokeStyle = '#6d7492'; g.beginPath(); g.moveTo(x, dy); g.lineTo(x, dy - k * .8); g.quadraticCurveTo(x, dy - k, x + k * .3, dy - k * 1.04); g.stroke();
      g.fillStyle = '#fff0c8'; g.beginPath(); g.arc(x + k * .3, dy - k * 1.02, Math.max(1, B.L * .0013), 0, 7); g.fill(); }
    return c;
  }

  // Red channel = LED brightness (tinted live), green channel = stays white.
  function dragon(W, H) {
    const [c, g] = mk(W, H), B = layout(W, H), dy = H - B.deck, T = B.T, X = s => B.x0 + s * B.L;
    const red = v => `rgb(${Math.min(255, v * 255) | 0},0,0)`;
    g.lineJoin = g.lineCap = 'round';
    // A bundle of steel tubes along a path of points [x, y]
    function along(pts) { return pts.map((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return { x: p[0], y: p[1], tx: (b[0] - a[0]) / l, ty: (b[1] - a[1]) / l }; }); }
    function tubes(P, offs, w, v = 1, wide = () => 1) {
      for (const o of offs) for (const [k, lum, dx] of [[1, .16, 0], [.72, .42, .08], [.3, .8, .16]]) {
        g.strokeStyle = red(lum * v); g.lineWidth = Math.max(.7, T * w * k); g.beginPath();
        P.forEach((p, i) => { const n = (o + dx * w) * T * wide(i / (P.length - 1)); g[i ? 'lineTo' : 'moveTo'](p.x + p.ty * n, p.y - p.tx * n); }); g.stroke();
      }
    }
    // One roof plate: overlapping, with its point swept back towards the tail
    function plate(p, k, v) {
      const pt = (t, n) => [p.x + p.tx * t * T * k + p.ty * n * T * k, p.y + p.ty * t * T * k - p.tx * n * T * k];
      const poly = (a, fill) => { g.beginPath(); a.forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](...pt(...q))); g.closePath(); g.fillStyle = fill; g.fill(); };
      const [x0, y0] = pt(0, -.8), [x1, y1] = pt(-.6, 2), gr = g.createLinearGradient(x0, y0, x1, y1);
      gr.addColorStop(0, red(.3 * v)); gr.addColorStop(.45, red(.62 * v)); gr.addColorStop(1, red(1 * v));
      poly([[-.5, -.35], [.62, -.55], [.86, .25], [.62, 1.12], [-.2, 1.5], [-1.15, 2.05], [-.72, 1.15], [-.62, .4]], gr);
      poly([[.62, -.55], [.86, .25], [.62, 1.12], [.46, 1.02], [.62, .25], [.44, -.5]], red(1 * v));      // lit front edge
      poly([[-1.15, 2.05], [-.2, 1.5], [.62, 1.12], [.5, 1.0], [-.25, 1.3]], red(1 * v));                // lit crest
    }
    // the tubes that dive under the road into the piers
    const dip = (a, b) => { const p = []; for (let i = 0; i <= 40; i++) { const u = i / 40; p.push([X(a + (b - a) * u), dy + B.deck * .72 * Math.sin(u * Math.PI)]); } tubes(along(p), [-.7, 0, .7], .62, .55); };
    dip(.045, .107); dip(.232, .298); dip(.547, .613); dip(.797, .868);
    g.globalCompositeOperation = 'destination-out'; for (const s of PIERS) g.fillRect(X(s) - B.L * .0215, dy, B.L * .043, B.deck); g.fillRect(0, dy, W, B.slab * 1.25); g.globalCompositeOperation = 'source-over';

    for (const [a, b, h] of ARCH) {
      const pts = []; for (let i = 0; i <= 160; i++) { const u = i / 160; pts.push([X(a + (b - a) * u), dy - rise(u, h) * B.A]); }
      const P = along(pts), k = .72 + .28 * h;
      tubes(P, [-1.05, -.5], .5 * k, .85); tubes(P, [.1, .62], .55 * k, 1);
      let len = 0, next = T * 1.6; const total = P.reduce((s, p, i) => i ? s + Math.hypot(p.x - P[i - 1].x, p.y - P[i - 1].y) : 0, 0);
      for (let i = 1; i < P.length; i++) { len += Math.hypot(P[i].x - P[i - 1].x, P[i].y - P[i - 1].y); if (len >= next && len < total - T * .8) { next += T * 1.42 * k; plate(P[i], k * (.56 + .42 * Math.sin(Math.min(1, len / total) * Math.PI)), 1); } }
    }

    // Flame-shaped plate: root x,y, direction, length, width, bend
    function flame(x, y, ang, l, w, bend, v) {
      const ca = Math.cos(ang), sa = Math.sin(ang), q = (t, n) => [x + ca * t * l - sa * n, y + sa * t * l + ca * n];
      const p = [q(0, -w), q(.35, -w * 1.25 + bend * .1), q(.62, -w * .1 + bend * .2), q(1, bend), q(.75, w * .75 + bend * .45), q(.4, w * 1.3), q(0, w)];
      const gr = g.createLinearGradient(x, y, ...q(1, bend)); gr.addColorStop(0, red(v * .3)); gr.addColorStop(.6, red(v * .62)); gr.addColorStop(1, red(v));
      g.beginPath(); g.moveTo(...p[0]); g.bezierCurveTo(...p[1], ...p[2], ...p[3]); g.bezierCurveTo(...p[4], ...p[5], ...p[6]); g.closePath(); g.fillStyle = gr; g.fill(); g.strokeStyle = red(Math.min(1, v * 1.15)); g.stroke();
    }
    // tail: a short rise with flames
    { const pts = []; for (let i = 0; i <= 30; i++) { const u = i / 30; pts.push([X(.047 - .03 * u * u - .004 * u), dy - B.A * .34 * Math.sin(u * 1.5)]); }
      const P = along(pts), e = pts[30]; tubes(P, [-.45, .3], .55, .95, u => 1 - .5 * u); g.lineWidth = Math.max(.7, T * .1);
      for (const [d, l] of [[3.0, 2.2], [3.5, 3], [4.0, 3.1], [4.5, 2.3]]) flame(e[0] + T * .5, e[1] + T * .3, d, T * l, T * .42, -T * .5, 1); }

    // Neck and head
    const h = B.head, hx = X(.928), hy = dy - B.A * .80, tilt = -.3;
    { const p0 = [X(.862), dy], p1 = [X(.868), dy - B.A * .3], p2 = [X(.882), dy - B.A * .5], p3 = [hx - h * .1, hy + h * .12], pts = [];
      for (let i = 0; i <= 40; i++) { const u = i / 40, v = 1 - u; pts.push([0, 1].map(k => v ** 3 * p0[k] + 3 * v * v * u * p1[k] + 3 * v * u * u * p2[k] + u ** 3 * p3[k])); }
      const P = along(pts); tubes(P, [-1.5, -.65], .8, .8); tubes(P, [.25, 1.1], .85, 1); for (const i of [9, 17, 25]) plate(P[i], 1.05, .9); }
    g.save(); g.translate(hx, hy); g.rotate(tilt); g.scale(h, h); g.lineWidth = .022;
    const shape = (pts, fill, edge) => { g.beginPath(); pts.forEach((p, i) => p.length === 2 ? g[i ? 'lineTo' : 'moveTo'](...p) : g.bezierCurveTo(...p)); g.closePath(); g.fillStyle = fill; g.fill(); if (edge) { g.strokeStyle = red(edge); g.stroke(); } };
    const grad = (x0, y0, x1, y1, a, b) => { const q = g.createLinearGradient(x0, y0, x1, y1); q.addColorStop(0, red(a)); q.addColorStop(1, red(b)); return q; };
    const disc = (x, y, r, v = .75) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = grad(x, y - r, x, y + r, v, v * .55); g.fill(); g.strokeStyle = red(1); g.stroke(); };
    // three layers of mane, back to front
    for (const [d, l, w, b] of [[2.62, 1.05, .12, .1], [2.9, 1.2, .13, .1], [3.18, 1.3, .13, .08], [3.46, 1.28, .13, -.06], [3.75, 1.15, .12, -.1], [4.05, .95, .11, -.12]]) flame(-.08, -.1, d, l, w, b, .62);
    for (const [d, l, w, b] of [[2.3, .95, .1, .16], [2.02, .8, .09, .16], [1.0 + 3.14159, 1.0, .1, .14], [.72 + 3.14159, 1.12, .11, .14]]) flame(-.02, -.26, d, l, w, b, .7);
    // curled horns
    for (const [y, x2, y2, r, v] of [[-.42, -.98, -.42, .115, .7], [-.5, -.72, -.78, .1, .85]]) {
      shape([[.1, y - .1], [-.2, y - .22, x2 + .35, y2 - .22, x2, y2 - r], [x2 + .02, y2 + r * .6], [x2 + .35, y2 + .02, -.2, y + .02, .05, y + .12]], grad(.1, y, x2, y2, .35, v), 1); disc(x2 - .02, y2 + .0, r, v); }
    for (const [d, l, w, b] of [[2.45, .85, .1, .1], [2.78, .95, .11, .1], [3.12, 1.0, .11, .06], [3.45, .95, .11, -.06]]) flame(-.06, -.02, d, l, w, b, .85);
    // beard under the jaw
    for (const [x, y, d, l] of [[.02, .3, 2.2, .52], [.2, .32, 2.1, .5], [.38, .3, 2.0, .46], [.55, .26, 1.92, .42], [.72, .2, 1.85, .36], [.88, .12, 1.78, .3], [1.02, .04, 1.7, .24]]) flame(x, y - .06, d, l, .09, .07, .8);
    // lower jaw
    shape([[.24, .02], [.5, .12, .85, .06, 1.2, -.16], [1.18, -.02], [1.08, .12], [.98, .08], [.92, .22], [.8, .16], [.72, .32], [.6, .22], [.5, .38], [.36, .28], [.2, .36]], grad(0, -.1, 0, .36, .8, .34), 1);
    // mouth, with a warm throat
    shape([[.24, 0], [.36, -.16, .6, -.24, 1.16, -.3], [1.17, -.16], [.85, .05, .5, .1, .24, .02]], grad(.3, 0, 1.1, -.2, .05, .26));
    // upper jaw and snout, with teeth cut into its lower edge
    shape([[.02, -.46], [.2, -.62, .36, -.62, .5, -.56], [.75, -.54, 1.0, -.56, 1.24, -.5], [1.32, -.42, 1.3, -.34, 1.24, -.28],
      [1.19, -.13], [1.12, -.28], [1.06, -.2], [.99, -.275], [.92, -.18], [.85, -.26], [.78, -.16], [.71, -.235], [.64, -.13], [.57, -.2], [.42, -.17, .32, -.1, .26, .02], [.14, -.05]], grad(0, -.6, 0, -.1, .9, .4), 1);
    for (const [x, y, w] of [[1.19, -.13, .07], [.92, -.18, .05], [.64, -.13, .06]]) shape([[x - w, y - .11], [x, y + .03], [x + w * .8, y - .11]], '#00a000');
    for (const [x, y] of [[1.08, -.1], [.8, .06], [.95, -.0]]) shape([[x - .05, y + .02], [x, y - .1], [x + .05, y + .01]], '#008000');
    // ridge of rounded plates along the snout, and the big nose curl
    for (const [x, y, r] of [[1.2, -.53, .085], [1.02, -.58, .095], [.83, -.6, .1]]) { g.beginPath(); g.arc(x, y, r, Math.PI * .95, Math.PI * 2.05); g.closePath(); g.fillStyle = grad(0, y - r, 0, y, 1, .5); g.fill(); g.strokeStyle = red(1); g.stroke(); }
    disc(.56, -.63, .15, .9); disc(.56, -.63, .085, .7); disc(1.25, -.42, .06, .8);
    // face plate with its jagged collar
    shape([[-.12, -.5], [.05, -.58, .25, -.5, .33, -.36], [.4, -.2, .28, -.1, .3, .02], [.42, .12, .56, .13, .72, .1], [.58, .2], [.62, .34], [.47, .28], [.41, .47], [.29, .33], [.17, .54], [.07, .35], [-.08, .5], [-.12, .29], [-.32, .37], [-.26, .15], [-.47, .11], [-.31, -.04], [-.5, -.16], [-.3, -.24], [-.4, -.43]], grad(.2, -.55, 0, .5, .82, .36), 1);
    for (const [x, y] of [[-.2, -.32], [-.23, -.17], [-.2, -.02], [-.12, .11], [0, .19], [.13, .22], [.26, .21], [.39, .2]]) disc(x, y, .034, 1);
    // brow, then the heart-shaped eye
    disc(.08, -.22, .15, .3); disc(.08, -.22, .115, .16);
    { g.save(); g.translate(.085, -.205); g.rotate(-tilt); g.scale(.0052, -.0052); g.beginPath(); for (let i = 0; i <= 40; i++) { const a = i / 40 * 6.2832; g[i ? 'lineTo' : 'moveTo'](16 * Math.sin(a) ** 3, 13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)); } g.fillStyle = '#00ff00'; g.fill(); g.restore(); }
    shape([[-.2, -.42], [-.06, -.62, .22, -.56, .34, -.32], [.2, -.42, .02, -.44, -.2, -.42]], red(.95), 1);
    g.restore();
    const ct = Math.cos(tilt), st = Math.sin(tilt), mx = 1.0, my = -.12;
    return { canvas: c, mouth: [hx + h * (mx * ct - my * st), H - (hy + h * (mx * st + my * ct))], h };
  }
  return { layout, city, dragon, rng };
})();
