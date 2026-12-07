# space-travel

A "lightspeed" space backdrop for three.js: stretched star quads plus three scrolling nebula layers in a horn-shaped tunnel. Hold the pointer to warp.

Work in progress, changing a lot. Demo: open `demo/index.html` through a local server : `npm start`, then http://localhost:3000/demo/.

```js
import { SpaceTravel } from './space-travel.js';
const space = new SpaceTravel(0.4, './textures/'); // idle throttle, texture folder
camera.add(space.group);
// each frame: space.update(dt); throttleTarget 0..1 (1 = warp); setLight(true) for a white background
```

Credits: a three.js port of [frequin/space-travel](https://github.com/frequin/space-travel) (The Unlicense), inspired by nova.app. Textures come from that project.

MIT, SNW Labs (https://snw.com.au).
