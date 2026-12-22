/*
  SKETCHES: the line drawings that appear in Experience on the home page when you point at a job.
  Loaded by index.html only.

  How it works
    Each job has <canvas class="sketch" data-sketch="turbine">. Pointing at the job, or reaching it with
    the Tab key, draws the lines in, and the drawing moves until you leave. css/home-wide.css fades it in and out.
    They only show in the sideways layout, because phones have nothing to point with.

  Every drawing fits in a space that runs from -1 to 1 across and about -.65 to .65 down.
  It is given "t", the seconds since you pointed at it, and returns a list of lines in the order they are drawn:
    { points }              a line through [across, down] points
    { points, solid }       the same, but it also hides whatever is behind it
    { points, faint }       a lighter line
    { points, bright }      a thicker, whiter line

  1. Drawings
  2. Showing them
*/

/* ========== 1. Drawings ========== */

const sketches = {

  // Solar Turbines: a gas turbine from the side, cut in half, with its blades spinning and air moving through
  turbine(t) {
    const HOUSING = [[-1, .56], [-.78, .44], [-.1, .35], [.02, .5], [.3, .5], [.42, .4], [.76, .48], [1, .6]];
    const CORE = [[-.72, .18], [-.08, .26], [.04, .2], [.3, .2], [.42, .26], [.74, .26], [.92, .07], [1, .07]];
    const steps = Array.from({ length: 81 }, (_, i) => i / 80);

    // Reads a list above at any x, with a smooth curve from point to point
    const at = (list, x) => {
      const next = list.findIndex(point => point[0] >= x);
      if (next < 1) return next ? list.at(-1)[1] : list[0][1];
      const [fromX, from] = list[next - 1], [toX, to] = list[next];
      const part = (x - fromX) / (toX - fromX);
      return from + (to - from) * part * part * (3 - 2 * part);
    };
    const lines = [];

    // Core: a round nose, then the shaft
    const core = [
      ...steps.slice(0, 40).map(s => [-.9 + .18 * (1 - Math.cos(s * Math.PI)), .18 * Math.sin(s * Math.PI)]),
      ...steps.map(s => [-.72 + s * 1.72, at(CORE, -.72 + s * 1.72)]),
    ];
    lines.push({ points: [...core, ...core.map(([x, y]) => [x, -y]).reverse()], solid: true });

    for (const side of [-1, 1]) {
      // Housing, as thick as a real casting
      const wall = steps.map(s => [-1 + 2 * s, side * at(HOUSING, -1 + 2 * s)]);
      lines.push({ points: [...wall, ...wall.map(([x, y]) => [x, y + side * .05]).reverse(), wall[0]] });

      // Flame
      const long = .2 + .018 * Math.sin(t * 17 + side) + .012 * Math.sin(t * 29);
      const flame = steps.map(s => [.06 + long * (1 - Math.cos(s * 2 * Math.PI)) / 2, side * .35 + .05 * Math.sin(s * 2 * Math.PI) * (1 - .5 * Math.sin(s * Math.PI))]);
      lines.push({ points: flame });
    }

    // Rows of blades. Each slanted line is the tip of one blade, seen from the side.
    const rows = [...[0, 1, 2, 3, 4, 5, 6].map(n => [-.68 + n * .085, .052, .1]), ...[0, 1, 2].map(n => [.47 + n * .1, .066, -.13])];
    for (const [x, wide, twist] of rows) {
      const tall = at(HOUSING, x) - .02;
      const left = x - wide / 2, right = x + wide / 2;
      lines.push({ points: [[left, -tall], [right, -tall], [right, tall], [left, tall], [left, -tall]], solid: true });
      for (let n = 0; n < 16; n++) {
        const angle = (n / 16 * Math.PI * 2 + t * 2.6) % (Math.PI * 2);
        if (angle < .16 || angle > Math.PI - .16) continue;   // only the side facing you
        lines.push({ points: [[left, tall * Math.cos(angle - twist)], [right, tall * Math.cos(angle + twist)]], faint: true });
      }
    }

    // Air: short streaks that move from left to right between the core and the housing, above and below the flame
    const PATH = [[-1, .08], [-.76, .18], ...CORE];   // the core, with a smooth way in around the nose
    const along = part => -1 + 2 * part + .1 * Math.sin(part * Math.PI * 2);   // slower in the middle, where it is squeezed
    const LANES = [.16, .31, .69, .84];   // 0 is at the core, 1 is at the housing
    for (const side of [-1, 1]) {
      LANES.forEach((lane, row) => {
        for (let n = 0; n < 5; n++) {
          const front = ((n + row * .382 + (side > 0 ? .2 : 0)) / 5 + t * .42) % 1;
          const streak = Array.from({ length: 9 }, (_, i) => along(front * 1.07 - .07 * i / 8)).map(x => Math.min(1, Math.max(-1, x)));
          lines.push({ points: streak.map(x => [x, side * (at(PATH, x) + lane * (at(HOUSING, x) - at(PATH, x)))]), bright: true });
        }
      });
    }
    return lines;
  },

  // Redwire: a solar wing that unrolls until only a slim tube is left at the end, then sways a little
  wing(t) {
    const part = Math.min(1, Math.max(0, (t - .2) / 1.8));   // 1.8 is how many seconds it takes
    const done = part * part * (3 - 2 * part);               // 0 is rolled up, 1 is fully open
    const open = .12 + 1.6 * done;                           // how far out the end has moved
    const tube = .013;                                       // the tube the blanket is rolled around
    const roll = Math.sqrt(tube ** 2 + (.15 ** 2 - tube ** 2) * (1 - done));   // shrinks like a roll of paper
    const half = .46;                                        // half the width of the wing
    const lines = [];

    // "along" runs out from the base, "side" across the wing, and "up" lifts a point off it
    const place = (along, side, up = 0) => [
      -.84 + along * .92 + side * .26,
      .3 - along * .3 + side * .42 - up + .018 * along * Math.sin(t * 1.5 + along * 2),
    ];
    const straight = (from, to, side) =>
      Array.from({ length: 25 }, (_, i) => place(from + (to - from) * i / 24, side));

    // Base, and the two arms that hold the wing
    lines.push({ points: [place(0, -half), place(-.13, -.1), place(-.13, .1), place(0, half)] });
    lines.push({ points: [place(0, -half), place(0, half)] });

    // Blanket of solar cells: lines along it, then lines across it
    for (const side of [-.4, -.2, 0, .2, .4]) lines.push({ points: straight(0, open, side), faint: Math.abs(side) < .4 });
    for (let along = .1; along < open; along += .1) lines.push({ points: [place(along, -.4), place(along, .4)], faint: true });

    // The two booms that push it open
    for (const side of [-half, half]) lines.push({ points: straight(0, open, side) });

    // The roll at the end: a long cylinder that shrinks down to the bare tube
    const rim = (angle, side) => place(open + roll * Math.cos(angle), side, roll + roll * Math.sin(angle));
    const circle = side => Array.from({ length: 33 }, (_, i) => rim(i / 32 * Math.PI * 2, side));
    const far = half * -1.06, close = half * 1.06;
    const edge = .51;   // the angle where the cylinder curves out of sight, from this point of view
    const near = circle(close);
    lines.push({ points: circle(far), solid: true });
    lines.push({ points: [rim(edge, far), rim(edge, close), rim(edge + Math.PI, close), rim(edge + Math.PI, far)], solid: true });
    lines.push({ points: near, solid: true });

    // The layers still on the roll, seen from the near end. They run out as the wing opens.
    const layers = (roll - tube) / .044;
    if (layers > .1) {
      lines.push({
        points: Array.from({ length: 81 }, (_, i) => {
          const angle = (1 - i / 80) * layers * Math.PI * 2 - Math.PI / 2;
          const out = tube + (roll - tube) * i / 80;
          return place(open + out * Math.cos(angle), close, roll + out * Math.sin(angle));
        }),
        faint: true,
      });
    }
    return lines;
  },

  // UC Santa Barbara: the NOAA sampler on its buoy, riding the waves.
  // Drawn from the team photo: a rounded float with the plate set inside it, 30 samplers around the edge,
  // the rotary table in the middle carrying the ethanol tank and the beam, the rail with its motor at the
  // end of the beam, two solar panels, and the counterweight pipe below. The beam turns from sampler to sampler.
  buoy(t) {
    const lines = [];
    const tilt = .06 * Math.sin(t * 1.25);
    const bob = .03 * Math.sin(t * 1.7 + 1);

    // Moves a point of the buoy with the water
    const ride = ([x, y]) => [x * Math.cos(tilt) - y * Math.sin(tilt), .12 + bob + x * Math.sin(tilt) + y * Math.cos(tilt)];
    const oval = (wide, y, x = 0, flat = .24) => Array.from({ length: 49 }, (_, i) => {
      const angle = i / 48 * Math.PI * 2;
      return ride([x + wide * Math.cos(angle), y + wide * flat * Math.sin(angle)]);
    });
    // The near half of an upright cylinder, from its bottom edge round to its top edge, closed
    const cylinder = (wide, bottom, top, x = 0) => {
      const low = oval(wide, bottom, x), high = oval(wide, top, x);
      return [...low.slice(0, 25), ...high.slice(24, 49), low[0]];
    };
    const box = (left, right, low, high) => [[left, low], [left, high], [right, high], [right, low], [left, low]].map(ride);

    // The sea. Each line has its own length, and most trail off in a short dash, so the water has no hard edge.
    const swell = (x, level) => level + (.012 + .03 * level) * (Math.sin(x * 7 - t * 1.6 + level * 11) + .4 * Math.sin(x * 13 + t * 1.1));
    const stretch = (from, to, level) => {
      const steps = Math.ceil((to - from) * 30);
      return {
        points: Array.from({ length: steps + 1 }, (_, i) => {
          const x = from + (to - from) * i / steps;
          return [x, swell(x, level)];
        }),
        faint: true,
      };
    };
    const wave = (level, from, to) => {
      lines.push(stretch(from, to, level));
      if (from > -1) lines.push(stretch(from - .09 - level * .12, from - .04, level));
      if (to < 1) lines.push(stretch(to + .04, to + .1 + level * .1, level));
    };

    // Water behind the buoy
    wave(.04, -.74, .62);
    wave(.12, -1.1, .86);
    wave(.2, -.9, 1.1);

    // The counterweight pipe, hanging under the water
    lines.push({ points: [[-.05, .14], [-.05, .9]].map(ride), faint: true });
    lines.push({ points: [[.05, .14], [.05, .9]].map(ride), faint: true });

    // The float: a thick ring with a rounded top edge
    lines.push({ points: cylinder(.6, .15, 0), solid: true });
    lines.push({ points: oval(.6, 0), solid: true });
    lines.push({ points: oval(.565, -.01), faint: true });
    lines.push({ points: oval(.6, .105).slice(0, 25), faint: true });   // where the black band starts

    // The aluminum plate, set down inside the ring
    lines.push({ points: oval(.5, .012) });

    // The beam turns on the rotary table, one sampler at a time: it stops, the carriage runs down
    // and back up the rail, then the beam turns on to the next of the 30 samplers.
    const step = Math.PI * 2 / 30, start = .5;
    const cycle = t / 2.4, stop = Math.floor(cycle), into = (cycle - stop) * 2.4;
    const turn = into < 1.6 ? 0 : (1 - Math.cos((into - 1.6) / .8 * Math.PI)) / 2;
    const dip = into < 1.6 ? Math.sin(into / 1.6 * Math.PI) : 0;
    const arm = start + (stop + turn) * step;
    // A point on the plate (or raised above it), from its distance out, its angle and its offset sideways
    const flat = (out, angle, side = 0, up = 0) => ride([
      out * Math.cos(angle) - side * Math.sin(angle),
      .012 - up + .24 * (out * Math.sin(angle) + side * Math.cos(angle)),
    ]);

    // The 30 samplers in a ring near the edge of the plate, the far ones first
    const samplers = Array.from({ length: 30 }, (_, n) => start + n * step)
      .sort((one, two) => Math.sin(one) - Math.sin(two));
    for (const angle of samplers) {
      const [x, y] = [.44 * Math.cos(angle), .012 + .44 * .24 * Math.sin(angle)];
      lines.push({ points: box(x - .012, x + .012, y, y - .045), solid: true });
    }

    // The rotary table in the middle, then the beam reaching out from it
    lines.push({ points: cylinder(.14, .012, -.025), solid: true });
    lines.push({ points: oval(.14, -.025), solid: true });
    // The beam has some depth: its near side first, then its end if that faces us, then its top
    const near = Math.cos(arm) > 0 ? .045 : -.045;
    lines.push({ points: [flat(.1, arm, near, .06), flat(.46, arm, near, .06), flat(.46, arm, near, .03), flat(.1, arm, near, .03), flat(.1, arm, near, .06)], solid: true });
    if (Math.sin(arm) > 0) {
      lines.push({ points: [flat(.46, arm, -.045, .06), flat(.46, arm, .045, .06), flat(.46, arm, .045, .03), flat(.46, arm, -.045, .03), flat(.46, arm, -.045, .06)], solid: true });
    }
    lines.push({
      points: [flat(.1, arm, -.045, .06), flat(.46, arm, -.045, .06), flat(.46, arm, .045, .06), flat(.1, arm, .045, .06), flat(.1, arm, -.045, .06)],
      solid: true,
    });

    // The rail at the end of the beam, with the motor on top and the carriage that runs down to the sampler
    const [tx, ty] = [.41 * Math.cos(arm), .012 - .06 + .41 * .24 * Math.sin(arm)];
    const slide = ty - .34 + .26 * dip;
    const rail = () => {
      lines.push({ points: box(tx - .035, tx + .035, ty, ty - .44), solid: true });
      lines.push({ points: [[tx, ty - .42], [tx, ty - .02]].map(ride), faint: true });
      lines.push({ points: box(tx - .05, tx + .05, ty - .44, ty - .54), solid: true });
      lines.push({ points: box(tx - .075, tx + .075, slide, slide - .07), solid: true });
    };
    const behind = Math.sin(arm) < 0;
    if (behind) rail();

    // The ethanol tank, riding on the table
    lines.push({ points: cylinder(.1, -.03, -.19), solid: true });
    lines.push({ points: oval(.1, -.19), solid: true });

    // Two solar panels side by side on a frame, tipped back a little, with their cells
    const panel = (across, back) => ride([-.46 + across * .8 + back * .07, -.11 - back * .15 - across * .03]);
    for (const across of [.15, .85]) lines.push({ points: [ride([-.46 + across * .8, .01]), panel(across, 0)], faint: true });
    for (const [from, to] of [[0, .485], [.515, 1]]) {
      lines.push({ points: [panel(from, 0), panel(to, 0), panel(to, 1), panel(from, 1), panel(from, 0)], solid: true });
      for (let n = 1; n < 4; n++) {
        const across = from + (to - from) * n / 4;
        lines.push({ points: [panel(across, 0), panel(across, 1)], faint: true });
      }
      lines.push({ points: [panel(from, .5), panel(to, .5)], faint: true });
    }

    // The rail comes last when the beam points this way, so it stands in front of the panels
    if (!behind) rail();

    // Water in front: the waterline across the float, then the near swell over the pipe
    wave(.36, -1.1, .8);
    wave(.46, -.82, 1.1);
    wave(.55, -1.1, .7);
    wave(.64, -.62, 1.1);
    return lines;
  },
};


/* ========== 2. Showing them ========== */

function startSketch(canvas) {
  const job = canvas.closest('.job');
  const draw = sketches[canvas.dataset.sketch];
  const pen = canvas.getContext('2d');

  let startedAt = 0;
  let nextFrame = 0;    // the frame we are waiting for, or 0 when nothing is showing
  let stopSoon = 0;     // a timer that waits for the fade to finish

  function frame(time) {
    const t = Math.max(0, time - startedAt) / 1000;
    const w = canvas.clientWidth, h = canvas.clientHeight;
    const sharp = Math.min(2, devicePixelRatio);
    const size = Math.min(w / 2.06, h / 1.36);

    // Setting the size also clears the canvas
    canvas.width = w * sharp;
    canvas.height = h * sharp;
    pen.setTransform(sharp, 0, 0, sharp, w * sharp / 2, h * sharp / 2);
    const colors = getComputedStyle(canvas);
    const ink = colors.color, white = colors.getPropertyValue('--paper');
    pen.lineJoin = pen.lineCap = 'round';

    const lines = draw(t);
    lines.forEach(({ points, solid, faint, bright }, i) => {
      // Each line starts a little after the one before it, and is drawn from one end to the other
      const drawn = Math.max(0, Math.min(1, (t - i / lines.length * .6) / .5));
      if (!drawn) return;
      const path = new Path2D();
      let long = 0;
      points.forEach(([x, y], n) => {
        path.lineTo(x * size, y * size);
        if (n) long += Math.hypot(x - points[n - 1][0], y - points[n - 1][1]) * size;
      });

      // Rub out what is behind a solid shape, so the green of the page shows through
      if (solid) {
        pen.globalCompositeOperation = 'destination-out';
        pen.globalAlpha = drawn;
        pen.fill(path);
        pen.globalCompositeOperation = 'source-over';
      }
      pen.strokeStyle = bright ? white : ink;
      pen.lineWidth = bright ? 1.7 : 1.15;
      pen.globalAlpha = faint ? .6 : 1;
      pen.setLineDash(drawn < 1 ? [long * drawn, long + 1] : []);
      pen.stroke(path);
    });
    nextFrame = requestAnimationFrame(frame);
  }

  function show() {
    clearTimeout(stopSoon);
    if (nextFrame || canvas.clientHeight < 90) return;   // already showing, or too little room on this screen
    startedAt = performance.now();
    nextFrame = requestAnimationFrame(frame);
  }

  // Keep moving until the drawing has faded out
  function hide() {
    clearTimeout(stopSoon);
    stopSoon = setTimeout(() => {
      cancelAnimationFrame(nextFrame);
      nextFrame = 0;
    }, 400);
  }

  job.addEventListener('pointerenter', show);
  job.addEventListener('pointerleave', hide);
  job.addEventListener('focus', show);
  job.addEventListener('blur', hide);
}

document.querySelectorAll('.sketch').forEach(startSketch);
