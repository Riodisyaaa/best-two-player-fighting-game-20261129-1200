// moves.js — the move table. Every move has distinct reach, startup and
// recovery, so the match-up is about spacing and reading your opponent.
// Damage, knockback and meter gain are tuned per move.
export const MOVES = {
  jab: {
    key: 'jab',
    label: 'Light Punch',
    startup: 4,
    active: 3,
    recovery: 9,
    damage: 5,
    chip: 1,
    knockback: 3,
    meterGain: 8,
    hitstop: 3,
  },
  heavy: {
    key: 'heavy',
    label: 'Heavy Kick',
    startup: 11,
    active: 4,
    recovery: 18,
    damage: 10,
    chip: 2,
    knockback: 8,
    meterGain: 14,
    hitstop: 5,
  },
  special: {
    key: 'special',
    label: 'Special',
    startup: 15,
    active: 6,
    recovery: 24,
    damage: 16,
    chip: 3,
    knockback: 14,
    meterGain: 0,
    meterCost: 50,
    hitstop: 8,
  },
};

/** moveRange returns the reach of a move for a given fighter definition. */
export function moveRange(def, moveKey) {
  if (moveKey === 'jab') return def.jabRange;
  if (moveKey === 'heavy') return def.heavyRange;
  return def.specialRange;
}

/** startAttack begins a move on a fighter and returns false if it cannot start. */
export function startAttack(fighter, moveKey) {
  const move = MOVES[moveKey];
  if (!move) return false;
  if (fighter.state === 'attack' || fighter.state === 'hit' || fighter.state === 'ko') return false;
  if (moveKey === 'special' && fighter.meter < (move.meterCost || 0)) return false;
  if (moveKey === 'special') fighter.meter -= move.meterCost;
  fighter.state = 'attack';
  fighter.attack = { ...move, range: moveRange(fighter.def, moveKey), age: 0 };
  fighter.attackHasHit = false;
  fighter.stateTimer = 0;
  return true;
}

/** attackInActiveWindow is true while the move can connect with the foe. */
export function attackInActiveWindow(attack) {
  return attack.age >= attack.startup && attack.age < attack.startup + attack.active;
}

/** attackTotalFrames is the full length of a move, startup + active + recovery. */
export function attackTotalFrames(attack) {
  return attack.startup + attack.active + attack.recovery;
}
