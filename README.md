# Culver City drive test

A 3D driving test simulator set on the streets around the Culver City DMV in Los Angeles. An examiner gives spoken directions and scores your drive using California's published criteria.

**Unofficial.** Not affiliated with or endorsed by the California DMV. The DMV does not publish its test routes. Street layout, lane counts, signals and speed limits are approximations, so don't use this game for real navigation or as your only test preparation.

## Play
## [▶ Play it in your browser](https://butani4.github.io/culver-city-drive-test/)

Free, with nothing to install. Needs a desktop browser and a keyboard or gamepad. To play offline, download the file below.

Download [`docs/index.html`](docs/index.html) and open it in a desktop browser. It is one file and works offline. You need a keyboard or a gamepad.

| Keys | Action |
|---|---|
| W / S / Space | Gas, brake, hard brake |
| A / D | Steer |
| Z / C | Left and right turn signal |
| Q / E | Tap to look, hold to check the blind spot |
| R / B | Reverse (while stopped), look back |
| V / G / N | Change view, lane guide, skip ahead (practice) |
| P / M | Pause, mute |

## Routes

Six routes, compiled from turn lists published by third parties. None is confirmed by the DMV.

- **A, B:** [dpzhai.com](https://dpzhai.com/culver-city-dmv/) (A is also on driving-test-centre.com)
- **C:** [driving-test-centre.com](https://www.driving-test-centre.com/dmv-ca-culver-city-driving-test-routes.php)
- **D:** [dmvdrivingtestroutes.com](https://www.dmvdrivingtestroutes.com/california/culver-city-dmv), a mock route
- **E:** [drivetestroutes.com](https://www.drivetestroutes.com/en-us/products/culver-city-dmv-driving-test-routes), freeway practice
- **F:** [dmvroutes.com](https://dmvroutes.com/california/culver-city/), freeway practice

## Develop

Requires Node.js 20 or later.

```sh
npm ci
npm test        # the reference driver takes all six routes
npm run build   # writes docs/index.html
```

| File | Purpose |
|---|---|
| `src/map.js` | Street network, intersections, signals |
| `src/routes.js` | Routes and lane-level planning |
| `src/sim.js` | Car physics, traffic, pedestrians, reference driver |
| `src/exam.js` | Examiner and scoring |
| `src/world.js`, `src/models.js`, `src/cockpit.js` | 3D scene |
| `src/main.js` | Menu, controls, main loop |

## Privacy and security

No account, analytics, cookies or network requests. Settings and best scores stay in your browser's local storage. A content security policy blocks connections to any server and any script other than the bundled one. See [SECURITY.md](SECURITY.md) to report a problem.

## License

Code: [MIT](LICENSE). Bundled components: [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
