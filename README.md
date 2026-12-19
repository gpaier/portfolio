# gabepaier.com

Plain HTML, CSS and one small script. No build step, no libraries.

- `index.html`: home page
- `projects/`: one page per project
- `outside-work.html`: photography and other passions
- `css/site.css`: all styles; colours are at the top
- `js/site.js`: side bar, menu, small reveals, and the sideways scrolling on the home page (wide screens only)
- `js/drawing.js`: the line drawing in the Outside work section
- `assets/`: web-sized images used by the site
- `images/`: original photos, not used by any page

## Add a project

1. Copy a page in `projects/`, rename it and change the text.
2. Put photos in `assets/`, about 1600px on the long side.
3. In `index.html`, copy one `<li>` in the project list, point it at the new page, and add 1 to
   `--rows` so the names shrink to fit. Up to about 10 projects fit on one screen.
4. No photo yet? Use a `panel` with one strong number, as the Solar Turbines project does.
5. Update the "Next project" link at the bottom of the neighbouring page.

## Add a photo

Put it in `assets/`, then copy an `<img>` inside `<div class="photos">` in `outside-work.html`.

For the Datsun build photos, put it in `assets/datsun/` and copy an `<img>` inside a `<div class="row">`
in `projects/datsun-240z.html`. Set `--r` to the photo's width divided by its height.

Phone photos can contain the place they were taken. Remove the location before adding one.
Add `class="wide"` to make it take two thirds of a row.

## Add a passion

In `index.html`, copy one `<li>` in the Outside work list. `data-draw` picks its drawing: `aperture`,
`mountain`, `water` or `pot`. New shapes go in `shapes` at the top of `js/drawing.js`.

## Logos

The NOAA emblem, UCSB seal, Solar Turbines logo and Redwire logo belong to those organisations. They are here only to show who a
project was for and where Gabe studied.
