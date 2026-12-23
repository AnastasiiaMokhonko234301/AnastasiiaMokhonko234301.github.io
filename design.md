# Design notes

**Idea.** The site is the world of one picture: Anastasiia in a garden, drawn in characters. Everything visual is
made of characters until you check it. Move the pointer and you see what is underneath, which is the point of
"AI that someone can still check".

**Colour**, taken from the picture (day / night in `css/site.css`): sky `#3f8fe0`, wall `#e6ecee`, hedge `#1f2b14`,
leaf `#cfd884`, skirt `#cdc8d8`, clay `#e8622c` (the flower and every main action), ink `#16200f`.
A page walks down through the picture: sky, wall, hedge, skirt.

**Type.** Martian Mono, narrow, for headings and anything drawn in characters. Atkinson Hyperlegible Next for reading.

**Rules.** Square brackets mark what can be pressed. Square corners. `#` is done, `-` is ahead, `.` is empty.
Sections meet in a seam of characters. Reduced motion shows a still picture.

**Files**
- `js/glyphs.js` the character engine (glyph texture, shader, stage)
- `js/scene.js` the garden on home and about; `js/creature.js` the fluffy creature (shape, fur, moves); `js/stand.js` the creature alone
- `js/viewer.js` selected work; `js/resolve.js` pictures that turn real, and the seams
- `js/charts.js` timeline and bars; `js/topiary.js` the tool tree; `js/meadow.js` the word game; `js/booth.js` the booth
- `js/site.js` menu, day and night, command line, contact form
- `js/guide.js` the creature as a guide: follows the pointer along the bottom, keeps off text, opens the "Where to?" menu
- `js/orchids.js` eight orchids, one kind on each page; `js/gather.js` the reports on the KRAFTON page
- `resources/art/` a drawing for each project, in characters (`x.webp`) and clean (`x-clean.webp`). The button under a
  drawing on Work and the case pages opens the real chart, poster or diagram. A drawing never stands in for a result
- `resources/scene/` the picture split into colour and mask. On about the mask's green channel holds the lights
  that come on at night (sign, windows), and the creature stands in front, on the café table

**Credits.** three.js r170, MIT.
