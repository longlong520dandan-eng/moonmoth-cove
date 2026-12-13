// Canvas rendering for Moonmoth Cove: a hand-drawn dusk lake scene whose
// light slides from dawn to full night, plus the fishing line, bobber,
// hooked fish, aim guide and the tension gauge. No images anywhere.

import { WATER_Y, LAKE_BOTTOM } from './world.js';

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const ANGLER = { x: 196, feetY: 424 };
export const LANTERN_POS = { x: 96, y: 300 };

// Sky / water palettes keyed by hour, lerped between stops.
const PALETTE_STOPS = [
  { hour: 6,  skyTop: '#7d9cc4', skyLow: '#f6c99b', sun: '#ffd9a0', waterTop: '#5d84a6', waterLow: '#2c4a63', hill: '#4a6076', hillFar: '#7d97ad' },
  { hour: 10, skyTop: '#5fb2e8', skyLow: '#cdeef7', sun: '#fff3b0', waterTop: '#3f8fb5', waterLow: '#1d5675', hill: '#3d6b57', hillFar: '#79a98f' },
  { hour: 16, skyTop: '#6a9fd8', skyLow: '#f2d8a7', sun: '#ffe6a3', waterTop: '#4787a8', waterLow: '#214e6b', hill: '#42624f', hillFar: '#7f9c86' },
  { hour: 19, skyTop: '#4a4a8a', skyLow: '#ff9e6b', sun: '#ffb26b', waterTop: '#4a5f96', waterLow: '#232c52', hill: '#2e3350', hillFar: '#5a5a86' },
  { hour: 22, skyTop: '#101736', skyLow: '#2c3a6e', sun: '#f4f1de', waterTop: '#1d2c52', waterLow: '#0b1226', hill: '#141c33', hillFar: '#26325a' },
];

function hexRgb(hex) {
  return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
}
function mixColor(a, b, t) {
  const ca = hexRgb(a), cb = hexRgb(b);
  return `rgb(${ca.map((v, i) => Math.round(v + (cb[i] - v) * t)).join(',')})`;
}
export function paletteAt(hour) {
  const stops = PALETTE_STOPS;
  if (hour <= stops[0].hour) return stops[0];
  for (let i = 1; i < stops.length; i++) {
    if (hour <= stops[i].hour) {
      const a = stops[i - 1], b = stops[i];
      const t = (hour - a.hour) / (b.hour - a.hour);
      const out = { hour };
      for (const k of Object.keys(a)) if (k !== 'hour') out[k] = mixColor(a[k], b[k], t);
      return out;
    }
  }
  return stops[stops.length - 1];
}

// 0 at midday, 1 in full night — drives stars, lantern glow, moths.
export function nightFactorAt(hour) {
  if (hour < 17) return 0;
  if (hour > 20.5) return 1;
  return (hour - 17) / 3.5;
}

const STARS = Array.from({ length: 110 }, (_, i) => ({
  x: (i * 173.3) % VIEW_W,
  y: (i * 97.7) % 330,
  r: 0.8 + ((i * 37) % 10) / 6,
  tw: (i % 7) * 0.9,
}));

function drawSky(ctx, pal, hour, time) {
  const g = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  g.addColorStop(0, pal.skyTop);
  g.addColorStop(1, pal.skyLow);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, WATER_Y + 2);

  const night = nightFactorAt(hour);
  if (night > 0.03) {
    for (const s of STARS) {
      ctx.globalAlpha = night * (0.45 + 0.55 * Math.abs(Math.sin(time * 0.8 + s.tw)));
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // Sun arcs across the day; the moon takes over after dusk.
  const dayT = Math.max(0, Math.min(1, (hour - 6) / 13));
  if (hour < 19.6) {
    const sx = 180 + dayT * 920;
    const sy = 360 - Math.sin(dayT * Math.PI) * 265;
    const glow = ctx.createRadialGradient(sx, sy, 8, sx, sy, 130);
    glow.addColorStop(0, 'rgba(255,214,140,0.85)');
    glow.addColorStop(1, 'rgba(255,214,140,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(sx - 140, sy - 140, 280, 280);
    ctx.fillStyle = pal.sun;
    ctx.beginPath(); ctx.arc(sx, sy, 34, 0, Math.PI * 2); ctx.fill();
  }
  if (night > 0.05) {
    const mx = 1052, my = 96;
    const glow = ctx.createRadialGradient(mx, my, 10, mx, my, 110);
    glow.addColorStop(0, `rgba(230,238,255,${0.5 * night})`);
    glow.addColorStop(1, 'rgba(230,238,255,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(mx - 120, my - 120, 240, 240);
    ctx.fillStyle = '#f4f1de';
    ctx.beginPath(); ctx.arc(mx, my, 30, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(190,196,214,0.7)';
    for (const [cx, cy, cr] of [[-9, -6, 6], [10, 8, 4.5], [4, -14, 3.5]]) {
      ctx.beginPath(); ctx.arc(mx + cx, my + cy, cr, 0, Math.PI * 2); ctx.fill();
    }
  }
}

function drawHills(ctx, pal) {
  ctx.fillStyle = pal.hillFar;
  ctx.beginPath();
  ctx.moveTo(0, WATER_Y);
  const far = [[0, 330], [170, 238], [330, 322], [520, 205], [700, 318], [880, 232], [1060, 330], [1280, 252]];
  for (const [x, y] of far) ctx.lineTo(x, y);
  ctx.lineTo(VIEW_W, WATER_Y);
  ctx.closePath(); ctx.fill();

  ctx.fillStyle = pal.hill;
  ctx.beginPath();
  ctx.moveTo(0, WATER_Y);
  const near = [[0, 392], [240, 318], [430, 396], [640, 300], [850, 398], [1080, 322], [1280, 392]];
  for (const [x, y] of near) ctx.lineTo(x, y);
  ctx.lineTo(VIEW_W, WATER_Y);
  ctx.closePath(); ctx.fill();

  // Pine silhouettes along the near ridge.
  ctx.fillStyle = 'rgba(10,26,22,0.55)';
  for (let i = 0; i < 26; i++) {
    const x = 30 + i * 50 + ((i * 29) % 17);
    const baseY = 402 - Math.abs(Math.sin(i * 1.7)) * 62;
    const h = 34 + ((i * 41) % 26);
    ctx.beginPath();
    ctx.moveTo(x, baseY - h);
    ctx.lineTo(x - 11, baseY);
    ctx.lineTo(x + 11, baseY);
    ctx.closePath(); ctx.fill();
    ctx.fillRect(x - 2, baseY, 4, 8);
  }
}

function drawWater(ctx, pal, hour, time) {
  const g = ctx.createLinearGradient(0, WATER_Y, 0, VIEW_H);
  g.addColorStop(0, pal.waterTop);
  g.addColorStop(1, pal.waterLow);
  ctx.fillStyle = g;
  ctx.fillRect(0, WATER_Y, VIEW_W, VIEW_H - WATER_Y);

  // Shimmering light path under the sun / moon.
  const night = nightFactorAt(hour);
  const dayT = Math.max(0, Math.min(1, (hour - 6) / 13));
  const lightX = night > 0.5 ? 1052 : 180 + dayT * 920;
  ctx.strokeStyle = night > 0.5 ? 'rgba(220,232,255,0.5)' : 'rgba(255,224,160,0.55)';
  ctx.lineWidth = 2.4;
  for (let row = 0; row < 15; row++) {
    const y = WATER_Y + 14 + row * 17;
    const spread = 26 + row * 13;
    for (let k = 0; k < 3; k++) {
      const wob = Math.sin(time * 1.6 + row * 2.1 + k * 4.4) * spread * 0.45;
      const len = 16 + ((row * 31 + k * 47) % 34);
      ctx.globalAlpha = 0.5 - row * 0.026;
      ctx.beginPath();
      ctx.moveTo(lightX + wob - len / 2, y);
      ctx.lineTo(lightX + wob + len / 2, y);
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;

  // Gentle surface ripples everywhere.
  ctx.strokeStyle = 'rgba(255,255,255,0.20)';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 22; i++) {
    const x = ((i * 211 + time * 14 * (i % 3 + 1)) % (VIEW_W + 120)) - 60;
    const y = WATER_Y + 18 + ((i * 67) % 230);
    const len = 22 + (i % 5) * 9;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + len / 2, y - 3, x + len, y);
    ctx.stroke();
  }
  // Bright surface line.
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.fillRect(0, WATER_Y, VIEW_W, 2);
}

function drawFishShadow(ctx, f, time) {
  ctx.save();
  ctx.translate(f.x, f.y);
  ctx.scale(f.dir, 1);
  const wiggle = Math.sin(f.phase * 2.4) * 0.16;
  ctx.rotate(wiggle * 0.4);
  ctx.globalAlpha = 0.34 + f.curious * 0.3;
  ctx.fillStyle = '#0a1c2c';
  const s = f.size;
  ctx.beginPath();
  ctx.moveTo(s, 0);
  ctx.quadraticCurveTo(s * 0.25, -s * 0.42, -s * 0.55, 0);
  ctx.quadraticCurveTo(s * 0.25, s * 0.42, s, 0);
  ctx.fill();
  // Tail fin sweeping with the swim cycle.
  ctx.beginPath();
  ctx.moveTo(-s * 0.5, 0);
  ctx.lineTo(-s * 1.05, -s * 0.42 + Math.sin(f.phase * 2.4) * s * 0.22);
  ctx.lineTo(-s * 1.05, s * 0.42 + Math.sin(f.phase * 2.4) * s * 0.22);
  ctx.closePath(); ctx.fill();
  // A hint of the species colour along the back.
  ctx.globalAlpha = 0.5;
  ctx.strokeStyle = f.hue;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(s * 0.8, -s * 0.1);
  ctx.quadraticCurveTo(0, -s * 0.4, -s * 0.5, -s * 0.05);
  ctx.stroke();
  ctx.restore();
  ctx.globalAlpha = 1;
}

function drawDockAndAngler(ctx, state, time) {
  const night = nightFactorAt(state.hour);
  // Dock posts and planks.
  ctx.fillStyle = '#4a3421';
  for (const px of [36, 150, 264]) ctx.fillRect(px, 424, 14, 120);
  ctx.fillStyle = '#6b4a2c';
  ctx.fillRect(0, 408, 330, 18);
  ctx.fillStyle = '#7d5836';
  for (let i = 0; i < 8; i++) ctx.fillRect(4 + i * 41, 410, 36, 6);
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i <= 8; i++) { ctx.beginPath(); ctx.moveTo(i * 41, 408); ctx.lineTo(i * 41, 426); ctx.stroke(); }
  // Tackle crate and bucket.
  ctx.fillStyle = '#8a6238'; ctx.fillRect(52, 374, 46, 34);
  ctx.strokeStyle = '#5d3f22'; ctx.strokeRect(52, 374, 46, 34);
  ctx.beginPath(); ctx.moveTo(52, 391); ctx.lineTo(98, 391); ctx.stroke();
  ctx.fillStyle = '#5b7d8a';
  ctx.beginPath(); ctx.moveTo(118, 384); ctx.lineTo(150, 384); ctx.lineTo(145, 408); ctx.lineTo(123, 408); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#bfe3ee'; ctx.fillRect(120, 382, 28, 5);

  // Lantern post with a warm glow that grows after dusk.
  ctx.fillStyle = '#3c2a18';
  ctx.fillRect(LANTERN_POS.x - 4, LANTERN_POS.y, 8, 112);
  ctx.fillRect(LANTERN_POS.x - 4, LANTERN_POS.y - 6, 30, 7);
  const lx = LANTERN_POS.x + 22, ly = LANTERN_POS.y + 18;
  const glowR = 60 + night * 130 + state.upgrades.lantern * 14;
  const glow = ctx.createRadialGradient(lx, ly, 4, lx, ly, glowR);
  glow.addColorStop(0, `rgba(255,190,90,${0.35 + night * 0.45})`);
  glow.addColorStop(1, 'rgba(255,190,90,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(lx - glowR, ly - glowR, glowR * 2, glowR * 2);
  ctx.fillStyle = '#2c1e10';
  ctx.fillRect(lx - 11, ly - 16, 22, 30);
  ctx.fillStyle = '#ffd98a';
  const flicker = 0.9 + Math.sin(time * 9) * 0.06 + Math.sin(time * 23) * 0.04;
  ctx.globalAlpha = flicker;
  ctx.fillRect(lx - 7, ly - 11, 14, 20);
  ctx.globalAlpha = 1;

  // Moths orbiting the lantern.
  ctx.fillStyle = 'rgba(245,240,220,0.9)';
  for (const m of state.moths) {
    const mx = lx + Math.cos(m.angle) * m.radius;
    const my = ly + Math.sin(m.angle * 1.3) * m.radius * 0.45 + Math.sin(m.bob) * 4;
    const flap = Math.abs(Math.sin(time * 18 + m.bob)) * 4 + 1.5;
    ctx.beginPath(); ctx.ellipse(mx - flap * 0.6, my, flap, 2.4, -0.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(mx + flap * 0.6, my, flap, 2.4, 0.5, 0, Math.PI * 2); ctx.fill();
  }

  // The angler: boots, coat, scarf, hat, and an arm that follows the rod.
  const ax = ANGLER.x, fy = ANGLER.feetY;
  const lean = state.phase === 'reeling' ? -6 : state.phase === 'charging' ? -3 : 0;
  ctx.strokeStyle = '#2e2a3a'; ctx.lineWidth = 11; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(ax - 4, fy - 52); ctx.lineTo(ax - 12, fy - 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(ax + 6, fy - 52); ctx.lineTo(ax + 16, fy - 2); ctx.stroke();
  ctx.fillStyle = '#1f1b2c';
  ctx.fillRect(ax - 24, fy - 8, 20, 8); ctx.fillRect(ax + 6, fy - 8, 20, 8);
  ctx.fillStyle = '#c65b39';
  ctx.beginPath();
  ctx.moveTo(ax - 17 + lean, fy - 108);
  ctx.lineTo(ax + 19 + lean, fy - 108);
  ctx.lineTo(ax + 15, fy - 48);
  ctx.lineTo(ax - 14, fy - 48);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#a84a2d'; ctx.fillRect(ax - 15, fy - 62, 31, 7);
  // Scarf fluttering in the cove breeze.
  ctx.strokeStyle = '#f2c14e'; ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(ax + 2 + lean, fy - 112);
  ctx.quadraticCurveTo(ax - 26, fy - 106 + Math.sin(time * 3) * 5, ax - 40, fy - 92 + Math.sin(time * 3 + 1) * 7);
  ctx.stroke();
  // Head and wide-brim hat.
  ctx.fillStyle = '#f0c297';
  ctx.beginPath(); ctx.arc(ax + 3 + lean, fy - 126, 15, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#3f5a46';
  ctx.beginPath(); ctx.ellipse(ax + 3 + lean, fy - 136, 27, 7, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(ax + 3 + lean, fy - 138, 15, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#f2c14e'; ctx.fillRect(ax - 12 + lean, fy - 141, 30, 5);
  // Arm to the rod grip.
  const grip = rodGrip(state);
  ctx.strokeStyle = '#c65b39'; ctx.lineWidth = 10;
  ctx.beginPath(); ctx.moveTo(ax + 12 + lean, fy - 98); ctx.lineTo(grip.x, grip.y); ctx.stroke();
  ctx.fillStyle = '#f0c297';
  ctx.beginPath(); ctx.arc(grip.x, grip.y, 6.5, 0, Math.PI * 2); ctx.fill();
}

export function rodGrip(state) {
  return { x: ANGLER.x + 44, y: ANGLER.feetY - 96 };
}

// Rod tip position depends on what the angler is doing.
export function rodTip(state, time) {
  const grip = rodGrip(state);
  switch (state.phase) {
    case 'charging': {
      const pull = state.charge * 0.85;
      return { x: grip.x + 118 - pull * 95, y: grip.y - 128 - pull * 46 };
    }
    case 'casting':
      return { x: grip.x + 168, y: grip.y - 96 };
    case 'reeling': {
      const bend = 26 + state.fight.tension * 0.75;
      return { x: grip.x + 150 - bend * 0.55, y: grip.y - 142 + bend * 0.5 + Math.sin(time * 14) * 2 };
    }
    case 'bite':
      return { x: grip.x + 140, y: grip.y - 118 };
    default:
      return { x: grip.x + 148, y: grip.y - 126 + Math.sin(time * 1.4) * 3 };
  }
}

function drawRodAndLine(ctx, state, time) {
  const grip = rodGrip(state);
  const tip = rodTip(state, time);
  ctx.strokeStyle = '#5d4030';
  ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(grip.x - 26, grip.y + 20);
  ctx.quadraticCurveTo(grip.x + (tip.x - grip.x) * 0.55, grip.y + (tip.y - grip.y) * 0.42 - 12, tip.x, tip.y);
  ctx.stroke();
  ctx.strokeStyle = '#8a6238'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(grip.x, grip.y); ctx.lineTo(tip.x, tip.y); ctx.stroke();
  // Reel spool.
  ctx.fillStyle = '#c9a227';
  ctx.beginPath(); ctx.arc(grip.x + 4, grip.y + 14, 9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#7a5d10';
  ctx.beginPath(); ctx.arc(grip.x + 4, grip.y + 14, 4, 0, Math.PI * 2); ctx.fill();

  const target = lineTarget(state);
  if (target) {
    ctx.strokeStyle = state.phase === 'reeling' && state.fight.tension > 82
      ? 'rgba(255,120,110,0.95)' : 'rgba(240,248,255,0.85)';
    ctx.lineWidth = state.phase === 'reeling' ? 2 : 1.5;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    const sag = state.phase === 'reeling' ? 4 : 26;
    ctx.quadraticCurveTo((tip.x + target.x) / 2, Math.max(tip.y, target.y) + sag - 30, target.x, target.y);
    ctx.stroke();
  }
}

function lineTarget(state) {
  if (state.phase === 'reeling' && state.fight) return { x: state.fight.x, y: state.fight.y };
  if (state.bobber && ['casting', 'waiting', 'bite'].includes(state.phase)) return state.bobber;
  return null;
}

function drawBobber(ctx, state, time) {
  if (!state.bobber || !['casting', 'waiting', 'bite'].includes(state.phase)) return;
  const b = state.bobber;
  const dip = state.phase === 'bite' ? 9 + Math.sin(time * 30) * 3 : Math.sin(time * 2.6 + b.x) * 2.4;
  const y = b.y + dip;
  ctx.fillStyle = '#e63946';
  ctx.beginPath(); ctx.arc(b.x, y, 9, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(b.x, y, 9, 0, Math.PI); ctx.fill();
  ctx.strokeStyle = 'rgba(20,30,40,0.5)'; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.arc(b.x, y, 9, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#ffd166';
  ctx.fillRect(b.x - 1.6, y - 17, 3.2, 9);
  ctx.beginPath(); ctx.arc(b.x, y - 18, 3.6, 0, Math.PI * 2); ctx.fill();

  if (state.phase === 'bite') {
    const bounce = Math.abs(Math.sin(time * 7)) * 12;
    ctx.font = '900 54px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 8; ctx.strokeStyle = 'rgba(90,20,10,0.85)';
    ctx.strokeText('!', b.x, y - 44 - bounce);
    ctx.fillStyle = '#ffd166';
    ctx.fillText('!', b.x, y - 44 - bounce);
  }
}

function drawHookedFish(ctx, state, time) {
  if (state.phase !== 'reeling' || !state.fight) return;
  const f = state.fight;
  const sp = f.catchInfo.species;
  ctx.save();
  ctx.translate(f.x, f.y);
  const thrash = Math.sin(time * (f.surging ? 26 : 15)) * (f.surging ? 0.5 : 0.3);
  ctx.rotate(thrash - 0.25);
  const s = 30 + Math.min(34, f.catchInfo.kg * 4);
  ctx.fillStyle = sp.hue;
  ctx.beginPath();
  ctx.moveTo(-s, 0);
  ctx.quadraticCurveTo(-s * 0.2, -s * 0.48, s * 0.55, 0);
  ctx.quadraticCurveTo(-s * 0.2, s * 0.48, -s, 0);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(s * 0.5, 0);
  ctx.lineTo(s * 1.05, -s * 0.45);
  ctx.lineTo(s * 1.05, s * 0.45);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.beginPath(); ctx.ellipse(-s * 0.35, s * 0.12, s * 0.42, s * 0.2, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#14202c';
  ctx.beginPath(); ctx.arc(-s * 0.72, -s * 0.12, 4, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(20,32,44,0.55)'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(-s * 0.42, 0, s * 0.3, -1.1, 1.1); ctx.stroke();
  ctx.restore();
}

function drawAimGuide(ctx, state, time) {
  if (!['aiming', 'charging'].includes(state.phase)) return;
  const { aimX, aimY } = state;
  const pulse = 1 + Math.sin(time * 5) * 0.12;
  ctx.strokeStyle = 'rgba(255,209,102,0.95)';
  ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.ellipse(aimX, aimY, 30 * pulse, 10 * pulse, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(aimX, aimY, 13 * pulse, 4.5 * pulse, 0, 0, Math.PI * 2); ctx.stroke();
  // Dotted preview of the cast arc from rod tip to the aim point.
  const tip = rodTip(state, time);
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  for (let i = 1; i < 14; i++) {
    const t = i / 14;
    const x = tip.x + (aimX - tip.x) * t;
    const y = tip.y + (aimY - tip.y) * t - Math.sin(t * Math.PI) * (90 + state.charge * 70);
    ctx.beginPath(); ctx.arc(x, y, 2.6, 0, Math.PI * 2); ctx.fill();
  }
  if (state.phase === 'charging') {
    // Power bar beside the angler.
    const bx = ANGLER.x + 126, by = ANGLER.feetY - 216, bh = 130;
    ctx.fillStyle = 'rgba(10,18,30,0.72)';
    roundRect(ctx, bx - 7, by - 30, 40, bh + 44, 10); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 13px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('POWER', bx + 13, by - 12);
    const grad = ctx.createLinearGradient(0, by + bh, 0, by);
    grad.addColorStop(0, '#7fd08a'); grad.addColorStop(0.65, '#ffd166'); grad.addColorStop(1, '#ff7b6b');
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    roundRect(ctx, bx, by, 26, bh, 6); ctx.fill();
    ctx.fillStyle = grad;
    const fh = bh * state.charge;
    roundRect(ctx, bx, by + bh - fh, 26, fh, 6); ctx.fill();
  }
}

export function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

// The tension gauge: keep the needle in the green while reeling.
function drawTensionGauge(ctx, state) {
  if (state.phase !== 'reeling' || !state.fight) return;
  const f = state.fight;
  const gx = 880, gy = 176, gw = 330, gh = 30;
  ctx.fillStyle = 'rgba(8,16,28,0.78)';
  roundRect(ctx, gx - 18, gy - 52, gw + 36, 128, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(255,209,102,0.65)'; ctx.lineWidth = 2;
  roundRect(ctx, gx - 18, gy - 52, gw + 36, 128, 14); ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.font = '800 19px system-ui, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText(f.surging ? '⚠ IT SURGES — EASE OFF!' : '🎣 FISH ON! Hold to reel', gx, gy - 24);

  // Tension track: slack / green / danger.
  const greenLo = f.greenLo, greenHi = f.greenHi;
  ctx.fillStyle = '#3a5a78'; roundRect(ctx, gx, gy, gw, gh, 8); ctx.fill();
  ctx.fillStyle = '#51cf7a';
  ctx.fillRect(gx + gw * greenLo / 100, gy, gw * (greenHi - greenLo) / 100, gh);
  ctx.fillStyle = '#e63946';
  ctx.fillRect(gx + gw * 0.88, gy, gw * 0.12, gh);
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.font = '700 12px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('SLACK', gx + gw * greenLo / 200, gy + 20);
  ctx.fillText('SWEET SPOT', gx + gw * (greenLo + greenHi) / 200, gy + 20);
  ctx.fillText('SNAP!', gx + gw * 0.94, gy + 20);
  // Needle.
  const nx = gx + gw * Math.max(0, Math.min(100, f.tension)) / 100;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(nx, gy - 7); ctx.lineTo(nx - 8, gy - 19); ctx.lineTo(nx + 8, gy - 19);
  ctx.closePath(); ctx.fill();
  ctx.fillRect(nx - 2, gy, 4, gh);

  // Reel-in progress.
  const py = gy + gh + 14;
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  roundRect(ctx, gx, py, gw, 16, 8); ctx.fill();
  ctx.fillStyle = '#ffd166';
  roundRect(ctx, gx, py, gw * Math.max(0.02, f.progress), 16, 8); ctx.fill();
  ctx.fillStyle = '#14202c';
  ctx.font = '800 12px system-ui, sans-serif';
  ctx.fillText(`REELING IN ${Math.round(f.progress * 100)}%`, gx + gw / 2, py + 13);
}

function drawReeds(ctx, time) {
  ctx.strokeStyle = 'rgba(24,58,44,0.9)';
  ctx.lineWidth = 4; ctx.lineCap = 'round';
  for (let i = 0; i < 16; i++) {
    const x = 1130 + i * 9.5;
    const sway = Math.sin(time * 1.3 + i) * 7;
    const h = 74 + ((i * 53) % 60);
    ctx.beginPath();
    ctx.moveTo(x, WATER_Y + 66);
    ctx.quadraticCurveTo(x + sway * 0.4, WATER_Y + 66 - h * 0.6, x + sway, WATER_Y + 66 - h);
    ctx.stroke();
    if (i % 3 === 0) {
      ctx.fillStyle = '#6b4a2c';
      ctx.beginPath(); ctx.ellipse(x + sway, WATER_Y + 58 - h, 5, 14, sway * 0.02, 0, Math.PI * 2); ctx.fill();
    }
  }
  // Lily pads.
  ctx.fillStyle = 'rgba(46,110,74,0.85)';
  for (const [x, y, r] of [[520, 512, 26], [566, 528, 18], [980, 560, 30], [1036, 546, 17], [700, 620, 22]]) {
    ctx.beginPath(); ctx.ellipse(x, y + Math.sin(time * 1.8 + x) * 2, r, r * 0.34, 0, 0.35, Math.PI * 2 - 0.35); ctx.fill();
  }
  ctx.fillStyle = '#ffb7d5';
  ctx.beginPath(); ctx.arc(982, 552 + Math.sin(time * 1.8 + 980) * 2, 7, 0, Math.PI * 2); ctx.fill();
}

function drawParticles(ctx, state) {
  const p = state.particles;
  for (const r of p.ripples) {
    ctx.strokeStyle = `rgba(255,255,255,${Math.max(0, r.alpha)})`;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(r.x, r.y, r.r, r.r * 0.32, 0, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.fillStyle = 'rgba(220,240,255,0.9)';
  for (const d of p.drops) {
    ctx.beginPath(); ctx.arc(d.x, d.y, d.size, 0, Math.PI * 2); ctx.fill();
  }
  for (const s of p.sparks) {
    ctx.globalAlpha = Math.max(0, Math.min(1, s.life * 1.6));
    ctx.fillStyle = s.color;
    ctx.beginPath(); ctx.arc(s.x, s.y, 3.2, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function drawScene(ctx, state, time) {
  const pal = paletteAt(state.hour);
  drawSky(ctx, pal, state.hour, time);
  drawHills(ctx, pal);
  drawWater(ctx, pal, state.hour, time);
  for (const f of state.school) drawFishShadow(ctx, f, time);
  drawReeds(ctx, time);
  drawDockAndAngler(ctx, state, time);
  drawAimGuide(ctx, state, time);
  drawRodAndLine(ctx, state, time);
  drawBobber(ctx, state, time);
  drawHookedFish(ctx, state, time);
  drawParticles(ctx, state);
  drawTensionGauge(ctx, state);

  if (state.banner && state.banner.until > time && !state.panel) {
    ctx.font = '900 40px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 9; ctx.strokeStyle = 'rgba(8,16,28,0.8)';
    ctx.strokeText(state.banner.text, VIEW_W / 2, 128);
    ctx.fillStyle = state.banner.color || '#ffd166';
    ctx.fillText(state.banner.text, VIEW_W / 2, 128);
  }
}
