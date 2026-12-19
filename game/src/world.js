// World data: five isles around Mount Sora, six villages in the lava path,
// four aircraft, twelve sorties, eighteen refits and twenty-four feats.
export const VOLCANO = { x: -900, z: -3400, peak: 1180, craterR: 520 };
export const ISLES = [
  { name: 'Sora Caldera', x: -900, z: -3400, r: 3400, h: 1180, kind: 'volcano' },
  { name: 'Tera Terraces', x: 2600, z: -1400, r: 2600, h: 520, kind: 'terraces' },
  { name: 'Kala Coast', x: -3600, z: 900, r: 2400, h: 430, kind: 'coast' },
  { name: 'Bena Lagoon', x: 1800, z: 2600, r: 2300, h: 360, kind: 'lagoon' },
  { name: 'Pulo Ashfall', x: -2400, z: 3400, r: 2000, h: 300, kind: 'ash' },
];
// Villages sit on coasts and terrace benches. lavaOrder is the sequence the
// lava front reaches them in; triage sorties force a save-or-abandon call.
export const VILLAGES = [
  { id: 'kala', name: 'Kala Port', x: -2750, z: 350, pop: 412, strip: 'water', lavaOrder: 2 },
  { id: 'bena', name: 'Bena Village', x: 1450, z: 2050, pop: 286, strip: 'grass', lavaOrder: 3 },
  { id: 'tera', name: 'Tera Steps', x: 2350, z: -1150, pop: 530, strip: 'grass', lavaOrder: 1 },
  { id: 'sora', name: 'Sora Dock', x: -350, z: -1350, pop: 198, strip: 'water', lavaOrder: 0 },
  { id: 'pulo', name: 'Pulo Town', x: -2250, z: 3050, pop: 364, strip: 'grass', lavaOrder: 4 },
  { id: 'nami', name: 'Nami Cove', x: 3350, z: 650, pop: 241, strip: 'water', lavaOrder: 5 },
];
export const AIRCRAFT = [
  { id: 'tern', name: 'Tern-2 Amphibian', speed: 62, turn: 1.0, climb: 1.0, fuel: 100, tank: 100, color: '#e33f2e', accent: '#ffffff', note: 'balanced rescue boat' },
  { id: 'kestrel', name: 'Kestrel Scooper', speed: 72, turn: 0.86, climb: 0.9, fuel: 84, tank: 140, color: '#f2a007', accent: '#17384a', note: 'big water tank, thirsty' },
  { id: 'alba', name: 'Alba Medic', speed: 56, turn: 1.14, climb: 1.12, fuel: 118, tank: 60, color: '#f4f6f2', accent: '#c62f3b', note: 'slow, gentle, long legs' },
  { id: 'vulcan', name: 'Vulcan Ashrunner', speed: 80, turn: 0.78, climb: 1.18, fuel: 92, tank: 90, color: '#2b3a42', accent: '#ff7a1a', note: 'ash-proofed, twitchy' },
];
// Objective verbs: ring, scoop, douse, airdrop, rescue, land, triage.
export const SORTIES = [
  { n: 1, title: 'First Smoke', time: 0.32, wind: 4, ash: 0.1, goals: ['ring', 'ring', 'land'], brief: 'Thread the caldera rings and put her down at Sora Dock.' },
  { n: 2, title: 'Terrace Post', time: 0.4, wind: 6, ash: 0.15, goals: ['airdrop', 'ring', 'land'], brief: 'Drop medicine on Tera Steps, then land the grass strip.' },
  { n: 3, title: 'Scoop School', time: 0.46, wind: 5, ash: 0.2, goals: ['scoop', 'douse', 'land'], brief: 'Scoop the lagoon, douse the Tera Steps fire line.' },
  { n: 4, title: 'Kala Evacuation', time: 0.52, wind: 8, ash: 0.3, goals: ['ring', 'rescue', 'land'], brief: 'Land on the water at Kala Port and lift the clinic staff out.' },
  { n: 5, title: 'Ash Front', time: 0.58, wind: 11, ash: 0.55, goals: ['ring', 'airdrop', 'divert'], brief: 'Ash closes Bena. Push through or divert to Nami Cove.' },
  { n: 6, title: 'Two Fires', time: 0.62, wind: 9, ash: 0.4, goals: ['scoop', 'douse', 'scoop', 'douse'], brief: 'Two fire lines, one tank. Refill between drops.' },
  { n: 7, title: 'TRIAGE: Kala or Bena', time: 0.66, wind: 10, ash: 0.5, goals: ['scoop', 'triage', 'land'], brief: 'The lava front splits. One tank saves one village. Choose.' },
  { n: 8, title: 'Night Medic', time: 0.86, wind: 7, ash: 0.35, goals: ['ring', 'rescue', 'land'], brief: 'Night medevac from Pulo Town under the plume.' },
  { n: 9, title: 'Dead-Stick Drill', time: 0.38, wind: 6, ash: 0.25, goals: ['ring', 'land'], brief: 'Engine cut at altitude. Glide the ILS to Bena grass.' },
  { n: 10, title: 'TRIAGE: Tera or Pulo', time: 0.7, wind: 12, ash: 0.6, goals: ['scoop', 'triage', 'douse', 'land'], brief: 'Save the terraces or the town. The recorder remembers.' },
  { n: 11, title: 'Caldera Run', time: 0.55, wind: 13, ash: 0.7, goals: ['ring', 'ring', 'ring', 'airdrop'], brief: 'Slalom the crater rings in rotor turbulence.' },
  { n: 12, title: 'Last Light', time: 0.78, wind: 9, ash: 0.45, goals: ['scoop', 'triage', 'rescue', 'land'], brief: 'Final triage at dusk, then bring everyone home.' },
];
export const REFITS = [
  'Ash intake filter', 'Bigger scoop doors', 'Long-range tank', 'Reinforced floats',
  'Heat-shielded cowl', 'Wide-chord prop', 'Terrace-strip tyres', 'Night flare rack',
  'Water cannon nozzle', 'Lighter medevac stretcher', 'Gust-damper autopilot', 'Extra nav lights',
  'Armoured belly plate', 'Quick-dump valves', 'Bird-strike mesh', 'Cold-start primer',
  'Recorder telemetry link', 'Spare magneto',
];
export const FEATS = [
  'First ring', 'Ring streak x3', 'Clean scoop', 'Full-tank douse', 'Bullseye airdrop',
  'Water landing', 'Grass landing', 'Greased landing', 'Crosswind landing', 'Night landing',
  'Village saved', 'Hard choice made', 'Diverted wisely', 'Pushed through ash', 'Dead-stick home',
  'No damage sortie', 'Fuel bingo survivor', 'Heat limit rider', 'Low pass over lava',
  'All five isles seen', 'Four aircraft flown', 'Six refits fitted', 'Recorder complete', 'Last Light hero',
];
export const DAMAGE_PARTS = ['Engine', 'Left wing', 'Right wing', 'Tail', 'Hull', 'Floats'];
