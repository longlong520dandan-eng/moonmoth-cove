// Unified mouse + keyboard input. The game listens for semantic actions:
// press (start charging / hook / reel), release, aim moves, and UI keys.

export function attachInput(canvas, viewW, viewH, handlers) {
  let pressHeld = false;

  function toView(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) / rect.width * viewW,
      y: (event.clientY - rect.top) / rect.height * viewH,
    };
  }

  canvas.addEventListener('pointermove', (event) => {
    const p = toView(event);
    handlers.onAim(p.x, p.y);
  });

  canvas.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    canvas.setPointerCapture(event.pointerId);
    const p = toView(event);
    handlers.onAim(p.x, p.y);
    if (!pressHeld) { pressHeld = true; handlers.onPress(); }
  });

  const releasePointer = (event) => {
    if (pressHeld) { pressHeld = false; handlers.onRelease(); }
  };
  canvas.addEventListener('pointerup', releasePointer);
  canvas.addEventListener('pointercancel', releasePointer);

  const KEY_ACTIONS = {
    KeyB: 'shop',
    KeyL: 'log',
    KeyH: 'help',
    KeyP: 'pause',
    KeyM: 'mute',
    KeyR: 'restart',
    Escape: 'close',
    Enter: 'confirm',
  };

  window.addEventListener('keydown', (event) => {
    if (event.code === 'Space') {
      event.preventDefault();
      if (!event.repeat && !pressHeld) { pressHeld = true; handlers.onPress(); }
      return;
    }
    if (event.code.startsWith('Arrow')) {
      event.preventDefault();
      const step = event.shiftKey ? 42 : 18;
      handlers.onAimNudge(
        event.code === 'ArrowLeft' ? -step : event.code === 'ArrowRight' ? step : 0,
        event.code === 'ArrowUp' ? -step * 0.5 : event.code === 'ArrowDown' ? step * 0.5 : 0,
      );
      return;
    }
    const action = KEY_ACTIONS[event.code];
    if (action && !event.repeat) handlers.onKey(action);
  });

  window.addEventListener('keyup', (event) => {
    if (event.code === 'Space' && pressHeld) {
      pressHeld = false;
      handlers.onRelease();
    }
  });

  return { isPressHeld: () => pressHeld };
}
