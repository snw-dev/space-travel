# Agent notes: space-travel

- Free effect by SNW Labs, copied from the snw.com.au 404 backdrop (`src/components/three/space-travel.ts` in snw-dev/snw-com-au), to be reworked heavily and released on GitHub + as a demo on snw.com.au/demos.
- `space-travel.js` is plain ES module JS (peer dep: three). `textures/` holds its images; `demo/index.html` is the demo (three via importmap from unpkg).
- Run: `npm start`, open http://localhost:3000/demo/ (file:// will not work: modules and textures need http).
- Owner: keep replies short, quota-limited. Git: commit as snw-dev; branch -> PR (--reviewer snw-dev, skip if it fails) -> "Seen" comment -> squash merge; never push to main directly; no AI attribution or Co-Authored-By lines. Never commit secrets.
- Status (2026-12-07): public at github.com/snw-dev/space-travel; live demo only at snw.com.au/demos/space-travel (owner: no GitHub Pages, traffic goes to the site) (the site keeps a verbatim copy in src/lib/space-travel.js; change here first, then copy across). Options: style (tunnel, lightspeed, deck), bodies + mode (random, journey, system, madeup), timeScale, sky, follow, speed. No light mode (owner).
- Planet maps in `textures/planets/`: NASA public domain at 2048x1024 for Earth (Blue Marble NG + bathymetry), Mars (Viking MDIM2.1), Mercury (MESSENGER MD3), Jupiter (Cassini PIA07782), Moon (SVS CGI Moon Kit), Pluto (NASA-3D-Resources). Sun, Venus, Saturn + saturn-ring.png, Uranus, Neptune are Solar System Scope 2k, CC BY 4.0: the owner accepted the credit, which MUST stay in README.md and on every demo page. Catalogue: `SOLAR` in space-travel.js.
- `textures/sky.jpg`: NASA SVS Deep Star Maps 2020 (public domain), 4k EXR tone-mapped to JPG (scripts not kept; venv + OpenEXR). Used by the `sky` option (on in the demo, off by default).

## Tools on the owner's laptop
Set up 2026-12-13 and available to any AI assistant working here. MCPs are configured in Claude Code, claude-strata and opencode.
- Blender MCP (`blender`): Blender must be open with the MCP addon on. Headless `blender -b --python script.py` works too.
- GIMP MCP (`gimp`): GIMP must be open; the plugin starts automatically.
- Video: ffmpeg is on PATH. Remotion workspace in `C:\claude\video\remotion` (Remotion skills plus the `remotion` docs MCP). Kdenlive and melt are in `%LOCALAPPDATA%\Programs\Kdenlive\bin`; there is no MCP for it, so write `.kdenlive` (MLT XML) project files and render them with melt.
- Image generation: ComfyUI on the Strata PC (`C:\claude\artwork\gen.py`). Do video work on the laptop, not the Strata PC.
- Gradle/Cargo build output lives in `C:\buildsDir` through junctions; after adding a module, run `C:\claude\home\link-builds.ps1`.
