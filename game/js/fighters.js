// fighters.js — the two fighters: their look, stats and per-fighter state.
// Ember, the flame brawler: quick, short reach, rushes in.
// Tide, the water guardian: taller, slower, long reach and a wave projectile.
export const FIGHTERS = {
  ember: {
    id: 'ember',
    name: 'EMBER',
    title: 'Flame Brawler',
    body: '#ff7a1a',
    bodyDark: '#c33d00',
    trim: '#ffd23e',
    hair: '#ff3d00',
    skin: '#f2b27d',
    height: 185,
    width: 56,
    walkSpeed: 4.6,
    jumpSpeed: 15,
    jabRange: 66,
    heavyRange: 92,
    specialKind: 'dash',
    specialName: 'Ember Burst',
    specialRange: 150,
  },
  tide: {
    id: 'tide',
    name: 'TIDE',
    title: 'Water Guardian',
    body: '#1fb6c9',
    bodyDark: '#0b5f7a',
    trim: '#b8f1ff',
    hair: '#0e7fa8',
    skin: '#cfe8ef',
    height: 205,
    width: 62,
    walkSpeed: 3.9,
    jumpSpeed: 14,
    jabRange: 78,
    heavyRange: 118,
    specialKind: 'wave',
    specialName: 'Tidal Wave',
    specialRange: 120,
  },
};

/** createFighter builds the live combat state for one side of the match. */
export function createFighter(def, side, groundY) {
  const startX = side === 1 ? 380 : 900;
  return {
    def,
    side,
    x: startX,
    y: groundY,
    vx: 0,
    vy: 0,
    facing: side === 1 ? 1 : -1,
    hp: 100,
    maxHp: 100,
    meter: 0,
    state: 'idle', // idle | walk | jump | attack | block | hit | ko | win
    stateTimer: 0,
    attack: null, // active move record while attacking
    attackHasHit: false,
    blocking: false,
    onGround: true,
    roundsWon: 0,
    walkPhase: 0,
    flash: 0,
    koLaid: false,
  };
}

/** resetFighter puts a fighter back at their start mark for a new round. */
export function resetFighter(f, groundY) {
  f.x = f.side === 1 ? 380 : 900;
  f.y = groundY;
  f.vx = 0;
  f.vy = 0;
  f.facing = f.side === 1 ? 1 : -1;
  f.hp = f.maxHp;
  f.meter = 0;
  f.state = 'idle';
  f.stateTimer = 0;
  f.attack = null;
  f.attackHasHit = false;
  f.blocking = false;
  f.onGround = true;
  f.flash = 0;
  f.koLaid = false;
}
