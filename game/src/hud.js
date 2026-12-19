// HUD: compass tape, altitude/speed tapes, objective panel, minimap with
// the lava front, six-part damage diagram and tank bars. Big type and dark
// panels so it stays readable shrunk into a contact sheet.
import { VIEW_W, VIEW_H, project } from './render.js';
import { ISLES, VILLAGES, VOLCANO, DAMAGE_PARTS } from './world.js';
import { clamp } from './random.js';

function panel(ctx, x, y, w, h, title) {
  ctx.fillStyle = 'rgba(7,26,36,0.78)';
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 10); ctx.fill();
  ctx.strokeStyle = 'rgba(140,220,240,0.55)'; ctx.lineWidth = 1.5; ctx.stroke();
  if (title) {
    ctx.font = 'bold 13px Verdana,sans-serif'; ctx.textAlign = 'left';
    ctx.fillStyle = '#8cdc f0'.replace(' ', '');
    ctx.fillText(title, x + 12, y + 20);
  }
}
function bar(ctx, x, y, w, frac, color, label, value) {
  ctx.font = 'bold 12px Verdana,sans-serif'; ctx.textAlign = 'left';
  ctx.fillStyle = '#d9eef4';
  ctx.fillText(label, x, y - 4);
  ctx.textAlign = 'right';
  ctx.fillText(value, x + w, y - 4);
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.beginPath(); ctx.roundRect(x, y, w, 11, 5); ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.roundRect(x, y, Math.max(4, w * clamp(frac, 0, 1)), 11, 5); ctx.fill();
}
export function drawHud(ctx, game, cam, t) {
  const s = game.state;
  const hdg = ((s.heading * 180 / Math.PI) % 360 + 360) % 360;
  const knots = Math.round(s.speed * 1.94);
  const feet = Math.round(s.y * 3.28);
  // compass tape
  panel(ctx, VIEW_W / 2 - 210, 14, 420, 46);
  ctx.save();
  ctx.beginPath(); ctx.rect(VIEW_W / 2 - 202, 18, 404, 38); ctx.clip();
  ctx.font = 'bold 17px Verdana,sans-serif'; ctx.textAlign = 'center';
  for (let d = -60; d <= 60; d += 10) {
    const bearing = Math.round((hdg + d) / 10) * 10;
    const x = VIEW_W / 2 + (bearing - hdg) * 3.1;
    const label = { 0: 'N', 90: 'E', 180: 'S', 270: 'W' }[((bearing % 360) + 360) % 360]
      || String(Math.round((((bearing % 360) + 360) % 360) / 10)).padStart(2, '0');
    ctx.fillStyle = label.length === 1 ? '#ffd257' : '#d9eef4';
    ctx.fillText(label, x, 46);
    ctx.fillRect(x - 1, 20, 2, 8);
  }
  ctx.restore();
  ctx.fillStyle = '#ff7a1a';
  ctx.beginPath();
  ctx.moveTo(VIEW_W / 2 - 9, 14); ctx.lineTo(VIEW_W / 2 + 9, 14); ctx.lineTo(VIEW_W / 2, 28);
  ctx.closePath(); ctx.fill();
  ctx.font = 'bold 15px Verdana,sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#ffffff';
  // altitude + speed tapes (the cockpit gauges replace these in cockpit view)
  if (game.camera !== 'cockpit') {
  panel(ctx, 16, 330, 104, 150, 'ALT FT');
  ctx.font = 'bold 30px Verdana,sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#ffffff';
  ctx.fillText(String(feet), 68, 392);
  ctx.font = 'bold 14px Verdana,sans-serif'; ctx.fillStyle = s.vy < -6 ? '#ff9a7a' : '#8affb0';
  ctx.fillText((s.vy >= 0 ? '▲ ' : '▼ ') + Math.abs(Math.round(s.vy * 197)) + ' fpm', 68, 420);
  ctx.font = '12px Verdana,sans-serif'; ctx.fillStyle = '#a9c8d2';
  ctx.fillText('AGL ' + Math.max(0, Math.round(game.agl * 3.28)) + ' ft', 68, 446);
  panel(ctx, VIEW_W - 120, 330, 104, 150, 'SPEED KT');
  ctx.font = 'bold 30px Verdana,sans-serif'; ctx.fillStyle = s.stalled ? '#ff5a3c' : '#ffffff';
  ctx.fillText(String(knots), VIEW_W - 68, 392);
  ctx.font = 'bold 14px Verdana,sans-serif'; ctx.fillStyle = '#ffd9a0';
  ctx.fillText('THR ' + Math.round(s.throttle * 100) + '%', VIEW_W - 68, 420);
  ctx.font = '12px Verdana,sans-serif'; ctx.fillStyle = '#a9c8d2';
  ctx.fillText('WIND ' + game.wind + ' kt', VIEW_W - 68, 446);
  }
  // objective panel
  panel(ctx, 16, 14, 392, 166, 'CALDERA WATCH · SORTIE ' + game.sortie.n + '/12 — ' + game.sortie.title.toUpperCase());
  ctx.font = 'bold 19px Verdana,sans-serif'; ctx.textAlign = 'left'; ctx.fillStyle = '#ffffff';
  wrapText(ctx, game.target ? game.target.label : 'Sortie complete', 28, 62, 368, 23, 2);
  ctx.font = '14px Verdana,sans-serif'; ctx.fillStyle = '#ffd9a0';
  const dist = game.target ? Math.round(Math.hypot(s.x - game.target.x, s.z - game.target.z) / 10) * 10 : 0;
  ctx.fillText('Objective ' + (game.goalIndex + 1) + '/' + game.sortie.goals.length
    + (game.target ? ' · ' + dist + ' m' : '') + ' · Score ' + game.campaign.score, 28, 116);
  ctx.font = 'bold 13px Verdana,sans-serif';
  game.sortie.goals.forEach((goal, i) => {
    const done = i < game.goalIndex, now = i === game.goalIndex;
    ctx.fillStyle = done ? '#35e065' : now ? '#ffd257' : '#7d929c';
    ctx.fillText((done ? '☑ ' : now ? '▶ ' : '☐ ') + goal.toUpperCase(), 28 + (i % 2) * 180, 142 + Math.floor(i / 2) * 20);
  });
  // triage pair callouts
  if (game.target && game.target.pair) {
    game.target.pair.forEach((v, i) => {
      const raw = project(cam, v.x, 240, v.z);
      if (!raw) return;
      const p = { x: clamp(raw.x, 150, VIEW_W - 150), y: clamp(raw.y, 110, VIEW_H - 210) };
      const col = i === 0 ? '#35e065' : '#ff5a3c';
      ctx.strokeStyle = col; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(p.x, p.y, 34 + Math.sin(t * 4) * 5, 0, 7); ctx.stroke();
      ctx.font = 'bold 16px Verdana,sans-serif'; ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(7,26,36,0.8)';
      const label = 'SAVE ' + v.name + ' · ' + v.pop;
      ctx.fillRect(p.x - ctx.measureText(label).width / 2 - 8, p.y - 66, ctx.measureText(label).width + 16, 24);
      ctx.fillStyle = col;
      ctx.fillText(label, p.x, p.y - 48);
    });
  } else if (game.target) {
    const p = project(cam, game.target.x, game.target.y, game.target.z);
    if (p && game.target.goal !== 'ring') {
      ctx.strokeStyle = '#ffd257'; ctx.lineWidth = 3;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(Math.PI / 4);
      ctx.strokeRect(-17, -17, 34, 34); ctx.restore();
    }
    if (!p && game.target) drawEdgeArrow(ctx, game);
  }
  drawMinimap(ctx, game);
  if (game.target && game.target.pair) drawDecisionPanel(ctx, game);
  if (game.camera !== 'cockpit') drawInstrumentStrip(ctx, game);
  if (game.camera !== 'cockpit') {
    drawDamage(ctx, game);
    // tanks bottom right
    panel(ctx, VIEW_W - 268, VIEW_H - 148, 252, 132, 'TANKS & ENGINE');
    bar(ctx, VIEW_W - 252, VIEW_H - 92, 220, s.fuel / game.aircraft.fuel, s.fuel < 18 ? '#ff5a3c' : '#ffd257', 'FUEL', Math.round(s.fuel) + '');
    bar(ctx, VIEW_W - 252, VIEW_H - 58, 220, s.water / game.aircraft.tank, '#4fc3e8', 'WATER', Math.round(s.water) + '/' + game.aircraft.tank);
    bar(ctx, VIEW_W - 252, VIEW_H - 24, 220, s.heat, s.heat > 0.82 ? '#ff5a3c' : '#ff9a3c', 'ASH HEAT', Math.round(s.heat * 100) + '%');
  }
  // centre reticle + flight path marker
  ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(VIEW_W / 2, VIEW_H * 0.46, 17, 0, 7); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(VIEW_W / 2 - 34, VIEW_H * 0.46); ctx.lineTo(VIEW_W / 2 - 20, VIEW_H * 0.46);
  ctx.moveTo(VIEW_W / 2 + 20, VIEW_H * 0.46); ctx.lineTo(VIEW_W / 2 + 34, VIEW_H * 0.46);
  ctx.stroke();
  if (s.stalled) {
    ctx.font = 'bold 34px Verdana,sans-serif'; ctx.textAlign = 'center';
    ctx.fillStyle = Math.sin(t * 9) > 0 ? '#ff5a3c' : '#ffffff';
    ctx.fillText('STALL — NOSE DOWN', VIEW_W / 2, 128);
  }
  if (game.message && t < game.messageUntil) {
    ctx.font = 'bold 22px Verdana,sans-serif'; ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(7,26,36,0.82)';
    const w = ctx.measureText(game.message).width + 36;
    ctx.beginPath(); ctx.roundRect(VIEW_W / 2 - w / 2, 76, w, 40, 10); ctx.fill();
    ctx.fillStyle = '#ffe9b8';
    ctx.fillText(game.message, VIEW_W / 2, 104);
  }
}
// The triage call spelled out: two villages, one tank, permanent verdict.
function drawDecisionPanel(ctx, game) {
  const [a, b] = game.target.pair;
  panel(ctx, 16, 192, 392, 122, 'DECISION — LAVA-FRONT TRIAGE');
  ctx.textAlign = 'left';
  ctx.font = 'bold 16px Verdana,sans-serif';
  ctx.fillStyle = '#35e065';
  ctx.fillText('DROP ON ' + a.name.toUpperCase() + ' — save ' + a.pop + ' souls', 28, 240);
  ctx.fillStyle = '#ff9a7a';
  ctx.fillText('DROP ON ' + b.name.toUpperCase() + ' — save ' + b.pop + ' souls', 28, 266);
  ctx.font = '13px Verdana,sans-serif';
  ctx.fillStyle = '#d9eef4';
  ctx.fillText('One tank only. The village you leave is abandoned', 28, 292);
  ctx.fillText('to the lava for the rest of the campaign. Recorder on.', 28, 308);
}
// Mini instrument strip along the bottom in chase view, so the aircraft
// always reads as flown: ASI, ALT, HDG, VSI, fuel and ash heat.
function drawInstrumentStrip(ctx, game) {
  const s = game.state;
  const x0 = 352, y0 = VIEW_H - 106, w = 576, h = 92;
  panel(ctx, x0, y0, w, h, 'INSTRUMENTS · ' + game.aircraft.name.toUpperCase());
  const hdg = ((s.heading * 180 / Math.PI) % 360 + 360) % 360;
  const gauges = [
    ['KT', Math.round(s.speed * 1.94), s.speed / 96],
    ['FT', Math.round(s.y * 3.28), s.y / 2100],
    ['HDG', Math.round(hdg), hdg / 360],
    ['VSI', Math.round(s.vy * 197), (s.vy + 22) / 44],
    ['FUEL', Math.round(s.fuel), s.fuel / game.aircraft.fuel],
    ['HEAT', Math.round(s.heat * 100) + '%', s.heat],
  ];
  gauges.forEach(([label, value, frac], i) => {
    const cx = x0 + 56 + i * 94, cy = y0 + 58, r = 30;
    ctx.fillStyle = '#101a20';
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(255,190,90,0.85)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(cx, cy, r - 1, 0, 7); ctx.stroke();
    const na = Math.PI * 0.75 + clamp(frac, 0, 1) * Math.PI * 1.5;
    ctx.strokeStyle = '#ffd257'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(na) * r * 0.78, cy + Math.sin(na) * r * 0.78); ctx.stroke();
    ctx.font = 'bold 12px Verdana,sans-serif'; ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(String(value), cx, cy - 8);
    ctx.font = 'bold 10px Verdana,sans-serif'; ctx.fillStyle = '#ffd9a0';
    ctx.fillText(label, cx, cy + 20);
  });
}
function wrapText(ctx, text, x, y, maxW, lineH, maxLines) {
  const words = text.split(' ');
  let line = '', lines = 0;
  for (const word of words) {
    if (ctx.measureText(line + word).width > maxW && line) {
      ctx.fillText(line.trim(), x, y + lines * lineH);
      line = ''; lines++;
      if (lines >= maxLines) return;
    }
    line += word + ' ';
  }
  if (line.trim() && lines < maxLines) ctx.fillText(line.trim(), x, y + lines * lineH);
}
function drawEdgeArrow(ctx, game) {
  const s = game.state;
  const bearing = Math.atan2(game.target.x - s.x, -(game.target.z - s.z));
  let rel = bearing - s.heading;
  while (rel > Math.PI) rel -= Math.PI * 2;
  while (rel < -Math.PI) rel += Math.PI * 2;
  const x = VIEW_W / 2 + clamp(rel, -1.2, 1.2) * 330;
  ctx.fillStyle = '#ffd257';
  ctx.beginPath();
  ctx.moveTo(x, 92); ctx.lineTo(x - 14, 118); ctx.lineTo(x + 14, 118);
  ctx.closePath(); ctx.fill();
}
function drawMinimap(ctx, game) {
  const x0 = VIEW_W - 252, y0 = 14, w = 236, h = 196;
  panel(ctx, x0, y0, w, h, 'LAVA FRONT CHART');
  const map = (x, z) => [x0 + w / 2 + x * 0.0105, y0 + h / 2 + 12 + z * 0.0105];
  for (const isle of ISLES) {
    const [mx, my] = map(isle.x, isle.z);
    ctx.fillStyle = isle.kind === 'volcano' ? '#8a6a58' : '#4d8a58';
    ctx.beginPath(); ctx.ellipse(mx, my, isle.r * 0.0105, isle.r * 0.0105 * 0.82, 0, 0, 7); ctx.fill();
  }
  const [vx, vy] = map(VOLCANO.x, VOLCANO.z);
  ctx.strokeStyle = 'rgba(255,92,16,0.95)'; ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.ellipse(vx, vy, (700 + game.campaign.lavaProgress * 6200) * 0.0105,
    (700 + game.campaign.lavaProgress * 6200) * 0.0105 * 0.82, 0, 0, 7);
  ctx.stroke();
  ctx.fillStyle = '#ff5a1a';
  ctx.beginPath(); ctx.arc(vx, vy, 5, 0, 7); ctx.fill();
  for (const v of VILLAGES) {
    const [mx, my] = map(v.x, v.z);
    ctx.fillStyle = game.campaign.abandoned.includes(v.id) ? '#666'
      : game.campaign.saved.includes(v.id) ? '#35e065' : '#ffd257';
    ctx.beginPath(); ctx.arc(mx, my, 4.5, 0, 7); ctx.fill();
  }
  if (game.target) {
    const [tx, ty] = map(game.target.x, game.target.z);
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(tx, ty, 8, 0, 7); ctx.stroke();
  }
  const [px, py] = map(game.state.x, game.state.z);
  ctx.save();
  ctx.translate(px, py); ctx.rotate(game.state.heading);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(6, 8); ctx.lineTo(-6, 8); ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.font = '11px Verdana,sans-serif'; ctx.textAlign = 'left'; ctx.fillStyle = '#a9c8d2';
  ctx.fillText('● saved  ● at risk  ● abandoned', x0 + 12, y0 + h - 8);
}
function drawDamage(ctx, game) {
  const x0 = 16, y0 = VIEW_H - 168;
  panel(ctx, x0, y0, 252, 152, 'AIRFRAME · 6-PART DAMAGE');
  // little top-down aircraft diagram coloured by part health
  const cx = x0 + 62, cy = y0 + 92;
  const partCol = (i) => {
    const d = game.state.damage[i];
    return d < 0.15 ? '#35e065' : d < 0.45 ? '#ffd257' : '#ff5a3c';
  };
  ctx.fillStyle = partCol(4);
  ctx.beginPath(); ctx.ellipse(cx, cy, 13, 44, 0, 0, 7); ctx.fill();
  ctx.fillStyle = partCol(1); ctx.fillRect(cx - 52, cy - 16, 40, 15);
  ctx.fillStyle = partCol(2); ctx.fillRect(cx + 12, cy - 16, 40, 15);
  ctx.fillStyle = partCol(3); ctx.fillRect(cx - 26, cy + 34, 52, 11);
  ctx.fillStyle = partCol(0); ctx.beginPath(); ctx.arc(cx, cy - 40, 10, 0, 7); ctx.fill();
  ctx.fillStyle = partCol(5);
  ctx.fillRect(cx - 34, cy + 6, 9, 26); ctx.fillRect(cx + 25, cy + 6, 9, 26);
  ctx.font = '12px Verdana,sans-serif'; ctx.textAlign = 'left';
  DAMAGE_PARTS.forEach((name, i) => {
    ctx.fillStyle = partCol(i);
    ctx.fillText(name + ' ' + Math.round((1 - game.state.damage[i]) * 100) + '%', x0 + 128, y0 + 48 + i * 17);
  });
}
export function drawHangar(ctx, game) {
  ctx.fillStyle = 'rgba(5,18,26,0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  panel(ctx, 190, 56, 900, 608);
  ctx.textAlign = 'center';
  ctx.font = 'bold 52px Verdana,sans-serif'; ctx.fillStyle = '#ffffff';
  ctx.fillText('CALDERA WATCH', VIEW_W / 2, 128);
  ctx.font = 'bold 19px Verdana,sans-serif'; ctx.fillStyle = '#ffd9a0';
  ctx.fillText('12 sorties · 5 isles · 4 aircraft · 18 refits · 24 feats · 6-part damage', VIEW_W / 2, 162);
  ctx.font = '17px Verdana,sans-serif'; ctx.fillStyle = '#d9eef4';
  ctx.fillText('Mount Sora is erupting. The lava front advances every sortie.', VIEW_W / 2, 196);
  ctx.fillText('One tank of water saves one village. The other is abandoned — forever.', VIEW_W / 2, 222);
  ctx.font = 'bold 20px Verdana,sans-serif'; ctx.fillStyle = '#8cdcf0';
  ctx.fillText('CHOOSE AIRCRAFT  (keys 1-4)', VIEW_W / 2, 272);
  game.aircraftChoices.forEach((ac, i) => {
    const x = 250 + i * 205, y = 292;
    const selected = i === game.campaign.aircraftIndex;
    ctx.fillStyle = selected ? 'rgba(255,210,87,0.22)' : 'rgba(255,255,255,0.07)';
    ctx.beginPath(); ctx.roundRect(x, y, 188, 128, 12); ctx.fill();
    ctx.strokeStyle = selected ? '#ffd257' : 'rgba(140,220,240,0.4)';
    ctx.lineWidth = selected ? 3 : 1.5; ctx.stroke();
    ctx.fillStyle = ac.color;
    ctx.beginPath(); ctx.ellipse(x + 94, y + 34, 58, 15, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.ellipse(x + 94, y + 34, 20, 10, 0, 0, 7); ctx.fill();
    ctx.font = 'bold 15px Verdana,sans-serif'; ctx.fillStyle = '#ffffff';
    ctx.fillText((i + 1) + '. ' + ac.name, x + 94, y + 72);
    ctx.font = '12px Verdana,sans-serif'; ctx.fillStyle = '#a9c8d2';
    ctx.fillText(ac.note, x + 94, y + 92);
    ctx.fillText('tank ' + ac.tank + ' · fuel ' + ac.fuel, x + 94, y + 110);
  });
  ctx.font = 'bold 19px Verdana,sans-serif'; ctx.fillStyle = '#ffffff';
  ctx.fillText('SORTIE ' + game.sortie.n + ': ' + game.sortie.title, VIEW_W / 2, 472);
  ctx.font = '16px Verdana,sans-serif'; ctx.fillStyle = '#ffd9a0';
  ctx.fillText(game.sortie.brief, VIEW_W / 2, 500);
  ctx.font = '15px Verdana,sans-serif'; ctx.fillStyle = '#d9eef4';
  ctx.fillText('Refits fitted: ' + game.campaign.refits.length + '/18 · Feats: ' + game.campaign.feats.length
    + '/24 · Saved: ' + game.campaign.saved.length + ' · Abandoned: ' + game.campaign.abandoned.length, VIEW_W / 2, 538);
  ctx.font = 'bold 24px Verdana,sans-serif'; ctx.fillStyle = '#35e065';
  ctx.fillText('PRESS ENTER TO FLY', VIEW_W / 2, 592);
  ctx.font = '14px Verdana,sans-serif'; ctx.fillStyle = '#a9c8d2';
  ctx.fillText('Arrows/WASD fly · Shift/Ctrl throttle · Space drop · C camera · H hangar · mouse drag steers', VIEW_W / 2, 624);
}
export function drawDebrief(ctx, game) {
  ctx.fillStyle = 'rgba(5,18,26,0.66)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  panel(ctx, 330, 120, 620, 480);
  ctx.textAlign = 'center';
  ctx.font = 'bold 40px Verdana,sans-serif'; ctx.fillStyle = '#ffffff';
  ctx.fillText('SORTIE ' + game.sortie.n + ' DEBRIEF', VIEW_W / 2, 190);
  ctx.font = 'bold 92px Verdana,sans-serif'; ctx.fillStyle = '#ffd257';
  ctx.fillText(game.debrief ? game.debrief.grade : '-', VIEW_W / 2, 300);
  ctx.font = '19px Verdana,sans-serif'; ctx.fillStyle = '#d9eef4';
  const lines = game.debrief ? game.debrief.lines : [];
  lines.forEach((line, i) => ctx.fillText(line, VIEW_W / 2, 352 + i * 30));
  ctx.font = 'bold 22px Verdana,sans-serif'; ctx.fillStyle = '#35e065';
  ctx.fillText('ENTER — NEXT SORTIE', VIEW_W / 2, 560);
}
