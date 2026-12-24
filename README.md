# Miles Likes to Go Fast

A first-person racing game that runs in a web browser. Designed by Miles.

**To play:** open `index.html`. There is nothing to install or build.

| Do this | Keyboard | iPad |
|---|---|---|
| Gas / brake | Up / Down | Pedals on screen |
| Steer | Left / Right | Tilt (on by default), or arrows on screen |
| Gas and brake by tilting | | Set Tilt to "steer + gas", then tip the top away or toward you |
| Skid | Up + Down while turning | Gas + brake while turning |
| Change view | C | Camera button |
| Pause / reset | P / R | Pause button |
| Music / car sounds | M / N | Pause button |

Tilt on an iPad needs the game to be on an https web address (GitHub Pages works).

## What's here

- `js/tracks/` one file per track. Copy one to make a new track.
- `js/track.js` turns track data into a road
- `js/physics.js` how the car drives. Feel numbers are at the top.
- `js/coach.js` the part that learns: harder when you drive clean, kinder when you crash
- `js/garage-cars.js` the six cars and two dirt bikes, and how each one drives
- `js/bike.js` the dirt bikes, the rider and the wipeout
- `js/car.js` builds the cars from those numbers
- `js/rivals.js` the other drivers
- `js/world.js` scenery on land, `js/city.js` streets and buildings, `js/bay.js` scenery on water, `js/canyon.js` cliffs and river, `js/riviera.js` villages and sea
- `js/input.js`, `js/sound.js` controls and car sounds
- `js/buzz.js` the wheel buzz on Android phones
- `js/music.js` plays the soundtracks (alt rock, reggae, neon synth); the notes are in `tools/`
- `js/spy.js` spy mode rules and the garage
- `js/quality.js` turns the graphics up or down to suit the device; `js/looks.js` the extras it switches on (shadows, reflections, road grain, grass)
- `js/net.js` racing friends; the server address is at the top
- `server/` the small Cloudflare Worker that passes messages between players
- `js/game.js` menus, laps, timing, cameras

## Plan

- [x] Pole position at Road America with one car
- [x] Race mode against seven computer drivers
- [x] Race friends: up to four people on their own devices, with a code
- [x] Cannonball run: 2 to 4 friends, no computer cars, one flat-out run down Glenwood Canyon
- [x] Dirt bikes: fast off the line, happy in the dirt, and a big hit throws you off (solo only; may become their own game)
- [x] The Italian Riviera
- [ ] More great roads for the cannonball run
- [x] Spy mode: armored cars, gadgets, and a garage with upgrades
- [ ] Zombie survival mode
- [x] Laguna Seca and the Nürburgring
- [x] Oddball: a jet ski lap
- [x] Monaco and Tokyo Nights
- [ ] More tracks: Sebring and others
- [ ] Five starter cars, plus unlocks for finishing tracks

Track shapes are simplified. Not affiliated with any track or car maker.
