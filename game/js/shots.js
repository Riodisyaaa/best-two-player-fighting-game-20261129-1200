// shots.js — deterministic staged scenes for the screenshots, driven by the
// URL query: ?shot=start | fight | special | ko, with &seed=.
// Each scene sets exact positions, health, meter and poses, so every render
// of the same URL looks the same. The main loop freezes while a shot is set.
import { MOVES } from './moves.js';
import { mulberry32 } from './random.js';

/** applyShot stages one of the four screenshot scenes on the game. */
export function applyShot(game, shot, seed) {
  const rng = mulberry32(seed || 1);
  game.rng = rng;
  const p1 = game.p1;
  const p2 = game.p2;
  // Common reset: both fighters on their marks, facing each other.
  p1.x = 470;
  p2.x = 810;
  p1.y = 620;
  p2.y = 620;
  p1.facing = 1;
  p2.facing = -1;
  p1.hp = 100;
  p2.hp = 100;
  p1.meter = 0;
  p2.meter = 0;
  p1.roundsWon = 0;
  p2.roundsWon = 0;
  p1.state = 'idle';
  p2.state = 'idle';
  p1.attack = null;
  p2.attack = null;
  p1.vx = 0;
  p2.vx = 0;
  p1.flash = 0;
  p2.flash = 0;
  game.sparks = [];
  game.projectiles = [];
  game.timer = 60;
  game.banner = null;
  game.bannerTimer = 0;

  if (shot === 'start') {
    game.phase = 'title';
    game.time = 40;
    return;
  }

  if (shot === 'fight') {
    // Mid-fight: both hurt, Ember's jab landing on Tide with a spark burst.
    game.phase = 'fight';
    game.timer = 41;
    p1.hp = 62;
    p2.hp = 48;
    p1.meter = 34;
    p2.meter = 58;
    p1.x = 560;
    p2.x = 648;
    p1.state = 'attack';
    p1.attack = { ...MOVES.jab, range: 66, age: MOVES.jab.startup + 1 };
    p2.state = 'hit';
    p2.stateTimer = 2;
    p2.flash = 0;
    p2.vx = 3;
    addShotSpark(game, 632, 505, '#ffb347');
    addShotSpark(game, 640, 498, '#ffffff');
    return;
  }

  if (shot === 'special') {
    // Ember's special dashing in while Tide blocks, sparks on the guard.
    game.phase = 'fight';
    game.timer = 33;
    p1.hp = 78;
    p2.hp = 55;
    p1.meter = 50;
    p2.meter = 71;
    p1.x = 560;
    p2.x = 700;
    p1.state = 'attack';
    p1.attack = { ...MOVES.special, range: 150, age: MOVES.special.startup + 1 };
    p2.state = 'block';
    p2.blocking = true;
    addShotSpark(game, 672, 495, '#9fd8ff');
    addShotSpark(game, 680, 510, '#ffb347');
    return;
  }

  if (shot === 'ko') {
    // The round is over: Tide is down, Ember stands in her win pose.
    game.phase = 'matchEnd';
    game.timer = 0;
    p1.hp = 44;
    p2.hp = 0;
    p1.meter = 12;
    p2.meter = 20;
    p1.roundsWon = 2;
    p2.roundsWon = 0;
    p1.x = 470;
    p2.x = 830;
    p1.state = 'win';
    p2.state = 'ko';
    p2.koLaid = true;
    game.banner = 'EMBER WINS';
    game.bannerTimer = 9999;
    return;
  }

  // Unknown shot: fall back to the title.
  game.phase = 'title';
}

/** addShotSpark adds one long-lived spark so it survives the render wait. */
function addShotSpark(game, x, y, color) {
  for (let i = 0; i < 5; i++) {
    game.sparks.push({
      x: x + (game.rng() - 0.5) * 20,
      y: y + (game.rng() - 0.5) * 20,
      life: 99999,
      maxLife: 99999,
      color,
      seed: game.rng() * Math.PI * 2,
    });
  }
}
