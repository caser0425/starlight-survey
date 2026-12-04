// Starlight Survey — the survey ship.
// One job: the Kestrel's motion, fuel and hull. Thrust costs fuel, drifting
// is free, and running dry far from help is how a mission ends.

import { SHIP, WORLD } from './config.js';

export function createShip(galaxy) {
  return {
    x: galaxy.station.x,
    y: galaxy.station.y + 90,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2,
    fuel: SHIP.maxFuel,
    hull: SHIP.maxHull,
    thrusting: false,
    stranded: false,
    trail: [],
  };
}

export function steerShip(ship, input, dt) {
  const turning = (input.left ? -1 : 0) + (input.right ? 1 : 0);
  ship.angle += turning * 3.1 * dt;

  const thrust = input.up;
  ship.thrusting = thrust && ship.fuel > 0;
  if (ship.thrusting) {
    ship.vx += Math.cos(ship.angle) * SHIP.accel * dt;
    ship.vy += Math.sin(ship.angle) * SHIP.accel * dt;
    ship.fuel = Math.max(0, ship.fuel - SHIP.thrustBurn * dt);
  }

  // Gentle drag keeps the ship honest without killing the drift feel.
  const dragFactor = Math.exp(-SHIP.drag * dt);
  ship.vx *= dragFactor;
  ship.vy *= dragFactor;

  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > SHIP.maxSpeed) {
    ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
    ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
  }

  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;

  // The map has edges: bounce softly instead of vanishing.
  if (ship.x < 40) { ship.x = 40; ship.vx = Math.abs(ship.vx) * 0.5; }
  if (ship.x > WORLD.width - 40) { ship.x = WORLD.width - 40; ship.vx = -Math.abs(ship.vx) * 0.5; }
  if (ship.y < 40) { ship.y = 40; ship.vy = Math.abs(ship.vy) * 0.5; }
  if (ship.y > WORLD.height - 40) { ship.y = WORLD.height - 40; ship.vy = -Math.abs(ship.vy) * 0.5; }

  // Idle systems sip fuel; a parked ship still breathes.
  if (!ship.thrusting && ship.fuel > 0) {
    ship.fuel = Math.max(0, ship.fuel - SHIP.idleBurn * dt);
  }
  ship.stranded = ship.fuel <= 0;

  // Exhaust trail: newest point first, capped so it never grows forever.
  if (ship.thrusting) {
    ship.trail.unshift({ x: ship.x, y: ship.y, life: 1 });
  }
  for (const point of ship.trail) point.life -= dt * 2.2;
  ship.trail = ship.trail.filter((point) => point.life > 0).slice(0, 26);
}

export function refuelAtStation(ship, galaxy, dt) {
  const d = Math.hypot(ship.x - galaxy.station.x, ship.y - galaxy.station.y);
  if (d < galaxy.station.radius + 90) {
    ship.fuel = Math.min(SHIP.maxFuel, ship.fuel + SHIP.stationRefuelRate * dt);
    return true;
  }
  return false;
}

export function scoopFromGasGiant(ship, planet, dt) {
  const d = Math.hypot(ship.x - planet.x, ship.y - planet.y);
  if (planet.type === 'gas' && d < planet.radius + 110) {
    ship.fuel = Math.min(SHIP.maxFuel, ship.fuel + SHIP.scoopRate * dt);
    return true;
  }
  return false;
}

export function damageHull(ship, amount) {
  ship.hull = Math.max(0, ship.hull - amount);
  return ship.hull <= 0;
}

export function repairHull(ship, amount) {
  ship.hull = Math.min(SHIP.maxHull, ship.hull + amount);
}

export function addFuel(ship, amount) {
  ship.fuel = Math.min(SHIP.maxFuel, ship.fuel + amount);
}
