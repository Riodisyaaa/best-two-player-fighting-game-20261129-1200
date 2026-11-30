// game.js — the match itself: the loop, physics, combat resolution, rounds,
// hit-stop, knockback, meter, projectiles and the KO slow-mo.
import { FIGHTERS, createFighter, resetFighter } from './fighters.js';
import { MOVES, startAttack, attackInActiveWindow, attackTotalFrames } from './moves.js';
import { createInput, createMouse, clickedInside } from './input.js';
import { SoundFX } from './audio.js';
import { drawStage } from './stage.js';
import {
  drawFighter, drawSpark, drawProjectile, drawHUD,
  drawCenterBanner, drawTitleScreen, drawRematchButton,
} from './render.js';
import { applyShot } from './shots.js';
import { mulberry32 } from './random.js';

export const GAME_WIDTH = 1280;
export const GAME_HEIGHT = 720;
export const GROUND_Y = 620;
export const ROUND_TIME = 60;
export const ROUNDS_TO_WIN = 2;
const ARENA_LEFT = 90;
const ARENA_RIGHT = 1190;
const GRAVITY = 0.9;

/** mulberry32 is re-exported here for the staged scenes. */
export { mulberry32 };

/** createGame builds the whole match state around a canvas. */
export function createGame(canvas) {
  const ctx = canvas.getContext('2d');
  const input = createInput();
  input.attach();
  const mouse = createMouse(canvas);
  const sfx = new SoundFX();
  const game = {
    canvas,
    ctx,
    input,
    mouse,
    sfx,
    phase: 'title', // title | intro | fight | roundEnd | matchEnd
    phaseTimer: 0,
    p1: createFighter(FIGHTERS.ember, 1, GROUND_Y),
    p2: createFighter(FIGHTERS.tide, 2, GROUND_Y),
    timer: ROUND_TIME,
    round: 1,
    hitstop: 0,
    slowmo: 0,
    sparks: [],
    projectiles: [],
    banner: null,
    bannerTimer: 0,
    time: 0,
    rematchRect: { x: -999, y: -999, w: 1, h: 1 },
    shotMode: null,
    rng: mulberry32(1),
  };
  return game;
}

/** startMatch resets both fighters and opens round one. */
export function startMatch(game) {
  game.p1.roundsWon = 0;
  game.p2.roundsWon = 0;
  game.round = 1;
  startRound(game);
}

/** startRound resets positions and health and shows the round banner. */
export function startRound(game) {
  resetFighter(game.p1, GROUND_Y);
  resetFighter(game.p2, GROUND_Y);
  game.timer = ROUND_TIME;
  game.sparks = [];
  game.projectiles = [];
  game.hitstop = 0;
  game.slowmo = 0;
  game.phase = 'intro';
  game.phaseTimer = 0;
  game.banner = 'ROUND ' + game.round;
  game.bannerTimer = 70;
  game.sfx.roundBell();
}

/** endRound decides the round winner, awards the pip and moves on. */
export function endRound(game, winner) {
  const loser = winner === game.p1 ? game.p2 : game.p1;
  winner.roundsWon += 1;
  winner.state = 'win';
  winner.attack = null;
  loser.state = 'ko';
  loser.attack = null;
  loser.koLaid = true;
  game.sparks = [];
  game.projectiles = [];
  game.phase = 'roundEnd';
  game.phaseTimer = 0;
  game.banner = 'K.O.';
  game.bannerTimer = 90;
  game.slowmo = 40;
  game.sfx.koBoom();
  if (winner.roundsWon >= ROUNDS_TO_WIN) {
    game.phase = 'matchEnd';
    game.banner = winner.def.name + ' WINS';
    game.bannerTimer = 9999;
  }
}

/** spawnSparks bursts hit sparks at a contact point. */
export function spawnSparks(game, x, y, color, count) {
  for (let i = 0; i < count; i++) {
    game.sparks.push({
      x: x + (game.rng() - 0.5) * 24,
      y: y + (game.rng() - 0.5) * 24,
      life: 14 + game.rng() * 8,
      maxLife: 22,
      color,
      seed: game.rng() * Math.PI * 2,
    });
  }
}

/** tryHit checks one attacker's active frames against the defender. */
export function tryHit(game, attacker, defender) {
  const atk = attacker.attack;
  if (!atk || attacker.attackHasHit) return;
  if (!attackInActiveWindow(atk)) return;
  const reach = atk.range;
  const gap = Math.abs(defender.x - attacker.x) - 24;
  const verticalOk = Math.abs(defender.y - attacker.y) < 120;
  if (gap > reach || !verticalOk) return;
  const facingRight = attacker.facing === 1;
  const foeAhead = facingRight ? defender.x > attacker.x : defender.x < attacker.x;
  if (!foeAhead) return;

  attacker.attackHasHit = true;
  const blocked = defender.state === 'block' || (defender.blocking && defender.onGround);
  const dmg = blocked ? atk.chip : atk.damage;
  defender.hp = Math.max(0, defender.hp - dmg);
  attacker.meter = Math.min(100, attacker.meter + atk.meterGain);
  defender.meter = Math.min(100, defender.meter + 4);
  const sparkX = defender.x - defender.facing * 20;
  const sparkY = defender.y - defender.def.height * 0.6;
  const sparkColor = blocked ? '#9fd8ff' : attacker.def.id === 'ember' ? '#ffb347' : '#7fe3f5';
  spawnSparks(game, sparkX, sparkY, sparkColor, blocked ? 4 : 9);
  game.hitstop = atk.hitstop;
  if (blocked) {
    defender.state = 'block';
    defender.stateTimer = 0;
    defender.vx = attacker.facing * 2;
    game.sfx.blockTick();
  } else {
    defender.state = 'hit';
    defender.stateTimer = 0;
    defender.attack = null;
    defender.vx = attacker.facing * atk.knockback;
    defender.flash = 6;
    game.sfx.hit(atk.key !== 'jab');
  }
  if (defender.hp <= 0) {
    endRound(game, attacker);
  }
}

/** updateFighter steps one fighter: movement, jumping, blocking, attacks. */
export function updateFighter(game, f, foe, player) {
  const input = game.input;
  if (f.state === 'ko' || game.phase !== 'fight') {
    if (f.state === 'hit' || f.state === 'block') {
      f.stateTimer++;
      if (f.stateTimer > 14) { f.state = 'idle'; f.stateTimer = 0; }
    }
    return;
  }
  if (f.flash > 0) f.flash--;
  f.facing = foe.x >= f.x ? 1 : -1;

  if (f.state === 'hit') {
    f.stateTimer++;
    if (f.stateTimer > 14) { f.state = 'idle'; f.stateTimer = 0; }
  } else if (f.state === 'attack' && f.attack) {
    f.attack.age++;
    if (f.attack.age >= attackTotalFrames(f.attack)) {
      f.state = 'idle';
      f.attack = null;
      f.stateTimer = 0;
    }
  } else {
    // Blocking: hold back toward your own side, or the block key.
    const holdingBack = input.held(player, 'block');
    f.blocking = holdingBack && f.onGround;
    f.state = f.blocking ? 'block' : 'idle';

    if (!f.blocking) {
      let move = 0;
      if (input.held(player, 'left')) move -= 1;
      if (input.held(player, 'right')) move += 1;
      if (move !== 0) {
        f.state = 'walk';
        f.walkPhase += 0.35;
        f.x += move * f.def.walkSpeed;
      }
      if (input.tapped(player, 'jump') && f.onGround) {
        f.vy = -f.def.jumpSpeed;
        f.onGround = false;
        f.state = 'jump';
        game.sfx.jumpSound();
      }
      if (input.tapped(player, 'jab')) startAttack(f, 'jab');
      else if (input.tapped(player, 'heavy')) startAttack(f, 'heavy');
      else if (input.tapped(player, 'special')) {
        if (startAttack(f, 'special')) {
          game.sfx.specialWhoosh();
          if (f.def.specialKind === 'wave') {
            game.projectiles.push({
              x: f.x + f.facing * 50,
              y: f.y - f.def.height * 0.55,
              vx: f.facing * 11,
              owner: f,
              damage: 16,
              life: 90,
            });
          } else {
            f.vx = f.facing * 12;
          }
        }
      }
    }
  }

  // Gravity and floor.
  if (!f.onGround) {
    f.vy += GRAVITY;
    f.y += f.vy;
    if (f.y >= GROUND_Y) {
      f.y = GROUND_Y;
      f.vy = 0;
      f.onGround = true;
      if (f.state === 'jump') f.state = 'idle';
    }
  }
  // Horizontal velocity from knockback / dash, with friction.
  f.x += f.vx;
  f.vx *= 0.82;
  if (Math.abs(f.vx) < 0.1) f.vx = 0;
  // Keep inside the arena and stop the fighters overlapping.
  f.x = Math.max(ARENA_LEFT, Math.min(ARENA_RIGHT, f.x));
  const gap = 46;
  if (Math.abs(f.x - foe.x) < gap && Math.abs(f.y - foe.y) < 100) {
    if (f.x < foe.x) f.x = foe.x - gap;
    else f.x = foe.x + gap;
  }
}

/** updateProjectiles moves Tide's wave and checks it against the foe. */
export function updateProjectiles(game) {
  for (const p of game.projectiles) {
    p.x += p.vx;
    p.life--;
    const foe = p.owner === game.p1 ? game.p2 : game.p1;
    if (Math.abs(p.x - foe.x) < 44 && Math.abs(p.y - (foe.y - foe.def.height * 0.55)) < 80) {
      const blocked = foe.state === 'block';
      foe.hp = Math.max(0, foe.hp - (blocked ? 3 : p.damage));
      spawnSparks(game, p.x, p.y, '#7fe3f5', blocked ? 4 : 10);
      game.hitstop = blocked ? 3 : 7;
      if (!blocked) {
        foe.state = 'hit';
        foe.stateTimer = 0;
        foe.attack = null;
        foe.vx = p.vx > 0 ? 9 : -9;
        foe.flash = 6;
        game.sfx.hit(true);
      } else {
        game.sfx.blockTick();
      }
      p.life = 0;
      if (foe.hp <= 0) endRound(game, p.owner);
    }
  }
  game.projectiles = game.projectiles.filter((p) => p.life > 0 && p.x > 20 && p.x < 1260);
}

/** update steps the whole match one frame. */
export function update(game) {
  game.time++;
  if (game.hitstop > 0) {
    game.hitstop--;
    return;
  }
  // Staged screenshot scenes freeze the action so the render is exact.
  if (game.shotMode) {
    game.input.endFrame();
    game.mouse.clicked = false;
    return;
  }
  const slow = game.slowmo > 0;
  if (game.slowmo > 0) game.slowmo--;

  if (game.phase === 'title') {
    if (game.input.anyKeyTapped() || game.mouse.clicked) {
      game.mouse.clicked = false;
      game.sfx.ensure();
      startMatch(game);
    }
    return;
  }
  if (game.phase === 'intro') {
    game.phaseTimer++;
    game.bannerTimer--;
    if (game.phaseTimer > 75) {
      game.phase = 'fight';
      game.banner = 'FIGHT!';
      game.bannerTimer = 40;
    }
    return;
  }
  if (game.phase === 'fight') {
    if (game.bannerTimer > 0) game.bannerTimer--;
    game.timer -= slow ? 1 / 120 : 1 / 60;
    if (game.timer <= 0) {
      game.timer = 0;
      const winner = game.p1.hp === game.p2.hp
        ? (game.p1.meter >= game.p2.meter ? game.p1 : game.p2)
        : (game.p1.hp > game.p2.hp ? game.p1 : game.p2);
      endRound(game, winner);
      return;
    }
    updateFighter(game, game.p1, game.p2, 1);
    updateFighter(game, game.p2, game.p1, 2);
    tryHit(game, game.p1, game.p2);
    tryHit(game, game.p2, game.p1);
    updateProjectiles(game);
  } else if (game.phase === 'roundEnd') {
    game.phaseTimer++;
    if (game.bannerTimer > 0) game.bannerTimer--;
    if (game.phaseTimer > 130) {
      if (game.p1.roundsWon >= ROUNDS_TO_WIN || game.p2.roundsWon >= ROUNDS_TO_WIN) {
        game.phase = 'matchEnd';
        game.banner = (game.p1.roundsWon > game.p2.roundsWon ? game.p1 : game.p2).def.name + ' WINS';
        game.bannerTimer = 9999;
      } else {
        game.round++;
        startRound(game);
      }
    }
  } else if (game.phase === 'matchEnd') {
    if (game.input.tapped(1, 'jab') || game.input.anyKeyTapped()) {
      // Any key restarts only through the rematch button or R, to avoid
      // an accidental restart right after the final blow.
    }
    const rPressed = game.input.down.has('KeyR');
    if (rPressed || clickedInside(game.mouse, game.rematchRect.x, game.rematchRect.y, game.rematchRect.w, game.rematchRect.h)) {
      game.sfx.ensure();
      startMatch(game);
    }
  }
  game.input.endFrame();
  game.mouse.clicked = false;
}

/** render draws the current frame. */
export function render(game) {
  const { ctx } = game;
  drawStage(ctx, GAME_WIDTH, GAME_HEIGHT, GROUND_Y, game.time);
  for (const p of game.projectiles) {
    // Projectile drawn from render.js via the imported helper.
    drawProjectile(ctx, p, game.time);
  }
  drawFighter(ctx, game.p1, game.time);
  drawFighter(ctx, game.p2, game.time);
  for (const s of game.sparks) drawSpark(ctx, s);
  game.sparks = game.sparks.filter((s) => (s.life -= 1) > 0);
  drawHUD(ctx, GAME_WIDTH, game.p1, game.p2, game.timer, game.phase);

  if (game.phase === 'title') {
    drawTitleScreen(ctx, GAME_WIDTH, GAME_HEIGHT, game.time);
  } else if (game.banner && game.bannerTimer > 0) {
    const sub = game.phase === 'intro' ? 'First to 2 round wins' : game.phase === 'matchEnd' ? 'Press R or click REMATCH to play again' : '';
    drawCenterBanner(ctx, GAME_WIDTH, GAME_HEIGHT, game.banner, sub, game.banner === 'K.O.' ? '#ff3d2e' : '#ffd23e');
  }
  if (game.phase === 'matchEnd') {
    game.rematchRect = drawRematchButton(ctx, GAME_WIDTH, GAME_HEIGHT);
  } else {
    game.rematchRect = { x: -999, y: -999, w: 1, h: 1 };
  }
}

/** boot wires the game to the page and starts the loop. */
export function boot() {
  const canvas = document.getElementById('game');
  const game = createGame(canvas);
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  const seed = Number(params.get('seed') || '1');
  if (shot) {
    game.shotMode = shot;
    applyShot(game, shot, seed);
  }
  // Mute toggle.
  window.addEventListener('keydown', (e) => {
    if (e.code === 'KeyM') game.sfx.toggleMute();
  });
  let last = performance.now();
  let acc = 0;
  function frame(now) {
    const dt = Math.min(100, now - last);
    last = now;
    acc += dt;
    while (acc >= 1000 / 60) {
      update(game);
      acc -= 1000 / 60;
    }
    render(game);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  return game;
}
