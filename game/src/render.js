// Starlight Survey — everything the eye sees.
// One job: draw the world (starfield, star, planets, station, asteroids,
// caches, ship, particles) and the minimap. The HUD text lives in the DOM.

import { PALETTE, WORLD } from './config.js';

export function createCamera() {
  return { x: WORLD.starX, y: WORLD.starY };
}

export function updateCamera(camera, ship, viewW, viewH) {
  const targetX = ship.x - viewW / 2;
  const targetY = ship.y - viewH / 2;
  camera.x += (targetX - camera.x) * 0.08;
  camera.y += (targetY - camera.y) * 0.08;
  camera.x = Math.max(0, Math.min(WORLD.width - viewW, camera.x));
  camera.y = Math.max(0, Math.min(WORLD.height - viewH, camera.y));
}

function drawStarfield(ctx, galaxy, camera, viewW, viewH, time) {
  const gradient = ctx.createLinearGradient(0, 0, 0, viewH);
  gradient.addColorStop(0, PALETTE.spaceTop);
  gradient.addColorStop(1, PALETTE.spaceBottom);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, viewW, viewH);

  for (const star of galaxy.stars) {
    const sx = star.x - camera.x * (0.25 + star.layer * 0.2);
    const sy = star.y - camera.y * (0.25 + star.layer * 0.2);
    if (sx < -4 || sx > viewW + 4 || sy < -4 || sy > viewH + 4) continue;
    const alpha = 0.35 + 0.65 * Math.abs(Math.sin(time * 0.7 + star.twinkle));
    ctx.globalAlpha = alpha * (0.4 + star.layer * 0.2);
    ctx.fillStyle = PALETTE.star;
    ctx.fillRect(sx, sy, star.size, star.size);
  }
  ctx.globalAlpha = 1;
}

function drawCentralStar(ctx, camera, time) {
  const x = WORLD.starX - camera.x;
  const y = WORLD.starY - camera.y;
  const glow = ctx.createRadialGradient(x, y, 10, x, y, WORLD.starRadius * 2.4);
  glow.addColorStop(0, 'rgba(255, 214, 130, 0.55)');
  glow.addColorStop(0.4, 'rgba(255, 150, 60, 0.18)');
  glow.addColorStop(1, 'rgba(255, 150, 60, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x - WORLD.starRadius * 2.4, y - WORLD.starRadius * 2.4, WORLD.starRadius * 4.8, WORLD.starRadius * 4.8);

  const body = ctx.createRadialGradient(x - 30, y - 30, 10, x, y, WORLD.starRadius);
  body.addColorStop(0, '#fff3c4');
  body.addColorStop(0.55, '#ffd166');
  body.addColorStop(1, '#ef8354');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(x, y, WORLD.starRadius, 0, Math.PI * 2);
  ctx.fill();

  // Slow solar flares.
  ctx.strokeStyle = 'rgba(255, 190, 90, 0.5)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 5; i += 1) {
    const a = time * 0.25 + (i * Math.PI * 2) / 5;
    const r1 = WORLD.starRadius * 0.95;
    const r2 = WORLD.starRadius * (1.12 + 0.06 * Math.sin(time * 1.3 + i * 2));
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * r1, y + Math.sin(a) * r1);
    ctx.quadraticCurveTo(
      x + Math.cos(a + 0.2) * r2, y + Math.sin(a + 0.2) * r2,
      x + Math.cos(a + 0.4) * r1, y + Math.sin(a + 0.4) * r1,
    );
    ctx.stroke();
  }
}

function drawPlanet(ctx, planet, camera, time) {
  const x = planet.x - camera.x;
  const y = planet.y - camera.y;
  const r = planet.radius;

  // Soft atmosphere halo.
  const halo = ctx.createRadialGradient(x, y, r * 0.8, x, y, r * 1.45);
  halo.addColorStop(0, planet.color + '44');
  halo.addColorStop(1, planet.color + '00');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(x, y, r * 1.45, 0, Math.PI * 2);
  ctx.fill();

  // Body with a light-side gradient.
  const body = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
  body.addColorStop(0, planet.color);
  body.addColorStop(1, planet.dark);
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();

  // Surface bands, clipped to the disc.
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = 'rgba(255,255,255,0.10)';
  const bands = planet.type === 'gas' ? 5 : 3;
  for (let i = 0; i < bands; i += 1) {
    const by = y - r + ((i + 0.7) * 2 * r) / bands;
    ctx.fillRect(x - r, by, r * 2, r * 0.16);
  }
  ctx.fillStyle = 'rgba(0,0,0,0.16)';
  for (let i = 0; i < 4; i += 1) {
    const cx = x + Math.sin(planet.id * 7 + i * 2.3) * r * 0.55;
    const cy = y + Math.cos(planet.id * 5 + i * 1.7) * r * 0.5;
    ctx.beginPath();
    ctx.arc(cx, cy, r * (0.08 + (i % 2) * 0.05), 0, Math.PI * 2);
    ctx.fill();
  }
  // Night side: a dark crescent on the far side from the star.
  const toStar = Math.atan2(WORLD.starY - planet.y, WORLD.starX - planet.x);
  const shade = ctx.createLinearGradient(
    x + Math.cos(toStar) * r, y + Math.sin(toStar) * r,
    x - Math.cos(toStar) * r, y - Math.sin(toStar) * r,
  );
  shade.addColorStop(0, 'rgba(0,0,0,0)');
  shade.addColorStop(1, 'rgba(0,0,10,0.42)');
  ctx.fillStyle = shade;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
  ctx.restore();

  // Orbit ring and moons.
  ctx.strokeStyle = 'rgba(160, 200, 255, 0.18)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(x, y, r * 1.6, 0, Math.PI * 2);
  ctx.stroke();
  for (let m = 0; m < planet.moons; m += 1) {
    const a = time * planet.orbitSpeed + planet.orbitAngle + (m * Math.PI * 2) / Math.max(1, planet.moons);
    ctx.fillStyle = '#d7dee8';
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * r * 1.6, y + Math.sin(a) * r * 1.6, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Surveyed stamp: a ring and a check.
  if (planet.surveyed) {
    ctx.strokeStyle = 'rgba(63, 214, 140, 0.85)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(x, y, r + 9, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Name label.
  ctx.font = '600 13px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = planet.surveyed ? '#8fe6b6' : '#dbe9ff';
  ctx.fillText(planet.name.toUpperCase(), x, y + r + 24);
  ctx.font = '11px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#8ba3c7';
  ctx.fillText(planet.surveyed ? '✓ SURVEYED' : planet.label.toUpperCase(), x, y + r + 40);
}

function drawStation(ctx, galaxy, camera, time) {
  const s = galaxy.station;
  const x = s.x - camera.x;
  const y = s.y - camera.y;
  ctx.strokeStyle = 'rgba(120, 220, 255, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(x, y, s.radius + 56, 0, Math.PI * 2);
  ctx.stroke();

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.sin(time * 0.2) * 0.05);
  ctx.fillStyle = '#2b3d5c';
  ctx.fillRect(-26, -8, 52, 16);
  ctx.fillStyle = '#7fd4ff';
  ctx.fillRect(-34, -4, 12, 8);
  ctx.fillRect(22, -4, 12, 8);
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.arc(0, 0, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.font = '600 12px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#bfe9ff';
  ctx.fillText('WAYSTATION KESTREL', x, y + s.radius + 74);
  ctx.font = '11px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#8ba3c7';
  ctx.fillText('REFUEL · REPAIR', x, y + s.radius + 90);
}

function drawAsteroid(ctx, a, camera) {
  const x = a.x - camera.x;
  const y = a.y - camera.y;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(a.angle);
  ctx.fillStyle = a.mined ? '#4a4238' : '#8a7a66';
  ctx.beginPath();
  for (let i = 0; i < 8; i += 1) {
    const ang = (i / 8) * Math.PI * 2;
    const rr = a.radius * (0.78 + 0.22 * Math.sin(i * 2.7 + a.x));
    const px = Math.cos(ang) * rr;
    const py = Math.sin(ang) * rr;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.arc(-a.radius * 0.25, -a.radius * 0.2, a.radius * 0.22, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawCache(ctx, cache, camera, time) {
  const x = cache.x - camera.x;
  const y = cache.y - camera.y;
  const pulse = 1 + 0.18 * Math.sin(time * 3 + cache.pulse);
  ctx.strokeStyle = 'rgba(63, 214, 140, 0.8)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(x, y, 16 * pulse, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#3fd68c';
  ctx.fillRect(x - 4, y - 6, 8, 12);
  ctx.fillStyle = '#0b1030';
  ctx.font = 'bold 9px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('F', x, y + 3.5);
}

function drawShip(ctx, ship, camera, time) {
  const x = ship.x - camera.x;
  const y = ship.y - camera.y;

  // Exhaust trail.
  for (const point of ship.trail) {
    const px = point.x - camera.x;
    const py = point.y - camera.y;
    ctx.globalAlpha = point.life * 0.5;
    ctx.fillStyle = '#ff9a3d';
    ctx.beginPath();
    ctx.arc(px, py, 3.5 * point.life + 1, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ship.angle + Math.PI / 2);

  // Thrust flame.
  if (ship.thrusting) {
    const flicker = 14 + Math.sin(time * 40) * 5 + Math.random() * 4;
    const flame = ctx.createLinearGradient(0, 10, 0, 10 + flicker + 14);
    flame.addColorStop(0, 'rgba(255, 220, 120, 0.95)');
    flame.addColorStop(0.5, 'rgba(255, 140, 60, 0.8)');
    flame.addColorStop(1, 'rgba(255, 80, 40, 0)');
    ctx.fillStyle = flame;
    ctx.beginPath();
    ctx.moveTo(-6, 10);
    ctx.lineTo(0, 10 + flicker + 12);
    ctx.lineTo(6, 10);
    ctx.closePath();
    ctx.fill();
  }

  // Hull: a long survey dart with survey-orange trim.
  ctx.fillStyle = PALETTE.ship;
  ctx.beginPath();
  ctx.moveTo(0, -16);
  ctx.lineTo(10, 10);
  ctx.lineTo(5, 7);
  ctx.lineTo(0, 11);
  ctx.lineTo(-5, 7);
  ctx.lineTo(-10, 10);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.shipTrim;
  ctx.fillRect(-2.5, -10, 5, 8);
  ctx.fillStyle = '#6fd3ff';
  ctx.beginPath();
  ctx.arc(0, -4, 2.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Scan ring while surveying.
  if (ship.scanProgress > 0) {
    ctx.strokeStyle = 'rgba(111, 211, 255, 0.9)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(x, y, 34, -Math.PI / 2, -Math.PI / 2 + ship.scanProgress * Math.PI * 2);
    ctx.stroke();
    ctx.font = '600 11px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#bfe9ff';
    ctx.fillText(`SCANNING ${Math.floor(ship.scanProgress * 100)}%`, x, y - 30);
  }
}

function drawNavLine(ctx, galaxy, ship, camera) {
  const target = galaxy.planets.find((p) => !p.surveyed);
  if (!target) return;
  let best = null;
  let bestDist = Infinity;
  for (const p of galaxy.planets) {
    if (p.surveyed) continue;
    const d = Math.hypot(ship.x - p.x, ship.y - p.y);
    if (d < bestDist) {
      bestDist = d;
      best = p;
    }
  }
  if (!best) return;
  const x1 = ship.x - camera.x;
  const y1 = ship.y - camera.y;
  const x2 = best.x - camera.x;
  const y2 = best.y - camera.y;
  ctx.setLineDash([6, 8]);
  ctx.strokeStyle = 'rgba(255, 209, 102, 0.4)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.setLineDash([]);
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  if (len > 60) {
    const mx = x1 + (dx / len) * 46;
    const my = y1 + (dy / len) * 46;
    ctx.fillStyle = 'rgba(255, 209, 102, 0.85)';
    ctx.beginPath();
    ctx.moveTo(mx + (dx / len) * 10, my + (dy / len) * 10);
    ctx.lineTo(mx - (dy / len) * 6, my + (dx / len) * 6);
    ctx.lineTo(mx + (dy / len) * 6, my - (dx / len) * 6);
    ctx.closePath();
    ctx.fill();
  }
}

export function drawWorld(ctx, game, time) {
  const { galaxy, ship, camera, viewW, viewH } = game;
  drawStarfield(ctx, galaxy, camera, viewW, viewH, time);
  drawCentralStar(ctx, camera, time);
  drawNavLine(ctx, galaxy, ship, camera);
  for (const planet of galaxy.planets) drawPlanet(ctx, planet, camera, time);
  drawStation(ctx, galaxy, camera, time);
  for (const a of galaxy.asteroids) drawAsteroid(ctx, a, camera);
  for (const cache of galaxy.caches) {
    if (!cache.taken) drawCache(ctx, cache, camera, time);
  }
  drawShip(ctx, ship, camera, time);
}

export function drawMinimap(ctx, game, w, h) {
  const { galaxy, ship } = game;
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = 'rgba(8, 16, 36, 0.85)';
  ctx.fillRect(0, 0, w, h);
  const sx = w / WORLD.width;
  const sy = h / WORLD.height;
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.arc(WORLD.starX * sx, WORLD.starY * sy, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7fd4ff';
  ctx.beginPath();
  ctx.arc(galaxy.station.x * sx, galaxy.station.y * sy, 3, 0, Math.PI * 2);
  ctx.fill();
  for (const planet of galaxy.planets) {
    ctx.fillStyle = planet.surveyed ? '#3fd68c' : planet.color;
    ctx.beginPath();
    ctx.arc(planet.x * sx, planet.y * sy, planet.surveyed ? 2.5 : 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = '#f2f6ff';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(ship.x * sx, ship.y * sy, 4, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#f2f6ff';
  ctx.beginPath();
  ctx.arc(ship.x * sx, ship.y * sy, 1.8, 0, Math.PI * 2);
  ctx.fill();
  // Viewport rectangle.
  ctx.strokeStyle = 'rgba(207, 228, 255, 0.5)';
  ctx.lineWidth = 1;
  ctx.strokeRect(game.camera.x * sx, game.camera.y * sy, game.viewW * sx, game.viewH * sy);
}
