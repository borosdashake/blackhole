# blackhole

A black hole in your terminal. One file, 96 lines, no dependencies.

![blackhole running in a console](screenshot.png)

## Run

```
node blackhole.mjs
```

Ctrl+C to quit. It fits itself to the window, so make the window bigger for more detail.

Print a single frame and exit:

```
node blackhole.mjs --once
```

You need Node.js and a terminal with 24-bit color. Tested on Node 26 in the Windows console.

## How it works

- One ray of light per character. Each ray is bent step by step around the hole.
- The camera does not move, so every ray is traced once at the start. After that only the gas is animated.
- Gas closer to the hole orbits faster. The side moving toward you is brighter and turns blue-white.
- Brightness picks the character, heat picks the color.

Written by Claude Opus 5.5 in Claude Code.
