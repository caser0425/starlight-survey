// Starlight Survey — the frame loop and the mission itself.
// One job: own the game state (title / playing / paused / won / lost), tick
// the ship, the scanner, the clock and the hazards, and keep the HUD honest.

import { WORLD, SHIP, MISSION, PALETTE, RESOURCE_LABELS } from './config.js';
import { mulberry32 } from './random.js';
import { buildGalaxy, nearestUnsurveyedPlanet, allSurveyed } from './world.js';
import { createShip, steerShip, refuelAtStation, scoopFromGasGiant, damageHull } from './ship.js';
import { createInput, bindInput, endFrameInput } from './input.js';
import { createSurvey, updateSurvey, addLog, totalScore } from './scan.js';
import { createCamera, updateCamera, drawWorld, drawMinimap } from './render.js';
import { createAudio, sfxThrust, sfxScanTick, sfxDiscovery, sfxPickup, sfxAlarm, sfxBump, sfxWin, toggleMute } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const minimap = document.getElementById('minimap');
const minimapCtx = minimap.getContext('2d');

const params = new URLSearchParams(window.location.search);
const shotParam = Number(params.get('shot') || 0);
const frozen = params.get('freeze') === '1';

const rng = mulberry32(WORLD.seed);
const galaxy = buildGalaxy(WORLD.seed);
const ship = createShip(galaxy);
const survey = createSurvey();
const camera = createCamera();
const input = createInput();
const audio = createAudio();

const game = {
  state: 'title',
  timeLeft: MISSION.timeLimit,
  galaxy,
  ship,
  survey,
  camera,
  rng,
  viewW: 1280,
  viewH: 720,
  endReason: null,
  lowFuelWarned: false,
  mouseTarget: null,
};

ship.scanProgress = 0;

bindInput(input, canvas, (code) => {
  if (game.state === 'title' && code !== 'KeyM') game.state = 'playing';
  if (code === 'KeyM') toggleMute(audio);
  if (code === 'KeyP' && (game.state === 'playing' || game.state === 'paused')) {
    game.state = game.state === 'playing' ? 'paused' : 'playing';
  }
  if (code === 'KeyR' && (game.state === 'won' || game.state === 'lost')) restart();
  if (code === 'Space') input.scanHeld = true;
});

window.addEventListener('keyup', (event) => {
  if (event.code === 'Space') input.scanHeld = false;
});

function restart() {
  const fresh = buildGalaxy(WORLD.seed);
  game.galaxy.planets = fresh.planets;
  game.galaxy.asteroids = fresh.asteroids;
  game.galaxy.caches = fresh.caches;
  game.galaxy.stars = fresh.stars;
  const s = createShip(game.galaxy);
  Object.assign(ship, s);
  ship.scanProgress = 0;
  const sv = createSurvey();
  Object.assign(survey, sv);
  survey.log = [];
  game.timeLeft = MISSION.timeLimit;
  game.state = 'playing';
  game.endReason = null;
  game.lowFuelWarned = false;
  addLog(survey, 'Mission start', 'Nine worlds, one tank of patience. Chart them all before the clock runs out.');
}

function formatTime(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  const m = Math.floor(s / 60);
  return `${m}:${String(s % 60).padStart(2, '0')}`;
}

function updateHud() {
  const $ = (id) => document.getElementById(id);
  $('hud-fuel').style.width = `${ship.fuel}%`;
  $('hud-fuel-text').textContent = `${Math.floor(ship.fuel)}%`;
  $('hud-hull').style.width = `${ship.hull}%`;
  $('hud-hull-text').textContent = `${Math.floor(ship.hull)}%`;
  $('hud-time').textContent = formatTime(game.timeLeft);
  $('hud-time').classList.toggle('urgent', game.timeLeft < 60);
  // On the title screen the clock has not started: show earned points only.
  $('hud-score').textContent = String(game.state === 'title' ? survey.score : totalScore(survey, game.timeLeft));
  $('hud-surveyed').textContent = `${survey.discoveries} / ${WORLD.planetCount}`;
  $('hud-crystal').textContent = String(survey.resources.crystal);
  $('hud-metal').textContent = String(survey.resources.metal);
  $('hud-organic').textContent = String(survey.resources.organic);
  $('hud-relic').textContent = String(survey.resources.relic);

  const target = nearestUnsurveyedPlanet(galaxy, ship.x, ship.y);
  const nav = $('hud-nav');
  if (target) {
    const d = Math.hypot(ship.x - target.x, ship.y - target.y);
    nav.textContent = `NEAREST UNSURVEYED — ${target.name} · ${Math.floor(d / 10) * 10} km`;
  } else {
    nav.textContent = 'ALL WORLDS CHARTED — RETURN TO THE WAYSTATION';
  }

  const scanHint = $('hud-scan');
  if (survey.target) {
    scanHint.textContent = `HOLD E — SCANNING ${survey.target.name.toUpperCase()} ${Math.floor(survey.progress * 100)}%`;
    scanHint.classList.add('active');
  } else {
    scanHint.textContent = 'FLY CLOSE TO A PLANET AND HOLD E TO SURVEY IT';
    scanHint.classList.remove('active');
  }

  const logEl = $('hud-log-entries');
  logEl.innerHTML = survey.log.map((entry) => (
    `<div class="log-entry"><div class="log-title">${entry.title}</div><div class="log-text">${entry.text}</div></div>`
  )).join('') || '<div class="log-entry"><div class="log-text">No discoveries yet. The atlas is blank — go and fill it.</div></div>';

  const objEl = $('hud-objectives-list');
  objEl.innerHTML = galaxy.planets.map((planet) => (
    `<div class="objective ${planet.surveyed ? 'done' : ''}"><span class="objective-dot" style="background:${planet.color}"></span>${planet.name}<span class="objective-state">${planet.surveyed ? '✓' : ''}</span></div>`
  )).join('');

  $('overlay-title').style.display = game.state === 'title' ? 'flex' : 'none';
  $('overlay-paused').style.display = game.state === 'paused' ? 'flex' : 'none';
  const end = $('overlay-end');
  if (game.state === 'won' || game.state === 'lost') {
    end.style.display = 'flex';
    $('end-title').textContent = game.state === 'won' ? 'CHART COMPLETE' : 'MISSION ENDED';
    $('end-title').style.color = game.state === 'won' ? PALETTE.fuel : PALETTE.hull;
    $('end-reason').textContent = game.endReason === 'chart'
      ? 'All nine worlds surveyed. The Guild atlas has a new page, and your name is on it.'
      : game.endReason === 'fuel'
        ? 'Out of fuel, adrift between the stars. The rescue tug is on its way — the chart stays unfinished.'
        : 'Hull breached. The Kestrel limps home on emergency power.';
    $('end-score').textContent = String(totalScore(survey, game.timeLeft));
    $('end-surveyed').textContent = `${survey.discoveries} / ${WORLD.planetCount} worlds`;
  } else {
    end.style.display = 'none';
  }
}

function tickHazards(dt) {
  // Asteroids drift and spin; a hit costs hull and shoves the ship.
  for (const a of galaxy.asteroids) {
    a.x += a.vx * dt;
    a.y += a.vy * dt;
    a.angle += a.spin * dt;
    if (a.x < 60 || a.x > WORLD.width - 60) a.vx *= -1;
    if (a.y < 60 || a.y > WORLD.height - 60) a.vy *= -1;
    const d = Math.hypot(ship.x - a.x, ship.y - a.y);
    if (d < a.radius + SHIP.radius) {
      const now = performance.now();
      if (now - (tickHazards.lastBump || 0) > 700) {
        tickHazards.lastBump = now;
        const dead = damageHull(ship, 9);
        sfxBump(audio);
        ship.vx += ((ship.x - a.x) / d) * 120;
        ship.vy += ((ship.y - a.y) / d) * 120;
        addLog(survey, 'Hull strike', 'An asteroid clipped the Kestrel. Plating held — barely. (-9 hull)');
        if (dead) {
          game.state = 'lost';
          game.endReason = 'hull';
          sfxAlarm(audio);
        }
      }
    }
  }

  // Fuel caches: drift close and the canister is yours.
  for (const cache of galaxy.caches) {
    if (cache.taken) continue;
    const d = Math.hypot(ship.x - cache.x, ship.y - cache.y);
    if (d < 40) {
      cache.taken = true;
      ship.fuel = Math.min(SHIP.maxFuel, ship.fuel + 25);
      survey.score += 15;
      sfxPickup(audio);
      addLog(survey, 'Fuel cache', 'A drifting canister, still sealed. +25 fuel, +15 pts.');
    }
  }
}

function tick(dt, time) {
  if (game.state === 'playing') {
    game.timeLeft -= dt;
    if (game.timeLeft <= 0) {
      game.timeLeft = 0;
      if (allSurveyed(galaxy)) {
        game.state = 'won';
        game.endReason = 'chart';
        sfxWin(audio);
      } else {
        game.state = 'lost';
        game.endReason = 'clock';
        sfxAlarm(audio);
      }
    }

    steerShip(ship, input, dt);
    if (ship.thrusting) sfxThrust(audio);
    refuelAtStation(ship, galaxy, dt);
    for (const planet of galaxy.planets) scoopFromGasGiant(ship, planet, dt);

    const scanAudio = { scanTick: (p) => sfxScanTick(audio, p), discovery: () => sfxDiscovery(audio) };
    const result = updateSurvey(survey, ship, galaxy, rng, dt, scanAudio, input.scanHeld || false);
    if (result && result.event) {
      if (result.event.effect.hull && result.event.effect.hull < 0) sfxAlarm(audio);
      if (ship.hull <= 0) {
        game.state = 'lost';
        game.endReason = 'hull';
      }
    }
    ship.scanProgress = survey.progress;

    tickHazards(dt);

    if (allSurveyed(galaxy) && game.state === 'playing') {
      game.state = 'won';
      game.endReason = 'chart';
      sfxWin(audio);
      addLog(survey, 'Chart complete', 'Nine worlds, nine lines in the atlas. The Guild is already bidding.');
    }

    if (ship.fuel < 20 && !game.lowFuelWarned) {
      game.lowFuelWarned = true;
      sfxAlarm(audio);
      addLog(survey, 'Low fuel', 'Fuel below 20%. Waystation Kestrel refuels — gas giants can be scooped.');
    }
    if (ship.fuel >= 25) game.lowFuelWarned = false;

    if (ship.stranded && game.state === 'playing') {
      const nearStation = Math.hypot(ship.x - galaxy.station.x, ship.y - galaxy.station.y) < galaxy.station.radius + 90;
      if (!nearStation) {
        game.state = 'lost';
        game.endReason = 'fuel';
        sfxAlarm(audio);
      }
    }
  }

  // Mouse: click a planet to mark it as the nav target (drawn by the nav line).
  if (input.mouseClicked) {
    const wx = input.mouseX + camera.x;
    const wy = input.mouseY + camera.y;
    for (const planet of galaxy.planets) {
      if (Math.hypot(wx - planet.x, wy - planet.y) < planet.radius + 30) {
        game.mouseTarget = planet;
        break;
      }
    }
  }

  updateCamera(camera, ship, game.viewW, game.viewH);
  drawWorld(ctx, game, time);
  drawMinimap(minimapCtx, game, 190, 120);
  updateHud();
  endFrameInput(input);
}

// Boot.
document.getElementById('start-btn').addEventListener('click', () => {
  if (game.state === 'title') game.state = 'playing';
});
document.getElementById('resume-btn').addEventListener('click', () => {
  if (game.state === 'paused') game.state = 'playing';
});
document.getElementById('restart-btn').addEventListener('click', () => {
  if (game.state === 'won' || game.state === 'lost') restart();
});
addLog(survey, 'Mission start', 'Nine worlds, one tank of patience. Chart them all before the clock runs out.');
if (shotParam >= 1 && shotParam <= 4) {
  stageShot(shotParam, game);
  // Frozen frame: one deterministic render for the screenshot.
  const focusX = game.focusX !== undefined ? game.focusX : ship.x;
  const focusY = game.focusY !== undefined ? game.focusY : ship.y;
  camera.x = Math.max(0, Math.min(WORLD.width - game.viewW, focusX - game.viewW / 2));
  camera.y = Math.max(0, Math.min(WORLD.height - game.viewH, focusY - game.viewH / 2));
  drawWorld(ctx, game, 12.4);
  drawMinimap(minimapCtx, game, 190, 120);
  updateHud();
  document.title = `Starlight Survey — shot ${shotParam}`;
} else {
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    tick(dt, now / 1000);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

void RESOURCE_LABELS;
void frozen;
