export const input = {
  x: 0,
  z: 0,
  fire: false,
  tap: false
};
const keys = new Set();
let drag = null,
  shot = null;
export function reset() {
  keys.clear();
  drag = shot = null;
  input.x = input.z = 0;
  input.fire = input.tap = false;
  document.querySelector('#stick')?.remove();
}
export function bind(canvas, active, pause) {
  window.addEventListener('keydown', e => {
    if (!active()) return;
    if (e.code === 'Escape') {
      pause();
      return;
    }
    if (e.code === 'Space') {
      e.preventDefault();
      if (!e.repeat) input.tap = true;
    }
    keys.add(e.code);
  });
  window.addEventListener('keyup', e => keys.delete(e.code));
  window.addEventListener('pointerdown', e => {
    if (!active()) return;
    let fire = e.target.closest('#fire');
    if (!fire && e.target !== canvas) return;
    e.preventDefault();
    e.target.setPointerCapture(e.pointerId);
    if (fire || e.button === 2) {
      shot = e.pointerId;
      input.tap = true;
      return;
    }
    if (drag) return;
    drag = e;
    document.querySelector('#ui').insertAdjacentHTML('beforeend', '<div id="stick" style="left:' + e.clientX + 'px;top:' + e.clientY + 'px"><i></i></div>');
  });
  window.addEventListener('pointermove', e => {
    if (drag?.pointerId !== e.pointerId) return;
    let x = e.clientX - drag.clientX,
      z = e.clientY - drag.clientY,
      n = Math.max(45, Math.hypot(x, z));
    input.x = x / n;
    input.z = z / n;
    document.querySelector('#stick i').style.transform = 'translate(' + input.x * 38 + 'px,' + input.z * 38 + 'px)';
  });
  for (let name of ['pointerup', 'pointercancel', 'lostpointercapture']) window.addEventListener(name, e => {
    if (e.pointerId === shot) shot = null;
    if (drag?.pointerId === e.pointerId) {
      drag = null;
      document.querySelector('#stick')?.remove();
      input.x = input.z = 0;
    }
  });
  document.oncontextmenu = e => e.preventDefault();
  document.addEventListener('gesturestart', e => e.preventDefault(), {
    passive: false
  });
}
export function read() {
  const down = (a, b) => Number(keys.has('Key' + a) || keys.has('Arrow' + b));
  if (!drag) {
    input.x = down('D', 'Right') - down('A', 'Left');
    input.z = down('S', 'Down') - down('W', 'Up');
  }
  input.fire = keys.has('Space') || shot !== null || input.tap;
  input.tap = false;
  return input;
}
