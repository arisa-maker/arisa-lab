// Gerakan mouse & touchpad untuk semua ruang 3D:
// - roda mouse / geser dua jari naik-turun / cubit touchpad (ctrl+wheel) -> zoom
// - geser dua jari kiri-kanan di touchpad -> onTurn(dx)
// - cubit dua jari di layar sentuh -> zoom
// Zoom diterapkan lewat fov kamera: fov = baseFov / zoom.
export function attachGestures(el, { min = 0.7, max = 2.4, onTurn } = {}) {
  let zoom = 1, tZoom = 1;
  const clamp = (v) => Math.min(max, Math.max(min, v));

  el.addEventListener(
    "wheel",
    (e) => {
      e.preventDefault();
      const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 400 : 1;
      const dx = e.deltaX * unit, dy = e.deltaY * unit;
      if (e.ctrlKey) {
        // Cubit di touchpad (browser mengirim wheel + ctrlKey)
        tZoom = clamp(tZoom * Math.exp(-dy * 0.01));
      } else if (onTurn && Math.abs(dx) > Math.abs(dy)) {
        onTurn(dx);
      } else {
        tZoom = clamp(tZoom * Math.exp(-dy * 0.0015));
      }
    },
    { passive: false }
  );

  // Cubit dua jari di layar sentuh
  const pts = new Map();
  let pinch = null;
  const dist = () => {
    const [a, b] = [...pts.values()];
    return Math.hypot(a.x - b.x, a.y - b.y);
  };
  el.addEventListener("pointerdown", (e) => {
    if (e.pointerType !== "touch") return;
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.size === 2) pinch = { d: dist(), z: tZoom };
  });
  el.addEventListener("pointermove", (e) => {
    if (!pts.has(e.pointerId)) return;
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinch && pts.size >= 2) tZoom = clamp(pinch.z * (dist() / Math.max(pinch.d, 1)));
  });
  const up = (e) => {
    pts.delete(e.pointerId);
    if (pts.size < 2) pinch = null;
  };
  for (const ev of ["pointerup", "pointercancel"]) el.addEventListener(ev, up);
  // Pointer capture bisa menahan event di elemen; dengarkan juga di window
  window.addEventListener("pointerup", up);

  return {
    // true selama dua jari menempel: seret satu jari diabaikan
    get pinching() { return pts.size >= 2; },
    get zoom() { return zoom; },
    reset() { tZoom = 1; },
    // Panggil tiap frame; mengembalikan true bila fov berubah
    apply(camera, baseFov) {
      zoom += (tZoom - zoom) * 0.15;
      if (Math.abs(tZoom - zoom) < 0.001) zoom = tZoom;
      const f = baseFov / zoom;
      if (Math.abs(camera.fov - f) > 0.01) {
        camera.fov = f;
        camera.updateProjectionMatrix();
        return true;
      }
      return false;
    },
  };
}
