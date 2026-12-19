// Terrain heightfield and biome colours. One analytic height function is
// shared by rendering, collision and the minimap, so what you see is what
// you hit. The volcano has a crater lake; the lava front is a radius that
// grows from the crater toward the villages in lavaOrder sequence.
import { ISLES, VOLCANO, VILLAGES } from './world.js';
import { clamp, hash2, smoothstep } from './random.js';

export function heightAt(x, z) {
  let h = -26; // sea floor
  for (const isle of ISLES) {
    const dx = x - isle.x, dz = z - isle.z;
    const d = Math.sqrt(dx * dx + dz * dz);
    if (d > isle.r * 1.25) continue;
    const t = clamp(1 - d / isle.r, 0, 1);
    let cone = Math.pow(t, 1.55) * isle.h;
    // ridged detail so coasts and slopes read as land, not cones
    const ridge = Math.sin(x * 0.0016 + z * 0.0011) * Math.cos(z * 0.0019 - x * 0.0007);
    cone += ridge * 46 * t + hash2(Math.floor(x / 240), Math.floor(z / 240)) * 14 * t;
    if (isle.kind === 'terraces') cone = Math.floor(cone / 34) * 34 + (cone % 34) * 0.25;
    if (isle.kind === 'volcano') {
      const crater = smoothstep(VOLCANO.craterR, VOLCANO.craterR * 0.35, d);
      cone = cone * (1 - crater * 0.42) + crater * 120; // crater bowl + lake bench
    }
    h = Math.max(h, cone - 18);
  }
  return h;
}
export function isWaterAt(x, z) { return heightAt(x, z) < 2; }
// Lava front radius for a campaign progress value 0..1. Villages fall when
// the front passes their distance from the crater, unless saved by triage.
export function lavaRadius(progress) { return 700 + progress * 6200; }
export function villageThreat(village, progress) {
  const dx = village.x - VOLCANO.x, dz = village.z - VOLCANO.z;
  const dist = Math.sqrt(dx * dx + dz * dz);
  return clamp(1 - (dist - lavaRadius(progress)) / 1600, 0, 1);
}
export function biomeColor(x, z, h, slope, progress) {
  const n = hash2(Math.floor(x / 180), Math.floor(z / 180));
  if (h < 3) return [222, 196, 140];                    // sand
  const dx = x - VOLCANO.x, dz = z - VOLCANO.z;
  const dVolc = Math.sqrt(dx * dx + dz * dz);
  if (dVolc < lavaRadius(progress) && h > 640) {
    // cooled flow near the crater only; the green slopes stay green
    const edge = smoothstep(500, 0, lavaRadius(progress) - dVolc);
    return [86 + edge * 150, 66 + edge * 52, 62 - edge * 8];
  }
  if (h > 760) return [132, 120, 122];                   // ash rock
  if (h > 560) return [150, 132, 106];                   // bare rock
  if (slope > 0.55) return [132, 122, 96];
  // terrace greens banded by height, forest in the folds
  const band = Math.floor(h / 34) % 3;
  const greens = [[82, 150, 72], [74, 142, 68], [94, 162, 78]];
  const g = greens[band];
  const shade = 0.93 + n * 0.15;
  return [g[0] * shade, g[1] * shade, g[2] * shade];
}
export function nearestVillage(x, z) {
  let best = null, bestD = 1e12;
  for (const v of VILLAGES) {
    const d = (v.x - x) * (v.x - x) + (v.z - z) * (v.z - z);
    if (d < bestD) { bestD = d; best = v; }
  }
  return { village: best, dist: Math.sqrt(bestD) };
}
