// Scene renderer: projected heightfield terrain over five isles, sea, sky,
// ash plume, villages, rings, strips, fires and the aircraft in chase view.
// Canvas 2D with a real 3D camera basis shared by every object.
import { ISLES, VILLAGES, VOLCANO } from './world.js';
import { heightAt, biomeColor } from './terrain.js';
import { clamp, hash2, lerp, makeRng } from './random.js';

export const VIEW_W = 1280, VIEW_H = 720;
const FOCAL = 690;

export function makeCamera(state, mode) {
  const pitch = state.pitch * 0.5;
  const fwd = [
    Math.sin(state.heading) * Math.cos(pitch),
    Math.sin(pitch),
    -Math.cos(state.heading) * Math.cos(pitch),
  ];
  let right = [fwd[2] * -1, 0, fwd[0]]; // cross(fwd, up) normalised below
  right = [ -fwd[2], 0, fwd[0] ];
  const rl = Math.hypot(right[0], right[2]) || 1;
  right = [right[0] / rl, 0, right[2] / rl];
  let up = [
    right[1] * fwd[2] - right[2] * fwd[1],
    right[2] * fwd[0] - right[0] * fwd[2],
    right[0] * fwd[1] - right[1] * fwd[0],
  ];
  const roll = mode === 'cockpit' ? state.roll * 0.92 : state.roll * 0.55;
  const cr = Math.cos(roll), sr = Math.sin(roll);
  const r2 = right.map((v, i) => v * cr + up[i] * sr);
  const u2 = up.map((v, i) => up[i] * cr - right[i] * sr);
  const back = mode === 'cockpit' ? 0 : 105;
  const lift = mode === 'cockpit' ? 7 : 30;
  return {
    pos: [state.x - fwd[0] * back, state.y - fwd[1] * back + lift, state.z - fwd[2] * back],
    fwd, right: r2, up: u2,
  };
}
export function project(cam, x, y, z) {
  const rx = x - cam.pos[0], ry = y - cam.pos[1], rz = z - cam.pos[2];
  const cz = rx * cam.fwd[0] + ry * cam.fwd[1] + rz * cam.fwd[2];
  if (cz < 12) return null;
  const cx = rx * cam.right[0] + ry * cam.right[1] + rz * cam.right[2];
  const cy = rx * cam.up[0] + ry * cam.up[1] + rz * cam.up[2];
  return { x: VIEW_W / 2 + (cx / cz) * FOCAL, y: VIEW_H / 2 - (cy / cz) * FOCAL, z: cz, s: FOCAL / cz };
}
function skyPalette(time) {
  // time 0 dawn .. 0.5 noon .. 0.85 dusk .. 1 night
  const stops = [
    [0.0, [58, 74, 116], [232, 150, 96]],
    [0.32, [96, 164, 205], [214, 238, 240]],
    [0.55, [84, 160, 214], [226, 244, 244]],
    [0.78, [92, 102, 168], [250, 156, 84]],
    [0.92, [22, 30, 64], [96, 74, 110]],
    [1.0, [10, 16, 40], [40, 48, 84]],
  ];
  for (let i = 1; i < stops.length; i++) {
    if (time <= stops[i][0]) {
      const t = (time - stops[i - 1][0]) / (stops[i][0] - stops[i - 1][0]);
      const mix = (a, b) => a.map((v, k) => Math.round(lerp(v, b[k], t)));
      return { top: mix(stops[i - 1][1], stops[i][1]), horizon: mix(stops[i - 1][2], stops[i][2]) };
    }
  }
  return { top: stops[5][1], horizon: stops[5][2] };
}
const rgb = (c, a) => 'rgba(' + (c[0] | 0) + ',' + (c[1] | 0) + ',' + (c[2] | 0) + ',' + (a === undefined ? 1 : a) + ')';

function drawSky(ctx, cam, game) {
  const pal = skyPalette(game.time);
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H * 0.72);
  grad.addColorStop(0, rgb(pal.top));
  grad.addColorStop(1, rgb(pal.horizon));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // sun low in the west at dusk, high at noon
  const sunAz = lerp(-2.2, 2.4, game.time), sunEl = Math.sin(game.time * Math.PI) * 0.85 + 0.04;
  const sp = project(cam,
    cam.pos[0] + Math.sin(sunAz) * 9000, cam.pos[1] + sunEl * 9000,
    cam.pos[2] - Math.cos(sunAz) * 9000);
  if (sp) {
    const glow = ctx.createRadialGradient(sp.x, sp.y, 4, sp.x, sp.y, 260);
    glow.addColorStop(0, 'rgba(255,244,200,0.95)');
    glow.addColorStop(0.18, 'rgba(255,196,110,0.55)');
    glow.addColorStop(1, 'rgba(255,160,80,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(sp.x - 260, sp.y - 260, 520, 520);
    ctx.fillStyle = '#fff6d8';
    ctx.beginPath(); ctx.arc(sp.x, sp.y, 30, 0, 7); ctx.fill();
  }
  if (game.time > 0.84) { // stars
    const rng = makeRng(77);
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 130; i++) ctx.fillRect(rng() * VIEW_W, rng() * VIEW_H * 0.5, 2, 2);
  }
  // cumulus billboards at fixed world anchors
  const rng = makeRng(1234);
  for (let i = 0; i < 46; i++) {
    const cx = (rng() - 0.5) * 15000, cz = (rng() - 0.5) * 15000, cy = 950 + rng() * 520;
    const p = project(cam, cx, cy, cz);
    if (!p || p.z > 11000) continue;
    const w = clamp(p.s * 620, 26, 330);
    ctx.fillStyle = game.time > 0.8 ? 'rgba(70,76,112,0.75)' : 'rgba(255,252,246,0.88)';
    for (let k = 0; k < 5; k++) {
      ctx.beginPath();
      ctx.ellipse(p.x + (k - 2) * w * 0.24, p.y + Math.abs(k - 2) * w * 0.045, w * (0.3 - Math.abs(k - 2) * 0.045), w * 0.13, 0, 0, 7);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(120,140,160,0.35)';
    ctx.beginPath(); ctx.ellipse(p.x, p.y + w * 0.1, w * 0.52, w * 0.09, 0, 0, 7); ctx.fill();
  }
}
function drawSea(ctx, cam, game) {
  const horizon = project(cam, cam.pos[0] + cam.fwd[0] * 12000, 0, cam.pos[2] + cam.fwd[2] * 12000);
  const hy = horizon ? clamp(horizon.y, 60, VIEW_H) : VIEW_H * 0.55;
  const grad = ctx.createLinearGradient(0, hy, 0, VIEW_H);
  const dusk = game.time > 0.72;
  grad.addColorStop(0, dusk ? '#2c5a74' : '#3f96ad');
  grad.addColorStop(0.5, dusk ? '#1d4258' : '#2b7d96');
  grad.addColorStop(1, dusk ? '#122e42' : '#1c637e');
  ctx.fillStyle = grad;
  ctx.fillRect(0, hy, VIEW_W, VIEW_H - hy);
  // sun glitter + wave strokes on a projected grid
  ctx.strokeStyle = 'rgba(255,240,200,0.28)';
  ctx.lineWidth = 2;
  const step = 420, snap = (v) => Math.floor(v / step) * step;
  for (let gx = snap(cam.pos[0]) - 4200; gx < cam.pos[0] + 4200; gx += step) {
    for (let gz = snap(cam.pos[2]) - 4200; gz < cam.pos[2] + 4200; gz += step) {
      if (hash2(gx / step, gz / step) < 0.45) continue;
      const p = project(cam, gx, 1, gz);
      if (!p || p.y < hy) continue;
      const w = clamp(p.s * 90, 3, 60);
      ctx.beginPath(); ctx.moveTo(p.x - w / 2, p.y); ctx.lineTo(p.x + w / 2, p.y); ctx.stroke();
    }
  }
}
function drawTerrain(ctx, cam, game) {
  const step = 185, radius = 5600;
  const cx = Math.floor(game.state.x / step) * step;
  const cz = Math.floor(game.state.z / step) * step;
  const cache = new Map();
  const hAt = (x, z) => {
    const k = x + ',' + z;
    let v = cache.get(k);
    if (v === undefined) { v = Math.max(0, heightAt(x, z)); cache.set(k, v); }
    return v;
  };
  const quads = [];
  for (let x = cx - radius; x < cx + radius; x += step) {
    for (let z = cz - radius; z < cz + radius; z += step) {
      const mx = x + step / 2, mz = z + step / 2;
      const mh = hAt(mx, mz);
      const c = project(cam, mx, mh, mz);
      if (!c || c.z > 9500) continue;
      if (c.x < -420 || c.x > VIEW_W + 420 || c.y < -320 || c.y > VIEW_H + 320) continue;
      quads.push({ x, z, c, mh });
    }
  }
  quads.sort((a, b) => b.c.z - a.c.z);
  const fog = skyPalette(game.time).horizon;
  for (const q of quads) {
    const pts = [
      [q.x, q.z], [q.x + step, q.z], [q.x + step, q.z + step], [q.x, q.z + step],
    ].map(([x, z]) => project(cam, x, hAt(x, z), z));
    if (pts.some((p) => !p)) continue;
    const slope = Math.abs(hAt(q.x + step, q.z) - hAt(q.x, q.z)) / step
      + Math.abs(hAt(q.x, q.z + step) - hAt(q.x, q.z)) / step;
    if (q.mh <= 1) continue; // open sea is drawn underneath
    let col = biomeColor(q.x + step / 2, q.z + step / 2, q.mh, slope, game.campaign.lavaProgress);
    const fogT = clamp((q.c.z - 2600) / 6800, 0, 0.72);
    col = col.map((v, i) => lerp(v, fog[i], fogT));
    const shade = clamp(1.08 - slope * 0.34, 0.78, 1.1);
    ctx.fillStyle = rgb(col.map((v) => v * shade));
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < 4; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.closePath(); ctx.fill();
  }
  // crater lake disc
  const lake = project(cam, VOLCANO.x, heightAt(VOLCANO.x, VOLCANO.z) + 26, VOLCANO.z);
  if (lake) {
    ctx.fillStyle = 'rgba(64,196,190,0.9)';
    ctx.beginPath();
    ctx.ellipse(lake.x, lake.y, clamp(lake.s * 300, 4, 210), clamp(lake.s * 84, 2, 58), 0, 0, 7);
    ctx.fill();
  }
}
function drawLavaFlows(ctx, cam, game) {
  // glowing channels from the crater toward each threatened village
  for (const v of VILLAGES) {
    if (v.lavaOrder > 3) continue; // only the leading flows are drawn
    const dx = v.x - VOLCANO.x, dz = v.z - VOLCANO.z;
    const dist = Math.hypot(dx, dz);
    const reach = clamp((700 + game.campaign.lavaProgress * 6200) / dist, 0, 1);
    if (reach <= 0.08) continue;
    ctx.lineCap = 'round';
    for (const [width, style] of [[13, 'rgba(38,28,26,0.92)'], [5, 'rgba(255,92,16,0.92)'], [2, 'rgba(255,196,64,0.95)']]) {
      ctx.strokeStyle = style;
      ctx.beginPath();
      let started = false;
      for (let t = 0.06; t <= reach; t += 0.045) {
        const wob = Math.sin(t * 21 + v.lavaOrder * 3) * 130 * t;
        const x = VOLCANO.x + dx * t - (dz / dist) * wob;
        const z = VOLCANO.z + dz * t + (dx / dist) * wob;
        const p = project(cam, x, Math.max(4, heightAt(x, z)) + 7, z);
        if (!p) { started = false; continue; }
        ctx.lineWidth = clamp(p.s * width, 0.8, 8);
        if (!started) { ctx.moveTo(p.x, p.y); started = true; } else ctx.lineTo(p.x, p.y);
      }
      ctx.stroke();
    }
  }
}
function drawVillage(ctx, cam, v, game) {
  const rng = makeRng(v.lavaOrder * 977 + 31);
  const base = project(cam, v.x, Math.max(2, heightAt(v.x, v.z)), v.z);
  if (!base || base.z > 9000) return;
  const abandoned = game.campaign.abandoned.includes(v.id);
  const saved = game.campaign.saved.includes(v.id);
  for (let i = 0; i < 26; i++) {
    const hx = v.x + (rng() - 0.5) * 620, hz = v.z + (rng() - 0.5) * 620;
    const hy = Math.max(2, heightAt(hx, hz));
    const p = project(cam, hx, hy, hz);
    if (!p) continue;
    const w = clamp(p.s * 64, 2, 46), hgt = w * (0.55 + rng() * 0.4);
    ctx.fillStyle = abandoned ? '#4a423c' : ['#f2e4c8', '#e8d3ae', '#f6efe0', '#dcc7a0'][i % 4];
    ctx.fillRect(p.x - w / 2, p.y - hgt, w, hgt);
    ctx.fillStyle = abandoned ? '#2e2a28' : ['#b84a32', '#96502e', '#c25a38'][i % 3];
    ctx.beginPath();
    ctx.moveTo(p.x - w * 0.62, p.y - hgt); ctx.lineTo(p.x, p.y - hgt * 1.55); ctx.lineTo(p.x + w * 0.62, p.y - hgt);
    ctx.closePath(); ctx.fill();
    if (game.time > 0.72 && !abandoned) {
      ctx.fillStyle = 'rgba(255,205,110,0.95)';
      ctx.fillRect(p.x - w * 0.18, p.y - hgt * 0.62, Math.max(2, w * 0.14), Math.max(2, hgt * 0.2));
    }
  }
  // strip: grass runway or water dock lane, with threshold lights
  const ang = v.lavaOrder * 0.7;
  const sx = Math.sin(ang), sz = -Math.cos(ang);
  const ends = [-1, 1].map((s) => {
    const x = v.x + sx * 430 * s, z = v.z + sz * 430 * s;
    return project(cam, x, Math.max(2, heightAt(x, z)) + 3, z);
  });
  if (ends[0] && ends[1]) {
    ctx.strokeStyle = v.strip === 'water' ? 'rgba(190,240,240,0.85)' : '#5c5648';
    ctx.lineWidth = clamp(base.s * 46, 2, 30);
    ctx.beginPath(); ctx.moveTo(ends[0].x, ends[0].y); ctx.lineTo(ends[1].x, ends[1].y); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = Math.max(1, clamp(base.s * 5, 1, 4));
    ctx.setLineDash([10, 12]);
    ctx.beginPath(); ctx.moveTo(ends[0].x, ends[0].y); ctx.lineTo(ends[1].x, ends[1].y); ctx.stroke();
    ctx.setLineDash([]);
    for (let i = 0; i <= 6; i++) {
      const t = i / 6;
      const lx = lerp(ends[0].x, ends[1].x, t), ly = lerp(ends[0].y, ends[1].y, t);
      ctx.fillStyle = saved ? '#57ff8a' : '#ffd257';
      ctx.beginPath(); ctx.arc(lx, ly, clamp(base.s * 7, 1.5, 5), 0, 7); ctx.fill();
    }
  }
  // name label when close enough to matter
  if (base.z < 5200) {
    ctx.font = 'bold 15px Verdana,sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(6,24,34,0.72)';
    const label = v.name + (abandoned ? ' — ABANDONED' : saved ? ' — SAVED' : '');
    const w = ctx.measureText(label).width + 16;
    ctx.fillRect(base.x - w / 2, base.y - 86, w, 22);
    ctx.fillStyle = abandoned ? '#ff9a7a' : saved ? '#8affb0' : '#eaf6f8';
    ctx.fillText(label, base.x, base.y - 70);
  }
}
function drawTreesAndBoats(ctx, cam, game) {
  const rng = makeRng(555);
  for (let i = 0; i < 240; i++) {
    const x = (rng() - 0.5) * 13000, z = (rng() - 0.5) * 13000;
    const h = heightAt(x, z);
    if (h < 8 || h > 560) continue;
    const p = project(cam, x, h, z);
    if (!p || p.z > 5200) continue;
    const s = clamp(p.s * 46, 2, 30);
    ctx.fillStyle = 'rgba(34,92,48,0.92)';
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - s * 1.7); ctx.lineTo(p.x - s * 0.55, p.y); ctx.lineTo(p.x + s * 0.55, p.y);
    ctx.closePath(); ctx.fill();
  }
  for (let i = 0; i < 14; i++) {
    const x = Math.sin(i * 2.4) * 4200, z = Math.cos(i * 1.9) * 4200;
    if (heightAt(x, z) > 2) continue;
    const p = project(cam, x, 2, z);
    if (!p || p.z > 7000) continue;
    const w = clamp(p.s * 90, 3, 42);
    ctx.fillStyle = '#f4f0e4';
    ctx.beginPath();
    ctx.moveTo(p.x - w / 2, p.y); ctx.lineTo(p.x + w / 2, p.y); ctx.lineTo(p.x + w * 0.3, p.y + w * 0.22); ctx.lineTo(p.x - w * 0.3, p.y + w * 0.22);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath(); ctx.moveTo(p.x - w * 0.2, p.y + 3); ctx.lineTo(p.x - w * 1.5, p.y + w * 0.4); ctx.stroke();
  }
}
export function drawRing(ctx, cam, target, t) {
  const p = project(cam, target.x, target.y, target.z);
  if (!p) return null;
  const r = clamp(p.s * 120, 16, 190);
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(Math.sin(t * 1.4) * 0.06);
  ctx.lineWidth = clamp(r * 0.09, 4, 15);
  ctx.strokeStyle = '#ffd257';
  ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.stroke();
  ctx.strokeStyle = '#ff7a1a';
  ctx.setLineDash([r * 0.32, r * 0.22]);
  ctx.beginPath(); ctx.arc(0, 0, r * 0.88, t * 0.7, t * 0.7 + 7); ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = 'rgba(255,210,87,0.16)';
  ctx.beginPath(); ctx.arc(0, 0, r * 0.86, 0, 7); ctx.fill();
  ctx.restore();
  return p;
}
// Particle pools: ash plume, fire smoke/flames, water drop, scoop spray.
export function makeParticles(seed) {
  return { rng: makeRng(seed), list: [], clock: 0 };
}
export function stepParticles(pool, game, dt) {
  pool.clock += dt;
  const s = game.state;
  const spawn = (kind, x, y, z, vx, vy, vz, life, size) => {
    if (pool.list.length < 900) pool.list.push({ kind, x, y, z, vx, vy, vz, life, age: 0, size });
  };
  // volcano plume
  for (let i = 0; i < 2; i++) {
    const a = pool.rng() * 6.28, r = pool.rng() * 220;
    spawn('ash', VOLCANO.x + Math.cos(a) * r, heightAt(VOLCANO.x, VOLCANO.z) + 180,
      VOLCANO.z + Math.sin(a) * r, 26 + pool.rng() * 30, 120 + pool.rng() * 90, 8, 7 + pool.rng() * 5, 34 + pool.rng() * 44);
  }
  // village fires near the lava front
  for (const v of VILLAGES) {
    if (game.campaign.abandoned.includes(v.id)) continue;
    const d = Math.hypot(s.x - v.x, s.z - v.z);
    if (d > 5200) continue;
    const threat = clamp(1 - (Math.hypot(v.x - VOLCANO.x, v.z - VOLCANO.z) - (700 + game.campaign.lavaProgress * 6200)) / 1500, 0, 1);
    if (threat < 0.25) continue;
    for (let i = 0; i < 2; i++) {
      const fx = v.x + (pool.rng() - 0.5) * 520, fz = v.z + (pool.rng() - 0.5) * 520;
      spawn('fire', fx, Math.max(4, heightAt(fx, fz)) + 14, fz, 4, 42 + pool.rng() * 40, 0, 1.6, 9 + pool.rng() * 11);
      spawn('smoke', fx, Math.max(4, heightAt(fx, fz)) + 70, fz, 14, 55, 4, 4.5, 16 + pool.rng() * 18);
    }
  }
  if (s.dropping > 0) {
    for (let i = 0; i < 14; i++) {
      spawn('water', s.x + (pool.rng() - 0.5) * 26, s.y - 8, s.z + (pool.rng() - 0.5) * 26,
        Math.sin(s.heading) * s.speed * 0.55, -26, -Math.cos(s.heading) * s.speed * 0.55, 3.4, 15 + pool.rng() * 16);
    }
  }
  if (s.scooping) {
    for (let i = 0; i < 8; i++) {
      spawn('spray', s.x - Math.sin(s.heading) * 30, 6, s.z + Math.cos(s.heading) * 30,
        (pool.rng() - 0.5) * 30, 22 + pool.rng() * 26, (pool.rng() - 0.5) * 30, 1.1, 12 + pool.rng() * 14);
    }
  }
  if (s.damage[0] > 0.35) {
    spawn('smoke', s.x, s.y + 6, s.z, 0, 16, 0, 2.2, 20);
  }
  for (const p of pool.list) {
    p.age += dt;
    if (p.kind === 'water') p.vy -= 68 * dt;
    if (p.kind === 'ash') { p.vx += dt * 4; p.size += dt * 16; }
    p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
  }
  pool.list = pool.list.filter((p) => p.age < p.life && p.y > -10);
}
export function drawParticles(ctx, cam, pool) {
  const sorted = [...pool.list].sort((a, b) => {
    const da = (a.x - cam.pos[0]) ** 2 + (a.z - cam.pos[2]) ** 2;
    const db = (b.x - cam.pos[0]) ** 2 + (b.z - cam.pos[2]) ** 2;
    return db - da;
  });
  for (const p of sorted) {
    const pr = project(cam, p.x, p.y, p.z);
    if (!pr) continue;
    const fade = 1 - p.age / p.life;
    const cap = p.kind === 'fire' ? 22 : p.kind === 'ash' ? 74 : 42;
    const r = clamp(pr.s * p.size, 1.5, cap);
    if (p.kind === 'ash') ctx.fillStyle = 'rgba(74,70,78,' + (0.26 * fade) + ')';
    else if (p.kind === 'smoke') ctx.fillStyle = 'rgba(52,50,54,' + (0.2 * fade) + ')';
    else if (p.kind === 'fire') ctx.fillStyle = 'rgba(255,' + Math.round(120 + fade * 110) + ',26,' + (0.8 * fade) + ')';
    else if (p.kind === 'water') ctx.fillStyle = 'rgba(140,220,245,' + (0.75 * fade) + ')';
    else ctx.fillStyle = 'rgba(235,250,252,' + (0.8 * fade) + ')';
    ctx.beginPath(); ctx.arc(pr.x, pr.y, r, 0, 7); ctx.fill();
  }
}
export function drawAircraftChase(ctx, game, t) {
  const s = game.state, ac = game.aircraft;
  const cx = VIEW_W / 2, cy = VIEW_H * 0.6 - s.pitch * 130;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(0.84, 0.84);
  ctx.rotate(-s.roll * 0.82);
  const squash = 1 - Math.abs(s.pitch) * 0.35;
  ctx.scale(1, squash);
  // shadow of spray / slipstream streaks
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 3;
  for (const off of [-215, 215]) {
    ctx.beginPath(); ctx.moveTo(off, 6); ctx.lineTo(off * 1.12, 44 + Math.sin(t * 9 + off) * 4); ctx.stroke();
  }
  // tailplane + fin
  ctx.fillStyle = ac.color;
  ctx.beginPath(); ctx.moveTo(-86, 58); ctx.lineTo(86, 58); ctx.lineTo(64, 82); ctx.lineTo(-64, 82); ctx.closePath(); ctx.fill();
  ctx.fillStyle = ac.accent;
  ctx.beginPath(); ctx.moveTo(-13, 62); ctx.lineTo(0, -6); ctx.lineTo(15, 62); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 17px Verdana,sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('CW', 1, 48);
  // main wing with ailerons and roundels
  const wingGrad = ctx.createLinearGradient(-260, 0, 260, 0);
  wingGrad.addColorStop(0, ac.color); wingGrad.addColorStop(0.5, '#ffffff'); wingGrad.addColorStop(1, ac.color);
  ctx.fillStyle = wingGrad;
  ctx.beginPath();
  ctx.moveTo(-268, -18); ctx.lineTo(-58, -34); ctx.lineTo(58, -34); ctx.lineTo(268, -18);
  ctx.lineTo(252, 16); ctx.lineTo(52, 6); ctx.lineTo(-52, 6); ctx.lineTo(-252, 16);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(20,40,54,0.55)'; ctx.lineWidth = 2; ctx.stroke();
  for (const sx of [-196, 196]) {
    ctx.fillStyle = '#17384a';
    ctx.beginPath(); ctx.arc(sx, -8, 17, 0, 7); ctx.fill();
    ctx.fillStyle = '#ffd257';
    ctx.beginPath(); ctx.arc(sx, -8, 9, 0, 7); ctx.fill();
  }
  // fuselage hull (flying boat) tapering to the tail
  const hull = ctx.createLinearGradient(-52, 0, 52, 0);
  hull.addColorStop(0, '#c9d4d8'); hull.addColorStop(0.5, '#ffffff'); hull.addColorStop(1, '#aebec4');
  ctx.fillStyle = hull;
  ctx.beginPath();
  ctx.moveTo(-46, -64); ctx.quadraticCurveTo(0, -86, 46, -64);
  ctx.quadraticCurveTo(40, 34, 15, 78); ctx.lineTo(-15, 78);
  ctx.quadraticCurveTo(-40, 34, -46, -64);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(20,40,54,0.5)'; ctx.stroke();
  // cheatline + windows
  ctx.fillStyle = ac.color;
  ctx.fillRect(-43, -6, 86, 13);
  ctx.fillStyle = '#17384a';
  for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(-27 + i * 18, -22, 6, 0, 7); ctx.fill(); }
  // canopy glass with sun glint
  const glass = ctx.createLinearGradient(-30, -78, 30, -34);
  glass.addColorStop(0, '#bfe9f4'); glass.addColorStop(0.55, '#2c6d8c'); glass.addColorStop(1, '#123a52');
  ctx.fillStyle = glass;
  ctx.beginPath(); ctx.ellipse(0, -56, 31, 24, 0, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.beginPath(); ctx.ellipse(-11, -66, 11, 6, -0.6, 0, 7); ctx.fill();
  // engine nacelle + spinning prop disc ahead of the wing
  ctx.fillStyle = '#2b3a42';
  ctx.beginPath(); ctx.ellipse(0, -74, 20, 15, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(30,40,48,0.4)';
  ctx.lineWidth = 7;
  ctx.beginPath(); ctx.ellipse(0, -82, 58, 15, 0, 0, 7); ctx.stroke();
  ctx.strokeStyle = 'rgba(30,40,48,0.75)';
  ctx.lineWidth = 5;
  const pa = t * 34;
  ctx.beginPath();
  ctx.moveTo(Math.cos(pa) * 56, -82 + Math.sin(pa) * 13);
  ctx.lineTo(-Math.cos(pa) * 56, -82 - Math.sin(pa) * 13);
  ctx.stroke();
  ctx.fillStyle = '#ffd257';
  ctx.beginPath(); ctx.arc(0, -82, 7, 0, 7); ctx.fill();
  // floats on struts
  for (const sx of [-118, 118]) {
    ctx.strokeStyle = '#5a6a72'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(sx * 0.55, 4); ctx.lineTo(sx, 44); ctx.stroke();
    ctx.fillStyle = ac.color;
    ctx.beginPath(); ctx.ellipse(sx, 56, 17, 34, 0, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath(); ctx.ellipse(sx - 5, 42, 6, 16, 0, 0, 7); ctx.fill();
  }
  // nav lights + beacon
  const blink = Math.sin(t * 6) > 0.55;
  ctx.fillStyle = '#ff3b30'; ctx.beginPath(); ctx.arc(-266, -14, 6, 0, 7); ctx.fill();
  ctx.fillStyle = '#35e065'; ctx.beginPath(); ctx.arc(266, -14, 6, 0, 7); ctx.fill();
  if (blink) { ctx.fillStyle = 'rgba(255,60,40,0.9)'; ctx.beginPath(); ctx.arc(0, 66, 6, 0, 7); ctx.fill(); }
  ctx.restore();
  // water stream sheet while dropping
  if (s.dropping > 0) {
    const grad = ctx.createLinearGradient(0, cy + 60, 0, VIEW_H);
    grad.addColorStop(0, 'rgba(170,228,250,0.62)');
    grad.addColorStop(1, 'rgba(120,200,240,0.08)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(cx - 34, cy + 56); ctx.lineTo(cx + 34, cy + 56);
    ctx.lineTo(cx + 104, VIEW_H); ctx.lineTo(cx - 104, VIEW_H);
    ctx.closePath(); ctx.fill();
  }
}
export function renderScene(ctx, game, particles, t) {
  const cam = makeCamera(game.state, game.camera);
  drawSky(ctx, cam, game);
  drawSea(ctx, cam, game);
  drawTerrain(ctx, cam, game);
  drawLavaFlows(ctx, cam, game);
  drawTreesAndBoats(ctx, cam, game);
  const sortedVillages = [...VILLAGES].sort((a, b) =>
    ((b.x - cam.pos[0]) ** 2 + (b.z - cam.pos[2]) ** 2) - ((a.x - cam.pos[0]) ** 2 + (a.z - cam.pos[2]) ** 2));
  for (const v of sortedVillages) drawVillage(ctx, cam, v, game);
  drawParticles(ctx, cam, particles);
  if (game.target && game.target.goal === 'ring') drawRing(ctx, cam, game.target, t);
  if (game.camera === 'chase') {
    // aircraft shadow on the terrain below, so altitude reads at a glance
    const gy = Math.max(0, heightAt(game.state.x, game.state.z));
    const shadow = project(cam, game.state.x + 60, gy + 4, game.state.z + 40);
    if (shadow) {
      const agl = Math.max(0, game.state.y - gy);
      const w = clamp(shadow.s * 150, 8, 150) * clamp(1 - agl / 2600, 0.35, 1);
      ctx.fillStyle = 'rgba(10,26,34,' + clamp(0.42 - agl / 3200, 0.12, 0.42) + ')';
      ctx.beginPath();
      ctx.ellipse(shadow.x, shadow.y, w, w * 0.24, -game.state.roll * 0.5, 0, 7);
      ctx.fill();
    }
    drawAircraftChase(ctx, game, t);
  }
  // ash haze vignette when the plume is thick
  if (game.ash > 0.3) {
    const grad = ctx.createRadialGradient(VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.32, VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.85);
    grad.addColorStop(0, 'rgba(90,82,80,0)');
    grad.addColorStop(1, 'rgba(90,82,80,' + (game.ash * 0.42) + ')');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
  return cam;
}
