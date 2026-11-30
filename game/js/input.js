// input.js — keyboard + mouse input for both players.
// P1: A/D move, W jump, S block, F jab, G heavy kick, H special.
// P2: Arrow keys move/jump/block, Comma jab, Period heavy, Slash special.
// Mouse: click to start, click the REMATCH button to play again.
export const PLAYER_KEYS = {
  1: {
    left: 'KeyA',
    right: 'KeyD',
    jump: 'KeyW',
    block: 'KeyS',
    jab: 'KeyF',
    heavy: 'KeyG',
    special: 'KeyH',
  },
  2: {
    left: 'ArrowLeft',
    right: 'ArrowRight',
    jump: 'ArrowUp',
    block: 'ArrowDown',
    jab: 'Comma',
    heavy: 'Period',
    special: 'Slash',
  },
};

/** createInput tracks pressed keys and edge-triggered presses per player. */
export function createInput() {
  const down = new Set();
  const pressed = new Set();
  const listeners = [];
  return {
    down,
    pressed,
    attach() {
      const kd = (e) => {
        if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) e.preventDefault();
        if (!down.has(e.code)) pressed.add(e.code);
        down.add(e.code);
      };
      const ku = (e) => down.delete(e.code);
      const bl = () => { down.clear(); pressed.clear(); };
      window.addEventListener('keydown', kd);
      window.addEventListener('keyup', ku);
      window.addEventListener('blur', bl);
      listeners.push(['keydown', kd], ['keyup', ku], ['blur', bl]);
    },
    /** held returns true while a player's mapped key is down. */
    held(player, action) {
      return down.has(PLAYER_KEYS[player][action]);
    },
    /** tapped returns true once for a fresh key press, then consumes it. */
    tapped(player, action) {
      const code = PLAYER_KEYS[player][action];
      if (pressed.has(code)) {
        pressed.delete(code);
        return true;
      }
      return false;
    },
    /** anyKeyTapped consumes any fresh key press (used to leave the title). */
    anyKeyTapped() {
      if (pressed.size > 0) {
        pressed.clear();
        return true;
      }
      return false;
    },
    /** endFrame clears this frame's edge presses. */
    endFrame() {
      pressed.clear();
    },
  };
}

/** createMouse tracks clicks inside the canvas, in canvas coordinates. */
export function createMouse(canvas) {
  const mouse = { x: -1, y: -1, clicked: false };
  canvas.addEventListener('mousedown', (e) => {
    const rect = canvas.getBoundingClientRect();
    mouse.x = ((e.clientX - rect.left) / rect.width) * canvas.width;
    mouse.y = ((e.clientY - rect.top) / rect.height) * canvas.height;
    mouse.clicked = true;
  });
  return mouse;
}

/** clickedInside reports a click inside a rectangle and consumes the click. */
export function clickedInside(mouse, x, y, w, h) {
  if (!mouse.clicked) return false;
  mouse.clicked = false;
  return mouse.x >= x && mouse.x <= x + w && mouse.y >= y && mouse.y <= y + h;
}
