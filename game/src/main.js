// CALDERA WATCH — lava-front triage flight.
// Boot, game loop, screens (hangar / fly / debrief), objective flow and
// the deterministic screenshot mode used for the entry's screenshots.
import { AIRCRAFT, REFITS, VILLAGES } from './world.js';
import { newFlightState, stepFlight, landingGrade, applyLandingDamage } from './physics.js';
import {
  newCampaign, currentSortie, objectiveTarget, checkObjective,
  resolveTriage, awardFeat, gradeSortie,
} from './missions.js';
import { renderScene, makeParticles, stepParticles } from './render.js';
import { drawCockpit } from './cockpit.js';
import { drawHud, drawHangar, drawDebrief } from './hud.js';
import { makeInput } from './input.js';
import { makeAudio } from './audio.js';
import { applyShot } from './shots.js';
import { heightAt } from './terrain.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const input = makeInput(canvas);
const audio = makeAudio();
const params = new URLSearchParams(location.search);
const shotName = params.get('shot');

const game = {
  campaign: newCampaign(),
  aircraftChoices: AIRCRAFT,
  villagesById: Object.fromEntries(VILLAGES.map((v) => [v.id, v])),
  screen: 'hangar',
  camera: 'chase',
  goalIndex: 0,
  goalOverride: null,
  target: null,
  message: '',
  messageUntil: 0,
  debrief: null,
  agl: 400,
  elapsed: 0,
  paused: false,
};
game.aircraft = AIRCRAFT[0];
game.state = newFlightState(game.aircraft);
game.sortie = currentSortie(game.campaign);
const particles = makeParticles(20261219);

function syncSortie() {
  game.sortie = currentSortie(game.campaign);
  game.time = game.sortie.time;
  game.wind = game.sortie.wind;
  game.ash = game.sortie.ash;
  game.target = game.goalOverride || objectiveTarget(game.sortie, game.goalIndex, game.campaign);
}
function say(text, seconds) {
  game.message = text;
  game.messageUntil = clock + (seconds || 4);
}
function startSortie() {
  game.aircraft = AIRCRAFT[game.campaign.aircraftIndex];
  game.state = newFlightState(game.aircraft);
  game.goalIndex = 0;
  game.goalOverride = null;
  game.elapsed = 0;
  game.screen = 'fly';
  game.campaign.lavaProgress = Math.min(0.92, 0.1 + game.campaign.sortieIndex * 0.065);
  syncSortie();
  say('Sortie ' + game.sortie.n + ': ' + game.sortie.title, 5);
  game.campaign.recorder.push('Sortie ' + game.sortie.n + ' airborne in ' + game.aircraft.name + '.');
}
function finishSortie(completed) {
  const result = gradeSortie(game.state, game.sortie, game.elapsed, completed ? game.sortie.goals.length : game.goalIndex);
  game.campaign.score += result.score;
  const savedNames = game.campaign.saved.map((id) => game.villagesById[id].name).join(', ') || 'none yet';
  const lostNames = game.campaign.abandoned.map((id) => game.villagesById[id].name).join(', ') || 'none';
  game.debrief = {
    grade: result.grade,
    lines: [
      completed ? 'All objectives complete' : 'Sortie cut short',
      'Score +' + result.score + ' · campaign ' + game.campaign.score,
      'Saved: ' + savedNames,
      'Abandoned: ' + lostNames,
      'Feats ' + game.campaign.feats.length + '/24 · Refits ' + game.campaign.refits.length + '/18',
      game.campaign.recorder[game.campaign.recorder.length - 1] || '',
    ],
  };
  game.screen = 'debrief';
  audio.chime();
}
function advanceObjective() {
  const goal = game.sortie.goals[game.goalIndex];
  if (goal === 'ring') awardFeat(game.campaign, 'First ring');
  if (goal === 'scoop') awardFeat(game.campaign, 'Clean scoop');
  if (goal === 'douse') awardFeat(game.campaign, 'Full-tank douse');
  if (goal === 'airdrop') awardFeat(game.campaign, 'Bullseye airdrop');
  if (goal === 'divert') awardFeat(game.campaign, 'Diverted wisely');
  game.goalIndex++;
  game.state.airdropped = false;
  audio.chime();
  if (game.goalIndex >= game.sortie.goals.length) {
    finishSortie(true);
  } else {
    syncSortie();
    say('Objective complete — ' + game.target.label, 4);
  }
}
let clock = 0;
let wasAirborne = true;
function update(dt) {
  const pressed = input.consume();
  input.poll();
  if (pressed.mutePressed) say(audio.toggleMute() ? 'Sound off' : 'Sound on', 2);
  if (game.screen === 'hangar') {
    if (pressed.digit >= 1 && pressed.digit <= 4) {
      game.campaign.aircraftIndex = pressed.digit - 1;
      game.aircraft = AIRCRAFT[pressed.digit - 1];
      if (pressed.digit === 4) awardFeat(game.campaign, 'Four aircraft flown');
    }
    if (pressed.startPressed) { audio.ensure(); startSortie(); }
    // hangar backdrop: slow orbit over the caldera
    game.state.heading += dt * 0.05;
    game.state.x = -900 + Math.sin(clock * 0.05) * 2600;
    game.state.z = 400 + Math.cos(clock * 0.05) * 2600;
    game.state.y = 760;
    game.state.roll = -0.3;
    syncSortie();
    stepParticles(particles, game, dt);
    return;
  }
  if (game.screen === 'debrief') {
    if (pressed.startPressed) {
      if (game.campaign.sortieIndex < 11) game.campaign.sortieIndex++;
      const nextRefit = REFITS[game.campaign.refits.length];
      if (nextRefit && !game.campaign.refits.includes(nextRefit)) {
        game.campaign.refits.push(nextRefit);
        game.campaign.recorder.push('Refit fitted: ' + nextRefit + '.');
        if (game.campaign.refits.length >= 6) awardFeat(game.campaign, 'Six refits fitted');
      }
      game.screen = 'hangar';
      syncSortie();
    }
    stepParticles(particles, game, dt);
    return;
  }
  if (pressed.pausePressed) game.paused = !game.paused;
  if (game.paused) return;
  if (pressed.cameraPressed) {
    game.camera = game.camera === 'chase' ? 'cockpit' : 'chase';
    say(game.camera === 'cockpit' ? 'Cockpit camera' : 'Chase camera', 2);
  }
  if (pressed.hangarPressed) { game.screen = 'hangar'; return; }
  if (pressed.dropPressed) {
    audio.ensure();
    if (game.target && game.target.goal === 'airdrop') {
      game.state.airdropped = true;
      say('Medicine crate away!', 3);
      audio.splash();
    } else if (game.state.water > 4) {
      game.state.dropping = 1.9;
      say('Water away — ' + Math.round(game.state.water) + ' in the tank', 3);
      audio.splash();
    } else {
      say('Tank empty — scoop the lagoon low and slow', 3);
      audio.alarm();
    }
  }
  game.elapsed += dt;
  const env = {
    wind: game.wind, windDir: 0.7, ash: game.ash,
    deadStick: game.sortie.n === 9 && game.goalIndex >= 1,
  };
  const beforeVy = game.state.vy;
  const result = stepFlight(game.state, input, game.aircraft, env, dt);
  game.agl = result.agl;
  if (game.state.lastEvent) { say(game.state.lastEvent, 4); game.state.lastEvent = null; }
  if (game.state.stalled && Math.random() < dt * 0.7) audio.alarm();
  // landing / crash detection on the airborne -> ground transition
  const airborne = result.agl > 14;
  if (wasAirborne && game.state.onGround && game.state.speed > 8) {
    const water = heightAt(game.state.x, game.state.z) <= 2;
    const grade = landingGrade({ ...game.state, vy: beforeVy }, water);
    applyLandingDamage(game.state, grade);
    say('Landing: ' + grade.grade + ' (' + grade.score + ')', 4);
    audio.thud();
    if (grade.grade === 'GREASED') awardFeat(game.campaign, 'Greased landing');
    awardFeat(game.campaign, water ? 'Water landing' : 'Grass landing');
    if (grade.score < 30 && game.state.speed > 34) {
      game.campaign.recorder.push('Hard arrival on sortie ' + game.sortie.n + '. Airframe bent, crew alive.');
      finishSortie(false);
    }
  }
  wasAirborne = airborne;
  // objectives
  if (game.screen === 'fly' && game.target) {
    if (game.target.goal === 'triage') {
      const verdict = resolveTriage(game.state, game.target, game.campaign);
      if (verdict) {
        say('SAVED ' + verdict.saved.name + ' — ' + verdict.abandoned.name + ' abandoned', 6);
        advanceObjective();
      }
    } else if (checkObjective(game.state, game.target, game.campaign)) {
      advanceObjective();
    }
  }
  if (game.state.fuel <= 0 && game.state.onGround && game.state.speed < 6) {
    say('Out of fuel. The recorder keeps the verdict.', 5);
    finishSortie(false);
  }
  stepParticles(particles, game, dt);
  audio.update(game.state);
}
function draw(t) {
  const cam = renderScene(ctx, game, particles, t);
  if (game.camera === 'cockpit' && game.screen === 'fly') drawCockpit(ctx, game, t);
  if (game.screen === 'fly') drawHud(ctx, game, cam, t);
  if (game.screen === 'hangar') drawHangar(ctx, game);
  if (game.screen === 'debrief') drawDebrief(ctx, game);
  if (game.paused) {
    ctx.font = 'bold 40px Verdana,sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#ffffff';
    ctx.fillText('PAUSED', 640, 360);
  }
}
syncSortie();
if (shotName) {
  document.getElementById('hint').style.display = 'none';
  applyShot(game, shotName);
  game.aircraft = AIRCRAFT[game.campaign.aircraftIndex];
  game.goalIndex = shotName === 'cover' || shotName === 'triage' ? 1 : shotName === 'cockpit' ? 2 : 3;
  syncSortie();
  if (game.goalOverride && game.goalOverride.pair) game.target = game.goalOverride;
  game.agl = Math.max(0, game.state.y - Math.max(0, heightAt(game.state.x, game.state.z)));
  clock = 12.5;
  for (let i = 0; i < 260; i++) stepParticles(particles, game, 1 / 30);
  draw(clock);
  document.title = 'shot-ready';
} else {
  let last = performance.now();
  const frame = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    clock += dt;
    update(dt);
    draw(clock);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
