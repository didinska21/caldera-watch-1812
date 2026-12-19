// Deterministic screenshot setups: ?shot=cover|cockpit|triage|landing
// Each stages the busiest honest moment of that sortie — the same scene the
// player reaches by flying there, frozen with a fixed particle seed.
export function applyShot(game, name) {
  const s = game.state;
  game.screen = 'fly';
  if (name === 'cover') {
    // Sortie 7 triage: banked chase view, ring ahead, volcano erupting,
    // lava front running to a burning village, full HUD.
    game.campaign.sortieIndex = 6;
    game.campaign.lavaProgress = 0.52;
    game.campaign.saved = ['sora'];
    game.campaign.score = 2840;
    s.x = -700; s.y = 560; s.z = 2100;
    s.heading = -0.18; s.pitch = 0.05; s.roll = -0.42;
    s.speed = 58; s.vy = 2.1; s.throttle = 0.78; s.fuel = 71; s.water = 88; s.heat = 0.44;
    s.damage = [0.08, 0.12, 0.05, 0.18, 0.04, 0.1];
    game.camera = 'chase';
    game.goalOverride = {
      goal: 'ring', x: -1250, y: 540, z: 800,
      label: 'TRIAGE: one tank — save Kala Port or Bena Village',
      pair: game.villagesById ? [game.villagesById.kala, game.villagesById.bena] : undefined,
    };
    game.message = 'Lava front splitting — choose who lives';
  } else if (name === 'cockpit') {
    // Lit seven-gauge cockpit on final to the Sora Dock water strip.
    game.campaign.sortieIndex = 3;
    game.campaign.lavaProgress = 0.34;
    game.campaign.score = 1640;
    s.x = -620; s.y = 240; s.z = -420;
    s.heading = 0.28; s.pitch = -0.04; s.roll = 0.16;
    s.speed = 41; s.vy = -1.8; s.throttle = 0.46; s.fuel = 58; s.water = 30; s.heat = 0.38;
    s.damage = [0.05, 0.1, 0.22, 0.08, 0.12, 0.16];
    game.camera = 'cockpit';
    game.goalOverride = null;
    game.message = 'Final: Sora Dock water strip, PAPI green';
  } else if (name === 'triage') {
    // The drop itself: water sheet falling on the fire line, ash wall and
    // the second village marker still waiting for its verdict.
    game.campaign.sortieIndex = 9;
    game.campaign.lavaProgress = 0.62;
    game.campaign.saved = ['sora', 'kala'];
    game.campaign.abandoned = ['bena'];
    game.campaign.score = 5120;
    s.x = 1500; s.y = 360; s.z = 100;
    s.heading = 0.6; s.pitch = -0.02; s.roll = 0.3;
    s.speed = 52; s.vy = -0.9; s.throttle = 0.66; s.fuel = 44; s.water = 64; s.heat = 0.58;
    s.dropping = 1.6;
    s.damage = [0.2, 0.26, 0.14, 0.3, 0.1, 0.22];
    game.camera = 'chase';
    game.goalOverride = {
      goal: 'triage', x: 2350, y: 300, z: -1150,
      label: 'TRIAGE: one tank — save Tera Steps or Pulo Town',
      pair: game.villagesById ? [game.villagesById.tera, game.villagesById.pulo] : undefined,
    };
    game.message = 'Dropping on Tera Steps — Pulo is on its own';
  } else if (name === 'landing') {
    // Dusk ILS approach with graded telemetry and the recorder verdict.
    game.campaign.sortieIndex = 11;
    game.campaign.lavaProgress = 0.74;
    game.campaign.saved = ['sora', 'kala', 'tera'];
    game.campaign.abandoned = ['bena'];
    game.campaign.score = 7960;
    s.x = -100; s.y = 300; s.z = 300;
    s.heading = -0.2; s.pitch = -0.03; s.roll = -0.14;
    s.speed = 39; s.vy = -2.1; s.throttle = 0.4; s.fuel = 23; s.water = 0; s.heat = 0.3;
    s.damage = [0.28, 0.34, 0.2, 0.4, 0.24, 0.3];
    game.camera = 'chase';
    game.goalOverride = {
      goal: 'land', x: -350, y: 30, z: -1350,
      label: 'Land at Sora Dock (water strip) — ILS locked',
      village: game.villagesById ? game.villagesById.sora : undefined,
    };
    game.message = 'ILS locked · sink 420 fpm · recorder: 3 saved, 1 abandoned';
  }
  game.messageUntil = 1e9;
  return game;
}
