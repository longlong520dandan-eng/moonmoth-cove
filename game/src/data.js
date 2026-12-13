// Moonmoth Cove — species, shop and quest data.
// Every fish is an original invention for this cove; rarity drives weight,
// value, fight strength and how deep / how late it likes to feed.

export const RARITY = {
  common:    { label: 'Common',    color: '#b8c9c2', stars: 1 },
  uncommon:  { label: 'Uncommon',  color: '#7fd08a', stars: 2 },
  rare:      { label: 'Rare',      color: '#6fb7ff', stars: 3 },
  epic:      { label: 'Epic',      color: '#c792ff', stars: 4 },
  legendary: { label: 'Legendary', color: '#ffd166', stars: 5 },
};

// depth: 0 = near the surface, 1 = deep water. night: 0..1 how nocturnal.
// fight: base struggle strength. value: coins per kilogram.
export const SPECIES = [
  { id: 'reedling',    name: 'Reedling Minnow',  emoji: '🐟', rarity: 'common',    minKg: 0.08, maxKg: 0.35, value: 14,  fight: 0.35, depth: 0.25, night: 0.1, hue: '#9fc6b8', blurb: 'Darts between the reeds all morning.' },
  { id: 'pebble',      name: 'Pebble Perch',     emoji: '🐠', rarity: 'common',    minKg: 0.2,  maxKg: 0.8,  value: 16,  fight: 0.45, depth: 0.4,  night: 0.2, hue: '#c2b280', blurb: 'Camouflaged like a river stone.' },
  { id: 'cider',       name: 'Cider Carp',       emoji: '🐡', rarity: 'common',    minKg: 0.6,  maxKg: 2.2,  value: 15,  fight: 0.6,  depth: 0.55, night: 0.3, hue: '#d9a05b', blurb: 'Smells faintly of orchard apples.' },
  { id: 'lantern',     name: 'Lantern Loach',    emoji: '🏮', rarity: 'uncommon',  minKg: 0.15, maxKg: 0.6,  value: 42,  fight: 0.5,  depth: 0.35, night: 0.8, hue: '#ffb86b', blurb: 'Its belly glows when moths gather.' },
  { id: 'velvet',      name: 'Velvet Trout',     emoji: '🎣', rarity: 'uncommon',  minKg: 0.5,  maxKg: 1.8,  value: 38,  fight: 0.85, depth: 0.45, night: 0.25, hue: '#8fb8d8', blurb: 'Leaps twice before it tires.' },
  { id: 'inkcap',      name: 'Inkcap Catfish',   emoji: '🐙', rarity: 'uncommon',  minKg: 0.9,  maxKg: 3.4,  value: 34,  fight: 0.95, depth: 0.8,  night: 0.7, hue: '#6b7a8f', blurb: 'Whiskers like wet calligraphy brushes.' },
  { id: 'mirror',      name: 'Mirror Pike',      emoji: '🪞', rarity: 'rare',      minKg: 1.2,  maxKg: 4.5,  value: 65,  fight: 1.25, depth: 0.5,  night: 0.35, hue: '#cfe8ef', blurb: 'Its scales reflect the whole sky.' },
  { id: 'ember',       name: 'Ember Koi',        emoji: '🔥', rarity: 'rare',      minKg: 0.8,  maxKg: 2.6,  value: 78,  fight: 1.1,  depth: 0.3,  night: 0.55, hue: '#ff8c5a', blurb: 'A coal that learned to swim.' },
  { id: 'duskwing',    name: 'Duskwing Ray',     emoji: '🦋', rarity: 'epic',      minKg: 2.0,  maxKg: 6.5,  value: 110, fight: 1.5,  depth: 0.7,  night: 0.75, hue: '#9a7fd4', blurb: 'Flies underwater on violet wings.' },
  { id: 'gilded',      name: 'Gilded Sturgeon',  emoji: '👑', rarity: 'epic',      minKg: 3.0,  maxKg: 9.0,  value: 125, fight: 1.65, depth: 0.9,  night: 0.45, hue: '#e8c96a', blurb: 'Older than the dock, prouder too.' },
  { id: 'moonmoth',    name: 'Moonmoth Leviathan', emoji: '🌙', rarity: 'legendary', minKg: 6.0, maxKg: 14.0, value: 220, fight: 2.1, depth: 0.6, night: 1.0, hue: '#f2e6ff', blurb: 'The cove is named for her pale wings.' },
  { id: 'starfall',    name: 'Starfall Eel',     emoji: '✨', rarity: 'legendary', minKg: 1.5,  maxKg: 4.0,  value: 260, fight: 1.9,  depth: 0.85, night: 0.95, hue: '#aee6ff', blurb: 'Only rises when a star reflects on the water.' },
];

export const SHOP_ITEMS = [
  { id: 'rod',     name: 'Rod',     emoji: '🎣', maxLevel: 5, baseCost: 60,
    effect: (lvl) => `Reel speed +${lvl * 14}%`,
    blurb: 'A stiffer blank winds line in faster.' },
  { id: 'line',    name: 'Line',    emoji: '🧵', maxLevel: 5, baseCost: 50,
    effect: (lvl) => `Safe tension +${lvl * 6}`,
    blurb: 'Braided silk forgives a harder pull.' },
  { id: 'bait',    name: 'Bait',    emoji: '🪱', maxLevel: 5, baseCost: 45,
    effect: (lvl) => `Rare fish odds +${lvl * 9}%`,
    blurb: 'Honeyed grubs the big ones cannot resist.' },
  { id: 'lantern', name: 'Lantern', emoji: '🏮', maxLevel: 5, baseCost: 40,
    effect: (lvl) => `Night bite speed +${lvl * 16}%`,
    blurb: 'Moths gather, and so do hungry fish.' },
];

export function upgradeCost(item, currentLevel) {
  return Math.round(item.baseCost * Math.pow(1.75, currentLevel));
}

// One quest per day: land enough fish or earn enough coins before dark.
export function questForDay(day) {
  return {
    catches: 5 + day * 2,
    coins: 180 + day * 140,
  };
}

export const DAY_START_HOUR = 6;   // 06:00 dawn
export const DAY_END_HOUR = 22;    // 22:00 full night, day is tallied
export const DAY_LENGTH_SECONDS = 420; // a full day in about seven minutes
