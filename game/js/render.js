// render.js — everything drawn on top of the stage: the fighters, the hit
// sparks, the health bars, timer, meter and the round banners.
import { attackInActiveWindow } from './moves.js';

/** drawFighter draws one fighter as procedural canvas shapes. */
export function drawFighter(ctx, f, time) {
  const d = f.def;
  const x = f.x;
  const feetY = f.y;
  const h = d.height;
  const dir = f.facing;
  const bob = f.state === 'idle' ? Math.sin(time * 0.08 + f.side) * 2 : 0;
  const topY = feetY - h + bob;
  const flash = f.flash > 0;
  const body = flash ? '#ffffff' : d.body;
  const dark = flash ? '#dddddd' : d.bodyDark;

  ctx.save();
  ctx.translate(x, 0);

  // Shadow.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.beginPath();
  ctx.ellipse(0, feetY + 4, 42, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  if (f.state === 'ko' && f.koLaid) {
    // Lying flat on the pier.
    ctx.fillStyle = dark;
    ctx.fillRect(-h * 0.62, feetY - 22, h * 0.62, 20);
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.arc(-h * 0.62 - 8, feetY - 14, 13, 0, Math.PI * 2);
    ctx.fill();
    drawHair(ctx, d, -h * 0.62 - 8, feetY - 14, dir, time, true);
    ctx.restore();
    return;
  }

  const lean = f.state === 'walk' ? dir * 4 : f.state === 'hit' ? -dir * 6 : 0;
  const crouch = f.state === 'block' ? 14 : 0;
  const hipY = topY + h * 0.42 + crouch;
  const shoulderY = topY + h * 0.22 + crouch * 0.5;
  const headY = topY + h * 0.1 + crouch * 0.5;

  // Back leg and front leg.
  ctx.strokeStyle = dark;
  ctx.lineWidth = 13;
  ctx.lineCap = 'round';
  const step = f.state === 'walk' ? Math.sin(f.walkPhase) * 14 : 0;
  ctx.beginPath();
  ctx.moveTo(0, hipY);
  ctx.lineTo(-dir * 12 - step, feetY);
  ctx.moveTo(0, hipY);
  ctx.lineTo(dir * 14 + step, feetY);
  ctx.stroke();

  // Torso.
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(-d.width / 2 + lean, shoulderY);
  ctx.lineTo(d.width / 2 + lean, shoulderY);
  ctx.lineTo(d.width / 2 - 4 + lean, hipY);
  ctx.lineTo(-d.width / 2 + 4 + lean, hipY);
  ctx.closePath();
  ctx.fill();
  // Belt and trim.
  ctx.fillStyle = d.trim;
  ctx.fillRect(-d.width / 2 + 2 + lean, hipY - 8, d.width - 4, 6);
  ctx.fillStyle = dark;
  ctx.fillRect(-d.width / 2 + 2 + lean, shoulderY + 4, 8, h * 0.16);

  // Head.
  ctx.fillStyle = d.skin;
  ctx.beginPath();
  ctx.arc(dir * 6 + lean, headY, 15, 0, Math.PI * 2);
  ctx.fill();
  drawHair(ctx, d, dir * 6 + lean, headY, dir, time, false);
  // Eye.
  ctx.fillStyle = '#1a1a1a';
  ctx.beginPath();
  ctx.arc(dir * 12 + lean, headY - 2, 2.5, 0, Math.PI * 2);
  ctx.fill();

  // Arms: pose depends on the fighter's state.
  drawArms(ctx, f, shoulderY, dir, lean, body, dark, time);

  // Special aura while a special is starting up.
  if (f.state === 'attack' && f.attack && f.attack.key === 'special' && f.attack.age < f.attack.startup) {
    ctx.strokeStyle = d.id === 'ember' ? 'rgba(255, 120, 20, 0.8)' : 'rgba(80, 220, 255, 0.8)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, topY + h * 0.45, 52 + Math.sin(time * 0.3) * 5, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

/** drawHair gives each fighter a distinct silhouette: flame spikes for Ember, a flowing wave crest for Tide. */
function drawHair(ctx, d, hx, hy, dir, time, lying) {
  ctx.fillStyle = d.hair;
  if (d.id === 'ember') {
    ctx.beginPath();
    ctx.moveTo(hx - 13, hy - 4);
    ctx.lineTo(hx - 8, hy - 26);
    ctx.lineTo(hx - 1, hy - 12);
    ctx.lineTo(hx + 6, hy - 30);
    ctx.lineTo(hx + 12, hy - 12);
    ctx.lineTo(hx + 15, hy - 4);
    ctx.lineTo(hx + 10, hy + 2);
    ctx.lineTo(hx - 10, hy + 2);
    ctx.closePath();
    ctx.fill();
  } else {
    const wave = Math.sin(time * 0.15) * 3;
    ctx.beginPath();
    ctx.moveTo(hx - 14, hy - 2);
    ctx.quadraticCurveTo(hx - 16, hy - 24, hx - 2, hy - 20 + wave);
    ctx.quadraticCurveTo(hx + 12, hy - 28, hx + 16, hy - 8);
    ctx.quadraticCurveTo(hx + 8, hy - 12, hx + 2, hy - 6);
    ctx.lineTo(hx + 10, hy + 2);
    ctx.lineTo(hx - 12, hy + 2);
    ctx.closePath();
    ctx.fill();
  }
}

/** drawArms poses the arms for idle, block, attack and hit states. */
function drawArms(ctx, f, shoulderY, dir, lean, body, dark, time) {
  const d = f.def;
  ctx.strokeStyle = d.skin;
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  const sx = lean;
  const frontX = dir * 20;
  if (f.state === 'block') {
    ctx.beginPath();
    ctx.moveTo(sx, shoulderY + 6);
    ctx.lineTo(frontX + dir * 6, shoulderY + 26);
    ctx.moveTo(sx, shoulderY + 6);
    ctx.lineTo(frontX + dir * 2, shoulderY - 2);
    ctx.stroke();
    // Guard shimmer.
    ctx.strokeStyle = 'rgba(180, 230, 255, 0.7)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(frontX + dir * 10, shoulderY + 12, 26, -1.2, 1.2);
    ctx.stroke();
    return;
  }
  if (f.state === 'attack' && f.attack) {
    const a = f.attack;
    const extended = attackInActiveWindow(a) || a.age >= a.startup;
    const reach = extended ? a.range * 0.85 : 26;
    const armY = a.key === 'heavy' ? shoulderY + 34 : shoulderY + 12;
    // Striking arm.
    ctx.beginPath();
    ctx.moveTo(sx, shoulderY + 6);
    ctx.lineTo(dir * reach, armY);
    ctx.stroke();
    ctx.fillStyle = d.skin;
    ctx.beginPath();
    ctx.arc(dir * reach, armY, 7, 0, Math.PI * 2);
    ctx.fill();
    if (a.key === 'special' && d.specialKind === 'dash') {
      ctx.fillStyle = 'rgba(255, 110, 20, 0.85)';
      ctx.beginPath();
      ctx.arc(dir * (reach + 6), armY, 13 + Math.sin(time * 0.4) * 3, 0, Math.PI * 2);
      ctx.fill();
    }
    // Rear arm tucked.
    ctx.beginPath();
    ctx.moveTo(sx, shoulderY + 6);
    ctx.lineTo(-dir * 8, shoulderY + 26);
    ctx.stroke();
    return;
  }
  if (f.state === 'hit') {
    ctx.beginPath();
    ctx.moveTo(sx, shoulderY + 6);
    ctx.lineTo(-dir * 18, shoulderY - 6);
    ctx.moveTo(sx, shoulderY + 6);
    ctx.lineTo(-dir * 14, shoulderY + 30);
    ctx.stroke();
    return;
  }
  if (f.state === 'win') {
    ctx.beginPath();
    ctx.moveTo(sx, shoulderY + 6);
    ctx.lineTo(dir * 8, shoulderY - 26);
    ctx.moveTo(sx, shoulderY + 6);
    ctx.lineTo(-dir * 6, shoulderY - 22);
    ctx.stroke();
    return;
  }
  // Idle / walk guard.
  const sway = Math.sin(time * 0.08 + f.side * 2) * 3;
  ctx.beginPath();
  ctx.moveTo(sx, shoulderY + 6);
  ctx.lineTo(frontX, shoulderY + 18 + sway);
  ctx.moveTo(sx, shoulderY + 6);
  ctx.lineTo(frontX - dir * 6, shoulderY + 30 - sway);
  ctx.stroke();
}

/** drawSpark renders one hit spark: a starburst plus flying embers. */
export function drawSpark(ctx, s) {
  const life = s.life / s.maxLife;
  ctx.save();
  ctx.globalAlpha = life;
  ctx.translate(s.x, s.y);
  ctx.strokeStyle = s.color;
  ctx.lineWidth = 3;
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2 + s.seed;
    const r = 10 + (1 - life) * 26;
    ctx.beginPath();
    ctx.moveTo(Math.cos(ang) * 4, Math.sin(ang) * 4);
    ctx.lineTo(Math.cos(ang) * r, Math.sin(ang) * r);
    ctx.stroke();
  }
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(0, 0, 5 * life + 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** drawProjectile renders Tide's travelling water wave. */
export function drawProjectile(ctx, p, time) {
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.fillStyle = 'rgba(60, 200, 240, 0.9)';
  ctx.beginPath();
  for (let i = 0; i < 3; i++) {
    const yy = Math.sin(time * 0.5 + i * 1.4) * 8;
    ctx.ellipse(-20 + i * 18, yy, 16, 12, 0, 0, Math.PI * 2);
  }
  ctx.fill();
  ctx.fillStyle = '#dff8ff';
  ctx.beginPath();
  ctx.arc(6, -4, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** drawHUD draws health bars, names, timer, round pips and meters. */
export function drawHUD(ctx, w, p1, p2, timer, phase) {
  const barW = 470;
  const barH = 26;
  const y = 22;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';

  // P1 health bar (drains right to left from the centre).
  drawHealthBar(ctx, 40, y, barW, barH, p1.hp / p1.maxHp, '#ff5a1f', false);
  drawHealthBar(ctx, w - 40 - barW, y, barW, barH, p2.hp / p2.maxHp, '#19b8d6', true);

  ctx.font = 'bold 22px Arial, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = 'rgba(0,0,0,0.6)';
  ctx.lineWidth = 4;
  ctx.strokeText(p1.def.name, 44, y + barH + 26);
  ctx.fillText(p1.def.name, 44, y + barH + 26);
  ctx.textAlign = 'right';
  ctx.strokeText(p2.def.name, w - 44, y + barH + 26);
  ctx.fillText(p2.def.name, w - 44, y + barH + 26);
  ctx.textAlign = 'left';

  // Round pips under each name.
  for (let i = 0; i < 2; i++) {
    ctx.fillStyle = i < p1.roundsWon ? '#ffd23e' : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(52 + i * 24, y + barH + 44, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = i < p2.roundsWon ? '#ffd23e' : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(w - 52 - i * 24, y + barH + 44, 8, 0, Math.PI * 2);
    ctx.fill();
  }

  // Timer in the middle.
  ctx.fillStyle = '#1c1030';
  ctx.beginPath();
  ctx.arc(w / 2, y + barH / 2 + 4, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffd23e';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(Math.max(0, Math.ceil(timer))), w / 2, y + barH / 2 + 15);
  ctx.textAlign = 'left';

  // Meter bars at the bottom.
  drawMeter(ctx, 40, 664, barW, 12, p1.meter, p1.def.body);
  drawMeter(ctx, w - 40 - barW, 664, barW, 12, p2.meter, p2.def.body);
  ctx.font = 'bold 13px Arial, sans-serif';
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText('METER — H for ' + p1.def.specialName, 40, 690);
  ctx.textAlign = 'right';
  ctx.fillText('METER — / for ' + p2.def.specialName, w - 40, 690);
  ctx.textAlign = 'left';

  // Controls strip.
  ctx.font = '13px Arial, sans-serif';
  ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.textAlign = 'center';
  ctx.fillText('P1  A/D move · W jump · S block · F punch · G kick · H special      P2  ←/→ move · ↑ jump · ↓ block · , punch · . kick · / special      M mute', w / 2, 712);
  ctx.textAlign = 'left';
}

/** drawHealthBar draws one health bar with a damage ghost trailing behind. */
function drawHealthBar(ctx, x, y, w, h, frac, color, flip) {
  ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
  ctx.fillRect(x - 3, y - 3, w + 6, h + 6);
  ctx.fillStyle = '#3d0a0a';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = color;
  const fw = Math.max(0, w * frac);
  if (flip) ctx.fillRect(x + w - fw, y, fw, h);
  else ctx.fillRect(x, y, fw, h);
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.fillRect(x, y, w, 3);
}

/** drawMeter draws a special-meter bar that fills as you land hits. */
function drawMeter(ctx, x, y, w, h, meter, color) {
  ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
  ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
  ctx.fillStyle = '#222233';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = color;
  ctx.fillRect(x, y, (w * Math.min(100, meter)) / 100, h);
  if (meter >= 50) {
    ctx.fillStyle = '#ffd23e';
    ctx.fillRect(x + w / 2 - 1, y - 2, 2, h + 4);
  }
}

/** drawCenterBanner draws a big centred banner such as ROUND 1 or K.O. */
export function drawCenterBanner(ctx, w, h, text, sub, color) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = 'bold 84px Arial, sans-serif';
  ctx.lineWidth = 10;
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.75)';
  ctx.strokeText(text, w / 2, h / 2 - 20);
  ctx.fillStyle = color || '#ffd23e';
  ctx.fillText(text, w / 2, h / 2 - 20);
  if (sub) {
    ctx.font = 'bold 26px Arial, sans-serif';
    ctx.lineWidth = 6;
    ctx.strokeText(sub, w / 2, h / 2 + 30);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(sub, w / 2, h / 2 + 30);
  }
  ctx.restore();
}

/** drawTitleScreen draws the title, fighter cards and start prompt. */
export function drawTitleScreen(ctx, w, h, time) {
  ctx.fillStyle = 'rgba(20, 8, 40, 0.55)';
  ctx.fillRect(0, 0, w, h);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = 'bold 76px Arial, sans-serif';
  ctx.lineWidth = 10;
  ctx.strokeStyle = 'rgba(0,0,0,0.7)';
  ctx.strokeText('EMBER  vs  TIDE', w / 2, 150);
  const grad = ctx.createLinearGradient(0, 90, 0, 160);
  grad.addColorStop(0, '#ffd23e');
  grad.addColorStop(0.5, '#ff7a1a');
  grad.addColorStop(1, '#19b8d6');
  ctx.fillStyle = grad;
  ctx.fillText('EMBER  vs  TIDE', w / 2, 150);
  ctx.font = 'bold 26px Arial, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('CLASH OF THE TWO CURRENTS — a two-player fighting game', w / 2, 196);
  ctx.font = '18px Arial, sans-serif';
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText('Best of 3 rounds · 60 seconds a round · first to 2 round wins takes the match', w / 2, 228);

  // Fighter cards.
  drawTitleCard(ctx, 300, 300, '#ff7a1a', 'EMBER', 'Flame Brawler', 'Fast jabs · Ember Burst dash', 'P1 — A/D W/S · F G H');
  drawTitleCard(ctx, 980, 300, '#19b8d6', 'TIDE', 'Water Guardian', 'Long sweep · Tidal Wave shot', 'P2 — Arrows · , . /');

  const pulse = 0.6 + Math.sin(time * 0.12) * 0.4;
  ctx.globalAlpha = pulse;
  ctx.font = 'bold 30px Arial, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('CLICK OR PRESS ANY KEY TO FIGHT', w / 2, 560);
  ctx.globalAlpha = 1;
  ctx.font = '15px Arial, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.fillText('Block with S / ↓ — a blocked hit still chips a little. Land hits to fill your meter, then spend 50 on your special.', w / 2, 596);
  ctx.restore();
}

/** drawTitleCard draws one fighter's card on the title screen. */
function drawTitleCard(ctx, cx, cy, color, name, title, moves, controls) {
  ctx.save();
  ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
  ctx.fillRect(cx - 170, cy - 60, 340, 150);
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  ctx.strokeRect(cx - 170, cy - 60, 340, 150);
  ctx.textAlign = 'center';
  ctx.fillStyle = color;
  ctx.font = 'bold 34px Arial, sans-serif';
  ctx.fillText(name, cx, cy - 14);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 18px Arial, sans-serif';
  ctx.fillText(title, cx, cy + 14);
  ctx.font = '15px Arial, sans-serif';
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText(moves, cx, cy + 42);
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillText(controls, cx, cy + 68);
  ctx.restore();
}

/** drawRematchButton draws the rematch button shown after a match ends. */
export function drawRematchButton(ctx, w, h) {
  ctx.save();
  ctx.fillStyle = '#ffd23e';
  ctx.fillRect(w / 2 - 130, h / 2 + 70, 260, 54);
  ctx.strokeStyle = '#7a4a00';
  ctx.lineWidth = 3;
  ctx.strokeRect(w / 2 - 130, h / 2 + 70, 260, 54);
  ctx.fillStyle = '#3a1c00';
  ctx.font = 'bold 24px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('REMATCH  (R)', w / 2, h / 2 + 105);
  ctx.restore();
  return { x: w / 2 - 130, y: h / 2 + 70, w: 260, h: 54 };
}
