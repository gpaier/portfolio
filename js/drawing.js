/*
  DRAWING: the line drawing in the Outside work section of the home page.
  Loaded by index.html only.

  How it works
    The drawing is always 26 lines of 140 dots each. A "shape" is a function that says where each
    dot goes. To change from one drawing to another, every dot slides from where it was to its
    place in the new shape.

    Each link in the list names its shape in index.html, for example data-draw="mountain".
    Pointing at the link, or scrolling to it on a phone, shows that shape.

  To add a drawing
    Add a function to "shapes" below, then use its name in data-draw.

  1. Shapes
  2. Setup
  3. Drawing one frame
  4. Changing shape
  5. What starts it
*/

const LINES = 26;
const DOTS = 140;            // dots in each line
// TURN, used below, is one full circle in radians. It comes from js/shapes.js.


/* ========== 1. Shapes ========== */

/*
  Every shape is given
    n      which line: 0 is the back (or top) one, 1 is the front (or bottom) one
    u      how far along the line: 0 is the start, 1 is the end
    w, h   width and height of the drawing, in pixels
    t      time in seconds, for shapes that move
  and returns [across, down]: where that dot goes, in pixels from the top left corner.
*/
const shapes = {

  // Plain ruled lines, before anything has been drawn
  flat(n, u, w, h) {
    return [u * w, h * (.06 + .88 * n)];
  },

  // Camera aperture: 5 rings, then 7 blades of 3 lines each (5 + 7 x 3 = 26)
  aperture(n, u, w, h, t) {
    const line = Math.round(n * (LINES - 1));
    const size = Math.min(w, h) * .485;
    const centerX = w / 2, centerY = h / 2;

    // Rings
    if (line < 5) {
      const radius = size * [1, .965, .93, .9, .875][line];
      const angle = u * TURN - Math.PI;
      return [centerX + radius * Math.cos(angle), centerY + radius * Math.sin(angle)];
    }

    // Blades. Each one runs along one side of the seven-sided hole, then out to the rim.
    const blade = Math.floor((line - 5) / 3);
    const part = (line - 5) % 3;                            // 0 is the blade's edge, 1 and 2 follow it
    const hole = size * (.34 + .05 * Math.sin(t * .9));     // opens and closes slowly
    const rim = size * .875;
    const turn = t * .05;
    const corner = k => [hole * Math.cos(k * TURN / 7 + turn), hole * Math.sin(k * TURN / 7 + turn)];

    // Direction from this corner of the hole to the next one
    const [ax, ay] = corner(blade);
    const [bx, by] = corner(blade + 1);
    const side = Math.hypot(bx - ax, by - ay);
    const dirX = (bx - ax) / side, dirY = (by - ay) / side;

    // How far to go in that direction before meeting the rim
    const along = ax * dirX + ay * dirY;
    const reach = -along + Math.sqrt(along * along - hole * hole + rim * rim);

    // The three lines fan out. Lines that sweep further leave the edge earlier, so they never cross.
    const end = Math.atan2(ay + dirY * reach, ax + dirX * reach) - part * .15;
    const start = part ? side + (reach - side) * (.5 - .22 * part) : 0;
    const startX = ax + dirX * start, startY = ay + dirY * start;
    const endX = rim * Math.cos(end), endY = rim * Math.sin(end);
    return [centerX + startX + (endX - startX) * u, centerY + startY + (endY - startY) * u];
  },

  // A rocket taking off: 14 lines down the body, 3 rings, 4 fins and 5 trails of smoke (14 + 3 + 4 + 5 = 26)
  rocket(n, u, w, h, t) {
    const line = Math.round(n * (LINES - 1));
    const long = Math.min(h * .74, w * .95);   // length of the rocket
    const wide = long * .105;                  // radius of the body
    const spin = t * .3;

    // Where a point is on the rocket: out from its middle, the direction, and how far down (0 nose, 1 tail)
    let out, angle, down;

    if (line < 14) {
      // Body: a rounded nose, straight sides, then a narrower engine at the bottom
      angle = line / 14 * TURN + spin;
      down = u;
      const nose = Math.min(1, u / .34);
      const engine = Math.max(0, (u - .93) / .07);
      out = wide * Math.pow(1 - (1 - nose) ** 2, .62) * (1 - .45 * Math.min(1, engine * 3) + .15 * engine);
    } else if (line < 17) {
      // Rings around the body
      angle = u * TURN + spin;
      down = [.34, .6, .93][line - 14];
      out = wide;
    } else if (line < 21) {
      // Fins: out, down, and back in
      angle = (line - 17) / 4 * TURN + spin + .4;
      const corners = [[1, .68], [2.5, .9], [2.5, 1.01], [1, .93]];
      const place = u * 3;
      const from = Math.min(2, Math.floor(place));
      const part = place - from;
      out = wide * (corners[from][0] + (corners[from + 1][0] - corners[from][0]) * part);
      down = corners[from][1] + (corners[from + 1][1] - corners[from][1]) * part;
    } else {
      // Smoke: spreads out and sways more the further it is from the engine
      const side = (line - 23) / 2;
      angle = 0;
      down = 1.02 + u * .42;
      out = wide * (side * (.4 + 1.3 * u) + .35 * u * Math.sin(u * 9 - t * 3 + line * 2));
    }

    // Seen from slightly above, so circles look like flat ovals. Then the whole rocket leans to the right.
    const across = out * Math.cos(angle);
    const along = (down - .62) * long + out * .22 * Math.sin(angle);
    const lean = .42;
    return [w / 2 + across * Math.cos(lean) - along * Math.sin(lean), h * .5 + across * Math.sin(lean) + along * Math.cos(lean)];
  },

  // Cotopaxi: a volcano seen as rows of ridges, like a contour map standing up
  mountain(n, u, w, h) {
    // Position on the ground. The peak is at x = 0, z = 0.
    const x = (u - .5) * 2;
    const z = (n - .42) * 2;
    const far = Math.hypot(x * 1.1, z * .85);   // distance from the peak
    const angle = Math.atan2(z, x);             // direction from the peak
    const hill = (hillX, hillZ, width, height) =>
      height * Math.exp(-((x - hillX) ** 2 + (z - hillZ) ** 2) / width);

    // Height of the ground, built up in layers
    let up = .78 * Math.exp(-2.7 * Math.max(far, .1));                                   // the cone, with a flat crater
    up += (.05 * Math.sin(angle * 7 + far * 6) + .028 * Math.sin(angle * 13 - far * 11)) // gullies down its sides
      * Math.min(1, far * 3.5) * Math.exp(-2 * far);
    up += hill(-.72, -.35, .05, .13) + hill(.62, -.5, .07, .16)                          // smaller hills around it
      + hill(.8, .35, .06, .07) + hill(-.5, .55, .08, .06);
    up += .011 * Math.sin(x * 14 + n * 23) * Math.sin(x * 5.3 - n * 9)                   // rough ground
      + .006 * Math.sin(x * 37 + n * 51) * Math.min(1, far * 2.5);

    // Flatten it smoothly towards the left and right sides
    const edge = Math.min(1, (1 - Math.abs(x)) / .3);
    const fade = edge * edge * (3 - 2 * edge);
    return [u * w, h * (.44 + .53 * n - up * .9 * fade)];
  },

  // Open water: a swell that grows as it comes closer
  water(n, u, w, h, t) {
    const along = (u - .5) * (12 - 6 * n) + n * 5.5;                                     // fewer, wider waves in front
    const crest = Math.pow((Math.sin(along - t * .9) + 1) / 2, 1.7) * 1.5 - .5;          // sharp tops, wide valleys
    const chop = Math.sin(along * 1.7 + n * 8 + t * .6) * .3;                            // smaller waves on top
    const level = .2 + .16 * n + .57 * n * n;                                            // lines spread out towards the front
    const height = .008 + .07 * n;
    return [u * w, h * (level - height * (crest + chop))];
  },

  // A pot turning on the wheel: 23 rings for the pot, 3 for the wheel
  pot(n, u, w, h, t) {
    const line = Math.round(n * (LINES - 1));
    const size = Math.min(w * .9, h) * .5;
    const angle = u * TURN - Math.PI;
    let radius, down;

    if (line > 22) {
      // The wheel
      radius = [.8, .83, .8][line - 23];
      down = .85 + (line - 23) * .022;
    } else {
      // The pot. "profile" is its radius at seven heights, from lip to foot, blended smoothly in between.
      const profile = [.4, .27, .46, .62, .6, .43, .3];
      const place = line / 22 * 6;
      const above = Math.min(5, Math.floor(place));
      const between = place - above;
      radius = profile[above] + (profile[above + 1] - profile[above]) * between * between * (3 - 2 * between);
      radius *= 1 + .02 * Math.cos(angle * 2 - t * 1.6) * (1 - place / 6); // a slight wobble, so you can see it turn
      down = .1 + .74 * line / 22;
    }

    // Circles seen from a low angle look like flat ovals: .22 is how flat
    return [w / 2 + size * radius * Math.cos(angle), h * down + size * radius * .22 * Math.sin(angle)];
  },
};

// In these shapes the nearer lines hide the ones behind them
const solidShapes = ['mountain', 'water'];

const canvas = document.querySelector('.drawing canvas');
if (canvas) startDrawing();


function startDrawing() {

  /* ========== 2. Setup ========== */

  const box = canvas.parentElement;
  const pen = canvas.getContext('2d');
  const links = [...document.querySelectorAll('[data-draw]')];
  const lessMovement = matchMedia('(prefers-reduced-motion: reduce)');

  // Where every dot is now (in pixels), and where it was when the shape last changed (0 to 1).
  // Stored as across, down, across, down...
  const now = new Float32Array(LINES * DOTS * 2);
  const before = new Float32Array(LINES * DOTS * 2);

  let w = 0, h = 0;          // size of the drawing
  let shapeName = 'flat';
  let changedAt = -1e9;      // when the shape last changed. Starts long ago, so nothing is moving.
  let hiding = 0;            // how strongly near lines hide far ones, 0 to 1
  let hidingBefore = 0;      // the same, when the shape last changed
  let shapeTime = 0;         // the time given to the shape, in seconds
  let lastFrame = 0;
  let nextFrame = 0;         // the frame we are waiting for, or 0 when resting
  let inView = false;

  const limit = number => Math.max(0, Math.min(1, number));       // keeps a number between 0 and 1
  const settle = number => 1 - Math.pow(1 - limit(number), 4);    // starts fast, slows down at the end


  /* ========== 3. Drawing one frame ========== */

  function drawFrame(time) {
    const still = lessMovement.matches;
    const isSolid = solidShapes.includes(shapeName);
    const since = (time - changedAt) / 1000; // seconds since the shape changed

    // The shape keeps moving gently for a few seconds after each change, then rests to save battery
    const pace = still ? 0 : limit((7 - since) / 3);
    shapeTime += Math.min(.05, (time - lastFrame) / 1000) * pace;
    lastFrame = time;

    // Hiding fades out as soon as the shape changes, and back in once the lines have nearly settled.
    // Otherwise lines would vanish behind each other on the way.
    const fadeOut = hidingBefore * (1 - since / .15);
    if (still) hiding = isSolid ? 1 : 0;
    else if (isSolid) hiding = Math.max(fadeOut, settle((since - .75) / .8));
    else hiding = Math.max(0, fadeOut);

    pen.clearRect(0, 0, w, h);
    let i = 0; // place in the "now" and "before" lists

    for (let line = 0; line < LINES; line++) {
      const n = line / (LINES - 1);
      const moved = still ? 1 : settle((since - n * .3) / 1.2); // back lines leave first
      const path = new Path2D();
      const first = i;

      for (let dot = 0; dot < DOTS; dot++) {
        const [x, y] = shapes[shapeName](n, dot / (DOTS - 1), w, h, shapeTime);
        const fromX = before[i] * w, fromY = before[i + 1] * h;
        now[i] = fromX + (x - fromX) * moved;
        now[i + 1] = fromY + (y - fromY) * moved;
        path.lineTo(now[i], now[i + 1]);
        i += 2;
      }

      // Cover everything below this line with the page color, then draw the line
      if (hiding > .01) {
        const below = new Path2D(path);
        below.lineTo(now[i - 2], h);
        below.lineTo(now[first], h);
        pen.globalAlpha = Math.min(1, hiding);
        pen.fill(below);
        pen.globalAlpha = 1;
      }
      pen.stroke(path);
    }

    const keepGoing = inView && pace > 0;
    nextFrame = keepGoing ? requestAnimationFrame(drawFrame) : 0;
  }

  // Starts drawing again, if it was resting
  function wake() {
    if (nextFrame || !w) return;
    lastFrame = performance.now();
    if (lessMovement.matches) drawFrame(lastFrame);
    else nextFrame = requestAnimationFrame(drawFrame);
  }


  /* ========== 4. Changing shape ========== */

  function show(name) {
    if (!shapes[name] || name === shapeName) return;

    // Remember where every dot is now, so it can move on from there
    for (let i = 0; i < now.length; i += 2) {
      before[i] = now[i] / w;
      before[i + 1] = now[i + 1] / h;
    }
    hidingBefore = hiding;
    shapeName = name;
    changedAt = performance.now();

    // Mark the matching item in the list
    for (const link of links) link.parentElement.classList.toggle('now', link.dataset.draw === name);
    wake();
  }

  // Runs at the start, and again when the drawing changes size
  function resize() {
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    if (!w || !h) return;

    // Sharp screens have more than one dot per pixel
    const sharpness = Math.min(2, devicePixelRatio || 1);
    canvas.width = w * sharpness;
    canvas.height = h * sharpness;
    pen.setTransform(sharpness, 0, 0, sharpness, 0, 0);

    pen.strokeStyle = getComputedStyle(box).color;
    pen.fillStyle = getComputedStyle(document.body).backgroundColor;
    pen.lineWidth = 1.15;
    pen.lineJoin = 'round';

    cancelAnimationFrame(nextFrame);
    nextFrame = 0;
    lastFrame = performance.now();
    drawFrame(lastFrame);
  }
  new ResizeObserver(resize).observe(box);


  /* ========== 5. What starts it ========== */

  // Pointing at a link, or reaching it with the Tab key
  for (const link of links) {
    link.addEventListener('pointerenter', event => {
      if (event.pointerType !== 'touch') show(link.dataset.draw);
    });
    link.addEventListener('focus', () => show(link.dataset.draw));
  }

  // Phones have nothing to point with. There the drawing stays put under the top bar
  // and shows whichever item is just below it.
  function followScroll() {
    if (!inView || document.documentElement.classList.contains('sideways')) return;
    const line = box.getBoundingClientRect().bottom + 90;
    const passed = links.filter(link => link.getBoundingClientRect().top <= line);
    const current = passed.pop() || links[0];
    show(current.dataset.draw);
  }
  addEventListener('scroll', followScroll, { passive: true });

  // The first time it comes into view, draw the first item in the list
  new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    if (!inView) return;
    followScroll();
    if (shapeName === 'flat') show(links[0].dataset.draw);
    wake();
  }, { threshold: .35 }).observe(box);
}
