// Input for Neon Nova Pinball: keyboard and mouse, both driving the same
// three actions (left flipper, right flipper, plunger). The world reads a
// plain input snapshot each step; this module only fills it in.
export function createInput() {
  const keys = new Set();
  const input = {
    left: false,
    right: false,
    plungerHold: false,
    plungerTap: false,
    anyKey: false,
  };

  function leftKey(code) {
    return code === 'KeyZ' || code === 'ArrowLeft' || code === 'ShiftLeft';
  }
  function rightKey(code) {
    return code === 'Slash' || code === 'ArrowRight' || code === 'ShiftRight';
  }

  function onKeyDown(event) {
    if (event.repeat) return;
    keys.add(event.code);
    if (leftKey(event.code)) input.left = true;
    if (rightKey(event.code)) input.right = true;
    if (event.code === 'Space') {
      input.plungerHold = true;
      input.anyKey = true;
      event.preventDefault();
    }
    if (event.code === 'KeyP') input.pause = true;
    if (event.code === 'KeyM') input.mute = true;
    if (event.code === 'Enter') input.anyKey = true;
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.code)) {
      event.preventDefault();
    }
  }

  function onKeyUp(event) {
    keys.delete(event.code);
    if (leftKey(event.code)) input.left = false;
    if (rightKey(event.code)) input.right = false;
    if (event.code === 'Space') {
      input.plungerHold = false;
      input.plungerTap = true;
    }
  }

  function onPointerDown(event, rect) {
    const x = event.clientX - rect.left;
    input.anyKey = true;
    // Left half of the table: left flipper. Right half: right flipper.
    // The plunger lane: press and hold to charge.
    if (x > rect.width * 0.82) {
      input.plungerHold = true;
    } else if (x < rect.width / 2) {
      input.left = true;
    } else {
      input.right = true;
    }
  }

  function onPointerUp(event, rect) {
    const x = event.clientX - rect.left;
    if (x > rect.width * 0.82) {
      input.plungerHold = false;
      input.plungerTap = true;
    } else if (x < rect.width / 2) {
      input.left = false;
    } else {
      input.right = false;
    }
  }

  function attach(canvas) {
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    canvas.addEventListener('pointerdown', (e) => onPointerDown(e, canvas.getBoundingClientRect()));
    window.addEventListener('pointerup', (e) => onPointerUp(e, canvas.getBoundingClientRect()));
  }

  function consumeTap() {
    const tap = input.plungerTap;
    input.plungerTap = false;
    return tap;
  }

  function consumeAnyKey() {
    const k = input.anyKey;
    input.anyKey = false;
    return k;
  }

  return { input, attach, consumeTap, consumeAnyKey, keys };
}
