// Pre-allocated Three.js FX object pool for missile/beam arcs, projectiles & impact shockwaves.
// Zero runtime geometry/material allocations during burst combat (Phase 3 Live Wars ready).

export function createFxPool(THREE, scene, size = 24) {
  const group = new THREE.Group();
  group.name = 'fx-pool-group';
  scene.add(group);

  const projGeo = new THREE.SphereGeometry(0.028, 10, 10);
  const ringGeo = new THREE.RingGeometry(0.035, 0.058, 24);
  const slots = [];

  for (let i = 0; i < size; i++) {
    const lineMat = new THREE.LineBasicMaterial({ color: 0xfb7185, transparent: true, opacity: 0 });
    const lineGeo = new THREE.BufferGeometry().setFromPoints(new Array(25).fill(null).map(() => new THREE.Vector3()));
    const line = new THREE.Line(lineGeo, lineMat);
    line.visible = false;

    const projMat = new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0 });
    const proj = new THREE.Mesh(projGeo, projMat);
    proj.visible = false;

    const ringMat = new THREE.MeshBasicMaterial({ color: 0xfb7185, side: THREE.DoubleSide, transparent: true, opacity: 0 });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.visible = false;

    group.add(line, proj, ring);
    slots.push({
      active: false,
      startMs: 0,
      flightMs: 3200,
      fadeMs: 650,
      curve: null,
      endVec: new THREE.Vector3(),
      line, proj, ring,
      color: 0xfb7185
    });
  }

  function spawnArc({ fromVec, toVec, color = 0xfb7185, flightMs = 3200, arcBoost = 0.36, nowMs = performance.now() }) {
    const slot = slots.find(s => !s.active) || slots[0];
    const mid = fromVec.clone().add(toVec).multiplyScalar(0.5);
    const dist = fromVec.distanceTo(toVec);
    mid.normalize().multiplyScalar(Math.max(fromVec.length(), toVec.length()) + arcBoost * (0.5 + dist * 0.45));
    const curve = new THREE.QuadraticBezierCurve3(fromVec.clone(), mid, toVec.clone());
    const pts = curve.getPoints(24);
    slot.line.geometry.setFromPoints(pts);
    slot.line.material.color.setHex(color);
    slot.line.material.opacity = 0.85;
    slot.line.visible = true;

    slot.proj.material.color.setHex(color);
    slot.proj.material.opacity = 1;
    slot.proj.visible = true;

    slot.ring.material.color.setHex(color);
    slot.ring.material.opacity = 0;
    slot.ring.visible = false;

    slot.active = true;
    slot.startMs = nowMs;
    slot.flightMs = flightMs;
    slot.curve = curve;
    slot.endVec.copy(toVec);
    slot.color = color;
    return slot;
  }

  function update(nowMs = performance.now()) {
    for (let i = 0; i < slots.length; i++) {
      const s = slots[i];
      if (!s.active) continue;
      const elapsed = nowMs - s.startMs;
      if (elapsed < s.flightMs) {
        const t = Math.max(0, Math.min(1, elapsed / s.flightMs));
        s.curve.getPoint(t, s.proj.position);
      } else if (elapsed < s.flightMs + s.fadeMs) {
        const f = (elapsed - s.flightMs) / s.fadeMs;
        s.proj.visible = false;
        s.line.material.opacity = Math.max(0, 0.85 * (1 - f));
        s.ring.visible = true;
        s.ring.position.copy(s.endVec);
        s.ring.lookAt(s.endVec.clone().multiplyScalar(2));
        s.ring.scale.setScalar(1 + f * 3.8);
        s.ring.material.opacity = Math.max(0, 0.9 * (1 - f));
      } else {
        s.active = false;
        s.line.visible = false;
        s.proj.visible = false;
        s.ring.visible = false;
      }
    }
  }

  function clearAll() {
    for (const s of slots) {
      s.active = false;
      s.line.visible = false;
      s.proj.visible = false;
      s.ring.visible = false;
    }
  }

  return { group, spawnArc, update, clearAll, size };
}
