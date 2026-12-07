# space-travel

A space backdrop for three.js, with three styles: a star tunnel, light-speed streaks and an observation deck. Hold the pointer to warp. Optional extras: the planets of our solar system (flying past, a journey out from the Sun, or the whole system orbiting in its real positions for the current date) and a real Milky Way sky.

**Live demo:** https://snw.com.au/demos/space-travel

Run locally: `npm start`, then http://localhost:3000/demo/. It needs a server; opening the file directly will not load.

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

Code: MIT, SNW Labs (https://snw.com.au). Co-author: [bellidux-dev](https://github.com/bellidux-dev).
