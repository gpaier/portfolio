/*
  LAYERS: the picture of light going through the simulated film on the Lightstruck page.
  Loaded by projects/lightstruck.html only, after js/layers-data.js.

  How it works
    The simulation traced real paths, and layers-data.js holds six of them, one for each thing that can
    happen to a photon. This file draws them on a slice through the film, with words beside each one, so
    the picture makes sense by itself. The lines draw themselves once and then stay.
    The movement and colors are in css/pages.css.

  1. Setup          the words in the picture
  2. The film       layers, their names and the crystals
  3. The light      six photons and what happens to them
  4. Choosing a place in the photo
  5. Start
*/

/* ========== 1. Setup ========== */

const lightBox = document.querySelector('.light');
const slice = lightBox.querySelector('.slice');
const places = [...lightBox.querySelectorAll('.spot')];
const { depths, thickness } = LIGHT;

// Layers that do the same job are drawn as one band. "from" and "to" are layer numbers in the data.
const bands = [
  { name: 'Clear coat', from: 0, to: 0, look: 'clear' },
  { name: 'Blue layers', from: 1, to: 3, look: 'blue', note: 'Fast, medium and slow' },
  { name: 'Yellow filter', from: 4, to: 4, look: 'yellow' },
  { name: 'Green layers', from: 5, to: 7, look: 'green', note: 'Fast, medium and slow' },
  { name: 'Orange mask', from: 8, to: 8, look: 'orange' },
  { name: 'Red layers', from: 9, to: 11, look: 'red', note: 'Fast, medium and slow' },
  { name: 'Anti-glow layer', from: 12, to: 12, look: 'dark', note: 'Only a trace of it' },
  { name: 'Clear base', from: 13, to: 13, look: 'clear', note: 'Really 0.125 mm thick' },
];

// The words beside each photon, in the order of LIGHT.photons. "lane" is how much of the width it gets.
const stories = [
  { look: 'blue', lane: 1, words: ['Caught by a', 'crystal in the', 'blue layers'] },
  { look: 'blue', lane: 1, words: ['Stopped by the', 'yellow filter,', 'so blue stays', 'out of the', 'layers below'] },
  { look: 'green', lane: 1, words: ['Caught in the', 'green layers'] },
  { look: 'green', lane: 1.5, words: ['Bounces off the back,', 'then the orange', 'mask stops it'] },
  { look: 'red', lane: 1, words: ['Caught in the', 'red layers'] },
  { look: 'red', lane: 1.85, words: ['Bounces off the back and', 'is caught further over.', 'This is the red glow.'] },
];

const EMULSION = depths[13]; // the layers end here and the clear base starts

// Makes an SVG shape, for example make('rect', { x: 0 }, parent)
function make(tag, settings, parent, text) {
  const shape = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [name, value] of Object.entries(settings)) shape.setAttribute(name, value);
  if (text) shape.textContent = text;
  parent.append(shape);
  return shape;
}


/* ========== 2. The film ========== */

function drawSlice() {
  const width = slice.clientWidth;
  const narrow = width < 560;                // phones
  const small = width < 980;                 // phones and tablets: numbers beside the photons, and the words go below
  const gutter = narrow ? 106 : 186;         // room for the layer names
  const top = small ? 66 : 84;               // room for the light above the film
  const micron = small ? 23 : Math.min(29, width / 40); // pixels per micron
  const sideways = small ? (width - gutter) / 40 : micron;     // on phones the paths are squeezed sideways to fit
  const base = small ? 62 : 84;              // the base is drawn far thinner than it is
  const height = top + EMULSION * micron + base;
  const down = z => top + (z <= EMULSION ? z * micron : EMULSION * micron + (z - EMULSION) / 125 * base);

  lightBox.classList.toggle('numbers', small);
  slice.querySelector('svg')?.remove();
  const svg = make('svg', { width, height, viewBox: `0 0 ${width} ${height}`, role: 'img',
    'aria-label': 'A slice through the simulated film. Blue light is caught in the blue layers at the top, and a yellow filter stops the rest of it. Green light is caught in the green layers, and red light in the red layers near the bottom. Some light bounces off the back: the orange mask stops the green, and the red is caught on its way up, which makes the red glow.' }, slice);

  for (const band of bands) {
    const y = down(depths[band.from]);
    const tall = down(depths[band.to + 1]) - y;
    make('rect', { class: `band ${band.look}`, x: gutter, y, width: width - gutter, height: tall - 1 }, svg);
    for (let layer = band.from + 1; layer <= band.to; layer++) { // thin lines between fast, medium and slow
      make('line', { class: 'between', x1: gutter, x2: width, y1: down(depths[layer]), y2: down(depths[layer]) }, svg);
    }

    const lines = [[band.name, 'name']];
    if (band.note && !narrow) lines.push([band.note, 'note']);
    if (band.to > band.from) lines.push(['', 'note catch']); // "Catch 20% of the light", filled in by choose()
    const middle = y + tall / 2 - (lines.length - 1) * 9;
    lines.forEach(([words, kind], i) => make('text', { class: `${kind} ${band.look}`, x: 0, y: middle + i * 19 + 5 }, svg, words));
  }

  // What the picture is of, in its top corner
  make('text', { class: 'name', x: 0, y: 16 }, svg, 'Light from');
  make('text', { class: 'name', x: 0, y: 35 }, svg, 'the ').append(make('tspan', { class: 'from' }, svg));

  // All crystals in one shape. They are flat plates, so from the side each one is a thin bar.
  let plates = '';
  for (const [layer, x, z, size] of LIGHT.crystals) {
    const left = Math.max(gutter, gutter + (width - gutter) / 2 + (x - size / 2) * micron);
    const right = Math.min(width, gutter + (width - gutter) / 2 + (x + size / 2) * micron);
    if (right > left) plates += `M${left.toFixed(1)} ${down(z).toFixed(1)}H${right.toFixed(1)}`;
  }
  make('path', { class: 'plates', d: plates, 'stroke-width': Math.max(1.4, thickness[1] * micron * .7) }, svg);

  // What the marks mean, in the empty part of the base
  if (!small) {
    const x = gutter + 16, y = height - base + 24;
    make('rect', { class: 'mark', x, y: y - 8, width: 26, height: 6, rx: 3 }, svg);
    make('text', { class: 'note', x: x + 38, y }, svg, 'The crystal that caught it');
    make('path', { class: 'mark stop', d: `M${x + 8} ${y + 10}l10 10m0-10l-10 10` }, svg);
    make('text', { class: 'note', x: x + 38, y: y + 20 }, svg, 'Stopped by dye');
    make('path', { class: 'mark other', d: `M${x} ${y + 35}h26` }, svg);
    make('text', { class: 'note', x: x + 38, y: y + 40 }, svg, 'Other crystals');
  }

  drawLight(svg, { width, gutter, top, micron, sideways, down, small });
}


/* ========== 3. The light ========== */

function drawLight(svg, { width, gutter, top, micron, sideways, down, small }) {
  const lanes = stories.reduce((sum, story) => sum + story.lane, 0);
  const unit = (width - gutter) / lanes;
  let lane = gutter;

  // A heading over each pair of photons. choose() fills in how much of the light it is.
  ['Blue light', 'Green light', 'Red light'].forEach((name, i) => {
    const wide = (stories[i * 2].lane + stories[i * 2 + 1].lane) * unit;
    const x = lane + (small ? 4 : 14);
    const look = stories[i * 2].look;
    make('text', { class: `name ${look}`, x, y: 16 }, svg, width < 560 ? name.split(' ')[0] : name);
    make('text', { class: 'note part', x, y: 35 }, svg);
    make('line', { class: `arrive ${look}`, x1: lane + 3, x2: lane + wide - 3, y1: top - 1, y2: top - 1 }, svg);
    lane += wide;
  });

  lane = gutter;
  LIGHT.photons.forEach((photon, i) => {
    const story = stories[i];
    const flip = photon.path.at(-1)[0] < 0 ? -1 : 1; // drawn so that they all drift to the right
    const start = lane + (small ? 10 : 24);
    const points = photon.path.map(([x, z]) => [start + x * flip * sideways, down(z)]);
    const [endX, endY] = points.at(-1);
    const group = make('g', { class: `photon ${story.look}`, style: `--i:${i}` }, svg);
    const line = [[start, top - (small ? 22 : 34)], ...points].map(point => point.map(n => n.toFixed(1)).join(' ')).join('L');
    make('path', { class: 'trace', d: 'M' + line, pathLength: 1 }, group);

    const end = make('g', { class: 'end' }, group);
    if (photon.end === 'caught') {
      const wide = Math.max(12, photon.crystal * (small ? sideways : micron));
      make('rect', { class: 'hit', x: Math.min(endX - wide / 2, width - wide - 6), y: endY - 3, width: wide, height: 6, rx: 3 }, end);
    } else {
      make('path', { class: 'stop', d: `M${endX - 5} ${endY - 5}l10 10m0-10l-10 10` }, end);
    }

    if (small) {
      make('circle', { class: 'dot', cx: endX + 1, cy: endY - 15, r: 9 }, end);
      make('text', { class: 'number', x: endX + 1, y: endY - 11 }, end, i + 1);
    } else {
      // Words go under the end of the path, or above it when the photon was on its way back up
      const bounced = photon.path.some(point => point[1] > EMULSION);
      const x = bounced ? start + 16 : Math.max(lane + 6, endX - 40);
      const y = bounced ? endY - 20 - story.words.length * 18 : endY + 14;
      const paper = make('rect', { class: 'paper', rx: 4 }, end);
      const words = make('text', { class: 'words' }, end);
      story.words.forEach((line, n) => make('tspan', { x: x + 8, y: y + 17 + n * 18 }, words, line));
      const box = words.getBBox();
      for (const [name, value] of Object.entries({ x, y, width: box.width + 16, height: story.words.length * 18 + 10 })) paper.setAttribute(name, value);
    }
    lane += story.lane * unit;
  });
}


/* ========== 4. Choosing a place in the photo ========== */

let place = LIGHT.places.sky;

function choose(button) {
  for (const other of places) other.setAttribute('aria-pressed', other === button);
  place = LIGHT.places[button.dataset.place];
  fill();
  play();
}

function fill() {
  lightBox.querySelector('.count').textContent = place.perMicron;
  lightBox.querySelector('.fate').textContent = `Of every 100 photons, ${place.caught.reduce((a, b) => a + b)} are caught by a crystal. `
    + `Dye soaks up ${place.soaked}, ${place.front} go back out the front and ${place.back} leave through the back.`;

  const of = slice.clientWidth < 560 ? '%' : '% of the light';
  slice.querySelectorAll('.part').forEach((text, i) => { text.textContent = place.light[i] + of; });
  slice.querySelectorAll('.catch').forEach((text, i) => { text.textContent = 'Catch ' + place.caught[i] + of; });
  slice.querySelector('.from').textContent = lightBox.querySelector('.spot[aria-pressed="true"]').textContent.toLowerCase();

  // The light's spectrum, one bar per 10 nanometers, in the same three colors as the picture
  lightBox.querySelector('.spectrum').replaceChildren(...place.spectrum.map((strength, i) => {
    const bar = document.createElement('i');
    bar.style.height = strength * 100 + '%';
    bar.className = i < 10 ? 'blue' : i < 20 ? 'green' : 'red';
    return bar;
  }));
}

// Draws the six paths again, one after the other. Without movement they are simply there.
function play() {
  slice.classList.remove('go');
  slice.getBoundingClientRect(); // makes the browser notice, so the lines start over
  slice.classList.add('go');
}

for (const button of places) button.addEventListener('click', () => choose(button));


/* ========== 5. Start ========== */

lightBox.classList.add('ready'); // shows the drawing and hides the still picture

let drawnWidth = 0;
new ResizeObserver(() => {
  if (slice.clientWidth === drawnWidth) return;
  drawnWidth = slice.clientWidth;
  drawSlice();
  fill();
}).observe(slice);

// Start when the picture comes into view
new IntersectionObserver(([entry], watcher) => {
  if (!entry.isIntersecting) return;
  watcher.disconnect();
  play();
}, { threshold: .35 }).observe(slice);
