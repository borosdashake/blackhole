#!/usr/bin/env node
// A black hole in your terminal. No dependencies, no images. Ctrl+C to quit.
// node blackhole.mjs            live, fits the window
// node blackhole.mjs --once     print one frame and exit

const ONCE = process.argv.includes('--once');
const RAMP = ' .`:-;!=+*coaeZ$&Q#@';
const TILT = 0.15, ROLL = -0.32, DIST = 15;
let cols, rows, rays;

const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
function noise(x, y) {
  const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j;
  u *= u * (3 - 2 * u); v *= v * (3 - 2 * v);
  return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v;
}
const ramp = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };

// Light paths do not change while the camera is still, so bend every ray once and keep where it lands.
function trace(px, py) {
  const cr = Math.cos(ROLL), sr = Math.sin(ROLL), X = px * cr + py * sr, Y = -px * sr + py * cr;
  const ct = Math.cos(TILT), st = Math.sin(TILT);
  let x = 0, y = DIST * st, z = DIST * ct;
  let vx = X, vy = Y * ct - 1.6 * st, vz = -Y * st - 1.6 * ct;
  const n = Math.hypot(vx, vy, vz); vx /= n; vy /= n; vz /= n;
  const hx = y * vz - z * vy, hy = z * vx - x * vz, hz = x * vy - y * vx, h2 = hx * hx + hy * hy + hz * hz;
  const hits = []; let near = 99;
  for (let i = 0; i < 500; i++) {
    const r = Math.hypot(x, y, z); near = Math.min(near, r);
    if (r < 1) return { hits, eaten: true };
    if (r > DIST + 1 && x * vx + y * vy + z * vz > 0) break;
    const dt = Math.min(1, Math.max(0.02, 0.06 * r)), a = -1.5 * h2 / r ** 5 * dt;
    vx += a * x; vy += a * y; vz += a * z;
    const ny = y + vy * dt;
    if (y * ny < 0) {
      const f = y / (y - ny), qx = x + vx * dt * f, qz = z + vz * dt * f, q = Math.hypot(qx, qz);
      if (q > 2.5 && q < 10.5) {
        const beta = 0.62 / Math.sqrt(Math.max(q - 1, 0.5)), along = (-qz * vx + qx * vz) / (q * Math.hypot(vx, vy, vz));
        hits.push({ q, a: Math.atan2(qz, qx), g: 1 / (1 + beta * along), edge: ramp(2.5, 3.1, q) * (1 - ramp(5.5, 10.5, q)) });
      }
    }
    x += vx * dt; y = ny; z += vz * dt;
  }
  return { hits, ring: Math.exp(-(((near - 1.55) * 7) ** 2)), star: hash(px * 91, py * 57) > 0.994 ? hash(py, px) : 0 };
}

function resize() {
  cols = ONCE ? 120 : Math.max(40, process.stdout.columns || 120); rows = ONCE ? 45 : Math.max(16, (process.stdout.rows || 46) - 1);
  const k = 2 / Math.min(cols, rows * 2.6); rays = [];
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) rays.push(trace((i - cols / 2) * k, -(j - rows / 2) * k * 2));
}

function frame(t) {
  let out = '', last = '';
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const ray = rays[j * cols + i]; let R = 0, G = 0, B = 0, left = 1;
      for (const h of ray.hits) {
        // two overlapping flows, so the gas keeps shearing without winding up forever
        let d = 0;
        for (let k = 0; k < 2; k++) {
          const ph = (t / 5 + k / 2) % 1, a = h.a + 7 / h.q ** 1.5 * (ph - 0.5) * 5 + t * 0.35;
          const u = Math.cos(a) * h.q, v = Math.sin(a) * h.q;
          d += (1 - Math.abs(2 * ph - 1)) * (0.65 * noise(u * 0.8 + h.q * 2.4 + k * 9, v * 0.8) + 0.35 * noise(u * 2, v * 2 + h.q * 3));
        }
        d = ramp(0.25, 0.8, d);
        const heat = (3 / h.q) ** 1.1 * h.g, I = h.edge * (0.25 + 1.5 * d) * h.g ** 2.6 * (3.4 / h.q) ** 1.25 * 1.9 * left;
        const w = ramp(0.2, 0.65, heat), y = ramp(0.6, 1.05, heat), b = ramp(1, 1.75, heat);
        const mix = (p, q, r, s) => { let c = p + (q - p) * w; c += (r - c) * y; return c + (s - c) * b; };
        R += I * mix(0.62, 1, 1, 0.58); G += I * mix(0.1, 0.42, 0.86, 0.78); B += I * mix(0.05, 0.16, 0.66, 1.25);
        left *= 1 - Math.min(0.93, h.edge * (0.35 + d));
      }
      if (!ray.eaten) { const s = left * (ray.ring * 0.9 + ray.star); R += s; G += s * 0.82; B += s * 0.66; }
      const m = Math.max(R, G, B), l = 1 - Math.exp(-1.5 * m);
      const ch = RAMP[Math.min(RAMP.length - 1, Math.floor(l * RAMP.length))];
      if (ch === ' ') { out += ' '; continue; }
      const c = (0.35 + 0.65 * l) / m, q = v => Math.min(255, Math.round(v * c * 32) * 8);
      const code = `${q(R)};${q(G)};${q(B)}`;
      if (code !== last) { out += `\x1b[38;2;${code}m`; last = code; }
      out += ch;
    }
    if (j < rows - 1) out += '\r\n';
  }
  return out;
}

export { resize, frame };
if (!process.env.BH_LIB) {
  resize();
  if (ONCE) { console.log(frame(2) + '\x1b[0m'); process.exit(0); }
  const bye = () => { process.stdout.write('\x1b[0m\x1b[?25h\x1b[?1049l'); process.exit(0); };
  process.on('SIGINT', bye); process.on('SIGTERM', bye); process.stdout.on('resize', resize);
  process.stdout.write('\x1b[?1049h\x1b[?25l\x1b[2J');
  const t0 = Date.now();
  (function tick() { const s = Date.now(); process.stdout.write('\x1b[H' + frame((s - t0) / 1000), () => setTimeout(tick, Math.max(0, 33 - (Date.now() - s)))); })();
}
