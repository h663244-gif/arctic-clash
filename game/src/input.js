// Keyboard + mouse + touch input, normalised to the 1280×720 game canvas.
export function createInput(canvas) {
  const input = {
    up: false, down: false, left: false, right: false,
    shoot: false, shootQueued: false,
    aimX: 640, aimY: 360, clicked: false, clickX: 0, clickY: 0,
  };
  const keys = new Set();
  const update = () => {
    input.left = keys.has('ArrowLeft') || keys.has('a') || keys.has('A');
    input.right = keys.has('ArrowRight') || keys.has('d') || keys.has('D');
    input.up = keys.has('ArrowUp') || keys.has('w') || keys.has('W');
    input.down = keys.has('ArrowDown') || keys.has('s') || keys.has('S');
    input.shoot = keys.has(' ') || input.shootQueued;
  };
  window.addEventListener('keydown', (e) => {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '].includes(e.key)) e.preventDefault();
    keys.add(e.key);
    if (e.key === 'Enter') input.enterQueued = true;
    update();
  });
  window.addEventListener('keyup', (e) => { keys.delete(e.key); update(); });
  window.addEventListener('blur', () => { keys.clear(); update(); });

  const toGame = (cx, cy) => {
    const r = canvas.getBoundingClientRect();
    return { x: ((cx - r.left) / r.width) * 1280, y: ((cy - r.top) / r.height) * 720 };
  };
  const press = (x, y) => {
    input.aimX = x; input.aimY = y;
    input.shootQueued = true; input.clicked = true;
    input.clickX = x; input.clickY = y;
    update();
  };
  canvas.addEventListener('mousemove', (e) => {
    const p = toGame(e.clientX, e.clientY);
    input.aimX = p.x; input.aimY = p.y;
  });
  canvas.addEventListener('mousedown', (e) => {
    const p = toGame(e.clientX, e.clientY);
    press(p.x, p.y);
  });
  canvas.addEventListener('touchstart', (e) => {
    const t = e.changedTouches[0];
    const p = toGame(t.clientX, t.clientY);
    press(p.x, p.y);
  }, { passive: true });
  window.addEventListener('mouseup', () => { input.shootQueued = false; update(); });
  window.addEventListener('touchend', () => { input.shootQueued = false; update(); });
  input.consumeClick = () => {
    const c = input.clicked;
    input.clicked = false;
    return c ? { x: input.clickX, y: input.clickY } : null;
  };
  input.consumeEnter = () => {
    const e = !!input.enterQueued;
    input.enterQueued = false;
    return e;
  };
  input.clearShoot = () => { input.shootQueued = false; update(); };
  return input;
}
