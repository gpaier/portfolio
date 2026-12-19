// Outside work: one drawing made of thin lines. It reshapes itself to match the passion you point at,
// or, on phones, as the list scrolls by. Each link names its drawing with data-draw.
const art = document.querySelector('.drawing canvas');
const LINES = 26, DOTS = 140;
const TAU = Math.PI * 2;

// Every shape places dot u (0 to 1) of line n (0 to 1, back to front) in a w by h box, at time t.
const shapes = {
  // Before it is first seen: plain ruled lines
  flat: (n, u, w, h) => [u * w, h * (.06 + .88 * n)],

  // Camera aperture: five rings, then seven blades of three lines
  aperture(n, u, w, h, t) {
    const i = Math.round(n * (LINES - 1)), R = Math.min(w, h) * .485, cx = w / 2, cy = h / 2;
    if (i < 5) {
      const r = R * [1, .965, .93, .9, .875][i], a = u * TAU - Math.PI;
      return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
    }
    const k = Math.floor((i - 5) / 3), m = (i - 5) % 3, hole = R * (.34 + .05 * Math.sin(t * .9)), rim = R * .875;
    const turn = t * .05, at = j => [hole * Math.cos(j * TAU / 7 + turn), hole * Math.sin(j * TAU / 7 + turn)];
    const a = at(k), b = at(k + 1), dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy);
    const ux = dx / len, uy = dy / len, dot = a[0] * ux + a[1] * uy;
    const reach = -dot + Math.sqrt(dot * dot - hole * hole + rim * rim); // where the blade edge meets the rim
    const end = Math.atan2(a[1] + uy * reach, a[0] + ux * reach) - m * .15;
    const from = m ? len + (reach - len) * (.5 - .22 * m) : 0; // lines that sweep further leave earlier, so they never cross
    const sx = a[0] + ux * from, sy = a[1] + uy * from;
    return [cx + sx + (rim * Math.cos(end) - sx) * u, cy + sy + (rim * Math.sin(end) - sy) * u];
  },

  // Cotopaxi: a volcano drawn as rows of ridges
  mountain(n, u, w, h) {
    const x = (u - .5) * 2, z = (n - .42) * 2, d = Math.hypot(x * 1.1, z * .85), a = Math.atan2(z, x);
    const hill = (cx, cz, wide, tall) => tall * Math.exp(-((x - cx) ** 2 + (z - cz) ** 2) / wide);
    let up = .78 * Math.exp(-2.7 * Math.max(d, .1)); // the cone, with a flat crater
    up += (.05 * Math.sin(a * 7 + d * 6) + .028 * Math.sin(a * 13 - d * 11)) * Math.min(1, d * 3.5) * Math.exp(-2 * d);
    up += hill(-.72, -.35, .05, .13) + hill(.62, -.5, .07, .16) + hill(.8, .35, .06, .07) + hill(-.5, .55, .08, .06);
    up += .011 * Math.sin(x * 14 + n * 23) * Math.sin(x * 5.3 - n * 9) + .006 * Math.sin(x * 37 + n * 51) * Math.min(1, d * 2.5);
    const edge = Math.min(1, (1 - Math.abs(x)) / .3);
    return [u * w, h * (.44 + .53 * n - up * .9 * edge * edge * (3 - 2 * edge))];
  },

  // Open water: a swell that grows as it comes closer
  water(n, u, w, h, t) {
    const p = (u - .5) * (12 - 6 * n) + n * 5.5;
    const crest = Math.pow((Math.sin(p - t * .9) + 1) / 2, 1.7) * 1.5 - .5;
    const chop = Math.sin(p * 1.7 + n * 8 + t * .6) * .3;
    return [u * w, h * (.2 + .16 * n + .57 * n * n - (.008 + .07 * n) * (crest + chop))];
  },

  // A pot on the wheel, turning
  pot(n, u, w, h, t) {
    const i = Math.round(n * (LINES - 1)), R = Math.min(w * .9, h) * .5, a = u * TAU - Math.PI;
    let r, y;
    if (i > 22) { r = [.8, .83, .8][i - 23]; y = .85 + (i - 23) * .022; } // the wheel
    else {
      const v = i / 22 * 6, k = Math.min(5, Math.floor(v)), f = v - k, side = [.4, .27, .46, .62, .6, .43, .3]; // lip to foot
      r = side[k] + (side[k + 1] - side[k]) * f * f * (3 - 2 * f);
      r *= 1 + .02 * Math.cos(a * 2 - t * 1.6) * (1 - v / 6);
      y = .1 + .74 * i / 22;
    }
    return [w / 2 + R * r * Math.cos(a), h * y + R * r * .22 * Math.sin(a)];
  },
};
const solid = { mountain: 1, water: 1 }; // nearer lines hide the ones behind

if (art) {
  const box = art.parentElement, pen = art.getContext('2d');
  const links = [...document.querySelectorAll('[data-draw]')];
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const now = new Float32Array(LINES * DOTS * 2), was = new Float32Array(now.length);
  let w = 0, h = 0, name = 'flat', began = -1e9, cover = 0, wasCover = 0, time = 0, last = 0, frame = 0, inView = false;

  function draw(at) {
    const since = (at - began) / 1000;
    // It keeps moving gently for a few seconds after each change, then rests
    const pace = still.matches ? 0 : Math.max(0, Math.min(1, (7 - since) / 3));
    time += Math.min(.05, (at - last) / 1000) * pace;
    last = at;
    const ease = k => 1 - Math.pow(1 - Math.max(0, Math.min(1, k)), 4);
    const shape = shapes[name];
    cover = still.matches ? solid[name] || 0 : solid[name] ? Math.max(wasCover * (1 - since / .15), ease((since - .75) / .8)) : wasCover * Math.max(0, 1 - since / .15);

    pen.clearRect(0, 0, w, h);
    for (let i = 0, o = 0; i < LINES; i++) {
      const n = i / (LINES - 1), k = still.matches ? 1 : ease((since - n * .3) / 1.2);
      const line = new Path2D(), first = o;
      for (let j = 0; j < DOTS; j++, o += 2) {
        const p = shape(n, j / (DOTS - 1), w, h, time);
        now[o] = was[o] * w + (p[0] - was[o] * w) * k;
        now[o + 1] = was[o + 1] * h + (p[1] - was[o + 1] * h) * k;
        line.lineTo(now[o], now[o + 1]);
      }
      if (cover > .01) {
        const below = new Path2D(line);
        below.lineTo(now[o - 2], h); below.lineTo(now[first], h);
        pen.globalAlpha = Math.min(1, cover); pen.fill(below); pen.globalAlpha = 1;
      }
      pen.stroke(line);
    }
    frame = inView && !still.matches && (pace > 0) ? requestAnimationFrame(draw) : 0;
  }

  function wake() {
    if (frame || !w) return;
    last = performance.now();
    if (still.matches) draw(last); else frame = requestAnimationFrame(draw);
  }

  function show(next) {
    if (!shapes[next] || next === name) return;
    for (let o = 0; o < now.length; o += 2) { was[o] = now[o] / w; was[o + 1] = now[o + 1] / h; }
    wasCover = cover;
    name = next;
    began = performance.now();
    for (const a of links) a.parentElement.classList.toggle('now', a.dataset.draw === next);
    wake();
  }

  new ResizeObserver(() => {
    const sharp = Math.min(2, devicePixelRatio || 1);
    w = art.clientWidth; h = art.clientHeight;
    if (!w || !h) return;
    art.width = w * sharp; art.height = h * sharp;
    pen.setTransform(sharp, 0, 0, sharp, 0, 0);
    pen.strokeStyle = getComputedStyle(box).color;
    pen.fillStyle = getComputedStyle(document.body).backgroundColor;
    pen.lineWidth = 1.15;
    pen.lineJoin = 'round';
    cancelAnimationFrame(frame); frame = 0;
    draw(last = performance.now());
  }).observe(box);

  for (const a of links) {
    a.addEventListener('pointerenter', e => { if (e.pointerType !== 'touch') show(a.dataset.draw); });
    a.addEventListener('focus', () => show(a.dataset.draw));
  }

  // Phones have nothing to point with. There the drawing stays put under the top bar
  // and shows whichever passion is just below it.
  function follow() {
    if (!inView || document.documentElement.classList.contains('sideways')) return;
    const line = box.getBoundingClientRect().bottom + 90;
    const passed = links.filter(a => a.getBoundingClientRect().top <= line);
    show((passed.pop() || links[0]).dataset.draw);
  }
  addEventListener('scroll', follow, { passive: true });

  new IntersectionObserver(([e]) => {
    inView = e.isIntersecting;
    if (!inView) return;
    follow();
    if (name === 'flat') show(links[0].dataset.draw);
    wake();
  }, { threshold: .35 }).observe(box);
}
