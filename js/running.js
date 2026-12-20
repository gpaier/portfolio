/*
  RUNNING: the gas turbine that runs at the top of the Solar Turbines page.
  Loaded by projects/solar-turbines.html only.

  How it works
    It is a side view of a turbine, cut in half. The shaft and blades spin, and streaks of air move through.
    It speeds up when you first see it, and the button under it stops and starts it.
    For people who asked for less movement it stays still until they press the button.
    It is a simple drawing of how any gas turbine works, not a real model.

    "x" runs from left to right, in no particular unit. Heights are measured from the middle of the shaft.

  1. Shape       change these lists to change the turbine
  2. Drawing
  3. Running     speed, air and the button
*/

function runTurbine(figure) {
  const canvas = figure.querySelector('canvas');
  const button = figure.querySelector('button');
  const pen = canvas.getContext('2d');

  /* ========== 1. Shape ========== */

  // Lists of [x, height]. The air flows between the core (the part that spins) and the housing.
  const HOUSING = [[-.8, 1.72], [.3, 1.34], [1, 1.2], [4.1, .98], [4.65, 1.32], [6, 1.32], [6.5, 1.08], [8.1, 1.3], [9.1, 1.56], [10.4, 1.7]];
  const NOSE = .15;   // where the core starts, with a round nose up to x = 1
  const CORE = [[1, .55], [4.1, .78], [4.7, .6], [6, .6], [6.5, .74], [8, .74], [8.9, .22], [10.4, .2]];

  // Rows of blades that spin. The compressor has many small ones, the turbine a few big ones.
  const ROWS = [
    ...[0, 1, 2, 3, 4, 5, 6, 7].map(n => ({ x: 1.2 + n * .37, wide: .2, count: 26, twist: .09 })),
    ...[0, 1, 2].map(n => ({ x: 6.75 + n * .52, wide: .28, count: 22, twist: -.11 })),
  ];

  // How fast the air moves at each x: slower as it is squeezed, then fast once it is hot
  const AIR = [[-.8, 1.7], [1, 1.9], [4.1, 1], [5, 1.2], [6.2, 2.6], [8.2, 3.2], [10.4, 2.4]];

  // How hot it is, from 0 to 1. Hotter air is drawn brighter.
  const HEAT = [[-.8, 0], [1, 0], [4.1, .3], [4.9, .4], [5.4, 1], [6.5, 1], [8.2, .5], [10.4, .3]];

  const LABELS = [[.1, 'Air in'], [2.5, 'Squeeze'], [5.3, 'Burn'], [7.3, 'Spin'], [9.5, 'Exhaust']];

  const START = -.8, END = 10.4;         // where the air comes in and leaves
  const TOP = -2, BOTTOM = 2.3;          // the top and bottom of the drawing, with room for the labels

  // Reads one of the lists above at any x, with a smooth curve from point to point
  function at(list, x) {
    const next = list.findIndex(point => point[0] >= x);
    if (next < 1) return next ? list.at(-1)[1] : list[0][1];
    const [fromX, from] = list[next - 1], [toX, to] = list[next];
    const part = (x - fromX) / (toX - fromX);
    return from + (to - from) * part * part * (3 - 2 * part);
  }

  const housing = x => at(HOUSING, x);
  const core = x => x < 1 ? CORE[0][1] * Math.sqrt(Math.max(0, 1 - ((1 - x) / (1 - NOSE)) ** 2)) : at(CORE, x);


  /* ========== 2. Drawing ========== */

  let w = 0, h = 0;      // size of the canvas
  let spin = 0;          // how far the shaft has turned
  let clock = 0;         // makes the flames flicker

  // Every bit of air: where it is, how far between core and housing, and which half it is in
  const air = Array.from({ length: 260 }, (_, i) => ({
    x: START + Math.random() * (END - START),
    lane: .08 + Math.random() * .84,
    side: i % 2 ? 1 : -1,
  }));

  function paint(speed) {
    const colors = getComputedStyle(canvas);
    const back = colors.backgroundColor, ink = colors.color, bright = colors.getPropertyValue('--paper');
    const size = Math.min(w / (END - START), h / (BOTTOM - TOP));   // pixels per unit
    const X = x => w / 2 + (x - (START + END) / 2) * size;
    const Y = y => h / 2 + (y - (TOP + BOTTOM) / 2) * size;
    const thin = Math.min(1, .5 + size / 200);   // thinner lines when the drawing is small

    // Draws a shape or a line through [x, height] points
    function shape(points, { fill, line, close = true, alpha = 1, thick = 1.1 } = {}) {
      pen.beginPath();
      for (const [x, y] of points) pen.lineTo(X(x), Y(y));
      if (close) pen.closePath();
      pen.globalAlpha = alpha;
      pen.lineWidth = thick * thin;
      if (fill) { pen.fillStyle = fill; pen.fill(); }
      if (line) { pen.strokeStyle = line; pen.stroke(); }
      pen.globalAlpha = 1;
    }

    // Points along the core or the housing, from left to right
    const curve = (height, from, to, side, extra = 0) =>
      Array.from({ length: 161 }, (_, i) => from + i / 160 * (to - from)).map(x => [x, side * (height(x) + extra)]);

    const fire = Math.max(0, Math.min(1, (speed - .4) / .35));   // the fuel lights once the shaft is fast enough
    pen.clearRect(0, 0, w, h);

    for (const side of [-1, 1]) {
      // Blades that stay still, between the rows that spin
      for (const { x, wide } of ROWS) {
        const still = x - wide * .5 - .085;
        shape([[still, side * (core(still) + .03)], [still, side * housing(still)]], { line: ink, close: false, alpha: .55 });
      }

      // Combustor: a can with holes in it, and a fuel pipe that comes in through the housing
      const can = [[4.82, .84], [4.82, 1.08], [5, 1.18], [5.8, 1.16], [6.2, 1], [6.2, .88], [5.8, .76], [5, .74]];
      shape(can.map(([x, y]) => [x, y * side]), { line: ink, alpha: .8 });
      shape([[4.62, side * 1.74], [4.62, side * .96], [4.82, side * .96]], { line: ink, close: false, thick: 2.5 });

      // Flame: three shapes inside each other, the smallest is the brightest
      for (const [part, alpha] of [[1, .22], [.72, .4], [.42, .95]]) {
        const flicker = 1 + .09 * Math.sin(clock * 19 + part * 5 + side) + .06 * Math.sin(clock * 31 + part * 9);
        const long = 1.22 * part * flicker * fire, half = .165 * Math.sqrt(part) * fire;
        pen.beginPath();
        pen.moveTo(X(4.84), Y(side * .96));
        pen.bezierCurveTo(X(4.9), Y(side * .96 - half * 1.7), X(4.84 + long * .6), Y(side * .96 - half), X(4.84 + long), Y(side * .955));
        pen.bezierCurveTo(X(4.84 + long * .6), Y(side * .96 + half), X(4.9), Y(side * .96 + half * 1.7), X(4.84), Y(side * .96));
        pen.globalAlpha = alpha;
        pen.fillStyle = bright;
        pen.fill();
        pen.globalAlpha = 1;
      }
    }

    // Core: one smooth shape from the nose to the end of the shaft, with the coupling that drives the next machine
    shape([...curve(core, NOSE, 10, -1), ...curve(core, NOSE, 10, 1).reverse()], { fill: back, line: ink });
    shape([[10, -.42], [10.16, -.42], [10.16, .42], [10, .42]], { fill: back, line: ink });

    // Lines on the bare shaft and the coupling, so you can see them turn
    for (let n = 0; n < 8; n++) {
      const angle = n / 8 * Math.PI * 2 + spin;
      if (Math.sin(angle) < .1) continue;
      const y = Math.cos(angle);
      shape([[4.75, y * .6], [5.95, y * .6]], { line: ink, close: false, alpha: .5 });
      shape([[9, y * .21], [10, y * .2]], { line: ink, close: false, alpha: .5 });
      shape([[10, y * .42], [10.16, y * .42]], { line: ink, close: false });
    }

    // Blades that spin. Only the half facing you is drawn, the nearest ones last.
    for (const { x, wide, count, twist } of ROWS) {
      const root = core(x), tip = housing(x) - .03;
      const angles = Array.from({ length: count }, (_, n) => (n / count * Math.PI * 2 + spin) % (Math.PI * 2));
      for (const angle of angles.filter(a => a < Math.PI).sort((a, b) => Math.sin(a) - Math.sin(b))) {
        const front = Math.cos(angle - twist), rear = Math.cos(angle + twist);
        shape([[x - wide / 2, root * front], [x - wide / 2, tip * front], [x + wide / 2, tip * rear], [x + wide / 2, root * rear]],
          { fill: back, line: ink, thick: .9 });
      }
    }

    // Air: short streaks that follow the curve of the passage. Faster air leaves a longer streak.
    for (const { x, lane, side } of air) {
      const y = x => side * (core(x) + lane * (housing(x) - core(x)));
      const long = at(AIR, x) * .085 * speed;
      const heat = at(HEAT, x) * fire;
      const edge = Math.min(1, (x - START) / .5, (END - x) / 1.2);   // fades in and out at the ends
      shape([[x - long, y(x - long)], [x - long / 2, y(x - long / 2)], [x, y(x)]],
        { line: heat > .35 ? bright : ink, close: false, alpha: Math.max(0, edge) * speed * (.55 + .45 * heat), thick: 1.4 + heat });
    }

    // Housing: solid metal, cut through at the top and bottom, with the flanges where its pieces bolt together
    for (const side of [-1, 1]) {
      shape([...curve(housing, .3, 9, side, .02), ...curve(housing, .3, 9, side, .14).reverse()], { fill: ink });
      for (const x of [.36, 4.3, 6.3, 8.35]) {
        const y = housing(x);
        shape([[x - .07, side * y], [x + .07, side * y], [x + .07, side * (y + .27)], [x - .07, side * (y + .27)]], { fill: ink });
      }
    }

    pen.font = `500 ${w < 600 ? 12 : 16}px ${colors.fontFamily}`;
    pen.textAlign = 'center';
    pen.fillStyle = bright;
    for (const [x, text] of LABELS) pen.fillText(text, X(x), h - (w < 600 ? 12 : 20));
  }


  /* ========== 3. Running ========== */

  let on = !matchMedia('(prefers-reduced-motion: reduce)').matches;
  let started = on;         // false until the button is pressed, for people who asked for less movement
  let speed = on ? 0 : 1;   // 0 is stopped, 1 is full speed. The still version shows it mid-run.
  let nextFrame = 0;        // the frame we are waiting for, or 0 when resting
  let lastFrame = 0;
  let inView = false;

  function frame(time) {
    const step = Math.min(.05, (time - lastFrame) / 1000);   // seconds since the last frame
    lastFrame = time;
    speed += ((on ? 1 : 0) - speed) * (1 - Math.exp(-step / .9));   // heavy parts speed up and slow down gently
    if (!on && speed < .01) speed = 0;

    spin += step * speed * 3.2;
    clock += step;
    for (const bit of air) {
      bit.x += at(AIR, bit.x) * speed * step;
      if (bit.x > END) bit.x = START;
    }
    paint(speed);
    nextFrame = inView && speed ? requestAnimationFrame(frame) : 0;
  }

  function wake() {
    if (nextFrame || !started || !inView || !w) return;
    lastFrame = performance.now();
    nextFrame = requestAnimationFrame(frame);
  }

  button.hidden = false;
  const label = () => { button.textContent = on ? 'Stop the turbine' : 'Start the turbine'; };
  label();
  button.addEventListener('click', () => {
    on = !on;
    started = true;
    label();
    wake();
  });

  new ResizeObserver(() => {
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    const sharp = Math.min(2, devicePixelRatio);
    canvas.width = w * sharp;
    canvas.height = h * sharp;
    pen.scale(sharp, sharp);
    pen.lineJoin = pen.lineCap = 'round';
    paint(speed);
    wake();
  }).observe(canvas);

  // Rests while it is off the screen
  new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    wake();
  }).observe(canvas);
}

document.querySelectorAll('.running').forEach(runTurbine);
