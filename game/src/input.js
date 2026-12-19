// Keyboard and mouse input. Arrows/WASD fly, Shift/Ctrl throttle,
// Space drops water or the medicine crate, C swaps chase/cockpit camera.
export function makeInput(canvas) {
  const keys = new Set();
  const input = {
    roll: 0, pitch: 0, throttleUp: false, throttleDown: false, throttleSet: null,
    dropPressed: false, cameraPressed: false, hangarPressed: false,
    startPressed: false, pausePressed: false, mutePressed: false, digit: null,
  };
  addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    if (e.repeat) return;
    keys.add(e.code);
    if (e.code === 'Space') input.dropPressed = true;
    if (e.code === 'KeyC') input.cameraPressed = true;
    if (e.code === 'KeyH') input.hangarPressed = true;
    if (e.code === 'Enter') input.startPressed = true;
    if (e.code === 'KeyP') input.pausePressed = true;
    if (e.code === 'KeyM') input.mutePressed = true;
    if (/^Digit[1-9]$/.test(e.code)) input.digit = Number(e.code.slice(5));
  });
  addEventListener('keyup', (e) => keys.delete(e.code));
  let mouseDown = false, mouseX = 0, mouseY = 0;
  canvas.addEventListener('pointerdown', (e) => { mouseDown = true; mouseX = e.offsetX; mouseY = e.offsetY; input.startPressed = true; });
  addEventListener('pointerup', () => { mouseDown = false; });
  canvas.addEventListener('pointermove', (e) => { if (mouseDown) { mouseX = e.offsetX; mouseY = e.offsetY; } });
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    input.throttleSet = Math.max(0, Math.min(1, (input.throttleSet ?? 0.62) - Math.sign(e.deltaY) * 0.08));
  }, { passive: false });
  input.poll = function poll() {
    let roll = 0, pitch = 0;
    if (keys.has('ArrowLeft') || keys.has('KeyA')) roll -= 1;
    if (keys.has('ArrowRight') || keys.has('KeyD')) roll += 1;
    if (keys.has('ArrowUp') || keys.has('KeyW')) pitch += 1;
    if (keys.has('ArrowDown') || keys.has('KeyS')) pitch -= 1;
    if (mouseDown) {
      const r = canvas.getBoundingClientRect();
      roll += ((mouseX / r.width) - 0.5) * 2.2;
      pitch += (0.5 - (mouseY / r.height)) * 2.0;
    }
    input.roll = Math.max(-1, Math.min(1, roll));
    input.pitch = Math.max(-1, Math.min(1, pitch));
    input.throttleUp = keys.has('ShiftLeft') || keys.has('ShiftRight') || keys.has('KeyR');
    input.throttleDown = keys.has('ControlLeft') || keys.has('ControlRight') || keys.has('KeyF');
    return input;
  };
  input.consume = function consume() {
    const out = { ...input };
    input.dropPressed = input.cameraPressed = input.hangarPressed = false;
    input.startPressed = input.pausePressed = input.mutePressed = false;
    input.digit = null;
    return out;
  };
  return input;
}
