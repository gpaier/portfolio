/*
  BOARD: the 3D line drawing of the ESP32-S3 on the Microcontrollers page.
  Loaded by projects/microcontrollers.html only.

  How it works
    Every part of the board is a box with a place and a height, in millimeters. Scrolling turns the
    board around once, then tips it up until you look straight down on it.
    Far parts are drawn first. Each box is filled with the page color, so near parts hide the lines
    of the parts behind them.

    Directions: x runs from the antenna (left) to the USB ports (right), y from the back edge to the
    front edge, and z is the height above the board.

  1. The parts
  2. Setup
  3. From 3D to the screen
  4. Drawing the board
  5. Turning with the scroll
*/

/* ========== 1. The parts ========== */

// Each box is [x from, x to, y from, y to, z from, z to].
// Sizes are from the drawing Espressif publishes for the ESP32-S3-DevKitC-1, except that the
// ports are USB-C, like on Gabe's board.
const BOARD = [0, 62.74, 0, 25.4, -1.6, 0];
const MODULE = [-6.4, 19.1, 3.7, 21.7, 0, .8];        // the Wi-Fi module's own small board
const SHIELD = [.45, 18, 4.75, 20.65, .8, 3.1];       // its metal cover
const USB_PORTS = [[56.6, 63.9, 1.53, 10.47, 0, 3.2], [56.6, 63.9, 14.93, 23.87, 0, 3.2]];
const PIN_STRIPS = [[.17, 56.05, 0, 2.54, -4.1, -1.6], [.17, 56.05, 22.86, 25.4, -4.1, -1.6]];

// A word at the end changes how a part is drawn: 'round' has no corners, 'bands' has metal ends.
const PARTS = [
  [24.5, 28.24, 7.6, 9.8, 0, .6], [23.1, 29.64, 9.8, 13.4, 0, 1.6],        // voltage regulator
  [26.34, 29.19, 5.5, 6.9, 0, .7, 'bands'],                                // power light
  [33, 34.3, 6.17, 9.07, 0, 1], [33, 34.3, 11.38, 14.28, 0, 1],            // two transistors
  [31.9, 35.4, 16.15, 19.65, 0, 1.6], [32.45, 34.85, 16.7, 19.1, 1.6, 1.6, 'round'],    // RGB light
  [40, 45, 9.37, 14.37, 0, .9], [40.4, 41, 13.37, 13.97, .9, .9, 'round'],              // USB chip
  [47.25, 50.25, 5.42, 9.52, 0, 1.5], [47.95, 49.55, 6.2, 8.74, 1.5, 2.1, 'round'],     // reset button
  [47.25, 50.25, 15.8, 19.9, 0, 1.5], [47.95, 49.55, 16.58, 19.12, 1.5, 2.1, 'round'],  // boot button
  [53, 54.6, 9.2, 11.8, 0, 1, 'bands'], [53, 54.6, 13.7, 16.3, 0, 1, 'bands'],          // two diodes

  // Capacitors
  [47.45, 48.36, 11.44, 13.91, 0, .8, 'bands'], [49.22, 50.14, 11.44, 13.91, 0, .8, 'bands'],
  [39.6, 40.52, 16.93, 19.39, 0, .8, 'bands'], [24.7, 25.62, 17, 19.46, 0, .8, 'bands'],
  [28.45, 29.36, 17, 19.46, 0, .8, 'bands'], [21.4, 23.87, 16.76, 17.68, 0, .8, 'bands'],
  [21.4, 23.87, 18.41, 19.33, 0, .8, 'bands'],

  // The smallest parts
  [36.95, 37.46, 5.97, 7.49, 0, .4], [36.95, 37.46, 8.25, 9.78, 0, .4], [36.95, 37.46, 10.67, 12.19, 0, .4],
  [36.95, 37.46, 12.95, 14.48, 0, .4], [41.45, 41.96, 5.97, 7.49, 0, .4], [42.72, 43.23, 5.97, 7.49, 0, .4],
  [41.45, 41.96, 17.91, 19.43, 0, .4], [42.47, 42.98, 17.91, 19.43, 0, .4], [43.74, 44.25, 17.91, 19.43, 0, .4],
  [51.2, 51.71, 5.56, 7.09, 0, .4], [51.2, 51.71, 18.39, 19.91, 0, .4], [23.57, 25.1, 6.05, 6.55, 0, .4],
  [26.3, 27.8, 16.95, 17.46, 0, .4], [26.3, 27.8, 18, 18.5, 0, .4], [26.3, 27.8, 19, 19.5, 0, .4],
];

// Flat metal legs on the board: [x from, x to, y from, y to]
const LEGS = [
  [23.65, 24.49, 13.4, 15.9], [25.95, 26.79, 13.4, 15.9], [28.25, 29.09, 13.4, 15.9],      // voltage regulator
  [32.1, 33, 7.4, 7.84], [34.3, 35.2, 6.45, 6.89], [34.3, 35.2, 8.35, 8.79],               // first transistor
  [32.1, 33, 12.61, 13.05], [34.3, 35.2, 11.66, 12.1], [34.3, 35.2, 13.56, 14],            // second transistor
  [31.25, 31.9, 16.6, 17.3], [31.25, 31.9, 18.5, 19.2], [35.4, 36.05, 16.6, 17.3], [35.4, 36.05, 18.5, 19.2], // RGB light
];

const PINS = 22;             // pins in each strip
const PIN_END = -10;         // how far down they reach
const pinX = n => 1.44 + 2.54 * n;

// The antenna is one line that folds back and forth
const ANTENNA = [[-.4, 5.1], [-5.6, 5.1], [-5.6, 8.9], [-1.9, 8.9], [-1.9, 10.8], [-5.6, 10.8], [-5.6, 12.7],
  [-1.9, 12.7], [-1.9, 14.6], [-5.6, 14.6], [-5.6, 16.5], [-1.9, 16.5], [-1.9, 18.4], [-5.6, 18.4], [-5.6, 20.3]];

// Letters for the cover, drawn as lines on a grid 4 wide and 6 tall
const LETTERS = {
  E: [[4, 0, 0, 0, 0, 6, 4, 6], [0, 3, 3, 3]],
  S: [[4, 1, 3, 0, 1, 0, 0, 1, 0, 2, 1, 3, 3, 3, 4, 4, 4, 5, 3, 6, 1, 6, 0, 5]],
  P: [[0, 6, 0, 0, 3, 0, 4, 1, 4, 2.2, 3, 3.2, 0, 3.2]],
  3: [[0, 1, 1, 0, 3, 0, 4, 1, 4, 2, 3, 3, 4, 4, 4, 5, 3, 6, 1, 6, 0, 5], [1.5, 3, 3, 3]],
  2: [[0, 1, 1, 0, 3, 0, 4, 1, 4, 2.2, 0, 6, 4, 6]],
  W: [[0, 0, 1, 6, 2, 2, 3, 6, 4, 0]],
  R: [[0, 6, 0, 0, 3, 0, 4, 1, 4, 2.2, 3, 3.2, 0, 3.2], [2, 3.2, 4, 6]],
  O: [[1, 0, 3, 0, 4, 1, 4, 5, 3, 6, 1, 6, 0, 5, 0, 1, 1, 0]],
  M: [[0, 6, 0, 0, 2, 3, 4, 0, 4, 6]],
  1: [[.8, 1.2, 2.2, 0, 2.2, 6]],
  '-': [[.8, 3, 3.2, 3]],
};

const board = document.querySelector('canvas.board');
if (board) startBoard();


function startBoard() {

  /* ========== 2. Setup ========== */

  const pen = board.getContext('2d');
  const column = board.parentElement;   // holds the drawing and the facts
  const story = column.parentElement;   // holds that column and the text
  const lessMovement = matchMedia('(prefers-reduced-motion: reduce)');
  const color = name => getComputedStyle(board).getPropertyValue(name);
  const paper = color('--paper'), dark = color('--deep'), quiet = color('--soft');

  let w = 0, h = 0;      // size of the drawing, in pixels
  let shown = 0;         // how far through the turn the drawing is, 0 to 1
  let nextFrame = 0;     // the frame we are waiting for, or 0 when resting
  let lastFrame = 0;

  const limit = number => Math.max(0, Math.min(1, number));   // keeps a number between 0 and 1
  const smooth = number => limit(number) ** 2 * (3 - 2 * limit(number));


  /* ========== 3. From 3D to the screen ========== */

  let sinTurn, cosTurn, sinTilt, cosTilt;

  function setView(progress) {
    // Once around, slowing down until it is straight (0 and 360 are straight)
    const turn = (-38 + 398 * (1 - (1 - progress) ** 1.8)) * Math.PI / 180;
    // Seen from the side at first (30), then from right above (90). It tips up late, because a board
    // that points at you and stands up is too tall for the drawing.
    const tilt = (30 + 60 * smooth((progress - .65) / .35)) * Math.PI / 180;
    sinTurn = Math.sin(turn); cosTurn = Math.cos(turn);
    sinTilt = Math.sin(tilt); cosTilt = Math.cos(tilt);
  }

  // How close a place on the board is to you. Larger is closer.
  const nearness = (x, y) => (x - 28.75) * sinTurn + (y - 12.7) * cosTurn;

  // Where a point on the board lands in the drawing
  function place(x, y, z) {
    const across = (x - 28.75) * cosTurn - (y - 12.7) * sinTurn;
    const toward = nearness(x, y);
    const up = z + 1.5 * cosTilt;
    const size = w / 77 * 260 / (260 - toward * cosTilt - up * sinTilt); // near things look a little larger
    return [w / 2 + across * size, h / 2 + (toward * sinTilt - up * cosTilt) * size];
  }


  /* ========== 4. Drawing the board ========== */

  const standing = [MODULE, ...USB_PORTS, ...PARTS.filter(part => part[4] === 0)];
  const sitsOn = (top, part) => top[4] > 0 && top[0] > part[0] && top[1] < part[1] && top[2] > part[2] && top[3] < part[3];

  function line(points, shade, width, closed) {
    pen.beginPath();
    points.forEach(([x, y]) => pen.lineTo(x, y));
    if (closed) pen.closePath();
    pen.strokeStyle = shade;
    pen.lineWidth = width;
    pen.stroke();
  }

  // A closed outline, filled with the page color so it hides what is behind it
  function solid(points, shade, width) {
    line(points, shade, width, true);
    pen.fillStyle = paper;
    pen.fill();
    pen.stroke();
  }

  // Above 0 when going from a to b to c turns clockwise on the screen
  const bend = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);

  // One side of a box. Sides that face away from you are skipped.
  function side(corners, shade, width) {
    const points = corners.map(corner => place(...corner));
    if (bend(...points) > 0) solid(points, shade, width);
  }

  function box([x0, x1, y0, y1, z0, z1], shade = quiet, width = .9) {
    side([[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], shade, width); // front
    side([[x1, y0, z1], [x0, y0, z1], [x0, y0, z0], [x1, y0, z0]], shade, width); // back
    side([[x1, y1, z1], [x1, y0, z1], [x1, y0, z0], [x1, y1, z0]], shade, width); // right
    side([[x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [x0, y0, z0]], shade, width); // left
    side([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], shade, width); // top
  }

  function ring(x, y, z, radius) {
    const points = [];
    for (let i = 0; i < 14; i++) {
      const angle = i / 14 * Math.PI * 2;
      points.push(place(x + radius * Math.cos(angle), y + radius * Math.sin(angle), z));
    }
    line(points, quiet, .8, true);
  }

  // A word on the metal cover. x and y are its top left corner, "wide" and "tall" the size of a letter.
  function write(word, x, y, wide, tall, width) {
    [...word].forEach((letter, n) => {
      for (const stroke of LETTERS[letter]) {
        const points = [];
        for (let i = 0; i < stroke.length; i += 2) {
          points.push(place(x + (n * 1.5 + stroke[i] / 4) * wide, y + stroke[i + 1] / 6 * tall, 3.1));
        }
        line(points, dark, width);
      }
    });
  }

  // A row of short lines, for solder pads and chip legs. "each" says where line n starts and ends.
  function ticks(count, z, each) {
    for (let n = 0; n < count; n++) {
      const [x0, y0, x1, y1] = each(n);
      line([place(x0, y0, z), place(x1, y1, z)], quiet, .8);
    }
  }

  // Solder pads on three sides of the module, from "near" to "far" millimeters outside its edge
  function drawPads(z, near, far) {
    const [, right, back, front] = MODULE;
    ticks(14, z, n => [1.09 + 1.27 * n, back - near, 1.09 + 1.27 * n, back - far]);
    ticks(14, z, n => [1.09 + 1.27 * n, front + near, 1.09 + 1.27 * n, front + far]);
    ticks(12, z, n => [right + near, 5.71 + 1.27 * n, right + far, 5.71 + 1.27 * n]);
  }

  function drawModule() {
    box(MODULE, dark, 1.3);
    line(ANTENNA.map(([x, y]) => place(x, y, .8)), quiet, .8);
    drawPads(.8, -.7, 0);
    box(SHIELD, dark, 1.3);
    write('ESP32-S3', 1.6, 9.2, 1.34, 3, 1.3);
    write('WROOM-1', 4.6, 14, .93, 1.8, .9);
  }

  // A part without corners: a button, a light or a dot
  function drawRound([x0, x1, y0, y1, z0, z1]) {
    const radius = (x1 - x0) / 2, middle = x0 + radius;
    const edge = z => Array.from({ length: 20 }, (_, i) => {
      const angle = (i + .5) / 20 * Math.PI * 2;
      const centerY = Math.sin(angle) > 0 ? y1 - radius : y0 + radius;
      return place(middle + radius * Math.cos(angle), centerY + radius * Math.sin(angle), z);
    });
    if (z1 > z0) solid(around([...edge(z0), ...edge(z1)]), quiet, .9);
    line(edge(z1), quiet, .9, true);
  }

  // A part with a metal band at each end
  function drawBands(part) {
    box(part);
    const [x0, x1, y0, y1, , z] = part;
    const long = x1 - x0 > y1 - y0;   // which way it lies
    for (const share of [.24, .76]) {
      const x = x0 + (x1 - x0) * share, y = y0 + (y1 - y0) * share;
      line(long ? [place(x, y0, z), place(x, y1, z)] : [place(x0, y, z), place(x1, y, z)], quiet, .8);
    }
  }

  // The line around a group of points, like a rubber band
  function around(points) {
    const inOrder = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const half = list => {
      const kept = [];
      for (const point of list) {
        while (kept.length > 1 && bend(kept.at(-2), kept.at(-1), point) <= 0) kept.pop();
        kept.push(point);
      }
      return kept.slice(0, -1);
    };
    return [...half(inOrder), ...half(inOrder.reverse())];
  }

  // A USB-C port: a tube with rounded left and right sides
  function drawPort([x0, x1, y0, y1, z0, z1]) {
    const radius = (z1 - z0) / 2, middle = z0 + radius;

    // The shape of one end. "inset" makes it smaller, for the opening.
    const end = (x, inset) => Array.from({ length: 24 }, (_, i) => {
      const angle = (i + .5) / 24 * Math.PI * 2;
      const centerY = Math.cos(angle) > 0 ? y1 - radius : y0 + radius;
      return place(x, centerY + (radius - inset) * Math.cos(angle), middle + (radius - inset) * Math.sin(angle));
    });

    solid(around([...end(x0, 0), ...end(x1, 0)]), dark, 1.3);

    // On top: the folded front edge and two spring tabs
    const flat = (x, y) => place(x, (y0 + y1) / 2 + y, z1);
    line([flat(x1 - .7, -2.87), flat(x1 - .7, 2.87)], quiet, .8);
    for (const y of [-2.7, 1.8]) line([flat(59.4, y), flat(61.6, y), flat(61.6, y + .9), flat(59.4, y + .9)], quiet, .8, true);

    // The end that faces you, and the opening if it is the front one
    const front = bend(place(x1, y1, z1), place(x1, y0, z1), place(x1, y0, z0)) > 0;
    line(end(front ? x1 : x0, 0), dark, 1.3, true);
    if (front) {
      line(end(x1, .45), quiet, .8, true);
      line([place(x1, y0 + 2, middle), place(x1, y1 - 2, middle)], quiet, 1.1);
    }
  }

  function drawBoard() {
    pen.clearRect(0, 0, w, h);
    const farFirst = (a, b) => nearness((a[0] + a[1]) / 2, (a[2] + a[3]) / 2) - nearness((b[0] + b[1]) / 2, (b[2] + b[3]) / 2);

    // Underneath: the pins
    for (const strip of [...PIN_STRIPS].sort(farFirst)) {
      const y = (strip[2] + strip[3]) / 2;
      for (let n = 0; n < PINS; n++) line([place(pinX(n), y, -4.1), place(pinX(n), y, PIN_END)], quiet, 1.1);
      box(strip);
    }

    // The board, its two rows of holes, and the flat metal on it
    box(BOARD, dark, 1.3);
    for (let n = 0; n < PINS; n++) {
      ring(pinX(n), 1.27, 0, .8);
      ring(pinX(n), 24.13, 0, .8);
    }
    drawPads(0, 0, .6);
    for (const [x0, x1, y0, y1] of LEGS) {
      line([place(x0, y0, 0), place(x1, y0, 0), place(x1, y1, 0), place(x0, y1, 0)], quiet, .8, true);
    }
    ticks(7, 0, n => [40.7 + .6 * n, 8.8, 40.7 + .6 * n, 9.37]);      // legs on the four sides of the USB chip
    ticks(7, 0, n => [40.7 + .6 * n, 14.37, 40.7 + .6 * n, 14.94]);
    ticks(7, 0, n => [39.43, 10.07 + .6 * n, 40, 10.07 + .6 * n]);
    ticks(7, 0, n => [45, 10.07 + .6 * n, 45.57, 10.07 + .6 * n]);

    // Everything standing on the board, from far to near. Each part is followed by what sits on top of it.
    for (const part of [...standing].sort(farFirst)) {
      drawPart(part);
      PARTS.filter(other => sitsOn(other, part)).forEach(drawPart);
    }
  }

  function drawPart(part) {
    if (part === MODULE) drawModule();
    else if (USB_PORTS.includes(part)) drawPort(part);
    else if (part[6] === 'round') drawRound(part);
    else if (part[6] === 'bands') drawBands(part);
    else box(part);
  }


  /* ========== 5. Turning with the scroll ========== */

  // How far through the turn the page is, 0 to 1
  function progress() {
    if (lessMovement.matches) return 0;   // stays still for people who asked for less movement
    const sticks = getComputedStyle(column).position === 'sticky';
    const end = sticks
      ? story.getBoundingClientRect().bottom + scrollY - column.offsetHeight - parseFloat(getComputedStyle(column).top)
      : board.getBoundingClientRect().top + scrollY + h * 1.5;   // phones: still turning as it leaves the screen
    const longest = document.documentElement.scrollHeight - innerHeight;
    return limit(scrollY / Math.min(end, longest));
  }

  // Follows the scroll a little late, so the board glides instead of jumping
  function frame(time) {
    const goal = progress();
    shown += (goal - shown) * (1 - Math.exp(-Math.min(50, time - lastFrame) / 110));
    lastFrame = time;
    const arrived = Math.abs(goal - shown) < .0004;
    if (arrived) shown = goal;
    setView(shown);
    drawBoard();
    nextFrame = arrived ? 0 : requestAnimationFrame(frame);
  }

  function wake() {
    if (nextFrame) return;
    lastFrame = performance.now();
    nextFrame = requestAnimationFrame(frame);
  }

  new ResizeObserver(() => {
    w = board.clientWidth;
    h = board.clientHeight;
    const sharp = Math.min(2, devicePixelRatio);
    board.width = w * sharp;
    board.height = h * sharp;
    pen.scale(sharp, sharp);
    pen.lineJoin = pen.lineCap = 'round';
    wake();
  }).observe(board);

  addEventListener('scroll', wake, { passive: true });
  lessMovement.addEventListener('change', wake);
}
