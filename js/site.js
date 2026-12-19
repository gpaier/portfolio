// Menu, reveals, and sideways scrolling for the home page. No libraries.
const root = document.documentElement;
const calm = matchMedia('(prefers-reduced-motion: reduce)');
root.classList.toggle('motion', !calm.matches);

// Menu. The side bar stays visible beside it, so a click there closes it too.
const menu = document.querySelector('.menu');
const rail = document.querySelector('.rail');
document.querySelector('.burger').addEventListener('click', () => {
  menu.showModal();
  paint();
  menu.querySelector('[aria-current]')?.focus();
});
menu.querySelector('.shut').addEventListener('click', () => menu.close());
menu.addEventListener('click', e => {
  const r = menu.getBoundingClientRect();
  if (e.target === menu && (e.clientX < r.left || e.clientY < r.top)) menu.close();
});
menu.addEventListener('close', () => paint());

// Side bar: takes the colours and name of the section beside it, and shows how far along you are
const panels = [...document.querySelectorAll('[data-name]')];
const sideways = () => root.classList.contains('sideways');

function paint(done) {
  const b = rail.getBoundingClientRect(), upright = b.height > b.width;
  const px = upright ? b.right + 2 : innerWidth / 2;
  const py = upright ? innerHeight / 2 : b.bottom + 2;
  const here = panels.find(p => {
    const r = p.getBoundingClientRect();
    return sideways() ? r.left <= px && r.right > px : r.top <= py && r.bottom > py;
  }) || panels[0];
  const look = getComputedStyle(menu.open ? menu : here);
  rail.style.setProperty('--bar', look.backgroundColor === 'rgba(0, 0, 0, 0)' ? getComputedStyle(document.body).backgroundColor : look.backgroundColor);
  rail.style.setProperty('--on-bar', look.color);
  if (done !== undefined) rail.style.setProperty('--done', done);
  const name = here.dataset.name;
  rail.querySelector('.where').textContent = name;
  for (const a of menu.querySelectorAll('nav a')) {
    if (a.textContent === name) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
  }
}

function upDown() {
  if (!sideways()) paint(scrollY / Math.max(1, root.scrollHeight - innerHeight));
}
addEventListener('scroll', upDown, { passive: true });
addEventListener('resize', upDown);
upDown();

// Headings and project names rise into place the first time they are seen
const seen = new IntersectionObserver(items => {
  for (const i of items) if (i.isIntersecting) {
    seen.unobserve(i.target);
    if (i.target.matches('[data-lines]') && !calm.matches) byLine(i.target);
    i.target.classList.add('seen');
  }
}, { threshold: .1 });
document.querySelectorAll('.rise, .unveil, [data-lines]').forEach(el => seen.observe(el));

// Brings a paragraph in one line at a time, then puts the plain text back
function byLine(el) {
  const text = el.textContent, lines = [];
  el.innerHTML = '';
  const words = text.split(' ').map(w => {
    const s = document.createElement('span');
    s.textContent = w;
    el.append(s, ' ');
    return s;
  });
  let top = null;
  for (const s of words) {
    if (s.offsetTop !== top) { top = s.offsetTop; lines.push([]); }
    lines[lines.length - 1].push(s.textContent);
  }
  el.replaceChildren(...lines.map((l, n) => {
    const row = document.createElement('span'), inner = document.createElement('span');
    row.className = 'rise';
    row.style.setProperty('--i', n * 1.6);
    inner.textContent = l.join(' ') + ' ';
    row.append(inner);
    return row;
  }));
  el.offsetWidth; // start from the hidden position
  for (const row of el.children) row.classList.add('seen');
  setTimeout(() => { el.textContent = text; }, 1200 + lines.length * 90);
}

// Sideways scrolling.
// The page still scrolls normally; this turns that distance into sideways movement.
// Phones, small tablets, reduced motion and no-JavaScript visitors get a normal page.
const track = document.querySelector('.track');
if (track) {
  const stage = document.querySelector('.stage');
  const wipe = document.querySelector('.wipe');
  const wide = matchMedia('(min-width: 1024px) and (min-height: 560px) and (prefers-reduced-motion: no-preference)');
  const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));

  let on = false, max = 0, x = 0, last = 0, frame = 0;
  const room = () => stage.clientWidth; // page width beside the side bar

  // Datsun: primer turns into finished paint as the photo crosses the screen. 0 is all primer, 1 all paint.
  const repaint = done => wipe.style.setProperty('--cut', (1 - clamp(done, 0, 1)) * 100 + '%');

  // Normal page: follows the photo up the screen. With reduced motion it stays half and half.
  function repaintDown() {
    if (on || calm.matches) return;
    const r = wipe.getBoundingClientRect(), tall = root.clientHeight;
    repaint((tall * .8 - (r.top + r.height / 2)) / (tall * .35));
  }

  const leftOf = el => el.getBoundingClientRect().left - track.getBoundingClientRect().left;

  function draw() {
    track.style.transform = `translate3d(${-x}px, 0, 0)`;
    paint(max ? x / max : 0);
    repaint((innerWidth * 1.05 - wipe.getBoundingClientRect().right) / (innerWidth * .5));
  }

  function step(now) {
    const dt = Math.min((now - last) / 1000, .05);
    const gap = clamp(scrollY, 0, max) - x;
    last = now;
    x += gap * (1 - Math.exp(-6 * dt));
    if (Math.abs(gap) < .3) x += gap;
    draw();
    frame = Math.abs(gap) < .3 ? 0 : requestAnimationFrame(step);
  }

  function wake() {
    if (!on || frame) return;
    last = performance.now();
    frame = requestAnimationFrame(step);
  }

  function measure() {
    if (!on) return;
    const at = max ? scrollY / max : 0, before = max;
    max = Math.max(0, track.offsetWidth - room());
    stage.style.height = max + innerHeight + 'px';
    if (before && Math.abs(before - max) > 1) scrollTo(0, at * max);
    x = clamp(scrollY, 0, max);
    draw();
  }

  function go(hash) {
    const el = hash.length > 1 && document.getElementById(hash.slice(1));
    if (!el) return false;
    scrollTo(0, clamp(leftOf(el), 0, max));
    return true;
  }

  function setMode() {
    on = wide.matches;
    root.classList.toggle('sideways', on);
    if (on) return measure();
    cancelAnimationFrame(frame);
    frame = max = x = 0;
    stage.style.height = track.style.transform = '';
    wipe.style.removeProperty('--cut');
    repaintDown();
    upDown();
  }

  addEventListener('scroll', wake, { passive: true });
  addEventListener('resize', measure);
  addEventListener('scroll', repaintDown, { passive: true });
  addEventListener('resize', repaintDown);
  new ResizeObserver(measure).observe(track);
  wide.addEventListener('change', setMode);

  // Links to a section
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]');
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
    menu.close();
    if (!on || !go(a.hash)) return;
    e.preventDefault();
    if (location.hash !== a.hash) history.pushState(null, '', a.hash);
    if (a.classList.contains('skip')) document.getElementById('main').focus({ preventScroll: true });
  });

  // Keep whatever the Tab key lands on in view
  track.addEventListener('focusin', e => {
    if (!on || !e.target.matches('a:focus-visible')) return;
    const r = e.target.getBoundingClientRect();
    if (r.left >= rail.offsetWidth && r.right <= innerWidth) return;
    const panel = e.target.closest('section, header, footer');
    const at = panel.offsetWidth <= innerWidth ? leftOf(panel) : leftOf(e.target) - innerWidth * .12;
    scrollTo(0, clamp(at, 0, max));
  });

  // Left and right arrow keys
  addEventListener('keydown', e => {
    if (!on || menu.open || e.metaKey || e.altKey || e.ctrlKey) return;
    const dir = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!dir) return;
    e.preventDefault();
    scrollBy(0, dir * innerWidth * .25);
  });

  // Sideways trackpad swipes
  addEventListener('wheel', e => {
    if (!on || menu.open || e.ctrlKey || Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
    e.preventDefault();
    scrollBy(0, e.deltaX);
  }, { passive: false });

  // Sideways finger swipes on large tablets
  let touchX = 0;
  track.addEventListener('touchstart', e => { touchX = e.touches[0].clientX; }, { passive: true });
  track.addEventListener('touchmove', e => {
    if (!on || e.touches.length > 1) return;
    const now = e.touches[0].clientX;
    scrollBy(0, touchX - now);
    touchX = now;
  }, { passive: true });

  setMode();
  // Follow a #section in the address, but let Back and Reload return to where you were
  const fresh = performance.getEntriesByType('navigation')[0]?.type === 'navigate';
  if (on && fresh && location.hash && go(location.hash)) { x = clamp(scrollY, 0, max); draw(); }
}
