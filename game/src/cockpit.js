// Lit cockpit: seven round gauges, compass card, yoke, glareshield and
// windshield frame. Drawn over the same 3D scene the chase camera sees.
import { VIEW_W, VIEW_H } from './render.js';
import { clamp } from './random.js';

function gauge(ctx, x, y, r, label, valueText, frac, danger) {
  const face = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r);
  face.addColorStop(0, '#2e3d46'); face.addColorStop(1, '#101a20');
  ctx.fillStyle = '#0a1218';
  ctx.beginPath(); ctx.arc(x, y, r + 5, 0, 7); ctx.fill();
  ctx.fillStyle = face;
  ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(255,190,90,0.85)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(x, y, r - 2, 0, 7); ctx.stroke();
  for (let i = 0; i <= 10; i++) {
    const a = Math.PI * 0.75 + (i / 10) * Math.PI * 1.5;
    ctx.strokeStyle = i >= 8 && danger ? '#ff5a3c' : '#e8f2f4';
    ctx.lineWidth = i % 5 === 0 ? 3 : 1.5;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * r * 0.78, y + Math.sin(a) * r * 0.78);
    ctx.lineTo(x + Math.cos(a) * r * 0.92, y + Math.sin(a) * r * 0.92);
    ctx.stroke();
  }
  const na = Math.PI * 0.75 + clamp(frac, 0, 1) * Math.PI * 1.5;
  ctx.strokeStyle = '#ffd257'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(na) * r * 0.8, y + Math.sin(na) * r * 0.8); ctx.stroke();
  ctx.fillStyle = '#e8f2f4';
  ctx.beginPath(); ctx.arc(x, y, 5, 0, 7); ctx.fill();
  ctx.font = 'bold 12px Verdana,sans-serif'; ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd9a0';
  ctx.fillText(label, x, y + r * 0.52);
  ctx.font = 'bold 15px Verdana,sans-serif'; ctx.fillStyle = '#ffffff';
  ctx.fillText(valueText, x, y - r * 0.34);
}
export function drawCockpit(ctx, game, t) {
  const s = game.state;
  // windshield pillars and glareshield
  ctx.fillStyle = '#16232c';
  ctx.beginPath();
  ctx.moveTo(0, 0); ctx.lineTo(150, 0); ctx.lineTo(330, VIEW_H); ctx.lineTo(0, VIEW_H);
  ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(VIEW_W, 0); ctx.lineTo(VIEW_W - 150, 0); ctx.lineTo(VIEW_W - 330, VIEW_H); ctx.lineTo(VIEW_W, VIEW_H);
  ctx.closePath(); ctx.fill();
  ctx.fillRect(0, 0, VIEW_W, 34);
  const panelY = VIEW_H - 238;
  const panel = ctx.createLinearGradient(0, panelY, 0, VIEW_H);
  panel.addColorStop(0, '#24343f'); panel.addColorStop(0.12, '#18262f'); panel.addColorStop(1, '#0d171e');
  ctx.fillStyle = panel;
  ctx.beginPath();
  ctx.moveTo(120, VIEW_H); ctx.lineTo(210, panelY + 26);
  ctx.quadraticCurveTo(VIEW_W / 2, panelY - 34, VIEW_W - 210, panelY + 26);
  ctx.lineTo(VIEW_W - 120, VIEW_H);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,190,90,0.5)'; ctx.lineWidth = 2; ctx.stroke();
  const hdg = ((s.heading * 180 / Math.PI) % 360 + 360) % 360;
  const knots = Math.round(s.speed * 1.94);
  const feet = Math.round(s.y * 3.28);
  gauge(ctx, 330, panelY + 104, 62, 'AIRSPEED KT', String(knots), s.speed / 96, true);
  gauge(ctx, 478, panelY + 92, 68, 'ALTITUDE FT', String(feet), s.y / 2100, false);
  gauge(ctx, 640, panelY + 86, 72, 'HEADING', String(Math.round(hdg)).padStart(3, '0') + '°', hdg / 360, false);
  gauge(ctx, 802, panelY + 92, 68, 'VERT SPEED', (s.vy >= 0 ? '+' : '') + Math.round(s.vy * 197), (s.vy + 22) / 44, true);
  gauge(ctx, 950, panelY + 104, 62, 'FUEL', Math.round(s.fuel) + '', s.fuel / game.aircraft.fuel, true);
  gauge(ctx, 416, panelY + 168, 40, 'HEAT', Math.round(s.heat * 100) + '%', s.heat, true);
  gauge(ctx, 864, panelY + 168, 40, 'WATER', Math.round(s.water) + '', s.water / game.aircraft.tank, false);
  // artificial horizon ball between the big gauges
  ctx.save();
  ctx.beginPath(); ctx.arc(640, panelY + 176, 34, 0, 7); ctx.clip();
  ctx.translate(640, panelY + 176);
  ctx.rotate(-s.roll);
  ctx.fillStyle = '#3f96ad'; ctx.fillRect(-40, -40 + s.pitch * 46, 80, 42);
  ctx.fillStyle = '#7a5c38'; ctx.fillRect(-40, 2 + s.pitch * 46, 80, 42);
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-40, 2 + s.pitch * 46); ctx.lineTo(40, 2 + s.pitch * 46); ctx.stroke();
  ctx.restore();
  ctx.strokeStyle = '#ffd257'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(612, panelY + 176); ctx.lineTo(632, panelY + 176); ctx.moveTo(648, panelY + 176); ctx.lineTo(668, panelY + 176); ctx.stroke();
  // yoke that follows the pilot's roll and pitch
  ctx.save();
  ctx.translate(VIEW_W / 2, VIEW_H - 26);
  ctx.rotate(s.roll * 0.7);
  ctx.strokeStyle = '#0a1218'; ctx.lineWidth = 17; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-96, -34); ctx.quadraticCurveTo(0, 16 - s.pitch * 30, 96, -34); ctx.stroke();
  ctx.strokeStyle = '#31454f'; ctx.lineWidth = 10;
  ctx.beginPath(); ctx.moveTo(-96, -34); ctx.quadraticCurveTo(0, 16 - s.pitch * 30, 96, -34); ctx.stroke();
  ctx.restore();
  // warning lamps
  const lamps = [
    ['STALL', s.stalled, '#ff3b30'],
    ['ASH HEAT', s.heat > 0.82, '#ff8c1a'],
    ['FUEL LOW', s.fuel < 18, '#ffd257'],
    ['SCOOPING', s.scooping, '#35e065'],
  ];
  lamps.forEach(([label, on, color], i) => {
    const x = 512 + i * 86, y = panelY + 12;
    ctx.fillStyle = on && Math.sin(t * 7) > -0.4 ? color : 'rgba(40,56,66,0.9)';
    ctx.beginPath(); ctx.arc(x, y, 9, 0, 7); ctx.fill();
    ctx.font = 'bold 10px Verdana,sans-serif'; ctx.textAlign = 'center';
    ctx.fillStyle = on ? '#ffffff' : '#7d929c';
    ctx.fillText(label, x, y + 24);
  });
  // registration plate
  ctx.font = 'bold 14px Verdana,sans-serif'; ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd9a0';
  ctx.fillText(game.aircraft.name.toUpperCase() + ' · CW-07', VIEW_W / 2, panelY + 238 > VIEW_H - 6 ? VIEW_H - 8 : panelY + 238);
}
