# gabepaier.com

Gabe Paier's portfolio. Plain HTML, CSS and JavaScript: no libraries, and nothing to install or build.

To preview it, double-click `index.html`. Save a file, refresh the browser, and you see the change.

## What is where

| File or folder | What it does |
| --- | --- |
| `index.html` | Home page: intro, about, experience, skills, projects, Datsun, off the clock, contact |
| `projects/` | One page per project. Solar Turbines, Redwire and the NOAA sampler open from Experience, not the Projects list |
| `outside/` | One page per item in Off the clock (the folder keeps its old name): photography, mountains, water, pottery (making.html) |
| `css/base.css` | Colors, fonts and basic text. **Start here to change the look.** |
| `css/menu.css` | Side bar and menu |
| `css/home.css` | Home page, normal layout (phones and tablets) |
| `css/home-wide.css` | Home page, sideways layout (wide screens) |
| `css/pages.css` | Project pages and Off the clock pages |
| `js/site.js` | Menu, side bar, text that rises into place, and videos |
| `js/sideways.js` | Sideways scrolling on the home page, and the Datsun photo that changes |
| `js/hero.js` | Gas turbine that runs beside the name on the first screen |
| `js/shapes.js` | The 3D tools that `hero.js`, `engine.js` and `rocket.js` are built with |
| `js/drawing.js` | Line drawing in the Off the clock section |
| `js/sketches.js` | Line drawings that appear when you point at a job in Experience |
| `js/board.js` | 3D board that turns as you scroll on the Microcontrollers page |
| `js/running.js` | Gas turbine that runs at the top of the Solar Turbines page |
| `js/engine.js` | Gas turbine and gas compressor that open up as you scroll on the Solar Turbines page |
| `js/rocket.js` | Rocket in flight at the top of the High power rocketry page, and a calmer one for it in the home page's Projects list |
| `js/films.js` | Photos you drag across on the Lightstruck page, to compare digital with film or one version with the next |
| `js/layers.js` | Light moving through the layers of simulated film on the Lightstruck page |
| `js/layers-data.js` | The paths `layers.js` draws, exported from the simulation. Not written by hand. |
| `assets/` | Photos and logos the site uses |
| `assets/preview.png` | The picture people see when a link to the site is shared |
| `assets/preview/` | The same for project pages that have their own, 1200 x 630 pixels |
| `assets/*-line.svg` | Line drawings for the Projects list (stove, mill, car, bolted joint, film), each with a little movement that stops for people who asked for less motion |
| `assets/favicon.svg`, `favicon.png` | The "GP" tab icon. The PNG is a 48px copy for browsers that can’t show the SVG. |
| `assets/apple-touch-icon.png` | "Gabe Paier" on green, 180px: what an iPhone shows when someone saves the site to the home screen |
| `images/` | Original photos. No page uses these. |
| `Gabriel_Paier_Resume.pdf` | The resume every "Resume" link opens |
| `CNAME` | Tells GitHub the site's address. Leave it alone. |
| `.gitignore` | Files git never uploads: notes, slides, spreadsheets, other PDFs and a folder named `private/` |

Every CSS and JavaScript file starts with a short description and a numbered list of its sections.

## How it fits together

- **HTML** is the content: words, links and pictures.
- **CSS** is the look. A rule like `.job { ... }` styles everything in the HTML with `class="job"`.
- **JavaScript** is what moves. It mostly adds or removes a class, and the CSS does the rest:

| Class | Added when |
| --- | --- |
| `.motion` | the visitor has not asked their device for less movement |
| `.sideways` | the window is wide enough for the sideways layout |
| `.seen` | something has come into view for the first time |
| `.now` | an item in Off the clock is the one being drawn |

## Reading the CSS

| You see | It means |
| --- | --- |
| `var(--green)` | use the setting `--green` from the top of `css/base.css` |
| `1vw`, `1vh` | 1% of the window's width, 1% of its height |
| `1em` | the size of the text it is used in |
| `clamp(20px, 2vw, 32px)` | 2% of the width, but never under 20px or over 32px |
| `min(5vw, 9vh)` | whichever is smaller |
| `@media (min-width: 1024px)` | only on windows at least 1024px wide |
| `.job:hover` | while the mouse is over it |
| `.job::before` | an extra decoration, such as a line, that is not in the HTML |

## Common changes

### Change some text

Find the words in the HTML file and edit them. To search every file at once in VS Code, press
Cmd + Shift + F.

### Change a color

Edit the list at the top of `css/base.css`. The whole site follows.

### Replace the resume

Save the new one over `Gabriel_Paier_Resume.pdf`, with the same name.

### Add a project

1. Copy a page in `projects/`, rename it and change the text.
2. Put its photos in `assets/`, about 1600px on the long side.
3. In `index.html`, copy one `<li>` in the Projects list and point it at the new page. Give it the next
   `--i` number, and add 1 to `--rows` so the names shrink to fit. About 10 projects fit on one screen.
4. No photo yet? Show one strong number instead. The comment above the Projects list lists the choices.
5. Update the "Next project" link at the bottom of the page before it.

### Add a photo

Phone photos can contain the place they were taken, and this repo is public. Remove that first: open the photo
in Preview, choose Tools > Show Inspector, open the GPS tab and click Remove Location Info.

- **Off the clock:** put it in `assets/outside/`, then copy an `<img>` inside a `<div class="row">`. Set `--r` to
  the photo's width divided by its height. Rocket photos go in `assets/rocket/`. To add a step to the
  rocket build, copy the block in the comment in `projects/high-power-rocketry.html`.
- **CAD pictures and diagrams:** add `class="drawing"` to the `<figure>` or the box around it. They get a white
  background and nothing is cropped.
- **Datsun build:** put it in `assets/datsun/`, then copy an `<img>` inside a `<div class="row">`. Set `--r` to
  the photo's width divided by its height.

### Add something to the Off the clock list

Copy a page in `outside/`, rename it and change the text. Then in `index.html`, copy one `<li>` in that list and
point it at the new page. `data-draw` picks its drawing: `aperture`, `rocket`, `mountain`, `water` or `pot`. To make a new drawing, add a function to `shapes` in `js/drawing.js`.

### Change a menu link

The side bar and menu are written out in every page, so make the same change in all sixteen HTML files.

## Publishing

GitHub Pages shows whatever is on the `main` branch at gabepaier.com. Other branches are not shown on the site, but
anyone can read them on GitHub.

## Logos and photo credits

The NOAA emblem, UCSB seal, Solar Turbines logo and Redwire logo belong to those organizations. They are here only to
show who a project was for and where Gabe studied.

The photos and the Mars video in `assets/redwire/` are public images from NASA and the Canadian Space Agency, except
one. Each needs its credit wherever it is shown, and the page ends with a list of sources.

The exception is `test-structure.jpg`, by Noah Webb for Fast Company. It needs written permission before it goes
online.

In `assets/solar/`, the pictures that start with `t350` and `c75` belong to Solar Turbines and are credited on the page.
