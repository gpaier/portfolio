/*
  SIDEWAYS: the home page's sideways scrolling, and the Datsun photo that changes from primer to paint.
  Loaded by index.html only, after site.js.

  How it works
    The page is made very tall, so the browser scrolls down as normal. .view stays still on the
    screen, and the distance scrolled down is used to move .track (the row of sections) to the left.
    The row glides towards where it should be, instead of jumping there.

  Who gets it
    Windows at least 1024px wide and 560px tall. Phones, small tablets, people who ask for less
    movement, and browsers without JavaScript get a normal page that scrolls down.

  1. Setup
  2. Datsun photo
  3. Moving the row
  4. Turning it on and off
  5. Links and keyboard
  6. Trackpads and fingers
  7. Start
*/

/* ========== 1. Setup ========== */

const stage = document.querySelector('.stage'); // made tall, to give the page something to scroll
const track = document.querySelector('.track'); // the row of sections
const wipe = document.querySelector('.wipe');   // the Datsun photos
const wideScreen = matchMedia('(min-width: 1024px) and (min-height: 560px) and (prefers-reduced-motion: no-preference)');

let active = false;   // is the sideways layout on?
let maxScroll = 0;    // how far the row can move, in pixels
let position = 0;     // how far it has moved so far
let lastTime = 0;     // time of the previous frame
let nextFrame = 0;    // the frame we are waiting for, or 0 when the row is still

// Keeps a number between a lowest and highest value
const clamp = (number, low, high) => Math.min(high, Math.max(low, number));

// Distance from the start of the row to an element
const startOf = element => element.getBoundingClientRect().left - track.getBoundingClientRect().left;


/* ========== 2. Datsun photo ========== */

// 0 is all primer, 1 is all paint
function showPaint(amount) {
  wipe.style.setProperty('--cut', (1 - clamp(amount, 0, 1)) * 100 + '%');
}

// Normal layout: the paint appears as the photo moves up the screen.
// With less movement it stays half and half.
function showPaintOnScroll() {
  if (active || calm.matches) return;
  const photo = wipe.getBoundingClientRect();
  const middle = photo.top + photo.height / 2;
  const screen = root.clientHeight;
  showPaint((screen * .8 - middle) / (screen * .35));
}


/* ========== 3. Moving the row ========== */

// Puts the row where it should be, and updates everything that depends on it
function placeRow() {
  track.style.transform = `translate3d(${-position}px, 0, 0)`;
  updateBar(maxScroll ? position / maxScroll : 0);
  showPaint((innerWidth * 1.05 - wipe.getBoundingClientRect().right) / (innerWidth * .5));
}

// Runs once per frame. Each time, the row covers part of the distance that is left, so it
// starts quickly and slows down as it arrives.
function glide(time) {
  const seconds = Math.min((time - lastTime) / 1000, .05);
  const distanceLeft = clamp(scrollY, 0, maxScroll) - position;
  const arrived = Math.abs(distanceLeft) < .3;
  lastTime = time;

  position += distanceLeft * (1 - Math.exp(-6 * seconds)); // a bigger number than 6 follows more tightly
  if (arrived) position += distanceLeft;
  placeRow();

  nextFrame = arrived ? 0 : requestAnimationFrame(glide);
}

function startGliding() {
  if (!active || nextFrame) return;
  lastTime = performance.now();
  nextFrame = requestAnimationFrame(glide);
}

// Works out how long the row is. Runs again when the window or the row changes size,
// and keeps you at the same place in the page.
function measure() {
  if (!active) return;
  const before = maxScroll;
  const progress = before ? scrollY / before : 0;

  maxScroll = Math.max(0, track.offsetWidth - stage.clientWidth);
  stage.style.height = maxScroll + innerHeight + 'px';
  if (before && Math.abs(before - maxScroll) > 1) scrollTo(0, progress * maxScroll);

  position = clamp(scrollY, 0, maxScroll);
  placeRow();
}


/* ========== 4. Turning it on and off ========== */

// The section you are at, so turning a tablet or resizing the window does not lose your place
let place = null;
let resizing = 0;   // a timer that runs while the window is changing size

function notePlace() {
  if (resizing) return;   // the layout is in between, so keep the last good place
  const atEnd = !active && scrollY > 0 && scrollY + innerHeight >= root.scrollHeight - 2;
  place = atEnd ? sections.at(-1) : sections.findLast(section => active
    ? Math.min(startOf(section), maxScroll) <= scrollY + 2
    : section.getBoundingClientRect().top <= innerHeight * .3) || sections[0];
}

function chooseLayout() {
  active = wideScreen.matches;
  root.classList.toggle('sideways', active);

  if (active) {
    measure();
    if (place) goTo(place);
    position = clamp(scrollY, 0, maxScroll);
    placeRow();
    return;
  }

  // Back to the normal layout: undo everything above
  cancelAnimationFrame(nextFrame);
  nextFrame = maxScroll = position = 0;
  stage.style.height = track.style.transform = '';
  wipe.style.removeProperty('--cut');
  if (place) place.scrollIntoView();
  showPaintOnScroll();
  updateBarOnScroll();
}

addEventListener('scroll', startGliding, { passive: true });
addEventListener('scroll', showPaintOnScroll, { passive: true });
addEventListener('scroll', notePlace, { passive: true });
addEventListener('resize', () => {
  clearTimeout(resizing);
  resizing = setTimeout(() => { resizing = 0; notePlace(); }, 300);
});
addEventListener('resize', measure);
addEventListener('resize', showPaintOnScroll);
new ResizeObserver(measure).observe(track);
wideScreen.addEventListener('change', chooseLayout);


/* ========== 5. Links and keyboard ========== */

// The section a link such as #projects points to, or null
const sectionFor = hash => document.getElementById(hash.slice(1));

function goTo(section) {
  scrollTo(0, clamp(startOf(section), 0, maxScroll));
}

// Links to a section of this page
document.addEventListener('click', event => {
  const link = event.target.closest('a[href^="#"]');
  if (!link || event.metaKey || event.ctrlKey || event.shiftKey) return; // leave "open in new tab" alone
  menu.close();
  const section = sectionFor(link.hash);
  if (!active || !section) return;
  event.preventDefault();
  // Add to the history before moving, so Back returns to where you were
  if (location.hash !== link.hash) history.pushState({ byLink: true }, '', link.hash);
  goTo(section);
  // The next Tab carries on from the section
  section.tabIndex = -1;
  section.focus({ preventScroll: true });
});

// A #section typed into the address bar. The browser handles Back and the links above by itself.
addEventListener('hashchange', () => {
  const section = sectionFor(location.hash);
  if (active && section && !history.state?.byLink) goTo(section);
});

// Keep whatever the Tab key lands on in view
track.addEventListener('focusin', event => {
  if (!active || !event.target.matches('a:focus-visible')) return;
  const box = event.target.getBoundingClientRect();
  if (box.left >= rail.offsetWidth && box.right <= innerWidth) return; // already visible
  const section = event.target.closest('section, header, footer');
  const fits = section.offsetWidth <= innerWidth;
  const target = fits ? startOf(section) : startOf(event.target) - innerWidth * .12;
  scrollTo(0, clamp(target, 0, maxScroll));
});

// Left and right arrow keys
addEventListener('keydown', event => {
  if (!active || menu.open || event.metaKey || event.altKey || event.ctrlKey) return;
  const direction = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
  if (!direction) return;
  event.preventDefault();
  scrollBy(0, direction * innerWidth * .25);
});


/* ========== 6. Trackpads and fingers ========== */

// Sideways swipes on a trackpad. Up and down swipes already work.
addEventListener('wheel', event => {
  const mostlySideways = Math.abs(event.deltaX) > Math.abs(event.deltaY);
  if (!active || menu.open || event.ctrlKey || !mostlySideways) return;
  event.preventDefault();
  scrollBy(0, event.deltaX);
}, { passive: false });

// Sideways finger swipes on large tablets
let lastTouch = 0;
track.addEventListener('touchstart', event => {
  lastTouch = event.touches[0].clientX;
}, { passive: true });
track.addEventListener('touchmove', event => {
  if (!active || event.touches.length > 1) return;
  const touch = event.touches[0].clientX;
  scrollBy(0, lastTouch - touch);
  lastTouch = touch;
}, { passive: true });


/* ========== 7. Start ========== */

chooseLayout();

// Open at the #section in the address, but let Back and Reload return to where you were
const firstVisit = performance.getEntriesByType('navigation')[0]?.type === 'navigate';
if (active && firstVisit && sectionFor(location.hash)) {
  goTo(sectionFor(location.hash));
  position = clamp(scrollY, 0, maxScroll);
  placeRow();
}
