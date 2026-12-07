# space-travel

A "lightspeed" space backdrop for three.js: stretched star quads plus three scrolling nebula layers in a horn-shaped tunnel. Hold the pointer to warp.

Work in progress, changing a lot. Demo: open `demo/index.html` through a local server : `npm start`, then http://localhost:3000/demo/.

```js
import { SpaceTravel } from './space-travel.js';
const space = new SpaceTravel(0.4, './textures/', { follow: true }); // cruise speed, texture folder, options
// space.speed = 2;      // overall speed multiplier
// space.throttleTarget = 0.6; // cruise level, 0..1
// space.showBodies = true; // suns, planets and moons fly past
// space.mode = "journey"; // "random" | "journey" | "system" | "madeup"
// space.timeScale = 86400; // system mode: real planet positions; 1 = real time, 86400 = a day per second
// space.style = "lightspeed"; // "tunnel" (default) | "lightspeed" | "deck" (observation window)
// space.realSky = true;  // real Milky Way star map behind faint clouds
// space.follow = false; // turn pointer steering on or off at any time
camera.add(space.group); // with bodies on, the camera's far plane must be at least 320
// each frame: space.update(dt); throttleTarget 0..1 (1 = warp)
```

## Credits

Planet textures for the Sun, Venus, Saturn (and its rings), Uranus and Neptune: [Solar System Scope](https://www.solarsystemscope.com/textures/), licensed [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Other planet maps: NASA (public domain).

Code: MIT, SNW Labs (https://snw.com.au).
