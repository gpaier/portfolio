/*
  ENGINE: the two 3D line drawings on the Solar Turbines page, a gas turbine and a gas compressor.
  Loaded by projects/solar-turbines.html only, after js/shapes.js, which has the tools they are built with.
  The turbine running at the top of that page is js/running.js.

  How it works
    Scrolling spins the shaft, opens the machine up in the middle of the screen, then closes it again.
    The turbine lifts the top half of its casing. The compressor slides its shaft out of the body.
    Both are simplified from pictures of the Titan 350 and the C75. They are not exact.

  To use it: <canvas class="engine" data-machine="turbine"> or data-machine="compressor".

  1. The gas turbine
  2. The gas compressor
  3. Drawing            fitting the machine to the canvas and painting it
  4. Moving with the scroll
*/

const BOTTOM = { start: TURN / 4, turn: TURN / 2 };   // the lower half of a round part
const TOP = { start: -TURN / 4, turn: TURN / 2 };     // the upper half

// Below, open is how far the machine has opened, from 0 to 1. spin is how far the shaft has turned.

/* ========== 1. The gas turbine ========== */

const turbine = {
  // How far it is turned away from you, how far you look down on it, and the x it turns around
  view: { side: .74, down: .47, middle: 4.4 },

  // Outside of the casing: a ring at the inlet, seven ribs, the combustor, then the turbine section
  casing: [
    [1.5, .98], [1.62, .98], [1.62, .8],
    ...[0, 1, 2, 3, 4, 5, 6].flatMap(n => [[1.74 + n * .28, .8], [1.74 + n * .28, .89], [1.84 + n * .28, .89], [1.84 + n * .28, .8]]),
    [3.7, .8], [4, .94], [4, 1.04], [4.1, 1.04], [4.1, 1], [4.95, 1.06], [4.95, 1.15], [5.05, 1.15], [5.05, 1.07],
    [5.7, 1.08], [5.7, 1.16], [5.79, 1.16], [5.79, 1.09], [6.4, 1.22],
  ],
  lining: [[1.5, .75], [3.7, .73], [4, .88], [5, .96], [5.7, .99], [6.4, 1.13]],

  build(draw, open, spin) {
    const apart = open * .75;   // how far the two boxes move away from the casing
    const lift = open * 1.75;   // how far the top half of the casing goes up

    // Exhaust: an open-top box on the right, with a dome inside, and a cone that leads into it
    const exhaust = 7.3 + apart;
    draw.box({ from: exhaust, to: exhaust + 1.7, half: 1.55, top: 1.2, ribs: 4 }, 0);
    draw.layer(1);
    draw.round([[exhaust, 1.3], [exhaust + .5, 1.2, 0], [exhaust + 1, .85], [exhaust + 1.3, .3, 0], [exhaust + 1.32, 0]]);
    draw.layer(5);
    const cone = 6.4 + apart;
    draw.round([[cone, 0], [cone, 1.3], [cone + .1, 1.3], [cone + .1, 1.2], [cone + .9, 1.42]]);

    // Casing: the bottom half stays, the top half lifts off. Skips what nobody can see while it is closed.
    for (const half of [BOTTOM, TOP]) {
      const first = half === BOTTOM ? 10 : 20;
      const up = half === BOTTOM ? 0 : lift;
      if (open > .01) {
        draw.layer(first + 1);
        draw.round(this.lining, { ...half, up, inside: true });
        if (half === BOTTOM) draw.cutEdge(this.casing, this.lining, -1);
      }
      draw.layer(first + 3);
      draw.round(this.casing, { ...half, up });
      draw.endRing(this.casing[0], this.lining[0], { ...half, up });
      if (half === BOTTOM) draw.cutEdge(this.casing, this.lining, 1);
    }

    // Fuel pipes: a ring of them around the start of the combustor
    for (let n = 0; n < 16; n++) {
      const angle = (n + .5) / 16 * TURN;
      const top = Math.cos(angle) > 0;
      draw.layer((top ? 20 : 10) + (draw.facesYou(angle) ? 4 : 0));
      draw.pipe(4.28, 1, 1.28, angle, top ? lift : 0);
    }

    // Inside: rows of compressor blades, the combustor, then four rows of turbine blades
    if (open > .01) {
      draw.layer(12);
      for (let n = 0; n < 7; n++) {
        const root = .4 + n * .03;
        draw.round([[1.7 + n * .28, 0], [1.7 + n * .28, root], [1.98 + n * .28, root]], { x: 1.8 + n * .28 });
        draw.blades({ x: 1.8 + n * .28, count: 17, root, reach: .71, wide: .17, twist: .11, spin });
      }
      draw.round([[3.66, .24], [4, .24], [4.08, .66], [4.8, .66], [4.95, .5], [4.95, .24], [5.1, .24]]);
      [.9, .93, .98, 1.06].forEach((reach, n) => {
        const x = 5.2 + n * .31;
        draw.round([[x - .12, 0], [x - .12, .6], [x + .19, .6]], { x });
        draw.blades({ x, count: 20, root: .6, reach, wide: .18, twist: -.12, spin });
      });
      draw.layer(28);
      draw.round([[1.5 - apart, .3], [1.75, .3]]);
    }

    // Air inlet: an open-top box on the left. The cone inside guides the air into the blades.
    const inlet = -apart;
    draw.box({ from: inlet, to: inlet + 1.5, half: 1.35, top: 1.05, ribs: 4 }, 30);
    draw.layer(31);
    draw.round([[inlet, 1.12], [inlet + 1.1, .55], [inlet + 1.5, .5]]);
    draw.layer(34);
    draw.round([[inlet - .08, 0], [inlet - .08, .92], [inlet, .92]]);
    draw.layer(35);
    for (const [up, out] of [[0, 0], [.42, -.42], [-.42, .42]]) {
      draw.round([[inlet - .42, 0], [inlet - .42, .15], [inlet - .08, .15]], { up, out });
    }
  },
};


/* ========== 2. The gas compressor ========== */

const compressor = {
  view: { side: .84, down: .33, middle: 1.2 },

  // A wheel: the open eye the gas goes in through, a curved cover, then the rim it comes out of
  wheel: [[0, .26], [0, .56], [.1, .58, 0], [.22, .67, 0], [.3, .79, 0], [.34, .92], [.46, .92], [.46, 0]],

  build(draw, open, spin) {
    const slide = open * 2.45;          // how far the shaft comes out
    const cover = -open * 3.05;         // where the round cover is
    const long = 3;                     // length of the body

    // Body: a thick barrel with a ring at each end, hollow inside
    if (open > .01) {
      draw.layer(2);
      draw.round([[0, .98], [.9, .98], [1.8, .98], [2.8, .98], [2.8, 0]], { inside: true });
    }
    draw.layer(4);
    draw.round([[0, .98], [0, 1.3], [.32, 1.3], [.32, 1.22], [long - .32, 1.22], [long - .32, 1.3], [long, 1.3]]);

    // Feet: four at each end, in the shape of an X. Two point up, for lifting.
    for (const x of [0, long - .32]) {
      for (const [right, up] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
        const foot = [[.36, 1.249], [.82, 1.62], [1.44, 1.62], [1.44, 1.46], [1.265, .3], [.92, .92]];
        draw.layer(draw.facesYou(Math.atan2(right, up)) ? 5 : 1);
        draw.prism(foot.map(([a, b]) => [a * right, b * up]), x, x + .32, 2);
      }
    }

    // Pipe connections: gas comes in on one side and leaves on the other
    draw.layer(1);
    draw.nozzle(1.4, -1);
    draw.layer(5);
    draw.nozzle(1.6, 1);

    // Shaft with three wheels. What is still inside the body goes behind it, what is out goes in front.
    if (open > .01) {
      const depth = x => draw.layer(x < 0 ? 6 : 3);
      for (let x = cover; x < 2.8; x += .2) {
        depth(x + .1);
        draw.round([[x, .2], [x + .2, .2]], { circles: false });
      }
      for (let n = 0; n < 3; n++) {
        const start = .62 + n * .7 - slide;
        const shape = this.wheel.map(([x, ...rest]) => [x + start, ...rest]);
        for (let i = 0; i < shape.length - 1; i++) {
          depth((shape[i][0] + shape[i + 1][0]) / 2);
          draw.round([shape[i], shape[i + 1]], { x: start });
        }
        depth(start);
        for (let i = 0; i < 11; i++) {
          const angle = i / 11 * TURN + spin;
          draw.line(draw.place(start, .27, angle), draw.place(start, .55, angle - .3), start - .01);
        }
        depth(start + .4);
        for (let i = 0; i < 22; i++) {
          const angle = i / 22 * TURN + spin;
          if (draw.facesYou(angle)) draw.line(draw.place(start + .35, .92, angle), draw.place(start + .45, .92, angle + .1), start - .01);
        }
      }
    }

    // Round cover with a ring of bolts, and the end of the shaft
    draw.layer(7);
    draw.round([[cover - .14, 0], [cover - .14, .36], [cover - .14, .8], [cover - .14, .96], [cover, .96]]);
    draw.layer(8);
    for (let n = 0; n < 14; n++) {
      const angle = n / 14 * TURN;
      draw.bolt((up, out) => draw.spot(cover - .14, .6 * Math.cos(angle) + up, .6 * Math.sin(angle) + out), .055);
    }
    draw.round([[cover - .62, 0], [cover - .62, .12], [cover - .42, .12], [cover - .42, .22], [cover - .3, .32, 0], [cover - .14, .36]]);
  },
};


function startEngine(canvas) {

  /* ========== 3. Drawing ========== */

  const machine = canvas.dataset.machine === 'compressor' ? compressor : turbine;
  const pen = canvas.getContext('2d');
  let w = 0, h = 0;   // size of the canvas

  function build(open, spin) {
    const tools = makeTools(machine.view);
    machine.build(tools, open, spin);
    return tools.pieces;
  }

  // The space the machine takes up: [left, top, right, bottom]. Measured once, closed and fully open.
  const [closed, opened] = [0, 1].map(open => {
    const points = build(open, 0).flatMap(piece => piece.points);
    const xs = points.map(point => point[0]), ys = points.map(point => point[1]);
    return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
  });

  function paint(open, spin) {
    const [left, top, right, bottom] = closed.map((edge, i) => edge + (opened[i] - edge) * open);
    const scale = Math.min(w / (right - left), h / (bottom - top)) * .88;
    const across = ([x]) => w / 2 + (x - (left + right) / 2) * scale;
    const down = ([, y]) => h / 2 + (y - (top + bottom) / 2) * scale;

    const colors = getComputedStyle(canvas);
    pen.clearRect(0, 0, w, h);
    paintPieces(pen, build(open, spin), { across, down, back: colors.backgroundColor, ink: colors.color });
  }


  /* ========== 4. Moving with the scroll ========== */

  const lessMovement = matchMedia('(prefers-reduced-motion: reduce)');
  const limit = number => Math.max(0, Math.min(1, number));                 // keeps a number between 0 and 1
  const smooth = number => limit(number) ** 2 * (3 - 2 * limit(number));    // starts and stops gently

  let shown = 0;       // how far through the movement the drawing is now, 0 to 1
  let nextFrame = 0;   // the frame we are waiting for, or 0 when resting
  let lastFrame = 0;
  let inView = false;

  // 0 when the drawing comes in at the bottom of the screen, 1 when it leaves at the top
  function progress() {
    if (lessMovement.matches) return .5;   // stays open and still for people who asked for less movement
    const box = canvas.getBoundingClientRect();
    return limit((innerHeight - box.top) / (innerHeight + box.height));
  }

  // Follows the scroll a little late, so the parts glide instead of jumping
  function frame(time) {
    const goal = progress();
    shown += (goal - shown) * (1 - Math.exp(-Math.min(50, time - lastFrame) / 110));
    lastFrame = time;
    const arrived = Math.abs(goal - shown) < .0004;
    if (arrived || lessMovement.matches) shown = goal;
    // Closed when it comes into view, open in the middle of the screen, closed again as it leaves
    paint(smooth((shown - .22) / .24) * (1 - smooth((shown - .64) / .26)), shown * 4);
    nextFrame = arrived || !inView ? 0 : requestAnimationFrame(frame);
  }

  function wake() {
    if (nextFrame || !w || !inView) return;
    lastFrame = performance.now();
    nextFrame = requestAnimationFrame(frame);
  }

  new ResizeObserver(() => {
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    const sharp = Math.min(2, devicePixelRatio);
    canvas.width = w * sharp;
    canvas.height = h * sharp;
    pen.scale(sharp, sharp);
    pen.lineJoin = pen.lineCap = 'round';
    wake();
  }).observe(canvas);

  // Rests while it is off the screen
  new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    wake();
  }, { rootMargin: '100px' }).observe(canvas);

  addEventListener('scroll', wake, { passive: true });
  lessMovement.addEventListener('change', wake);
}

document.querySelectorAll('.engine[data-machine]').forEach(startEngine);
