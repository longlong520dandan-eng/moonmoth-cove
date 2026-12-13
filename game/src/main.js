// Moonmoth Cove — game state machine and main loop.
// Flow: aim -> charge -> cast -> wait for a bite -> hook -> tension reel
// -> catch card, with a tackle shop, species log and a dawn-to-night day.

import { SPECIES, RARITY, SHOP_ITEMS, upgradeCost, questForDay, DAY_START_HOUR, DAY_END_HOUR, DAY_LENGTH_SECONDS } from './data.js';
import { seedFromUrl, makeRng, range } from './random.js';
import { ensureAudio, toggleMute, sfx } from './audio.js';
import { WATER_Y, LAKE_BOTTOM, createSchool, updateSchool, rollSpecies, createParticles, addRipple, addSplash, addSparks, updateParticles, createMoths, updateMoths } from './world.js';
import { VIEW_W, VIEW_H, drawScene, nightFactorAt, rodTip } from './render.js';
import { attachInput } from './input.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const $ = (id) => document.getElementById(id);

const seed = seedFromUrl();
let rng = makeRng(seed);

const state = {
  phase: 'aiming', // aiming | charging | casting | waiting | bite | reeling | caught | dayEnd
  day: 1,
  hour: DAY_START_HOUR,
  coins: 0,
  catches: 0,
  dayCatches: 0,
  dayCoins: 0,
  dayBest: null,
  combo: 1,
  aimX: 820,
  aimY: 520,
  charge: 0,
  chargeDir: 1,
  bobber: null,
  castFrom: null,
  castT: 0,
  perfectCast: false,
  waitTimer: 0,
  nibbleTimer: 0,
  biteTimer: 0,
  pendingCatch: null,
  fight: null,
  log: {}, // speciesId -> { count, bestKg }
  upgrades: { rod: 0, line: 0, bait: 0, lantern: 0 },
  school: createSchool(rng),
  particles: createParticles(),
  moths: createMoths(rng),
  banner: null,
  goalAnnounced: false,
  paused: false,
  panel: null, // 'shop' | 'log' | 'help' | 'catch' | 'day'
};

let elapsed = 0;
let lastTs = performance.now();
let reelTickTimer = 0;

function banner(text, color = '#ffd166', seconds = 1.6) {
  state.banner = { text, color, until: elapsed + seconds };
}

function clockText() {
  const h = Math.floor(state.hour);
  const m = Math.floor((state.hour - h) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

function phaseLabel() {
  if (state.hour < 8) return 'DAWN';
  if (state.hour < 12) return 'MORNING';
  if (state.hour < 17) return 'AFTERNOON';
  if (state.hour < 19.5) return 'DUSK — RARE FISH FEED';
  return 'NIGHT — LEGENDS RISE';
}

function hintText() {
  if (state.paused) return '⏸ Paused — press <b>P</b> to resume';
  switch (state.phase) {
    case 'aiming': return '🎯 Aim with the mouse · <b>hold</b> mouse / Space to charge your cast';
    case 'charging': return '🎣 Release to cast — land the bobber on the <b>golden ring</b> for a PERFECT cast';
    case 'casting': return '🎣 …';
    case 'waiting': return '🌊 Watch the bobber… fish shadows are circling. Press <b>Space</b> to reel in and recast';
    case 'bite': return '❗ <b>NOW!</b> Press mouse / Space to hook it!';
    case 'reeling': return '🧵 <b>Hold</b> to reel · <b>release</b> to ease off · keep tension in the <b>green</b>';
    case 'caught': return '🐟 A fine catch! Press <b>Enter</b> to keep fishing';
    case 'dayEnd': return '🌙 The cove sleeps. Press <b>Enter</b> for the next day';
    default: return '';
  }
}

function updateHud() {
  const quest = questForDay(state.day);
  $('hud-day').textContent = `DAY ${state.day} · SEED ${seed}`;
  $('hud-clock').textContent = clockText();
  $('hud-phase').textContent = phaseLabel();
  $('hud-catches').textContent = state.catches;
  $('hud-combo').textContent = `COMBO ×${state.combo} · TODAY ${state.dayCatches} FISH`;
  $('hud-coins').textContent = state.coins;
  $('hud-goal-text').textContent =
    `${Math.min(state.dayCatches, quest.catches)}/${quest.catches} fish or 🪙${Math.min(state.dayCoins, quest.coins)}/${quest.coins}`;
  $('hint').innerHTML = hintText();
}

// ---------- panels ----------

function showPanel(name) {
  state.panel = name;
  for (const id of ['catch-card', 'log-panel', 'shop-panel', 'help-panel', 'day-panel']) {
    $(id).hidden = true;
  }
  if (name === 'catch') $('catch-card').hidden = false;
  if (name === 'log') { renderLog(); $('log-panel').hidden = false; }
  if (name === 'shop') { renderShop(); $('shop-panel').hidden = false; }
  if (name === 'help') $('help-panel').hidden = false;
  if (name === 'day') $('day-panel').hidden = false;
}

function closePanel() {
  const was = state.panel;
  showPanel(null);
  if (state.phase === 'caught') state.phase = 'aiming';
  if (was === 'day' && state.phase === 'dayEnd') startNextDay();
  updateHud();
}

function renderLog() {
  const found = SPECIES.filter((sp) => state.log[sp.id]).length;
  $('log-sub').textContent =
    `${found} of ${SPECIES.length} species logged · ${state.catches} fish caught in total. ` +
    'Deep water and dark hours hide the rarest fins.';
  $('log-grid').innerHTML = SPECIES.map((sp) => {
    const entry = state.log[sp.id];
    const rarity = RARITY[sp.rarity];
    if (!entry) {
      return `<div class="cell locked"><div class="cell-name">❔ ???</div>` +
        `<div class="cell-meta" style="color:${rarity.color}">${rarity.label} ${'★'.repeat(rarity.stars)}</div>` +
        `<div class="cell-meta">Not yet caught</div></div>`;
    }
    return `<div class="cell"><div class="cell-name">${sp.emoji} ${sp.name}</div>` +
      `<div class="cell-meta" style="color:${rarity.color}">${rarity.label} ${'★'.repeat(rarity.stars)}</div>` +
      `<div class="cell-meta">Caught ×${entry.count} · best ${entry.bestKg.toFixed(2)} kg</div></div>`;
  }).join('');
}

function renderShop() {
  $('shop-sub').textContent =
    `You have 🪙 ${state.coins}. Upgrades are permanent and carry into the next day.`;
  $('shop-grid').innerHTML = SHOP_ITEMS.map((item) => {
    const lvl = state.upgrades[item.id];
    const maxed = lvl >= item.maxLevel;
    const cost = maxed ? null : upgradeCost(item, lvl);
    const pips = '●'.repeat(lvl) + '○'.repeat(item.maxLevel - lvl);
    const afford = !maxed && state.coins >= cost;
    return `<div class="cell"><div class="cell-name">${item.emoji} ${item.name} ` +
      `<span class="pips">${pips}</span></div>` +
      `<div class="cell-meta">${item.blurb}</div>` +
      `<div class="cell-meta">Now: ${item.effect(lvl)}${maxed ? '' : ` → ${item.effect(lvl + 1)}`}</div>` +
      `<button class="buy-btn" type="button" data-buy="${item.id}" ${afford ? '' : 'disabled'}>` +
      `${maxed ? 'MAX LEVEL' : `Buy for 🪙 ${cost}`}</button></div>`;
  }).join('');
  for (const btn of document.querySelectorAll('[data-buy]')) {
    btn.addEventListener('click', () => buyUpgrade(btn.dataset.buy));
  }
}

function buyUpgrade(id) {
  const item = SHOP_ITEMS.find((i) => i.id === id);
  const lvl = state.upgrades[id];
  if (!item || lvl >= item.maxLevel) return;
  const cost = upgradeCost(item, lvl);
  if (state.coins < cost) { sfx.denied(); return; }
  state.coins -= cost;
  state.upgrades[id] += 1;
  sfx.buy();
  banner(`${item.emoji} ${item.name} upgraded to Lv ${state.upgrades[id]}!`, '#7fd08a');
  renderShop();
  updateHud();
}

// ---------- fishing flow ----------

function clampAim() {
  state.aimX = Math.max(430, Math.min(1215, state.aimX));
  state.aimY = Math.max(WATER_Y + 22, Math.min(648, state.aimY));
}

function startCharge() {
  state.phase = 'charging';
  state.charge = 0;
  state.chargeDir = 1;
}

function releaseCast() {
  // Charge maps to cast distance: about 72% power lands on the aim ring.
  const factor = 0.42 + state.charge * 0.8;
  const fromX = 330;
  const landX = Math.max(380, Math.min(1240, fromX + (state.aimX - fromX) * factor));
  const landY = Math.max(WATER_Y + 16, Math.min(656, WATER_Y + (state.aimY - WATER_Y) * (0.55 + state.charge * 0.55)));
  state.perfectCast = Math.hypot(landX - state.aimX, (landY - state.aimY) * 1.6) < 34;
  const tip = rodTip(state, elapsed);
  state.castFrom = { x: tip.x, y: tip.y };
  state.bobber = { x: tip.x, y: tip.y, landX, landY };
  state.castT = 0;
  state.phase = 'casting';
  sfx.cast();
}

function landBobber() {
  const b = state.bobber;
  b.x = b.landX;
  b.y = b.landY;
  state.phase = 'waiting';
  const night = nightFactorAt(state.hour);
  const lanternBoost = 1 - night * state.upgrades.lantern * 0.13;
  state.waitTimer = range(rng, 2.4, 5.6) * lanternBoost * (state.perfectCast ? 0.72 : 1);
  state.nibbleTimer = range(rng, 0.8, 1.6);
  addRipple(state.particles, b.x, b.y, 1.2);
  addSplash(state.particles, rng, b.x, b.y, 14, 0.8);
  sfx.splash();
  if (state.perfectCast) {
    banner('✨ PERFECT CAST! Fish gather fast', '#7fd08a');
    sfx.perfect();
    addSparks(state.particles, rng, b.x, b.y - 8, '#ffd166', 16);
  }
}

function startBite() {
  const b = state.bobber;
  const castDepth = Math.max(0, Math.min(1, (b.y - WATER_Y) / (LAKE_BOTTOM - WATER_Y) + (b.x - 430) / 2600));
  state.pendingCatch = rollSpecies(rng, {
    castDepth,
    nightFactor: nightFactorAt(state.hour),
    baitLevel: state.upgrades.bait,
  });
  state.phase = 'bite';
  state.biteTimer = 0.95;
  addRipple(state.particles, b.x, b.y, 1.7);
  addSplash(state.particles, rng, b.x, b.y, 18, 1);
  sfx.bite();
}

function missBite(reason) {
  state.combo = 1;
  state.pendingCatch = null;
  state.bobber = null;
  state.phase = 'aiming';
  banner(reason, '#ff9e8a');
  sfx.escape();
}

function hookFish() {
  const info = state.pendingCatch;
  const quickHook = state.biteTimer > 0.62;
  if (quickHook) {
    state.combo = Math.min(9, state.combo + 1);
    banner(`⚡ PERFECT HOOK! Combo ×${state.combo}`, '#7fd08a');
    sfx.perfect();
  }
  const lineBonus = state.upgrades.line * 6;
  state.fight = {
    catchInfo: info,
    x: state.bobber.x,
    y: state.bobber.y,
    startX: state.bobber.x,
    progress: 0.06,
    tension: 46,
    greenLo: 34,
    greenHi: 72 + lineBonus * 0.5,
    snapLimit: 92 + lineBonus,
    snapTimer: 0,
    slackTimer: 0,
    surgeTimer: range(rng, 1.6, 2.8),
    surging: false,
    surgeLeft: 0,
    splashTimer: 0,
  };
  state.bobber = null;
  state.phase = 'reeling';
  sfx.hook();
}

function landFish() {
  const info = state.fight.catchInfo;
  const sp = info.species;
  const comboMult = 1 + (state.combo - 1) * 0.12;
  const earned = Math.round(info.coins * comboMult * (state.perfectCast ? 1.2 : 1));
  state.coins += earned;
  state.catches += 1;
  state.dayCatches += 1;
  state.dayCoins += earned;
  if (!state.dayBest || earned > state.dayBest.coins) {
    state.dayBest = { name: sp.name, emoji: sp.emoji, kg: info.kg, coins: earned };
  }
  const isNew = !state.log[sp.id];
  if (isNew) state.log[sp.id] = { count: 0, bestKg: 0 };
  state.log[sp.id].count += 1;
  state.log[sp.id].bestKg = Math.max(state.log[sp.id].bestKg, info.kg);

  addSplash(state.particles, rng, 348, WATER_Y + 8, 30, 1.3);
  addSparks(state.particles, rng, 348, WATER_Y - 30, RARITY[sp.rarity].color, 22);
  sfx.catchFish(RARITY[sp.rarity].stars);
  sfx.coin();

  const rarity = RARITY[sp.rarity];
  $('catch-emoji').textContent = sp.emoji;
  $('catch-name').textContent = (info.trophy ? '🏆 Trophy ' : '') + sp.name;
  $('catch-rarity').textContent = `${rarity.label.toUpperCase()} ${'★'.repeat(rarity.stars)}`;
  $('catch-rarity').style.color = rarity.color;
  $('catch-weight').textContent = `${info.kg.toFixed(2)} kg`;
  $('catch-value').textContent = `🪙 ${earned}`;
  $('catch-total').textContent = state.catches;
  $('catch-new').hidden = !isNew;
  $('catch-blurb').textContent = `“${sp.blurb}”`;
  state.fight = null;
  state.pendingCatch = null;
  state.phase = 'caught';
  showPanel('catch');
  checkGoal();
  updateHud();
}

function loseFish(reason) {
  state.combo = 1;
  if (state.fight) addSplash(state.particles, rng, state.fight.x, state.fight.y, 22, 1.1);
  state.fight = null;
  state.pendingCatch = null;
  state.phase = 'aiming';
  banner(reason, '#ff9e8a', 2);
}

function checkGoal() {
  const quest = questForDay(state.day);
  if (!state.goalAnnounced && (state.dayCatches >= quest.catches || state.dayCoins >= quest.coins)) {
    state.goalAnnounced = true;
    banner('🎯 Today\'s goal reached! Keep fishing for coins', '#7fd08a', 2.4);
  }
}

function endDay() {
  const quest = questForDay(state.day);
  const met = state.dayCatches >= quest.catches || state.dayCoins >= quest.coins;
  const bonus = met ? 60 + state.day * 30 : 0;
  if (bonus) state.coins += bonus;
  const found = SPECIES.filter((sp) => state.log[sp.id]).length;
  $('day-title').textContent = `🌙 Day ${state.day} complete`;
  $('day-verdict').textContent = met
    ? `🎯 Goal met! The village pays a 🪙 ${bonus} bonus.`
    : `The goal slipped away (needed ${quest.catches} fish or 🪙 ${quest.coins}). Tomorrow, then.`;
  $('day-catches').textContent = state.dayCatches;
  $('day-coins').textContent = `🪙 ${state.dayCoins}`;
  $('day-best').textContent = state.dayBest
    ? `${state.dayBest.emoji} ${state.dayBest.name} ${state.dayBest.kg.toFixed(1)}kg`
    : '—';
  $('day-species').textContent = `${found} / ${SPECIES.length}`;
  $('day-next').textContent = `Begin day ${state.day + 1} 🌅`;
  state.phase = 'dayEnd';
  showPanel('day');
  sfx.dayEnd();
  updateHud();
}

function startNextDay() {
  state.day += 1;
  state.hour = DAY_START_HOUR;
  state.dayCatches = 0;
  state.dayCoins = 0;
  state.dayBest = null;
  state.goalAnnounced = false;
  state.phase = 'aiming';
  banner(`🌅 Day ${state.day} at Moonmoth Cove`, '#ffd166', 2.2);
  updateHud();
}

function restartRun() {
  rng = makeRng(seed);
  state.day = 1;
  state.hour = DAY_START_HOUR;
  state.coins = 0;
  state.catches = 0;
  state.dayCatches = 0;
  state.dayCoins = 0;
  state.dayBest = null;
  state.combo = 1;
  state.log = {};
  state.upgrades = { rod: 0, line: 0, bait: 0, lantern: 0 };
  state.phase = 'aiming';
  state.bobber = null;
  state.fight = null;
  state.goalAnnounced = false;
  state.school = createSchool(rng);
  showPanel(null);
  banner('🌙 A fresh start at Moonmoth Cove', '#ffd166', 2);
  updateHud();
}

// ---------- per-frame updates ----------

function update(dt) {
  elapsed += dt;
  updateMoths(state.moths, dt);
  updateParticles(state.particles, dt);
  const bobberForSchool = (state.phase === 'waiting' || state.phase === 'bite') ? state.bobber : null;
  updateSchool(state.school, dt, rng, bobberForSchool);

  if (state.panel || state.paused) return;

  // The day clock runs while you fish; a fight in progress may finish past dark.
  if (state.phase !== 'dayEnd') {
    state.hour += dt * (DAY_END_HOUR - DAY_START_HOUR) / DAY_LENGTH_SECONDS;
    if (state.hour >= DAY_END_HOUR) {
      if (state.phase === 'aiming') { state.hour = DAY_END_HOUR; endDay(); return; }
      state.hour = DAY_END_HOUR - 0.001;
    }
  }

  switch (state.phase) {
    case 'charging': {
      state.charge += state.chargeDir * dt * 0.85;
      if (state.charge >= 1) { state.charge = 1; state.chargeDir = -1; }
      if (state.charge <= 0) { state.charge = 0; state.chargeDir = 1; }
      break;
    }
    case 'casting': {
      state.castT += dt / 0.85;
      const t = Math.min(1, state.castT);
      const b = state.bobber;
      b.x = state.castFrom.x + (b.landX - state.castFrom.x) * t;
      b.y = state.castFrom.y + (b.landY - state.castFrom.y) * t - Math.sin(t * Math.PI) * (110 + state.charge * 80);
      if (t >= 1) landBobber();
      break;
    }
    case 'waiting': {
      state.waitTimer -= dt;
      state.nibbleTimer -= dt;
      if (state.nibbleTimer <= 0 && state.waitTimer > 0.4) {
        state.nibbleTimer = range(rng, 0.9, 1.9);
        addRipple(state.particles, state.bobber.x + range(rng, -16, 16), state.bobber.y, 0.7);
        sfx.nibble();
      }
      if (state.waitTimer <= 0) startBite();
      break;
    }
    case 'bite': {
      state.biteTimer -= dt;
      if (Math.random() < dt * 9) {
        addSplash(state.particles, rng, state.bobber.x, state.bobber.y, 3, 0.6);
      }
      if (state.biteTimer <= 0) missBite('💨 It stole the bait… press faster on “!”');
      break;
    }
    case 'reeling': {
      updateFight(dt);
      break;
    }
    default:
      break;
  }
  updateHud();
}

function updateFight(dt) {
  const f = state.fight;
  const held = input.isPressHeld();
  const fightPower = f.catchInfo.species.fight * (0.75 + Math.min(0.7, f.catchInfo.kg * 0.09));

  // Surge scheduling: the fish lunges and tension spikes.
  if (f.surging) {
    f.surgeLeft -= dt;
    f.tension += fightPower * 34 * dt;
    f.progress = Math.max(0.02, f.progress - dt * 0.028 * fightPower);
    if (f.surgeLeft <= 0) { f.surging = false; f.surgeTimer = range(rng, 1.7, 3.1) / Math.max(0.6, fightPower); }
  } else {
    f.surgeTimer -= dt;
    if (f.surgeTimer <= 0) {
      f.surging = true;
      f.surgeLeft = range(rng, 0.65, 1.05);
      sfx.surge();
      addSplash(state.particles, rng, f.x, f.y, 12, 1);
    }
  }

  if (held) {
    f.tension += (46 + fightPower * 13) * dt;
    const rodMult = 1 + state.upgrades.rod * 0.14;
    const inGreen = f.tension >= f.greenLo && f.tension <= f.greenHi;
    const rate = inGreen ? 0.145 : f.tension < f.greenLo ? 0.07 : 0.095;
    f.progress += dt * rate * rodMult / (0.72 + fightPower * 0.34);
    reelTickTimer -= dt;
    if (reelTickTimer <= 0) { reelTickTimer = 0.09; sfx.reelTick(); }
  } else {
    f.tension -= 68 * dt;
    f.progress = Math.max(0.02, f.progress - dt * 0.016 * fightPower);
  }
  f.tension = Math.max(0, Math.min(112, f.tension));

  // Fish position follows reel progress toward the dock.
  f.x = f.startX + (352 - f.startX) * f.progress;
  f.y = WATER_Y + 16 + Math.sin(elapsed * 6.5) * 7 + (f.surging ? Math.sin(elapsed * 22) * 5 : 0);
  f.splashTimer -= dt;
  if (f.splashTimer <= 0) {
    f.splashTimer = f.surging ? 0.09 : 0.24;
    addSplash(state.particles, rng, f.x, WATER_Y + 6, f.surging ? 7 : 3, f.surging ? 1.1 : 0.65);
    addRipple(state.particles, f.x, WATER_Y + 12, 0.9);
  }

  if (f.tension > f.snapLimit) {
    f.snapTimer += dt;
    if (f.snapTimer > 0.38) { sfx.snap(); loseFish('💥 The line snapped! Ease off in the red'); return; }
  } else {
    f.snapTimer = Math.max(0, f.snapTimer - dt * 2);
  }
  if (f.tension < 7) {
    f.slackTimer += dt;
    if (f.slackTimer > 1.15) { loseFish('💨 Too much slack — it shook the hook free'); return; }
  } else {
    f.slackTimer = Math.max(0, f.slackTimer - dt * 2);
  }
  if (f.progress >= 1) landFish();
}

// ---------- input wiring ----------

const input = attachInput(canvas, VIEW_W, VIEW_H, {
  onAim(x, y) {
    if (state.phase === 'aiming' || state.phase === 'charging') {
      state.aimX = x; state.aimY = y; clampAim();
    }
  },
  onAimNudge(dx, dy) {
    if (state.phase === 'aiming' || state.phase === 'charging') {
      state.aimX += dx; state.aimY += dy; clampAim();
    }
  },
  onPress() {
    ensureAudio();
    if (state.paused || state.panel) return;
    if (state.phase === 'aiming') startCharge();
    else if (state.phase === 'bite') hookFish();
    else if (state.phase === 'waiting') {
      // Reel in early and recast.
      state.bobber = null;
      state.phase = 'aiming';
      banner('↩ Reeled in — cast again', '#b8c9c2', 1);
    }
  },
  onRelease() {
    if (state.paused || state.panel) return;
    if (state.phase === 'charging') releaseCast();
  },
  onKey(action) {
    ensureAudio();
    if (action === 'shop' && !state.panel) showPanel('shop');
    else if (action === 'log' && !state.panel) showPanel('log');
    else if (action === 'help' && !state.panel) showPanel('help');
    else if (action === 'close' && state.panel) closePanel();
    else if (action === 'confirm' && state.panel) closePanel();
    else if (action === 'pause') { state.paused = !state.paused; updateHud(); }
    else if (action === 'mute') banner(toggleMute() ? '🔇 Sound off' : '🔊 Sound on', '#b8c9c2', 1);
    else if (action === 'restart') restartRun();
  },
});

$('btn-shop').addEventListener('click', () => { ensureAudio(); if (!state.panel) showPanel('shop'); });
$('btn-log').addEventListener('click', () => { ensureAudio(); if (!state.panel) showPanel('log'); });
$('btn-help').addEventListener('click', () => { ensureAudio(); if (!state.panel) showPanel('help'); });
$('catch-continue').addEventListener('click', closePanel);
$('day-next').addEventListener('click', closePanel);
for (const btn of document.querySelectorAll('[data-close]')) {
  btn.addEventListener('click', closePanel);
}

function frame(ts) {
  const dt = Math.min(0.05, (ts - lastTs) / 1000);
  lastTs = ts;
  update(dt);
  drawScene(ctx, state, elapsed);
  requestAnimationFrame(frame);
}

clampAim();
updateHud();
banner('🌙 Moonmoth Cove — hold to cast!', '#ffd166', 2.4);
requestAnimationFrame(frame);

// Exposed for automated play-testing; reading state only.
window.__moonmoth = { state, seed };
