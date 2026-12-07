# Agent notes: space-travel

- Free effect by SNW Labs, copied from the snw.com.au 404 backdrop (`src/components/three/space-travel.ts` in snw-dev/snw-com-au), to be reworked heavily and released on GitHub + as a demo on snw.com.au/demos.
- `space-travel.js` is plain ES module JS (peer dep: three). `textures/` holds its images; `demo/index.html` is the demo (three via importmap from unpkg).
- Run: `npm start`, open http://localhost:3000/demo/ (file:// will not work: modules and textures need http).
- Owner: keep replies short, quota-limited. Git: branch -> PR -> "Seen" comment -> squash merge; never push to main directly; no AI attribution. Never commit secrets.
- Status (2026-12-07): initial copy, not on GitHub yet.
- Planet maps in `textures/planets/` are NASA public domain (github.com/nasa/NASA-3D-Resources; Moon from NASA SVS CGI Moon Kit), resized to max 1024x512. No credit required (owner wants none). Mercury, Uranus and the suns are drawn in the shader. Catalogue: `SOLAR` in space-travel.js.
