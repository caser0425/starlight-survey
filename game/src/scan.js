// Starlight Survey — surveying, discoveries and the mission log.
// One job: turn "hold E near a planet" into a survey, a discovery, and a
// line in the log — plus the random events that make the next route a choice.

import { MISSION, ANOMALIES, SURVEY_LINES, RESOURCE_LABELS } from './config.js';
import { pick } from './random.js';

export function createSurvey() {
  return {
    target: null,
    progress: 0,
    log: [],
    score: 0,
    resources: { crystal: 0, metal: 0, organic: 0, relic: 0 },
    discoveries: 0,
  };
}

export function addLog(survey, title, text) {
  survey.log.unshift({ title, text, at: Date.now() });
  if (survey.log.length > 6) survey.log.length = 6;
}

function awardResource(survey, resource, amount) {
  if (resource === 'fuel') return;
  if (survey.resources[resource] !== undefined) {
    survey.resources[resource] += amount;
  }
}

function applyEffect(survey, ship, effect) {
  if (effect.score) survey.score += effect.score;
  if (effect.crystal) awardResource(survey, 'crystal', effect.crystal);
  if (effect.metal) awardResource(survey, 'metal', effect.metal);
  if (effect.organic) awardResource(survey, 'organic', effect.organic);
  if (effect.relic) awardResource(survey, 'relic', effect.relic);
  if (effect.fuel && ship) {
    ship.fuel = Math.min(100, ship.fuel + effect.fuel);
  }
  if (effect.hull && ship) {
    ship.hull = Math.max(0, ship.hull + effect.hull);
  }
}

export function updateSurvey(survey, ship, galaxy, rng, dt, sfx, scanHeld) {
  // Find the planet in range; scanning only works while holding E close in.
  let target = null;
  for (const planet of galaxy.planets) {
    if (planet.surveyed) continue;
    const d = Math.hypot(ship.x - planet.x, ship.y - planet.y);
    if (d <= planet.radius + 150) {
      target = planet;
      break;
    }
  }
  survey.target = target;

  if (!target) {
    survey.progress = 0;
    return null;
  }

  // Holding E runs the scanner; drifting out of range resets it.
  const scanning = scanHeld === true;
  if (!scanning) {
    survey.progress = Math.max(0, survey.progress - dt * 0.6);
    return null;
  }

  survey.progress += dt / MISSION.scanSeconds;
  if (sfx) sfx.scanTick(survey.progress);
  if (survey.progress < 1) return null;

  // Survey complete: claim the world, its resources, and maybe an event.
  survey.progress = 0;
  target.surveyed = true;
  survey.discoveries += 1;
  survey.score += MISSION.surveyScore;
  if (target.resource !== 'fuel') {
    awardResource(survey, target.resource, target.resourceAmount);
  }
  const line = pick(rng, SURVEY_LINES);
  addLog(survey, `${target.name} — ${target.label}`, line);

  let event = null;
  if (rng() < MISSION.anomalyChance) {
    event = pick(rng, ANOMALIES);
    target.anomaly = event.id;
    applyEffect(survey, ship, event.effect);
    const parts = [];
    if (event.effect.score) parts.push(`+${event.effect.score} pts`);
    for (const key of ['crystal', 'metal', 'organic', 'relic']) {
      if (event.effect[key]) parts.push(`+${event.effect[key]} ${RESOURCE_LABELS[key]}`);
    }
    if (event.effect.fuel) parts.push(`+${event.effect.fuel} fuel`);
    if (event.effect.hull) parts.push(`${event.effect.hull} hull`);
    addLog(survey, `⚠ ${event.title}`, `${event.text} (${parts.join(', ')})`);
  }

  if (sfx) sfx.discovery();
  return { planet: target, event };
}

export function resourceValue(resources) {
  return resources.crystal * 25 + resources.metal * 15 + resources.organic * 20 + resources.relic * 80;
}

export function totalScore(survey, timeLeft) {
  return survey.score + resourceValue(survey.resources) + Math.max(0, Math.floor(timeLeft)) * MISSION.timeBonusPerSecond;
}
