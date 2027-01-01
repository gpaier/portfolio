/*
  FILMS: the photos on the Lightstruck page that you drag across to compare, such as digital with film.
  Loaded by projects/lightstruck.html only.

  How it works
    Two photos sit on top of each other. The top one is cut off to the left of --at, and
    css/pages.css does the cutting. Dragging changes --at. So do the arrow keys, through a range
    input you can't see but can reach with the Tab key.

  1. Dragging
  2. Choosing a film
*/

/* ========== 1. Dragging ========== */

for (const compare of document.querySelectorAll('.compare')) {
  const range = compare.querySelector('input');
  range.hidden = false; // it does nothing without JavaScript, so it starts hidden

  range.addEventListener('input', () => compare.style.setProperty('--at', range.value + '%'));

  const moveTo = event => {
    const box = compare.getBoundingClientRect();
    const at = Math.max(0, Math.min(100, (event.clientX - box.left) / box.width * 100));
    range.value = at;
    compare.style.setProperty('--at', at + '%');
  };

  compare.addEventListener('pointerdown', event => {
    if (event.button) return; // only the main mouse button
    event.preventDefault();   // stops the browser from dragging the picture itself
    compare.setPointerCapture(event.pointerId);
    moveTo(event);
  });

  compare.addEventListener('pointermove', event => {
    if (compare.hasPointerCapture(event.pointerId)) moveTo(event);
  });
}


/* ========== 2. Choosing a film ========== */

const choices = document.querySelector('.choices');
const film = document.querySelector('.films .over');
const filmName = document.querySelector('.films .tag.film');

choices.hidden = false;

choices.addEventListener('click', async event => {
  const button = event.target.closest('button');
  if (!button) return;
  for (const other of choices.children) other.setAttribute('aria-pressed', other === button);

  // Load the photo first, so the old one stays until the new one is ready
  const next = new Image();
  next.src = button.dataset.film;
  await next.decode().catch(() => {});
  if (button.getAttribute('aria-pressed') !== 'true') return; // another film was chosen meanwhile

  film.src = next.src;
  film.alt = `The same photo on ${button.textContent.replace('Simulated', 'simulated')}`;
  filmName.textContent = button.textContent;
});
