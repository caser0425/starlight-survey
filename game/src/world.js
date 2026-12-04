// Starlight Survey — the galaxy itself.
// One job: build a seeded star system (planets, station, asteroids, fuel
// caches, background stars) and answer the questions the game asks about it:
// how far apart things are, what is near the ship, what is left to survey.

import { WORLD, PLANET_TYPES, PLANET_NAMES } from './config.js';
import { mulberry32, pick, range, rangeInt, shuffle } from './random.js';

const TYPE_KEYS = Object.keys(PLANET_TYPES);

function distance(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

function farEnough(x, y, placed, minGap) {
  return placed.every((p) => distance(x, y, p.x, p.y) > minGap);
}

export function buildGalaxy(seed) {
  const rng = mulberry32(seed);
  const placed = [{ x: WORLD.starX, y: WORLD.starY }];

  // Background stars: fixed points of light, three depth layers.
  const stars = [];
  for (let i = 0; i < 420; i += 1) {
    stars.push({
      x: rng() * WORLD.width,
      y: rng() * WORLD.height,
      size: range(rng, 0.5, 2.1),
      layer: rangeInt(rng, 1, 3),
      twinkle: range(rng, 0, Math.PI * 2),
    });
  }

  // Planets: nine named worlds, spread out so no two routes feel the same.
  const typeOrder = shuffle(rng, TYPE_KEYS);
  const planets = [];
  for (let i = 0; i < WORLD.planetCount; i += 1) {
    let x = 0;
    let y = 0;
    let tries = 0;
    do {
      x = range(rng, 260, WORLD.width - 260);
      y = range(rng, 260, WORLD.height - 260);
      tries += 1;
    } while (!farEnough(x, y, placed, 520) && tries < 80);
    placed.push({ x, y });
    const type = typeOrder[i % typeOrder.length];
    const spec = PLANET_TYPES[type];
    planets.push({
      id: i,
      name: PLANET_NAMES[i],
      type,
      label: spec.label,
      color: spec.color,
      dark: spec.dark,
      resource: spec.resource,
      resourceAmount: spec.base + rangeInt(rng, 0, 2),
      x,
      y,
      radius: type === 'gas' ? rangeInt(rng, 84, 104) : rangeInt(rng, 44, 66),
      surveyed: false,
      anomaly: null,
      orbitAngle: range(rng, 0, Math.PI * 2),
      orbitSpeed: range(rng, 0.05, 0.16),
      moons: type === 'gas' ? rangeInt(rng, 2, 3) : rangeInt(rng, 0, 1),
    });
  }

  // Waystation Kestrel: the one safe harbour, parked off the star.
  const station = {
    name: 'Waystation Kestrel',
    x: WORLD.starX + 560,
    y: WORLD.starY - 620,
    radius: 34,
  };
  placed.push({ x: station.x, y: station.y });

  // Asteroids: drifting hazards, denser away from the station lanes.
  const asteroids = [];
  for (let i = 0; i < WORLD.asteroidCount; i += 1) {
    let x = 0;
    let y = 0;
    let tries = 0;
    do {
      x = range(rng, 140, WORLD.width - 140);
      y = range(rng, 140, WORLD.height - 140);
      tries += 1;
    } while (!farEnough(x, y, placed, 240) && tries < 40);
    asteroids.push({
      x,
      y,
      radius: rangeInt(rng, 12, 30),
      vx: range(rng, -9, 9),
      vy: range(rng, -9, 9),
      spin: range(rng, -0.4, 0.4),
      angle: range(rng, 0, Math.PI * 2),
      mined: false,
    });
  }

  // Fuel caches: drifting canisters for a pilot who plans badly.
  const caches = [];
  for (let i = 0; i < WORLD.fuelCacheCount; i += 1) {
    caches.push({
      x: range(rng, 200, WORLD.width - 200),
      y: range(rng, 200, WORLD.height - 200),
      taken: false,
      pulse: range(rng, 0, Math.PI * 2),
    });
  }

  return { seed, stars, planets, station, asteroids, caches };
}

export function nearestUnsurveyedPlanet(galaxy, x, y) {
  let best = null;
  let bestDist = Infinity;
  for (const planet of galaxy.planets) {
    if (planet.surveyed) continue;
    const d = distance(x, y, planet.x, planet.y);
    if (d < bestDist) {
      bestDist = d;
      best = planet;
    }
  }
  return best;
}

export function planetInScanRange(galaxy, x, y, scanRange) {
  for (const planet of galaxy.planets) {
    if (planet.surveyed) continue;
    if (distance(x, y, planet.x, planet.y) <= planet.radius + scanRange) {
      return planet;
    }
  }
  return null;
}

export function surveyedCount(galaxy) {
  return galaxy.planets.filter((p) => p.surveyed).length;
}

export function allSurveyed(galaxy) {
  return galaxy.planets.every((p) => p.surveyed);
}

export function distanceToStation(galaxy, x, y) {
  return distance(x, y, galaxy.station.x, galaxy.station.y);
}

export function pickAnomaly(rng) {
  return pick(rng, [0, 1, 2, 3, 4, 5]);
}
