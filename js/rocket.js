/*
  ROCKET: the line drawing of a rocket in flight at the top of the High power rocketry page,
  and a smaller one for High power rocketry in the Projects list on the home page.
  Loaded by projects/high-power-rocketry.html and index.html, after js/shapes.js, which has the tools it is built with.

  How it works
    The motor lights, then the rocket flies while it turns slowly. The rocket itself stays in place:
    air rushing past makes it look like it is moving.
    The button in the corner stops and starts the motor.
    For people who asked for less movement it is a still picture until they press the button.

    The home page's drawing is calmer: the motor has burned out, and the rocket coasts upward
    through slower air. It has no button, so for people who asked for less movement it stays still.

    The length, width and motor size are the kit's real ones. The other proportions are measured from photos.

    "x" runs from the tail (0) to the tip of the nose, and is below 0 behind the rocket.
    The body is 1 from its middle to its outside, which is 1.55 inches on the real one.

  1. The rocket      change these numbers to change its shape
  2. Building it
  3. Air
  4. Drawing
  5. Flying
*/

/* ========== 1. The rocket ========== */

const JOINT = 15.3;      // where the two body tubes meet
const NOSE = 28.1;       // where the nose cone starts
const TIP = 36.1;        // the end of the nose cone
const MOTOR_TUBE = .53;  // radius of the tube in the middle that holds the motor

// One fin, as [x, distance from the middle], starting at the tail end of the body
const FIN = [[.26, 1], [.86, 3], [3.3, 3], [5.45, 1]];
const FIN_HALF = .08;    // half of its thickness
const BEVEL = .3;        // how far the sanded edge reaches in
const FINS = 4;

const STRIPES = 12;      // thin lines along the body, so you can see it turn

// The direction you look from. See makeTools in js/shapes.js.
const ROCKET_VIEW = { side: .5, down: .2, middle: TIP / 2 };

// The nose cone: a long curve from the body to a point
const CONE = Array.from({ length: 15 }, (_, i) => {
  const part = i / 14;   // 0 at the body, 1 at the tip
  return [NOSE + part * (TIP - NOSE), 1 - part ** 2.1, 0];
});


/* ========== 2. Building it ========== */

// The layers go from back to front: fins on the far side, the body, its outline and stripes, fins on the near side, the tail
function buildRocket(draw, spin) {
  // A point on a fin. aside is how far it is from the middle of the fin's thickness.
  const onFin = ([x, radius], angle, aside) =>
    draw.spot(x, radius * Math.cos(angle) - aside * Math.sin(angle), radius * Math.sin(angle) + aside * Math.cos(angle));

  // The flat part of the fin, inside its beveled edges
  const [back, backTip, frontTip, front] = FIN;
  const flat = [[back[0] + BEVEL, back[1]], [backTip[0] + BEVEL, backTip[1] - BEVEL],
    [frontTip[0] - BEVEL * .6, frontTip[1] - BEVEL], [front[0] - BEVEL * 1.5, front[1]]];

  for (let n = 0; n < FINS; n++) {
    const angle = n / FINS * TURN + spin;
    draw.layer(draw.facesYou(angle) ? 3 : 0);
    const edge = FIN.map(point => onFin(point, angle, 0));
    for (const side of [-1, 1]) {
      const face = flat.map(point => onFin(point, angle, side * FIN_HALF));
      const seen = points => Math.sign(turnsRight(points)) === -side;   // false if it is turned away from you
      for (const i of [0, 1, 2]) {
        const bevel = [edge[i], edge[i + 1], face[i + 1], face[i]];
        if (seen(bevel)) draw.add(bevel, [], false, 1);
      }
      if (seen(face)) draw.add(face, [[face[0], face[1]], [face[1], face[2]], [face[2], face[3]]], false, .9);
    }
    // The outline of the fin, on top of both sides
    for (const i of [0, 1, 2]) draw.add([edge[i], edge[i + 1]], [[edge[i], edge[i + 1]]], true, .5);
  }

  // Body and nose cone. Only the points without a 0 at the end draw a circle.
  const body = [[0, 1], [JOINT, 1], [NOSE, 1], ...CONE.slice(1)];
  draw.layer(1);
  draw.round(body, { smooth: 56 });

  // The outline of the body: at each point along it, the two places furthest from its middle line on the screen
  draw.layer(2);
  const [tailX, tailY] = draw.spot(0, 0, 0), [tipX, tipY] = draw.spot(TIP, 0, 0);
  const off = ([x, y]) => (tipX - tailX) * (y - tailY) - (tipY - tailY) * (x - tailX);
  const sides = body.map(([x, radius]) => {
    const circle = Array.from({ length: 90 }, (_, i) => draw.place(x, radius, i / 90 * TURN)).sort((a, b) => off(a) - off(b));
    return [circle[0], circle.at(-1)];
  });
  for (let i = 1; i < sides.length; i++) {
    for (const side of [0, 1]) {
      const from = sides[i - 1][side], to = sides[i][side];
      draw.add([from, to], [[from, to]]);
    }
  }

  // Stripes, on the side turned towards you
  for (let n = 0; n < STRIPES; n++) {
    const angle = (n + .5) / STRIPES * TURN + spin;
    for (let i = 1; i < body.length; i++) {
      const [x, radius] = body[i - 1], [nextX, nextRadius] = body[i];
      const at = (x, radius, aside) => draw.place(x, radius, angle + aside);
      const patch = [at(x, radius, -.02), at(nextX, nextRadius, -.02), at(nextX, nextRadius, .02), at(x, radius, .02)];
      if (turnsRight(patch) > 0) draw.line(at(x, radius, 0), at(nextX, nextRadius, 0), x);
    }
  }

  // The open tail, with the motor tube in the middle
  draw.layer(4);
  for (const [radius, strong] of [[1, true], [.92, false], [MOTOR_TUBE, true], [MOTOR_TUBE - .05, false]]) {
    const circle = Array.from({ length: 56 }, (_, i) => draw.place(0, radius, i / 56 * TURN));
    draw.add(circle, draw.outline(circle), strong, radius);   // the biggest circle is drawn first
  }
}

// Above zero when the points go around clockwise on the screen
function turnsRight(points) {
  return points.reduce((sum, [x, y], i) => {
    const [nextX, nextY] = points[(i + 1) % points.length];
    return sum + x * nextY - nextX * y;
  }, 0);
}


/* ========== 3. Air ========== */

const AIR_FROM = TIP + 9, AIR_TO = -16;   // where the air comes in, ahead of the nose, and where it leaves
const AIR_REACH = 8;                      // how far out from the rocket you see the air move
const AIR_SPEED = 30;
const COAST = .35;                        // how fast the home page's rocket flies, from 0 to 1

const between = (from, to) => from + Math.random() * (to - from);
const keep = number => Math.max(0, Math.min(1, number));   // keeps a number between 0 and 1

// Every streak of air: where it is, how far from the middle line before it meets the rocket, and its angle around it
const wind = Array.from({ length: 90 }, (_, i) => ({
  x: AIR_TO + (i + Math.random()) / 90 * (AIR_FROM - AIR_TO),
  far: between(.15, AIR_REACH),
  angle: Math.random() * TURN,
}));

// How wide the rocket is at any x. Behind the tail, the air closes in again.
function bodyAt(x) {
  if (x > TIP) return 0;
  if (x > NOSE) return 1 - ((x - NOSE) / (TIP - NOSE)) ** 2.1;
  return x > 0 ? 1 : Math.exp(x / 5);
}

// Air cannot go through the rocket, so it spreads out around the nose and follows the body
const pushed = (far, x) => Math.hypot(far, bodyAt(x) * 1.12);


/* ========== 4. Drawing ========== */

// card is true for the home page's smaller, calmer drawing
function startRocket(canvas, button, card = false) {
  const pen = canvas.getContext('2d');
  let w = 0, h = 0;        // size of the canvas
  let climb = 0;           // how much the nose points up
  let edges = null;        // the space it takes up: left, right, top and bottom

  let spin = .35;          // how far the rocket has turned
  let clock = 0;           // makes the flame flicker
  let fire = 0;            // the motor: 0 is off, 1 is full power
  let speed = 0;           // how fast it flies: 0 is still, 1 is full speed

  // Turns a point so the nose points up
  const tilt = ([x, y]) => [x * Math.cos(climb) + y * Math.sin(climb), y * Math.cos(climb) - x * Math.sin(climb)];

  // Measures the rocket at every angle it turns through, so it never changes size while it spins
  function measure() {
    const points = Array.from({ length: 12 }, (_, i) => {
      const tools = makeTools(ROCKET_VIEW);
      buildRocket(tools, i / 12 * TURN / FINS);
      return tools.pieces;
    }).flat().flatMap(piece => piece.points).map(tilt);
    const xs = points.map(point => point[0]), ys = points.map(point => point[1]);
    edges = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  }

  function paint() {
    const tools = makeTools(ROCKET_VIEW);
    buildRocket(tools, spin);

    // The rocket sits to the right, so there is room for the flame behind it. The home page's sits in the middle.
    const [left, right, top, bottom] = edges;
    const room = card ? [.9, .88] : [.68, .78];   // how much of the width and height it can fill
    const scale = Math.min(w * room[0] / (right - left), h * room[1] / (bottom - top));
    const shake = fire * scale * .018 * Math.sin(clock * 83);
    const drift = speed * scale * .16 * Math.sin(clock * 1.3);
    const [fromX, toX] = card ? [w * .5, (left + right) / 2] : [w * .93, right];
    const across = point => fromX + (tilt(point)[0] - toX) * scale + shake;
    const down = point => h * .47 + (tilt(point)[1] - (top + bottom) / 2) * scale + shake + drift;

    const colors = getComputedStyle(canvas);
    const back = colors.backgroundColor, ink = colors.color, bright = colors.getPropertyValue('--paper');
    const thin = Math.max(.75, Math.min(1.15, scale / 22));   // thinner lines when the drawing is small
    pen.clearRect(0, 0, w, h);

    // Draws a line through points, or a filled shape
    function trace(points, { color = ink, thick = 1, alpha = 1, fill = false }) {
      if (alpha < .01) return;
      pen.beginPath();
      for (const point of points) pen.lineTo(across(point), down(point));
      pen.globalAlpha = alpha;
      pen.lineWidth = thick * thin;
      if (fill) { pen.fillStyle = color; pen.fill(); } else { pen.strokeStyle = color; pen.stroke(); }
      pen.globalAlpha = 1;
    }

    // Air: streaks that get longer as the rocket speeds up
    function drawAir(near) {
      for (const { x, far, angle } of wind) {
        if (tools.facesYou(angle) !== near) continue;
        const long = .3 + 3.4 * speed;
        const edge = keep((AIR_FROM - x) / 5) * keep((x - AIR_TO) / 9);   // fades in and out at the ends
        const points = Array.from({ length: 9 }, (_, i) => x + i / 8 * long).map(x => tools.place(x, pushed(far, x), angle));
        trace(points, { alpha: edge * speed * (near ? .62 : .38), thick: near ? 1.1 : .9 });
      }
    }

    drawAir(false);
    paintPieces(pen, tools.pieces, { across, down, back, ink, thin, faint: .5 });
    drawFlame();
    drawAir(true);

    // Flame: three shapes inside each other. The smallest is the brightest.
    function drawFlame() {
      if (fire < .01) return;
      for (const [part, alpha] of [[1, .2], [.7, .38], [.4, 1]]) {
        const flicker = 1 + .07 * Math.sin(clock * 41 + part * 5) + .05 * Math.sin(clock * 67 + part * 9);
        const long = 9.5 * part * flicker * fire;
        const half = (MOTOR_TUBE - .05) * (.45 + .55 * part);
        // Starts as wide as the motor, swells a little, then closes to a point
        const width = along => half * (1 + 1.1 * part * Math.sin(Math.PI * along ** .6)) * (1 - along) ** .55;
        const steps = Array.from({ length: 23 }, (_, i) => i / 22);
        const side = sign => steps.map(along => tools.spot(-along * long, sign * width(along), 0));
        trace([...side(1), ...side(-1).reverse()], { color: bright, alpha: alpha * Math.min(1, fire * 1.5), fill: true });
      }
    }
  }


  /* ========== 5. Flying ========== */

  let on = !calm.matches;
  let started = on;        // false until the button is pressed, for people who asked for less movement
  let litAt = .7;          // the motor lights this many seconds after the start
  let nextFrame = 0;       // the frame we are waiting for, or 0 when resting
  let lastFrame = 0;
  let inView = false;

  // The still picture shows it in the middle of its flight. The home page's rocket always coasts.
  if (card) speed = COAST;
  else if (!on) fire = speed = 1;

  function frame(time) {
    const step = Math.min(.05, (time - lastFrame) / 1000);   // seconds since the last frame
    lastFrame = time;
    clock += step;

    // The motor lights quickly. The rocket takes longer to speed up, and coasts for a while when it stops.
    if (!card) {
      const burning = on && clock > litAt ? 1 : 0;
      fire += (burning - fire) * (1 - Math.exp(-step / .18));
      speed += (burning - speed) * (1 - Math.exp(-step / (burning ? 1 : 1.5)));
      if (!on && speed < .01) speed = fire = 0;
    }

    spin += step * (.12 + .5 * speed);
    for (const streak of wind) {
      streak.x -= AIR_SPEED * speed * step;
      if (streak.x < AIR_TO) Object.assign(streak, { x: AIR_FROM, far: between(.15, AIR_REACH), angle: Math.random() * TURN });
    }

    // Skips the drawing while it is hidden, such as when you point at another project on the home page
    if (getComputedStyle(canvas).visibility !== 'hidden') paint();
    nextFrame = inView && (on || speed) ? requestAnimationFrame(frame) : 0;
  }

  function wake() {
    if (nextFrame || !started || !w || !inView) return;
    lastFrame = performance.now();
    nextFrame = requestAnimationFrame(frame);
  }

  // The home page's drawing has no button
  if (button) {
    button.hidden = false;
    const label = () => { button.textContent = on ? 'Stop the motor' : 'Start the motor'; };
    label();
    button.addEventListener('click', () => {
      on = !on;
      started = true;
      litAt = 0;
      label();
      wake();
    });
  }

  new ResizeObserver(() => {
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    if (!w || !h) return;
    const sharp = Math.max(2, devicePixelRatio);   // at least 2, because the lines are fine
    canvas.width = w * sharp;
    canvas.height = h * sharp;
    pen.scale(sharp, sharp);
    pen.lineJoin = pen.lineCap = 'round';
    climb = Math.atan2(h, w) * (card ? .8 : .5);   // steeper in a taller box
    measure();
    paint();
    wake();
  }).observe(canvas);

  // Rests while it is off the screen
  new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    wake();
  }).observe(canvas);
}

// The High power rocketry page has one with a stop button. The home page has one in its Projects list.
document.querySelectorAll('.flight').forEach(figure => startRocket(figure.querySelector('canvas'), figure.querySelector('button')));
document.querySelectorAll('.shot .rocket').forEach(canvas => startRocket(canvas, null, true));
