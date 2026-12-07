# Agent notes: space-travel

- Free effect by SNW Labs, copied from the snw.com.au 404 backdrop (`src/components/three/space-travel.ts` in snw-dev/snw-com-au), to be reworked heavily and released on GitHub + as a demo on snw.com.au/demos.
- `space-travel.js` is plain ES module JS (peer dep: three). `textures/` holds its images; `demo/index.html` is the demo (three via importmap from unpkg).
- Run: `npm start`, open http://localhost:3000/demo/ (file:// will not work: modules and textures need http).
- Owner: keep replies short, quota-limited. Git: branch -> PR with reviewer bellidux-dev -> stop (bellidux-dev reviews and merges); never push to main directly; no AI attribution. Never commit secrets.
- Status (2026-12-07): public at github.com/snw-dev/space-travel; live demo only at snw.com.au/demos/space-travel (owner: no GitHub Pages, traffic goes to the site) (the site keeps a verbatim copy in src/lib/space-travel.js; change here first, then copy across). Options: style (tunnel, lightspeed, deck), bodies + mode (random, journey, system, madeup), timeScale, sky, follow, speed. No light mode (owner).
- Planet maps in `textures/planets/`: NASA public domain at 2048x1024 for Earth (Blue Marble NG + bathymetry), Mars (Viking MDIM2.1), Mercury (MESSENGER MD3), Jupiter (Cassini PIA07782), Moon (SVS CGI Moon Kit), Pluto (NASA-3D-Resources). Sun, Venus, Saturn + saturn-ring.png, Uranus, Neptune are Solar System Scope 2k, CC BY 4.0: the owner accepted the credit, which MUST stay in README.md and on every demo page. Catalogue: `SOLAR` in space-travel.js.
- `textures/sky.jpg`: NASA SVS Deep Star Maps 2020 (public domain), 4k EXR tone-mapped to JPG (scripts not kept; venv + OpenEXR). Used by the `sky` option (on in the demo, off by default).
