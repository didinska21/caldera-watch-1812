// Flight model: throttle/turn discipline, stall buffet, wind gusts, ash
// engine heat, fuel burn, water weight and six-part damage that changes
// how the aircraft handles. Arcade-readable, never random.
import { clamp, wrapAngle } from './random.js';
import { heightAt } from './terrain.js';

export function newFlightState(aircraft) {
  return {
    x: -350, y: 420, z: 900, heading: Math.PI, pitch: 0, roll: 0,
    speed: 44, throttle: 0.62, vy: 0, fuel: aircraft.fuel, water: 0,
    heat: 0.25, damage: [0, 0, 0, 0, 0, 0], stalled: false, onGround: false,
    scooping: false, dropping: 0, birdTimer: 7, gustPhase: 0,
  };
}
export function stepFlight(s, input, aircraft, env, dt) {
  const wingDamage = (s.damage[1] + s.damage[2]) / 2;
  const engineDamage = s.damage[0];
  const turnRate = 0.62 * aircraft.turn * (1 - wingDamage * 0.45);
  const rollTarget = clamp(input.roll, -1, 1) * 0.95;
  s.roll += (rollTarget - s.roll) * Math.min(1, dt * 3.2);
  s.heading = wrapAngle(s.heading + Math.sin(s.roll) * turnRate * dt * clamp(s.speed / 46, 0.4, 1.25));
  const pitchTarget = clamp(input.pitch, -1, 1) * 0.42;
  s.pitch += (pitchTarget - s.pitch) * Math.min(1, dt * 2.6);
  if (input.throttleUp) s.throttle = clamp(s.throttle + dt * 0.55, 0, 1);
  if (input.throttleDown) s.throttle = clamp(s.throttle - dt * 0.55, 0, 1);
  if (input.throttleSet !== null && input.throttleSet !== undefined) s.throttle = clamp(input.throttleSet, 0, 1);
  const deadStick = env.deadStick || s.fuel <= 0;
  const thrust = deadStick ? 0 : s.throttle * (1 - engineDamage * 0.55) * (1 - s.heat * 0.28);
  const waterWeight = s.water / Math.max(1, aircraft.tank);
  const targetSpeed = 16 + thrust * aircraft.speed * (1 - waterWeight * 0.16)
    - Math.sin(s.pitch) * 26 - Math.abs(Math.sin(s.roll)) * 6;
  s.speed += (targetSpeed - s.speed) * Math.min(1, dt * (deadStick ? 0.22 : 0.5));
  s.speed = clamp(s.speed, 8, 96);
  const stallSpeed = 27 + waterWeight * 5 + wingDamage * 6;
  s.stalled = s.speed < stallSpeed && !s.onGround;
  let climb = Math.sin(s.pitch) * s.speed * 0.82 * aircraft.climb
    + (thrust - 0.42) * 7 - waterWeight * 3.2;
  if (s.stalled) climb -= (stallSpeed - s.speed) * 0.85;
  s.gustPhase += dt;
  const gust = Math.sin(s.gustPhase * 1.7) * env.wind * 0.16
    + Math.sin(s.gustPhase * 4.3 + s.x * 0.001) * env.wind * 0.07;
  s.vy = climb + gust;
  const ground = Math.max(0, heightAt(s.x, s.z));
  const agl = s.y - ground;
  s.onGround = agl <= 3.2;
  if (s.onGround) {
    s.y = ground + 3;
    s.vy = Math.max(0, s.vy);
    if (s.pitch > 0.14 && s.speed > stallSpeed) s.y += (s.speed - stallSpeed) * dt * 0.9; // rotate
    s.speed = Math.max(0, s.speed - dt * (thrust > 0.25 ? 1.2 : 7));
  } else {
    s.y += s.vy * dt;
  }
  const drift = env.wind * 0.55;
  s.x += Math.sin(s.heading) * s.speed * dt + Math.sin(env.windDir) * drift * dt;
  s.z += -Math.cos(s.heading) * s.speed * dt - Math.cos(env.windDir) * drift * dt;
  s.x = clamp(s.x, -7200, 7200); s.z = clamp(s.z, -7200, 7200);
  s.y = clamp(s.y, 3, 2100);
  // fuel, heat, scoop and drop
  if (!deadStick) s.fuel = Math.max(0, s.fuel - dt * (0.32 + s.throttle * 0.85));
  const heatTarget = 0.22 + env.ash * 0.62 + s.throttle * 0.18 - clamp(s.speed / 90, 0, 1) * 0.16;
  s.heat += (clamp(heatTarget, 0, 1.15) - s.heat) * Math.min(1, dt * 0.35);
  if (s.heat > 0.92) s.damage[0] = clamp(s.damage[0] + dt * 0.02, 0, 1);
  s.scooping = agl < 16 && ground <= 2 && s.speed > 30 && s.speed < 62 && s.water < aircraft.tank;
  if (s.scooping) s.water = Math.min(aircraft.tank, s.water + dt * 26);
  if (s.dropping > 0) {
    s.dropping -= dt;
    s.water = Math.max(0, s.water - dt * 55);
  }
  // bird strikes: telegraphed by the flock the renderer draws ahead
  s.birdTimer -= dt;
  if (s.birdTimer <= 0) {
    s.birdTimer = 11 + ((s.x * 7 + s.z * 3) % 5 + 5) % 5;
    if (agl > 60 && agl < 700 && env.ash < 0.8) {
      s.damage[3] = clamp(s.damage[3] + 0.06, 0, 1);
      s.lastEvent = 'Bird strike! Tail feathers rattled.';
    }
  }
  return { ground, agl, stallSpeed, deadStick };
}
export function landingGrade(s, groundIsWater) {
  const sink = Math.abs(Math.min(0, s.vy));
  const bank = Math.abs(s.roll);
  if (sink < 1.6 && bank < 0.12) return { grade: 'GREASED', score: 100 };
  if (sink < 3.4 && bank < 0.3) return { grade: 'FIRM', score: 78 };
  if (sink < 5.5) return { grade: 'HEAVY', score: 52 };
  return { grade: groundIsWater ? 'HULL SLAM' : 'CRASH LANDING', score: 18 };
}
export function applyLandingDamage(s, grade) {
  if (grade.score >= 78) return;
  const hit = grade.score >= 52 ? 0.12 : 0.34;
  s.damage[4] = clamp(s.damage[4] + hit, 0, 1);
  s.damage[5] = clamp(s.damage[5] + hit * 0.8, 0, 1);
  if (grade.score < 52) s.damage[1] = clamp(s.damage[1] + 0.15, 0, 1);
}
