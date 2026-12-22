/*
  SHAPES: the tools that build the 3D line drawings of machines and the rocket.
  Loaded before the files that use it: js/hero.js and js/rocket.js on the home page, js/engine.js on the
  Solar Turbines page and js/rocket.js on the High power rocketry page.

  How it works
    Every surface is cut into small flat pieces, each filled with the background color. The far ones are
    drawn first, so near pieces hide the lines of the ones behind them.

    Directions: "x" runs down the shaft from left to right, "up" is up, and "out" is towards you.
    Sizes have no unit.

  Outlines are lists of [x, radius] points. Spinning one around the shaft makes the part.
  Every point draws a circle, except those with a 0 at the end.

  The drawing goes from back to front in layers. draw.layer(5) means "what comes next goes on layer 5",
  and higher layers cover lower ones.
*/

const SIDES = 40;          // how many flat pieces go around a round part
const TURN = Math.PI * 2;  // one full circle, in radians

// Paints the pieces from back to front. across and down turn a point into a place on the canvas.
// thin makes every line thinner (1 is normal), and faint is how strong the lines of small parts are, from 0 to 1.
function paintPieces(pen, pieces, { across, down, back, ink, thin = 1, faint = .8 }) {
  pieces.sort((a, b) => a.layer - b.layer || b.x - a.x || a.near - b.near);
  for (const { points, lines, strong } of pieces) {
    pen.beginPath();
    for (const point of points) pen.lineTo(across(point), down(point));
    pen.closePath();
    pen.fillStyle = back;
    pen.fill();
    pen.strokeStyle = back;   // closes the hairline gaps between neighboring pieces
    pen.lineWidth = .6 * thin ** 3;   // much thinner on a small drawing, so it does not eat into the lines
    pen.stroke();

    if (!lines.length) continue;
    pen.beginPath();
    for (const [from, to] of lines) {
      pen.moveTo(across(from), down(from));
      pen.lineTo(across(to), down(to));
    }
    pen.strokeStyle = ink;
    pen.globalAlpha = strong ? 1 : faint;
    pen.lineWidth = (strong ? 1.1 : .8) * thin;
    pen.stroke();
    pen.globalAlpha = 1;
  }
}

// The tools. side is how far the machine is turned away from you, down is how far you look down on it,
// and middle is the x it turns around.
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
      smooth        how many flat pieces a full circle has. Small parts need fewer.
      behind        the layer for the side turned away from you, so the rest of a hollow part can hide it
  */
  function round(shape, { start = 0, turn = TURN, up = 0, out = 0, inside = false, circles = true, x, at, smooth = SIDES, behind = layer } = {}) {
    const front = layer;
    const sides = Math.round(smooth * turn / TURN);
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
        layer = facesYou(start + (i + .5) / sides * turn) ? front : behind;
        add(quad, lines, true, x ?? (from[0] + to[0]) / 2);
      });
    }
    layer = front;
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
  function pipe(x, from, to, angle, up, size = .06) {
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
    pieces, spot, place, facesYou, add, outline, line, round, cutEdge, endRing, blades, pipe, prism, box, nozzle, bolt,
    layer: number => { layer = number; },
  };
}
