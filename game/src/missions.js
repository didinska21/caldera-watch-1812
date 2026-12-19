// Sortie logic: objective chains, the lava-front triage save-or-abandon
// call, divert-or-push, grading, feats and the flight recorder log.
import { SORTIES, VILLAGES, FEATS } from './world.js';
import { clamp } from './random.js';

export function newCampaign() {
  return {
    sortieIndex: 0, aircraftIndex: 0, refits: [], feats: [],
    saved: [], abandoned: [], recorder: ['Recorder armed. Mount Sora is awake.'],
    score: 0, lavaProgress: 0.12,
  };
}
function village(id) { return VILLAGES.find((v) => v.id === id); }
// Each objective resolves to a world target the HUD can point at.
export function objectiveTarget(sortie, goalIndex, campaign) {
  const goal = sortie.goals[goalIndex];
  const ringSpots = [
    { x: -700, y: 640, z: -2100 }, { x: 600, y: 560, z: -1500 },
    { x: 1900, y: 520, z: -600 }, { x: -1600, y: 580, z: 400 },
  ];
  switch (goal) {
    case 'ring': return { goal, ...ringSpots[(sortie.n + goalIndex) % ringSpots.length], label: 'Thread the ring' };
    case 'scoop': return { goal, x: 1200, y: 60, z: 1500, label: 'Scoop the lagoon low & slow' };
    case 'douse': { const v = village(sortie.n >= 10 ? 'pulo' : 'tera'); return { goal, x: v.x, y: 190, z: v.z, label: 'Douse the fire line at ' + v.name, village: v }; }
    case 'airdrop': { const v = village(sortie.n >= 11 ? 'nami' : 'tera'); return { goal, x: v.x, y: 260, z: v.z, label: 'Airdrop medicine over ' + v.name, village: v }; }
    case 'rescue': { const v = village(sortie.n >= 12 ? 'nami' : sortie.n >= 8 ? 'pulo' : 'kala'); return { goal, x: v.x, y: 40, z: v.z, label: 'Land and lift people at ' + v.name, village: v }; }
    case 'divert': { const v = village('nami'); return { goal, x: v.x, y: 120, z: v.z, label: 'Ash closes Bena — divert to Nami Cove', village: v }; }
    case 'triage': {
      const pair = sortie.n >= 12 ? ['nami', 'pulo'] : sortie.n >= 10 ? ['tera', 'pulo'] : ['kala', 'bena'];
      const a = village(pair[0]), b = village(pair[1]);
      return { goal, x: (a.x + b.x) / 2, y: 320, z: (a.z + b.z) / 2, label: 'TRIAGE: one tank — save ' + a.name + ' or ' + b.name, pair: [a, b] };
    }
    case 'land': { const v = village(sortie.n >= 9 ? 'bena' : 'sora'); return { goal, x: v.x, y: 30, z: v.z, label: 'Land at ' + v.name + ' (' + v.strip + ' strip)', village: v }; }
    default: return { goal, x: 0, y: 400, z: 0, label: goal };
  }
}
export function checkObjective(state, target, campaign) {
  const dx = state.x - target.x, dz = state.z - target.z, dy = state.y - target.y;
  const dist = Math.sqrt(dx * dx + dz * dz);
  switch (target.goal) {
    case 'ring': return dist < 190 && Math.abs(dy) < 150;
    case 'scoop': return state.water > 55;
    case 'douse': return state.dropping > 0 && dist < 420 && state.y < 420;
    case 'airdrop': return state.airdropped && dist < 520;
    case 'rescue': return state.onGround && state.speed < 14 && dist < 520;
    case 'divert': return dist < 620;
    case 'land': return state.onGround && state.speed < 12 && dist < 640;
    case 'triage': return false; // resolved by resolveTriage on the drop
    default: return dist < 300;
  }
}
// The signature call: dropping a near-full tank on one village saves it;
// the other is abandoned to the lava for the rest of the campaign.
export function resolveTriage(state, target, campaign) {
  if (state.dropping <= 0 || state.water < 18) return null;
  for (const v of target.pair) {
    const d = Math.hypot(state.x - v.x, state.z - v.z);
    if (d < 560 && state.y < 520) {
      const other = target.pair.find((p) => p.id !== v.id);
      if (!campaign.saved.includes(v.id)) campaign.saved.push(v.id);
      if (!campaign.abandoned.includes(other.id)) campaign.abandoned.push(other.id);
      campaign.recorder.push('TRIAGE: saved ' + v.name + ' (' + v.pop + ' souls). ' + other.name + ' abandoned to the front.');
      awardFeat(campaign, 'Village saved');
      awardFeat(campaign, 'Hard choice made');
      return { saved: v, abandoned: other };
    }
  }
  return null;
}
export function awardFeat(campaign, name) {
  if (FEATS.includes(name) && !campaign.feats.includes(name)) {
    campaign.feats.push(name);
    campaign.recorder.push('Feat: ' + name);
    return true;
  }
  return false;
}
export function gradeSortie(state, sortie, elapsed, objectivesDone) {
  const damage = state.damage.reduce((a, b) => a + b, 0) / state.damage.length;
  const fuelLeft = clamp(state.fuel / 100, 0, 1);
  const score = Math.round(objectivesDone * 220 + fuelLeft * 140 - damage * 320 - elapsed * 0.4);
  const grade = score > 760 ? 'S' : score > 600 ? 'A' : score > 430 ? 'B' : score > 260 ? 'C' : 'D';
  return { score: Math.max(0, score), grade, damage };
}
export function currentSortie(campaign) {
  return SORTIES[Math.min(campaign.sortieIndex, SORTIES.length - 1)];
}
