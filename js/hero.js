/*
  HERO: the gas turbine beside the name on the first screen of the home page.
  Loaded by index.html only, after js/shapes.js, which has the tools it is built with.

  How it works
    A quarter of the casing is cut away, so you can see the blades spin and the air move through.
    The shape is simplified from public pictures of the Titan 350. It is not exact.
    For people who asked for less movement it is a still picture.

  1. The turbine
  2. Air
  3. Drawing
  4. Running
*/

/* ========== 1. The turbine ========== */

// The direction you look from. See makeTools in js/shapes.js.
const VIEW = { side: .52, down: .2, middle: 4.4 };

// The casing goes around from the first angle to the last. What is left out is the quarter cut away.
const CUT = { start: TURN * .27, turn: TURN * .68 };
// Phones and small tablets are slower, so they get fewer pieces, and 30 frames a second instead of 60
const smallScreen = matchMedia('(max-width: 1023px)').matches;
const ROUND = smallScreen ? 32 : 56;    // flat pieces around the big parts. More makes a smoother curve.

// The open inlet at the front. Each point is [x, radius].
const INLET = {
  outside: [[.75, 1.32], [.75, 1.42], [.85, 1.42], [1.4, 1], [1.4, 1.12], [1.5, 1.12]],
  inside: [[.75, 1.32], [1.1, .95], [1.5, .8]],
};

// The four pieces of casing, from left to right. The steps are ribs, and the flanges where they bolt together.
const SQUEEZE = {
  outside: [[1.53, 1.12], [1.63, 1.12], [1.63, .9], [1.72, .88],
    ...[0, 1, 2, 3].flatMap(n => [[1.8 + n * .27, .86 - n * .02], [1.8 + n * .27, .96 - n * .025], [1.92 + n * .27, .96 - n * .025], [1.92 + n * .27, .86 - n * .02]]),
    [3, .79], [3, .9], [3.09, .9], [3.09, .79], [3.8, .78], [3.8, .95], [3.92, .95]],
  inside: [[1.53, .79], [3.92, .67]],
};
const BURN = {
  outside: [[3.95, .95], [4.07, .95], [4.07, .82], [4.4, 1.12], [5.35, 1.12], [5.35, 1.2], [5.45, 1.2], [5.45, 1.1], [5.85, .88], [5.85, 1], [5.95, 1]],
  inside: [[3.95, .7], [4.4, 1.02], [5.4, 1.02], [5.95, .8]],
};
const DRIVE = {
  outside: [[5.98, 1], [6.08, 1], [6.08, .9], [6.55, .95], [6.55, 1.06], [6.64, 1.06], [6.64, .98], [7.4, 1.25], [7.4, 1.38], [7.52, 1.38]],
  inside: [[5.98, .8], [6.6, .88], [7.52, 1.18]],
};
const EXHAUST = {
  outside: [[7.55, 1.38], [7.67, 1.38], [7.67, 1.24], [7.95, 1.22], [7.95, 1.3], [8.03, 1.3], [8.03, 1.22], [8.4, 1.28]],
  inside: [[7.55, 1.18], [8.4, 1.2]],
};

const BURNERS = 16;     // fuel burners in a ring

const mix = (from, to, part) => from + (to - from) * part;

// Builds the turbine. spin is how far the shaft has turned.
// The left end is nearest to you, so the parts on the right are drawn first.
function buildHero(draw, spin) {
  // A piece of casing with a quarter cut away. It uses layers first to first + 5. What is inside goes on first + 3.
  function casing({ outside, inside }, first) {
    draw.layer(first + 5);
    draw.round(outside, { ...CUT, behind: first, smooth: ROUND });
    cutFace(outside, inside, CUT.start);
    draw.layer(first + 1);
    draw.round(inside, { ...CUT, inside: true, circles: false, smooth: ROUND });
    draw.layer(first + 2);
    cutFace(outside, inside, CUT.start + CUT.turn);
  }

  // The thickness of the metal, where the casing is cut
  function cutFace(outside, inside, angle) {
    const points = [...outside, ...inside.slice().reverse()].map(([x, radius]) => draw.place(x, radius, angle));
    draw.add(points, draw.outline(points), true, -99);
  }

  // A wheel with blades around it
  function wheel({ x, root, reach, count, wide, twist }) {
    const half = wide * .62;
    // A plain disc behind the blades, so you do not see every other row through the gaps
    draw.add(Array.from({ length: SIDES }, (_, i) => draw.place(x + half, reach, i / SIDES * TURN)), [], true, x + .03);
    draw.round([[x - half, 0], [x - half, root], [x + half, root]], { x, smooth: ROUND });
    draw.blades({ x, count, root, reach, wide, twist, spin });
  }

  // A row of round covers on the casing, where a camera goes in to look at the blades
  function ports(list) {
    for (const [x, radius, angle, size] of list) draw.bolt((a, b) => draw.place(x + a, radius, angle + b / radius), size, -90);
  }

  // Output shaft: it comes out of the exhaust on the right and ends in a wide flange
  draw.layer(3);
  draw.round([[9.1, 0], [9.1, .42], [9.2, .42]], { x: 9, smooth: ROUND });
  draw.round([[7.6, .24], [8.8, .24], [8.8, .31], [8.9, .31], [8.9, .24], [9.1, .24]], { smooth: ROUND });
  draw.round([[7.5, 0], [7.5, .62], [8.35, .46], [8.35, .4]], { x: 7.5, smooth: ROUND });
  casing(EXHAUST, 0);

  // Turbine: two rows of blades that drive the compressor, then three bigger rows that drive the shaft
  casing(DRIVE, 10);
  draw.layer(13);
  for (const n of [0, 1]) wheel({ x: 6.17 + n * .24, root: .52, reach: .77 + n * .04, count: 30, wide: .14, twist: -.06 });
  for (const n of [0, 1, 2]) wheel({ x: 6.8 + n * .27, root: .56, reach: .88 + n * .09, count: 34, wide: .13, twist: -.05 });

  // Combustor: a ring of fuel burners that point into one round chamber
  casing(BURN, 20);
  draw.layer(23);
  draw.round([[4, .34], [5.95, .34]], { x: 9, smooth: ROUND });
  draw.round([[4.78, .5], [4.78, .94], [4.86, .94], [5.4, .92], [5.8, .74]], { x: 5, smooth: ROUND });
  for (let n = 0; n < BURNERS; n++) {
    const angle = (n + .5) / BURNERS * TURN;
    draw.round([[4.2, 0], [4.2, .055], [4.5, .055], [4.5, .1], [4.78, .1]],
      { up: .72 * Math.cos(angle), out: .72 * Math.sin(angle), x: 1 - Math.sin(angle), smooth: 14 });
  }

  // Fuel pipes: two rows that stand around the casing
  for (const x of [4.16, 4.32]) {
    for (let n = 0; n < 17; n++) {
      const angle = CUT.start + .12 + n * .245;
      draw.layer(draw.facesYou(angle) ? 25 : 20);
      draw.pipe(x, x < 4.2 ? .88 : 1, 1.2, angle, 0, .028);
    }
  }
  draw.layer(25);
  ports([[4.75, 1.12, 1.95, .07], [5.1, 1.12, 1.95, .07], [4.92, 1.12, 2.35, .07]]);

  // Compressor: many rows of blades that get smaller, on a drum that gets bigger
  casing(SQUEEZE, 30);
  draw.layer(33);
  for (let n = 0; n < 10; n++) wheel({ x: 1.78 + n * .215, root: .4 + n * .021, reach: .765 - n * .011, count: 26, wide: .12, twist: .05 });
  draw.layer(35);
  ports([[3.3, .785, 1.95, .06], [3.58, .78, 1.95, .06]]);

  // Inlet: an open bell with bars across it, and the nose in the middle
  draw.layer(45);
  draw.round(INLET.outside.slice(0, 2), { smooth: ROUND });   // the rim, which you can see all the way around
  draw.round(INLET.outside.slice(1), { behind: 40, smooth: ROUND });
  draw.layer(41);
  draw.round(INLET.inside, { inside: true, smooth: ROUND });
  draw.layer(42);
  for (let n = 0; n < 6; n++) {
    const angle = (n + .5) / 6 * TURN;
    const bar = [[.36, -1], [.86, -1], [.86, 1], [.36, 1]].map(([radius, side]) => draw.place(1.36, radius, angle + side * .04 / radius));
    draw.add(bar, draw.outline(bar), false, 1);
  }
  const bump = x => .4 * Math.sqrt(Math.max(0, 1 - ((1.32 - x) / .62) ** 2));   // radius of the nose at any x
  const nose = Array.from({ length: 16 }, (_, i) => .7 + .62 * (i / 15) ** 1.8)
    .flatMap(x => Array.from({ length: ROUND }, (_, i) => draw.place(x, bump(x), i / ROUND * TURN)));
  const edge = around(nose);
  draw.layer(44);
  draw.add(edge, draw.outline(edge));

  // A white curl on the nose, like the ones painted on real jet engines, so you can see it turn
  const curl = Array.from({ length: 22 }, (_, i) => {
    const x = .705 + .42 * (i / 21) ** 1.5, angle = spin + i * .17;
    const slope = (bump(x + .004) - bump(x)) / .004;
    const point = draw.place(x, bump(x), angle);
    const above = draw.place(x - slope, bump(x) + 1, angle);   // straight up from the surface
    return { point, seen: above[2] > point[2] };               // seen if that side is turned towards you
  });
  return curl.slice(1).map(({ point, seen }, i) => seen && curl[i].seen && [curl[i].point, point]).filter(Boolean);
}

// The points on the outer edge of a group of points, in order, like a rubber band around them
function around(points) {
  const sorted = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const half = list => {
    const edge = [];
    for (const point of list) {
      const turnsIn = () => {
        const [a, b] = edge.slice(-2);
        return (b[0] - a[0]) * (point[1] - a[1]) - (b[1] - a[1]) * (point[0] - a[0]) <= 0;
      };
      while (edge.length > 1 && turnsIn()) edge.pop();
      edge.push(point);
    }
    return edge.slice(0, -1);
  };
  return [...half(sorted), ...half(sorted.reverse())];
}


/* ========== 2. Air ========== */

// The air stays between these two, as [x, radius]
const AIR_INSIDE = [[.1, .1], [.7, .2], [1.6, .46], [3.9, .62], [4.5, .6], [5.4, .6], [6, .6], [7.6, .66], [8.9, .7]];
const AIR_OUTSIDE = [[.1, 1.4], [.7, 1.2], [1.6, .76], [3.9, .66], [4.5, .95], [5.4, .95], [6, .77], [7.5, 1.1], [8.9, 1.15]];
const AIR_START = .1, AIR_END = 8.9;

// Reads a list above at any x
function radiusAt(list, x) {
  const next = list.findIndex(point => point[0] >= x);
  if (next < 1) return next ? list.at(-1)[1] : list[0][1];
  const [fromX, from] = list[next - 1], [toX, to] = list[next];
  return mix(from, to, (x - fromX) / (toX - fromX));
}

// Every streak of air: where it is, how far out, and its angle. They stay in the quarter that is cut away.
const breeze = Array.from({ length: 46 }, (_, i) => ({
  x: mix(AIR_START, AIR_END, i / 46),
  lane: .1 + Math.random() * .8,
  angle: TURN * mix(0, .23, Math.random()),
}));


/* ========== 3. Drawing ========== */

const heroBox = document.querySelector('.hero');
const heroCanvas = heroBox.querySelector('canvas');

function startHero() {
  const pen = heroCanvas.getContext('2d');
  let w = 0, h = 0;   // size of the canvas

  // The space it takes up: [left, top, right, bottom]
  const tools = makeTools(VIEW);
  buildHero(tools, 0);
  const points = tools.pieces.flatMap(piece => piece.points);
  const xs = points.map(point => point[0]), ys = points.map(point => point[1]);
  const left = Math.min(...xs), right = Math.max(...xs), top = Math.min(...ys), bottom = Math.max(...ys);

  // speed goes from 0, stopped, to 1
  function paint(spin, speed) {
    const scale = Math.min((w - 1) / (right - left), (h - 1) / (bottom - top));   // 1 is room for the outline
    const across = ([x]) => w / 2 + (x - (left + right) / 2) * scale;
    const down = ([, y]) => h / 2 + (y - (top + bottom) / 2) * scale;
    const thin = Math.max(.75, Math.min(1, scale / 70));   // thinner lines when the drawing is small

    const tools = makeTools(VIEW);
    const marks = buildHero(tools, spin);
    const colors = getComputedStyle(heroBox);
    pen.clearRect(0, 0, w, h);
    paintPieces(pen, tools.pieces, { across, down, back: colors.backgroundColor, ink: colors.getPropertyValue('--sage'), thin, faint: .6 });

    const trace = (points, thick, alpha) => {
      pen.beginPath();
      for (const point of points) pen.lineTo(across(point), down(point));
      pen.strokeStyle = colors.color;
      pen.lineWidth = thick;
      pen.globalAlpha = alpha;
      pen.stroke();
      pen.globalAlpha = 1;
    };
    for (const mark of marks) trace(mark, 1.4 * thin, 1);

    // Air: short streaks, longer and brighter where it moves faster
    for (const { x, lane, angle } of breeze) {
      const long = x > 5.8 ? .45 : .28;
      const edge = Math.max(0, Math.min(1, (x - AIR_START) / .4, (AIR_END - x) / 1.2));
      const hidden = x > .8 && x - long < 1.6;   // inside the inlet, behind its wall
      if (hidden || !edge) continue;
      trace([0, .25, .5, .75, 1].map(part => {
        const at = Math.max(AIR_START, x - long * part);
        return tools.place(at, mix(radiusAt(AIR_INSIDE, at), radiusAt(AIR_OUTSIDE, at), lane), angle);
      }), 1.4 * thin, speed * edge * (x > 4.4 ? .95 : .65));
    }
  }


  /* ========== 4. Running ========== */

  let spin = 0, clock = 0;
  let frameId = 0;        // the frame we are waiting for, or 0 when resting
  let before = 0;
  let inView = false;

  function run(time) {
    if (smallScreen && inView && time - before < 30) {   // too soon for the next picture
      frameId = requestAnimationFrame(run);
      return;
    }
    const step = Math.min(.05, (time - before) / 1000);   // seconds since the last frame
    before = time;
    clock += step;
    const ready = Math.min(1, clock / 2.5);
    const speed = ready * ready * (3 - 2 * ready);   // speeds up gently when the page opens

    spin += step * speed * 2.6;
    for (const bit of breeze) {
      bit.x += step * speed * (bit.x > 5.6 ? 3 : bit.x > 4 ? 1.5 : 1.8);
      if (bit.x > AIR_END) bit.x = AIR_START;
    }
    paint(spin, speed);
    frameId = inView ? requestAnimationFrame(run) : 0;
  }

  function wakeHero() {
    if (!w || frameId) return;
    if (calm.matches) return paint(.2, 1);   // a still picture
    if (!inView) return;
    before = performance.now();
    frameId = requestAnimationFrame(run);
  }

  new ResizeObserver(() => {
    w = heroCanvas.clientWidth;
    h = heroCanvas.clientHeight;
    const sharp = 2;   // twice the size on every screen: the lines are fine, and more would only be slower
    heroCanvas.width = w * sharp;
    heroCanvas.height = h * sharp;
    pen.scale(sharp, sharp);
    pen.lineJoin = pen.lineCap = 'round';
    wakeHero();
  }).observe(heroCanvas);

  // Rests while it is off the screen
  new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    wakeHero();
  }).observe(heroCanvas);
}

startHero();
