// Starlight Survey — screenshot staging.
// One job: given a shot number (?shot=1..4 in the URL), drive the game into
// a fixed, photogenic state so the screenshots are real renders of the game
// itself, not composites. The main loop calls stageShot once at boot.

import { WORLD, SHIP } from './config.js';
import { surveyedCount } from './world.js';
import { addLog } from './scan.js';

function surveyPlanet(survey, galaxy, index, rng) {
  const planet = galaxy.planets[index];
  if (!planet || planet.surveyed) return;
  planet.surveyed = true;
  survey.discoveries += 1;
  survey.score += 120;
  if (planet.resource !== 'fuel') {
    survey.resources[planet.resource] += planet.resourceAmount;
  }
}

export function stageShot(shot, game) {
  const { galaxy, ship, survey, rng } = game;
  if (shot === 1) {
    // Title screen: the ship rests by the station, galaxy spread out.
    game.state = 'title';
    ship.x = galaxy.station.x + 40;
    ship.y = galaxy.station.y + 120;
    ship.angle = -Math.PI / 2;
    return;
  }
  if (shot === 2) {
    // Mid-mission: two worlds surveyed, scanning a third, log alive.
    game.state = 'playing';
    surveyPlanet(survey, galaxy, 0, rng);
    surveyPlanet(survey, galaxy, 3, rng);
    const target = galaxy.planets[1];
    ship.x = target.x - target.radius - 90;
    ship.y = target.y + 40;
    ship.angle = Math.atan2(target.y - ship.y, target.x - ship.x);
    ship.scanProgress = 0.62;
    ship.fuel = 71;
    ship.hull = 92;
    survey.score = 240;
    const first = galaxy.planets[3];
    const second = galaxy.planets[0];
    addLog(survey, `${first.name} — ${first.label}`, 'Survey complete. Soil, air and orbit logged. Another world stops being a rumour.');
    addLog(survey, '⚠ The Choir Signal', 'A repeating signal rises from the ice — not a beacon, a song in prime numbers. (+140 pts, +2 Crystals)');
    addLog(survey, `${second.name} — ${second.label}`, 'Survey complete. Chart updated — the Guild pays for every honest line.');
    game.timeLeft = 362;
    return;
  }
  if (shot === 3) {
    // Late mission: seven worlds charted, fuel low, the last two beckon.
    game.state = 'playing';
    for (let i = 0; i < 7; i += 1) surveyPlanet(survey, galaxy, i, rng);
    const target = galaxy.planets[7];
    ship.x = target.x - target.radius - 150;
    ship.y = target.y + 70;
    ship.angle = Math.atan2(target.y - ship.y, target.x - ship.x);
    ship.thrusting = true;
    ship.trail = [
      { x: ship.x - 28, y: ship.y + 16, life: 0.9 },
      { x: ship.x - 52, y: ship.y + 30, life: 0.7 },
      { x: ship.x - 76, y: ship.y + 42, life: 0.5 },
    ];
    ship.fuel = 34;
    ship.hull = 78;
    survey.score = 840;
    // Frame ship and target together: focus halfway between them.
    game.focusX = (ship.x + target.x) / 2;
    game.focusY = (ship.y + target.y) / 2;
    const last = galaxy.planets[6];
    addLog(survey, '⚠ Ion Storm', 'A solar gust slams the hull. Plating holds, but the impact rattles every rivet. (+40 pts, -18 hull)');
    addLog(survey, `${last.name} — ${last.label}`, 'Survey complete. The atlas grows by one world; the dark between stars shrinks a little.');
    addLog(survey, '⚠ Derelict Freighter', 'A silent freighter drifts in orbit, its cargo bays open. You salvage sealed crates. (+90 pts, +4 Metals)');
    game.timeLeft = 128;
    return;
  }
  if (shot === 4) {
    // Victory: the chart complete, score tallied.
    game.state = 'playing';
    for (let i = 0; i < WORLD.planetCount; i += 1) surveyPlanet(survey, galaxy, i, rng);
    ship.x = galaxy.planets[8].x - 160;
    ship.y = galaxy.planets[8].y - 90;
    ship.fuel = 58;
    ship.hull = 88;
    survey.score = 1080;
    game.timeLeft = 214;
    game.state = 'won';
    game.endReason = 'chart';
    addLog(survey, 'Chart complete', 'Nine worlds, nine lines in the atlas. The Guild is already bidding.');
    return;
  }
  void surveyedCount;
  void SHIP;
}
