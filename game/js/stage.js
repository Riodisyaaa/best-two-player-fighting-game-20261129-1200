// stage.js — the arena: Emberfall Pier at sunset. A warm gradient sky, a low
// sun, drifting clouds, distant cliffs and a wooden pier floor with two
// braziers. The stage stays calm and dark at the edges so the fighters read.
export function drawStage(ctx, w, h, groundY, time) {
  // Sunset sky.
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#2b1a4e');
  sky.addColorStop(0.45, '#7a2d5e');
  sky.addColorStop(0.75, '#e2603a');
  sky.addColorStop(1, '#ffb347');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // Low sun with a glow.
  const sunX = w * 0.5;
  const sunY = 210;
  const glow = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 190);
  glow.addColorStop(0, 'rgba(255, 236, 170, 0.95)');
  glow.addColorStop(0.35, 'rgba(255, 180, 90, 0.55)');
  glow.addColorStop(1, 'rgba(255, 150, 60, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 200, sunY - 200, 400, 400);
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath();
  ctx.arc(sunX, sunY, 52, 0, Math.PI * 2);
  ctx.fill();

  // Drifting clouds.
  ctx.fillStyle = 'rgba(255, 210, 180, 0.35)';
  for (let i = 0; i < 4; i++) {
    const cx = ((i * 340 + time * 0.12) % (w + 260)) - 130;
    const cy = 70 + i * 34;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 90, 16, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 55, cy + 6, 60, 12, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Distant cliffs, dark silhouettes.
  ctx.fillStyle = '#3a2350';
  ctx.beginPath();
  ctx.moveTo(0, 430);
  ctx.lineTo(120, 330);
  ctx.lineTo(260, 420);
  ctx.lineTo(420, 350);
  ctx.lineTo(560, 430);
  ctx.lineTo(w, 380);
  ctx.lineTo(w, 470);
  ctx.lineTo(0, 470);
  ctx.closePath();
  ctx.fill();

  // Sea band.
  const sea = ctx.createLinearGradient(0, 470, 0, groundY + 30);
  sea.addColorStop(0, '#274b6d');
  sea.addColorStop(1, '#12283e');
  ctx.fillStyle = sea;
  ctx.fillRect(0, 470, w, groundY + 30 - 470);
  ctx.strokeStyle = 'rgba(255, 220, 160, 0.35)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 5; i++) {
    const yy = 490 + i * 22;
    const off = Math.sin(time * 0.02 + i * 2.1) * 14;
    ctx.beginPath();
    ctx.moveTo(60 + off, yy);
    ctx.lineTo(240 + off, yy);
    ctx.moveTo(w - 260 + off, yy + 8);
    ctx.lineTo(w - 80 + off, yy + 8);
    ctx.stroke();
  }

  // Wooden pier floor.
  ctx.fillStyle = '#5a3a22';
  ctx.fillRect(0, groundY, w, h - groundY);
  ctx.fillStyle = '#6d4729';
  for (let x = 0; x < w; x += 86) {
    ctx.fillRect(x, groundY, 80, 14);
  }
  ctx.fillStyle = '#4a2e1a';
  ctx.fillRect(0, groundY, w, 5);
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 2;
  for (let x = 43; x < w; x += 86) {
    ctx.beginPath();
    ctx.moveTo(x, groundY + 5);
    ctx.lineTo(x, h);
    ctx.stroke();
  }

  // Braziers at both ends, with a flickering flame.
  drawBrazier(ctx, 70, groundY, time, 0);
  drawBrazier(ctx, w - 70, groundY, time, 1.7);
}

/** drawBrazier draws one fire bowl on a post at the pier's edge. */
export function drawBrazier(ctx, x, groundY, time, phase) {
  ctx.fillStyle = '#3a2412';
  ctx.fillRect(x - 5, groundY - 52, 10, 52);
  ctx.fillStyle = '#2c1a0c';
  ctx.beginPath();
  ctx.moveTo(x - 26, groundY - 52);
  ctx.lineTo(x + 26, groundY - 52);
  ctx.lineTo(x + 16, groundY - 38);
  ctx.lineTo(x - 16, groundY - 38);
  ctx.closePath();
  ctx.fill();
  const flick = Math.sin(time * 0.25 + phase) * 4;
  const flame = ctx.createRadialGradient(x, groundY - 66, 2, x, groundY - 66, 30);
  flame.addColorStop(0, 'rgba(255, 240, 150, 0.95)');
  flame.addColorStop(0.5, 'rgba(255, 130, 30, 0.8)');
  flame.addColorStop(1, 'rgba(255, 60, 0, 0)');
  ctx.fillStyle = flame;
  ctx.beginPath();
  ctx.ellipse(x, groundY - 62 + flick * 0.4, 16, 26 + flick, 0, 0, Math.PI * 2);
  ctx.fill();
}
