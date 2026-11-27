// Keyboard and pointer input. Held keys give a steering direction; one-shot
// presses (jump, slide, hide, start, restart, pause, mute) are queued as bit
// flags and taken once by the loop, so a press between two frames is never
// lost and never counted twice. A mouse click or tap jumps, like Space.
export const ACTION_JUMP = 1;
export const ACTION_SLIDE = 2;
export const ACTION_HIDE = 4;
export const ACTION_CONFIRM = 8;
export const ACTION_PAUSE = 16;
export const ACTION_MUTE = 32;

const JUMP = new Set(['Space', 'ArrowUp', 'KeyW']);
const SLIDE = new Set(['ArrowDown', 'KeyS']);
const HIDE = new Set(['KeyH']);
const CONFIRM = new Set(['Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);
const MUTE = new Set(['KeyM']);

export function createInput(target) {
  let actions = 0;
  let slideHeld = false;

  function press(code, repeat) {
    if (repeat) return;
    if (JUMP.has(code)) actions |= ACTION_JUMP | ACTION_CONFIRM;
    else if (SLIDE.has(code)) actions |= ACTION_SLIDE;
    else if (HIDE.has(code)) actions |= ACTION_HIDE;
    else if (CONFIRM.has(code)) actions |= ACTION_CONFIRM;
    else if (PAUSE.has(code)) actions |= ACTION_PAUSE;
    else if (MUTE.has(code)) actions |= ACTION_MUTE;
  }

  window.addEventListener('keydown', (event) => {
    if (JUMP.has(event.code) || SLIDE.has(event.code) || HIDE.has(event.code) ||
        CONFIRM.has(event.code) || PAUSE.has(event.code) || MUTE.has(event.code)) {
      event.preventDefault();
    }
    if (SLIDE.has(event.code)) slideHeld = true;
    press(event.code, event.repeat);
  });
  window.addEventListener('keyup', (event) => {
    if (SLIDE.has(event.code)) slideHeld = false;
  });
  // A key released while the tab is hidden never sends keyup: let go on blur.
  window.addEventListener('blur', () => {
    slideHeld = false;
  });
  // Click or tap: jump while playing, confirm on the title and end screens.
  target.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    actions |= ACTION_JUMP | ACTION_CONFIRM;
  });

  return {
    /** True while the slide key is held down. */
    slideHeld() {
      return slideHeld;
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
