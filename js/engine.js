/*
  ENGINE: the two 3D line drawings on the Solar Turbines page, a gas turbine and a gas compressor.
  Loaded by projects/solar-turbines.html only. The turbine running at the top of that page is js/running.js.

  How it works
    Scrolling spins the shaft, opens the machine up in the middle of the screen, then closes it again.
    The turbine lifts the top half of its casing. The compressor slides its shaft out of the body.
    Both are simplified from pictures of the Titan 350 and the C75. They are not exact.

    Every surface is cut into small flat pieces, each filled with the background color. The far ones are
    drawn first, so near pieces hide the lines of the ones behind them.

    Directions: "x" runs down the shaft from left to right, "up" is up, and "out" is towards you.
    Sizes have no unit.

  To use it: <canvas class="engine" data-machine="turbine"> or data-machine="compressor".

  1. The gas turbine
  2. The gas compressor
  3. Shapes             the tools both machines are built with
  4. Drawing            fitting the machine to the canvas and painting it
  5. Moving with the scroll
*/

const SIDES = 40;          // how many flat pieces go around a round part
const TURN = Math.PI * 2;  // one full circle, in radians
const BOTTOM = { start: TURN / 4, turn: TURN / 2 };   // the lower half of a round part
const TOP = { start: -TURN / 4, turn: TURN / 2 };     // the upper half

/*
  Outlines are lists of [x, radius] points. Spinning one around the shaft makes the part.
  Every point draws a circle, except those with a 0 at the end.

  The drawing goes from back to front in layers. draw.layer(5) means "what comes next goes on layer 5",
  and higher layers cover lower ones.

  open is how far the machine has opened, from 0 to 1. spin is how far the shaft has turned.
*/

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


/* ========== 3. Shapes ========== */

function makeTools({ side, down, middle }) {
  const cosSide = Math.cos(side), sinSide = Math.sin(side);
  const cosDown = Math.cos(down), sinDown = Math.sin(down);

  const pieces = [];   // each is { points, lines, strong, layer, x, near }. "lines" are the edges that get drawn.
  let layer = 0;

  // Where a point lands: [across, down, near]. "near" is how close it is to you.
  function spot(x, up, out) {
    const toward = out * cosSide - (x - middle) * sinSide;
    const across = (x - middle) * cosSide + out * sinSide;
    const near = toward * cosDown + up * sinDown;
    const zoom = 1 + near * .022;   // nearer things are a little bigger
    return [across * zoom, (toward * sinDown - up * cosDown) * zoom, near];
  }

  // The same, from a distance and an angle around the shaft
  const place = (x, radius, angle, up = 0, out = 0) =>
    spot(x, up + radius * Math.cos(angle), out + radius * Math.sin(angle));

  // True if that side of a round part is turned towards you
  const facesYou = angle => Math.cos(angle) * sinDown + Math.sin(angle) * cosSide * cosDown > 0;

  // Size of a flat shape on the screen. Above zero when its points go around clockwise.
  const area = points => points.reduce((sum, [x, y], i) => {
    const [nextX, nextY] = points[(i + 1) % points.length];
    return sum + x * nextY - nextX * y;
  }, 0);

  // Inside a layer, pieces further right go first, then the ones further from you
  function add(points, lines, strong = true, x = 0) {
    const near = points.reduce((sum, point) => sum + point[2], 0) / points.length;
    pieces.push({ points, lines, strong, layer, x, near });
  }

  // A closed outline, as a list of lines
  const outline = corners => corners.map((corner, i) => [corner, corners[(i + 1) % corners.length]]);

  const line = (from, to, x) => add([from, to], [[from, to]], false, x);

  /*
    Spins an outline around the shaft.
      start, turn   where it starts and how far it goes around (a half, or all the way)
      up, out       moves it off the shaft
      inside        draws the inside of a hollow part instead of the outside
      circles       false leaves out the circles
      x             sorts the whole part as one, instead of strip by strip
      at            replaces the way points are placed, for parts that do not follow the shaft
  */
  function round(shape, { start = 0, turn = TURN, up = 0, out = 0, inside = false, circles = true, x, at } = {}) {
    const sides = Math.round(SIDES * turn / TURN);
    const whole = turn === TURN;
    const put = at || (([along, radius], angle) => place(along, radius, angle, up, out));

    for (let n = 0; n < shape.length - 1; n++) {
      const from = shape[n], to = shape[n + 1];
      const strip = Array.from({ length: sides + 1 }, (_, i) => {
        const angle = start + i / sides * turn;
        return [put(from, angle), put(to, angle)];
      });
      const quads = Array.from({ length: sides }, (_, i) => [strip[i][0], strip[i][1], strip[i + 1][1], strip[i + 1][0]]);
      const seen = quads.map(quad => inside ? area(quad) < 0 : area(quad) > 0);
      const seenAt = i => whole ? seen[(i + sides) % sides] : seen[i];

      quads.forEach((quad, i) => {
        if (!seen[i]) return;
        const [a, b, c, d] = quad;
        const lines = [];
        if (circles && from[1] && from[2] !== 0) lines.push([a, d]);
        if (circles && to[1] && to[2] !== 0) lines.push([b, c]);
        if (!seenAt(i - 1)) lines.push([a, b]);   // the outer edge, where the part curves away
        if (!seenAt(i + 1)) lines.push([d, c]);
        add(quad, lines, true, x ?? (from[0] + to[0]) / 2);
      });
    }
  }

  // The flat edge you see along a casing that is cut in half. side is 1 for the edge near you, -1 for the far one.
  function cutEdge(outer, inner, side) {
    const points = [...outer.map(([x, radius]) => spot(x, 0, side * radius)),
      ...inner.map(([x, radius]) => spot(x, 0, side * radius)).reverse()];
    add(points, outline(points), true, -9);
  }

  // The flat half ring at the left end of that casing
  function endRing([x, outer], [, inner], { start, turn, up }) {
    const angles = Array.from({ length: SIDES / 2 + 1 }, (_, i) => start + i / (SIDES / 2) * turn);
    const points = [...angles.map(angle => place(x, outer, angle, up)),
      ...angles.map(angle => place(x, inner, angle, up)).reverse()];
    add(points, outline(points), true, -9);
  }

  // A ring of blades. Each is a flat piece, twisted a little so it can push the air.
  function blades({ x, count, root, reach, wide, twist, spin }) {
    for (let n = 0; n < count; n++) {
      const angle = n / count * TURN + spin;
      const corners = [
        place(x - wide / 2, root, angle - twist * .5), place(x - wide / 2, reach, angle - twist),
        place(x + wide / 2, reach, angle + twist), place(x + wide / 2, root, angle + twist * .5),
      ];
      add(corners, outline(corners), false, x);
    }
  }

  // A short square pipe that stands on a round part
  function pipe(x, from, to, angle, up) {
    const size = .06;
    const square = radius => [[-size, -size], [size, -size], [size, size], [-size, size]]
      .map(([along, across]) => place(x + along, radius, angle + across / radius, up));
    const low = square(from), high = square(to);
    const turns = Math.sign(area(high));
    for (let i = 0; i < 4; i++) {
      const next = (i + 1) % 4;
      const wall = [low[i], low[next], high[next], high[i]];
      add(wall, [[low[i], high[i]], [low[next], high[next]]], false);
    }
    if (turns) add(high, outline(high), false, -1);
  }

  // A flat shape with thickness. corners are [out, up]. The last sides touch another part, so they are skipped.
  function prism(corners, from, to, skip) {
    const front = corners.map(([out, up]) => spot(from, up, out));
    const back = corners.map(([out, up]) => spot(to, up, out));
    const turns = Math.sign(area(front));
    for (let i = 0; i < corners.length - skip; i++) {
      const next = (i + 1) % corners.length;
      const wall = [front[i], front[next], back[next], back[i]];
      if (Math.sign(area(wall)) === -turns) add(wall, outline(wall), true, from);
    }
    add(front, outline(front), true, from - .01);
  }

  // A box that is open at the top and round at the bottom. It uses four layers, starting at "first".
  // Put what is inside on the second one.
  function box({ from, to, half, top, ribs }, first) {
    const curve = Array.from({ length: 13 }, (_, i) => [-half * Math.cos(i / 24 * TURN), -half * Math.sin(i / 24 * TURN)]);
    const corners = [[-half, top], ...curve, [half, top]];
    const front = corners.map(([out, up]) => spot(from, up, out));
    const back = corners.map(([out, up]) => spot(to, up, out));
    const turns = Math.sign(area(front));
    const walls = front.slice(1).map((point, i) => [front[i], point, back[i + 1], back[i]]);
    const outside = walls.map(wall => Math.sign(area(wall)) === -turns);

    layer = first;
    add(back, outline(back));
    walls.forEach((wall, i) => {
      layer = outside[i] ? first + 2 : first;
      const lines = [[wall[0], wall[1]], [wall[3], wall[2]]];
      if (i && outside[i] !== outside[i - 1]) lines.push([wall[0], wall[3]]);
      add(wall, lines);
    });
    layer = first + 2;
    add(front, outline(front));

    // The rim around the opening, then the ribs on the side near you
    layer = first + 3;
    const corner = (grow, x, out) => spot(x ? to + grow : from - grow, top, (out ? 1 : -1) * (half + grow));
    const ring = grow => [corner(grow, 0, 0), corner(grow, 0, 1), corner(grow, 1, 1), corner(grow, 1, 0)];
    const wide = ring(.1), narrow = ring(-.02);
    for (let i = 0; i < 4; i++) {
      const next = (i + 1) % 4;
      add([wide[i], wide[next], narrow[next], narrow[i]], [[wide[i], wide[next]], [narrow[i], narrow[next]]]);
    }
    for (let n = 0; n < ribs; n++) {
      const up = top - .4 - n * .32;
      line(spot(from + .25, up, half), spot(to - .25, up, half));
    }
  }

  // A pipe connection on the side of the compressor. It starts on the curve of the body and ends in a flange.
  function nozzle(x, side) {
    const shape = [[0, .72], [1.75, .72], [1.75, .96], [1.95, .96], [1.95, .58], [1.95, 0]];
    round(shape, {
      x,
      at: ([far, radius], angle) => {
        const up = radius * Math.sin(angle) * side;
        return spot(x + radius * Math.cos(angle), up, side * (far || Math.sqrt(1.22 ** 2 - up ** 2)));
      },
    });
    for (let n = 0; n < 12 && side > 0; n++) {
      const angle = (n + .5) / 12 * TURN;
      bolt((a, b) => spot(x + .77 * Math.cos(angle) + a, .77 * Math.sin(angle) + b, 1.95), .055, x - .01);
    }
  }

  // A bolt head: a small circle on a flat face
  function bolt(at, size, x = -9) {
    const points = Array.from({ length: 8 }, (_, i) => at(size * Math.cos(i / 8 * TURN), size * Math.sin(i / 8 * TURN)));
    add(points, outline(points), false, x);
  }

  return {
    pieces, spot, place, facesYou, line, round, cutEdge, endRing, blades, pipe, prism, box, nozzle, bolt,
    layer: number => { layer = number; },
  };
}


function startEngine(canvas) {

  /* ========== 4. Drawing ========== */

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

    const pieces = build(open, spin);
    pieces.sort((a, b) => a.layer - b.layer || b.x - a.x || a.near - b.near);

    const colors = getComputedStyle(canvas);
    const back = colors.backgroundColor, ink = colors.color;
    pen.clearRect(0, 0, w, h);
    pen.fillStyle = back;
    for (const { points, lines, strong } of pieces) {
      pen.beginPath();
      for (const point of points) pen.lineTo(across(point), down(point));
      pen.closePath();
      pen.fill();
      pen.strokeStyle = back;   // closes the hairline gaps between neighboring pieces
      pen.lineWidth = .6;
      pen.stroke();

      if (!lines.length) continue;
      pen.beginPath();
      for (const [from, to] of lines) {
        pen.moveTo(across(from), down(from));
        pen.lineTo(across(to), down(to));
      }
      pen.strokeStyle = ink;
      pen.globalAlpha = strong ? 1 : .8;
      pen.lineWidth = strong ? 1.1 : .8;
      pen.stroke();
      pen.globalAlpha = 1;
    }
  }


  /* ========== 5. Moving with the scroll ========== */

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
