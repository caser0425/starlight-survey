// Starlight Survey — tuning, palette, names and event text.
// One job: every number and word the rest of the game reads, in one place.

export const WORLD = {
  width: 4200,
  height: 2800,
  starX: 2100,
  starY: 1400,
  starRadius: 190,
  planetCount: 9,
  asteroidCount: 26,
  fuelCacheCount: 6,
  seed: 20261204,
};

export const SHIP = {
  accel: 260,
  maxSpeed: 340,
  drag: 0.55,
  radius: 13,
  maxFuel: 100,
  thrustBurn: 7.5,
  idleBurn: 0.06,
  maxHull: 100,
  scanRange: 150,
  stationRefuelRate: 45,
  scoopRate: 18,
};

export const MISSION = {
  timeLimit: 480,
  scanSeconds: 2.6,
  surveyScore: 120,
  anomalyChance: 0.34,
  timeBonusPerSecond: 2,
};

export const PALETTE = {
  spaceTop: '#050914',
  spaceBottom: '#0b1030',
  star: '#e8f1ff',
  hudPanel: 'rgba(8, 16, 36, 0.78)',
  hudBorder: 'rgba(120, 180, 255, 0.35)',
  hudText: '#cfe4ff',
  hudDim: '#7d94b8',
  accent: '#ffd166',
  fuel: '#3fd68c',
  hull: '#ff7a6b',
  scan: '#6fd3ff',
  ship: '#f2f6ff',
  shipTrim: '#ffb347',
  thrust: '#ff9a3d',
};

export const PLANET_TYPES = {
  rocky:   { label: 'Rocky World',   color: '#b08968', dark: '#6f4f38', resource: 'metal',   base: 3 },
  ocean:   { label: 'Ocean World',   color: '#3d8fd1', dark: '#1d4e79', resource: 'organic', base: 4 },
  gas:     { label: 'Gas Giant',     color: '#d9a05b', dark: '#8a5f2e', resource: 'fuel',    base: 0 },
  ice:     { label: 'Ice World',     color: '#a8d8ea', dark: '#5d8ba3', resource: 'crystal', base: 3 },
  desert:  { label: 'Desert World',  color: '#e0a458', dark: '#96682c', resource: 'metal',   base: 2 },
  jungle:  { label: 'Jungle World',  color: '#4caf6d', dark: '#256b3f', resource: 'organic', base: 5 },
  volcanic:{ label: 'Volcanic World',color: '#e4572e', dark: '#7a2410', resource: 'crystal', base: 4 },
  relic:   { label: 'Relic World',   color: '#b388eb', dark: '#5f3d99', resource: 'relic',   base: 1 },
  tundra:  { label: 'Tundra World',  color: '#cfd8dc', dark: '#7d8a91', resource: 'crystal', base: 2 },
};

export const PLANET_NAMES = [
  'Vela Prime', 'Kestrel Reach', 'Tarnow', 'Ilyria', 'Morrow Deep',
  'Cassia', 'Ostro', 'Nereid', 'Halcyon',
];

export const RESOURCE_LABELS = {
  crystal: 'Crystals',
  metal: 'Metals',
  organic: 'Organics',
  relic: 'Relics',
  fuel: 'Fuel',
};

export const ANOMALIES = [
  {
    id: 'derelict',
    title: 'Derelict Freighter',
    text: 'A silent freighter drifts in orbit, its cargo bays open. You salvage sealed crates.',
    effect: { score: 90, metal: 4 },
  },
  {
    id: 'signal',
    title: 'The Choir Signal',
    text: 'A repeating signal rises from the ice — not a beacon, a song in prime numbers.',
    effect: { score: 140, crystal: 2 },
  },
  {
    id: 'spores',
    title: 'Spore Bloom',
    text: 'Glowing spores coat the survey drone. They photosynthesise starlight — a new fuel strain.',
    effect: { score: 110, fuel: 35, organic: 3 },
  },
  {
    id: 'storm',
    title: 'Ion Storm',
    text: 'A solar gust slams the hull. Plating holds, but the impact rattles every rivet.',
    effect: { score: 40, hull: -18 },
  },
  {
    id: 'cache',
    title: 'Old Survey Cache',
    text: 'A buoy from the first expedition, still blinking. Its logbook names three more worlds.',
    effect: { score: 100, relic: 1 },
  },
  {
    id: 'aurora',
    title: 'Aurora Bloom',
    text: 'Charged particles drape the poles in green fire. The sensors drink it in.',
    effect: { score: 80, crystal: 3 },
  },
];

export const SURVEY_LINES = [
  'Survey complete. Chart updated — the Guild pays for every honest line.',
  'Survey complete. Soil, air and orbit logged. Another world stops being a rumour.',
  'Survey complete. The atlas grows by one world; the dark between stars shrinks a little.',
];
