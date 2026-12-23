/*
  SITE: loaded by every page.

  1. Less movement   respects the visitor's device setting
  2. Menu            opening and closing
  3. Side bar        copies the color and name of the section beside it, and shows progress
  4. Reveals         text that rises into place the first time you see it
  5. Videos          play while you can see them
  6. Back link       the arrows above a project's title and at the bottom of the page
  7. Swipe arrow     shows on phones that a row of photos moves sideways

  The home page also loads sideways.js, which uses root, calm, menu, rail, updateBar and
  updateBarOnScroll from this file, and drawing.js.
*/

const root = document.documentElement; // the <html> tag


/* ========== 1. Less movement ========== */

// Some people set their phone or computer to show less movement. Then .motion is left off
// and the movement styles in the CSS files do nothing.
const calm = matchMedia('(prefers-reduced-motion: reduce)');
root.classList.toggle('motion', !calm.matches);


/* ========== 2. Menu ========== */

const menu = document.querySelector('.menu');
const rail = document.querySelector('.rail'); // the side bar

document.querySelector('.burger').addEventListener('click', () => {
  menu.showModal();
  updateBar();
  menu.querySelector('[aria-current]')?.focus(); // start on the current section
});

menu.querySelector('.shut').addEventListener('click', () => menu.close());

// The side bar stays visible beside the open menu, so a click there closes it too
menu.addEventListener('click', event => {
  const box = menu.getBoundingClientRect();
  const onBar = event.clientX < box.left || event.clientY < box.top;
  if (event.target === menu && onBar) menu.close();
});

menu.addEventListener('close', () => updateBar());


/* ========== 3. Side bar ========== */

// Every section with a data-name in the HTML. That name is what the bar shows.
const sections = [...document.querySelectorAll('[data-name]')];

const isSideways = () => root.classList.contains('sideways');

// Finds the section beside the bar and copies its colors and name.
// progress (0 to 1) moves the progress line. Leave it out to keep the line where it is.
function updateBar(progress) {
  const bar = rail.getBoundingClientRect();
  const upright = bar.height > bar.width;

  // A point just outside the middle of the bar
  const x = upright ? bar.right + 2 : innerWidth / 2;
  const y = upright ? innerHeight / 2 : bar.bottom + 2;

  const current = sections.find(section => {
    const box = section.getBoundingClientRect();
    return isSideways() ? box.left <= x && box.right > x : box.top <= y && box.bottom > y;
  }) || sections[0];

  // Colors. A section without its own background shows the page's color.
  const look = getComputedStyle(menu.open ? menu : current);
  const clear = look.backgroundColor === 'rgba(0, 0, 0, 0)';
  const background = clear ? getComputedStyle(document.body).backgroundColor : look.backgroundColor;
  rail.style.setProperty('--bar', background);
  rail.style.setProperty('--on-bar', look.color);
  if (progress !== undefined) rail.style.setProperty('--done', progress);

  // Name, here and in the menu
  const name = current.dataset.name;
  rail.querySelector('.where').textContent = name;
  for (const link of menu.querySelectorAll('nav a')) {
    if (link.textContent === name) link.setAttribute('aria-current', 'true');
    else link.removeAttribute('aria-current');
  }
}

// Pages that scroll up and down. sideways.js does this itself for the sideways layout.
function updateBarOnScroll() {
  if (isSideways()) return;
  const distance = Math.max(1, root.scrollHeight - innerHeight);
  updateBar(scrollY / distance);
}

addEventListener('scroll', updateBarOnScroll, { passive: true });
addEventListener('resize', updateBarOnScroll);
updateBarOnScroll();


/* ========== 4. Reveals ========== */

// Adds .seen the first time something comes into view. The CSS does the movement.
const watcher = new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (!entry.isIntersecting) continue;
    const element = entry.target;
    watcher.unobserve(element);
    if (element.matches('[data-lines]') && !calm.matches) revealByLine(element);
    element.classList.add('seen');
  }
}, { threshold: .1 });

document.querySelectorAll('.rise, .unveil, .win, [data-lines]').forEach(element => watcher.observe(element));

// Brings a paragraph in one line at a time, then puts the plain text back
function revealByLine(paragraph) {
  const text = paragraph.textContent;

  // Put every word in its own <span>, to see where the browser breaks the lines
  paragraph.innerHTML = '';
  const words = text.split(' ').map(word => {
    const span = document.createElement('span');
    span.textContent = word;
    paragraph.append(span, ' ');
    return span;
  });

  // Words at the same height are on the same line
  const lines = [];
  let lineTop = null;
  for (const word of words) {
    if (word.offsetTop !== lineTop) {
      lineTop = word.offsetTop;
      lines.push([]);
    }
    lines[lines.length - 1].push(word.textContent);
  }

  // Replace the words with one .rise box per line
  paragraph.replaceChildren(...lines.map((line, number) => {
    const outer = document.createElement('span');
    const inner = document.createElement('span');
    outer.className = 'rise';
    outer.style.setProperty('--i', number * 1.6); // each line starts a little later
    inner.textContent = line.join(' ') + ' ';
    outer.append(inner);
    return outer;
  }));

  paragraph.offsetWidth; // makes the browser draw the hidden lines first, so there is something to move from
  for (const line of paragraph.children) line.classList.add('seen');

  // Once it has finished, go back to normal text so it can wrap again if the window changes size
  setTimeout(() => { paragraph.textContent = text; }, 1200 + lines.length * 90);
}


/* ========== 5. Videos ========== */

// A video plays while you can see it and stops when you scroll past. It only downloads once it plays.
// With less movement set, it waits until someone presses play.
const player = new IntersectionObserver(entries => {
  for (const { target: video, isIntersecting } of entries) {
    if (!isIntersecting) video.pause();
    else if (!calm.matches) video.play().catch(() => {}); // if the browser says no, the play button still works
  }
}, { threshold: .4 });

document.querySelectorAll('video').forEach(video => player.observe(video));


/* ========== 6. Back link ========== */

// The links above a project's title and at the bottom of the page go to its section of the home page.
// If you came from the home page, they go back instead, so you land exactly where you were.
document.querySelectorAll('.back').forEach(back => back.addEventListener('click', event => {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return; // leave "open in new tab" alone
  if (!document.referrer || history.length < 2) return;

  // The home page can be /index.html or just /
  const page = url => url.origin + url.pathname.replace(/index\.html$/, '');
  if (page(new URL(document.referrer)) !== page(new URL(back.href))) return;

  event.preventDefault();
  history.back();
}));


/* ========== 7. Swipe arrow ========== */

// Puts "Swipe →" above the first row of photos you can swipe on a page. It is only a label, not a button.
// It is hidden when every photo already fits, as on a computer.
const strip = document.querySelector('.strip:not(.stack)');
if (strip) addSwipeArrow(strip);

function addSwipeArrow(strip) {
  const label = document.createElement('div');
  label.className = 'swipe';
  label.setAttribute('aria-hidden', 'true'); // screen readers go through the photos without swiping
  label.innerHTML = 'Swipe <svg viewBox="0 0 34 12"><path d="M0 6h33M28 1l5 5-5 5"/></svg>';
  strip.before(label);

  // Hidden if there is nothing to swipe, faded at the last photo
  const update = () => {
    const furthest = strip.scrollWidth - strip.clientWidth;
    label.hidden = furthest < 5;
    label.classList.toggle('faded', strip.scrollLeft > furthest - 5);
  };

  strip.addEventListener('scroll', update, { passive: true });
  new ResizeObserver(update).observe(strip); // also runs once at the start
}
