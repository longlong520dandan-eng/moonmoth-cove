// The living cove: fish shadows cruising under the surface, ripples,
// splash particles, drifting moths, and the weighted roll that decides
// which species takes the bait.

import { SPECIES, RARITY } from './data.js';
import { range, pickWeighted } from './random.js';

export const WATER_Y = 430;        // surface line in the 1280x720 scene
export const LAKE_BOTTOM = 700;

export function createSchool(rng, count = 9) {
  const fish = [];
  for (let i = 0; i < count; i++) fish.push(spawnShadow(rng, true));
  return fish;
}

function spawnShadow(rng, anywhere = false) {
  const dir = rng() < 0.5 ? 1 : -1;
  return {
    x: anywhere ? range(rng, 340, 1240) : (dir > 0 ? 320 : 1260),
    y: range(rng, WATER_Y + 46, LAKE_BOTTOM - 40),
    dir,
    speed: range(rng, 14, 42),
    size: range(rng, 16, 44),
    phase: range(rng, 0, Math.PI * 2),
    hue: SPECIES[Math.floor(rng() * SPECIES.length)].hue,
    curious: 0, // 0..1, rises when the bobber is near
  };
}

// Fish shadows wander, and the nearest few drift toward a landed bobber.
export function updateSchool(fish, dt, rng, bobber) {
  for (let i = 0; i < fish.length; i++) {
    const f = fish[i];
    f.phase += dt * (2.2 + f.speed * 0.05);
    let vx = f.dir * f.speed;
    let vy = Math.sin(f.phase) * 7;
    if (bobber) {
      const dx = bobber.x - f.x;
      const dy = (bobber.y + 26) - f.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 330) {
        f.curious = Math.min(1, f.curious + dt * 0.55);
        const pull = f.curious * 46;
        vx += (dx / (dist || 1)) * pull;
        vy += (dy / (dist || 1)) * pull * 0.6;
        if (Math.abs(dx) > 14) f.dir = dx > 0 ? 1 : -1;
      } else {
        f.curious = Math.max(0, f.curious - dt * 0.4);
      }
    } else {
      f.curious = Math.max(0, f.curious - dt * 0.4);
    }
    f.x += vx * dt;
    f.y += vy * dt;
    f.y = Math.max(WATER_Y + 30, Math.min(LAKE_BOTTOM - 24, f.y));
    if (f.x < 300 || f.x > 1290) fish[i] = spawnShadow(rng);
  }
}

// Decide what bit: deeper casts and darker hours favour deep / nocturnal
// species; better bait lifts the rare end of the table.
export function rollSpecies(rng, { castDepth, nightFactor, baitLevel }) {
  const entries = SPECIES.map((sp) => {
    const rarityBase = { common: 100, uncommon: 46, rare: 20, epic: 7.5, legendary: 2.2 }[sp.rarity];
    const depthFit = 1.25 - Math.abs(sp.depth - castDepth) * 1.15;
    const nightFit = 0.45 + sp.night * nightFactor * 1.7 + (1 - sp.night) * (1 - nightFactor) * 0.8;
    const baitBoost = RARITY[sp.rarity].stars >= 3 ? 1 + baitLevel * 0.22 : 1;
    return { value: sp, weight: Math.max(0.05, rarityBase * depthFit * nightFit * baitBoost) };
  });
  const species = pickWeighted(rng, entries);
  // Weight skews small; a trophy is a lucky roll inside the species range.
  const t = Math.pow(rng(), 1.6);
  const kg = species.minKg + (species.maxKg - species.minKg) * t;
  const trophy = t > 0.82;
  const coins = Math.max(2, Math.round(kg * species.value * (trophy ? 1.5 : 1)));
  return { species, kg, coins, trophy };
}

export function createParticles() {
  return { ripples: [], drops: [], sparks: [] };
}

export function addRipple(p, x, y, strength = 1) {
  p.ripples.push({ x, y, r: 4, maxR: 46 * strength, alpha: 0.55 });
  if (p.ripples.length > 40) p.ripples.shift();
}

export function addSplash(p, rng, x, y, count = 16, power = 1) {
  for (let i = 0; i < count; i++) {
    p.drops.push({
      x, y,
      vx: range(rng, -70, 70) * power,
      vy: range(rng, -190, -60) * power,
      life: range(rng, 0.35, 0.8),
      size: range(rng, 1.6, 3.6),
    });
  }
}

export function addSparks(p, rng, x, y, color, count = 14) {
  for (let i = 0; i < count; i++) {
    const a = rng() * Math.PI * 2;
    const sp = range(rng, 30, 130);
    p.sparks.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 40, life: range(rng, 0.4, 0.9), color });
  }
}

export function updateParticles(p, dt) {
  for (const r of p.ripples) { r.r += dt * 52; r.alpha = 0.55 * (1 - r.r / r.maxR); }
  p.ripples = p.ripples.filter((r) => r.r < r.maxR);
  for (const d of p.drops) { d.vy += 620 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.life -= dt; }
  p.drops = p.drops.filter((d) => d.life > 0 && d.y < WATER_Y + 26);
  for (const s of p.sparks) { s.vy += 160 * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt; }
  p.sparks = p.sparks.filter((s) => s.life > 0);
}

// Pale moths that orbit the dock lantern — the cove's namesake.
export function createMoths(rng, count = 7) {
  const moths = [];
  for (let i = 0; i < count; i++) {
    moths.push({ angle: range(rng, 0, Math.PI * 2), radius: range(rng, 16, 58), speed: range(rng, 0.7, 1.9), bob: range(rng, 0, Math.PI * 2) });
  }
  return moths;
}

export function updateMoths(moths, dt) {
  for (const m of moths) { m.angle += dt * m.speed; m.bob += dt * 3.1; }
}
