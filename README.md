# AeroLab

AeroLab is a planned interactive 3D aircraft explorer PWA for an aerospace university project. The interface is intended to let students inspect an aircraft, select components, and explore an exploded view with engineering notes.

## Status

Design concept and initial repository only. The images in `designs/` are visual directions, not screenshots of a working application. The app and aircraft model have not been built or integrated yet.

## Planned stack

- React + Vite for the application
- Three.js with React Three Fiber for the 3D viewer
- GLB/glTF aircraft assets
- PWA support for installable, mobile-friendly access

## Planned capabilities

- Touch and mouse orbit, zoom, pan, and camera reset
- Selectable aircraft components with explanatory details
- Exploded and assembled views with adjustable separation
- Mobile-first interface, with an optional engineering/blueprint view

## Planned project structure

```text
src/
  app/                 # App shell, routes, and shared state
  components/          # Reusable interface components
  features/
    aircraft-viewer/   # Three.js canvas, controls, and model loading
    component-info/    # Selected-part details and material notes
    exploded-view/     # Part offsets and assembly controls
  data/                # Aircraft metadata and component definitions
  hooks/               # Shared React hooks
  styles/              # Global styles, tokens, and responsive rules
  main.jsx
public/
  models/              # Licensed GLB/glTF aircraft models
  icons/               # PWA icons
  manifest.webmanifest
```

## Design directions

Four initial visual directions are in [`designs/`](designs/): light studio, dark mission/exploded view, cinematic hero, and blueprint side elevation. They are concept references and can be combined or revised as the implementation develops.

## Model and licensing

Any aircraft model added later must be checked for download availability, license terms, attribution requirements, and suitability for separating major parts before it is shipped.
