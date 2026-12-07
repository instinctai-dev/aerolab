# AeroLab

An Arabic-first interactive 3D aircraft explorer that runs in the browser and installs as an app.
It was built for an aerospace engineering university project: the aircraft can be turned, exploded,
taken apart one part at a time, entered in cutaway, and taught from in a guided lecture that ends on
a blueprint board.

Live: **https://aerolab-e2m.pages.dev**

| Explore (dark) | Exploded view |
| --- | --- |
| ![Explore](docs/screenshots/01-explore.webp) | ![Exploded view](docs/screenshots/02-explode.webp) |

| Part detail | Cabin cutaway |
| --- | --- |
| ![Part detail](docs/screenshots/03-part.webp) | ![Cabin cutaway](docs/screenshots/04-cabin.webp) |

| Lecture board (blueprint) | Light theme, English |
| --- | --- |
| ![Blueprint board](docs/screenshots/06-board.webp) | ![Light theme](docs/screenshots/07-light.webp) |

## What it does

- **Explore.** One finger turns the aircraft, two fingers zoom and pan, free camera with no artificial
  limits. Tap a part and it highlights, the rest dims, and a card shows its name, category and a short
  engineering description.
- **Explode.** A 0 to 100% rail pulls all 18 parts apart along their own axes, animated, and puts them
  back.
- **Part level.** Select one part, detach it, drag it anywhere in space, and put it back with one tap.
- **Cabin.** A clipping plane cuts the fuselage open to reveal an interior (3-3-3 seating, 9 abreast,
  two aisles, overhead bins, floor light strips). Step inside to put the camera in the cabin.
- **Lecture.** 10 chapters from nose to tail. Each chapter sets a camera preset, highlights a part,
  sets the explode state and gives 2 or 3 teaching points. Chapter 10 is the blueprint board: a side
  elevation at 1:200 drawn from the same model, with numbered callouts, dimension lines, a legend and
  a title block.
- **Themes and languages.** Dark (mission), light (studio) and paper (blueprint) themes, switchable at
  runtime; the 3D lighting follows the theme. Arabic (El Messiri, full RTL) is the default, English is
  one tap away.
- **PWA.** Installable, and offline after the first load: the service worker precaches the shell,
  fonts, three.js and the model.

## Stack

No build step. Plain ES modules, served as static files.

- **three.js r169** (MIT), vendored in `public/vendor/` and mapped through an import map in
  `index.html`.
- `GLTFLoader` with **MeshoptDecoder**: the model uses `EXT_meshopt_compression`, and without the
  decoder the load fails outright.
- `RoomEnvironment` plus PMREM for image based lighting, PCF soft shadows, ACES tone mapping.
- El Messiri woff2 (Arabic and Latin subsets) served from `public/fonts/`, no external font requests.
- A hand written service worker (`public/sw.js`) with a version constant that must be bumped on every
  deploy so installed copies pick up the new build.

## Project layout

```
public/                  the whole site, uploaded as-is
  index.html             app shell, RTL by default, import map
  styles.css             three themes, phone first, safe area aware
  js/app.js              UI wiring: modes, sheet, tour, board, i18n, deep links
  js/scene.js            three.js viewer: load, materials, explode, detach and drag, cutaway, ortho board
  js/parts.js            18 part records: Arabic and English names, descriptions, specs, explode vectors
  js/tour.js             10 lecture chapters
  js/i18n.js             UI strings
  vendor/                three.js and the addons used (GLTFLoader, OrbitControls, MeshoptDecoder, RoomEnvironment)
  assets/aircraft.glb    the model, 2.34 MB, 18 named parts
  fonts/                 El Messiri woff2
  icons/                 PWA icons (192, 512, maskable, apple touch)
  manifest.webmanifest   PWA manifest
  sw.js                  offline cache
docs/screenshots/        the screenshots used above
wrangler.toml            Cloudflare Pages config
```

## Run locally

The app uses ES modules and fetches the model, so it has to be served over HTTP, not opened from the
file system.

```bash
npm start                 # python3 -m http.server 8099 --directory public
# open http://127.0.0.1:8099/
```

Any static server works, for example `npx serve public`. No install step is needed to run it.

## Deploy

Cloudflare Pages, project `aerolab`, static upload of `public/` (no build command, no git integration).

```bash
npx wrangler login                       # once, with the account that owns the project
npm run deploy                           # wrangler pages deploy public --project-name aerolab --branch main
```

`wrangler.toml` already names the project and the output directory, so `npx wrangler pages deploy`
works on its own too. Before deploying a change to the app, bump `VERSION` in `public/sw.js` and the
`?v=` query on the script tags in `index.html`, otherwise installed copies keep serving the cached
build.

## The model

`public/assets/aircraft.glb` is a generic twin-aisle wide-body airliner: 64.2 m long, 60.3 m span,
17.0 m to the fin tip, metres, Y up, tyres at y = 0. It is a generic design with no airline, type or
registration markings.

- **Source:** the Innerscene 3D Parts Library, part "Wide-body airliner",
  https://www.innerscene.com/tools/library/3d-parts/wide-body-airliner-0560b943
- **Licence:** CC0, public domain dedication by Innerscene. No attribution is required; it is credited
  here because it is the right thing to do.
- **What changed:** the original download is 19.1 MB with 13 named parts. The copy in this repo is
  2.34 MB: geometry is meshopt compressed and the textures are WebP. The nose section was rebuilt as
  separate parts so the front of the aircraft can be taken apart too, which is where the 18 parts come
  from. The five extra nodes are `Nose shell 22`, `Nose shell 24`, `Nose livery stripe`, `Cockpit
  glass` and `Nose landing gear`.

Part names are matched literally against the GLB node names. `Nose shell 22` and `Nose shell 24` are
numbered by their material index in the source file; there is no 23 or 25.

## Third party licences

- three.js, MIT. Licence header kept in `public/vendor/three.module.js`.
- Meshopt decoder and the other three.js addons, MIT, same header.
- El Messiri font by Mohamed Gaber, SIL Open Font License 1.1, served from `public/fonts/`.
- Aircraft model, CC0, see above.

## Deep links

Handy for review, screenshots and lectures. They can be combined.

```
?theme=light      light theme (?theme=paper for the blueprint theme)
?lang=en          English
?part=Wings       select a part by its exact node name
?mode=explode     switch mode: explore, explode, cabin or tour
?explode=70       explode amount, 0 to 100
?tour=9           jump to a lecture chapter, 0 based (9 is the board chapter)
?board=1          open the blueprint board
```

## Known limits

- The model is a generic wide-body, not a specific type, so the app labels it that way and only quotes
  dimensions measured from the file.
- The cabin interior is procedural (seats, bins, floor, light strips), not part of the GLB.
- The blueprint board is a screen mode, not an export: it is meant to be shown, not printed.


## Update: flight controls

- **Cut-out control surfaces.** The GLB ships the wing and tail as one piece each, so `public/js/surfaces.js` cuts inboard and outboard flaps, ailerons, elevators and the rudder out of them at load time. Triangles are clipped exactly on the hinge and span planes and the cuts are closed with ribs. Hinge positions come from the planform measured off the mesh; the chord fractions and spans are typical airliner layout, not data from the model.
- **Each surface is its own part** (9 new ones), with a bilingual description, and separates in the exploded view.
- **Controls tab** (`public/js/controls.js`): sliders for flaps, ailerons, elevators and rudder, Cruise / Take-off / Landing presets, and an effect line per control. The aircraft leans the way the surface would push it. The lean is exaggerated for teaching and is not a flight simulation.
- Service worker cache bumped to `aerolab-v4`.
