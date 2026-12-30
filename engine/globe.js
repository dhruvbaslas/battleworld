// Battleworld v2.0 — Globe Framing, 3D Concentric Signal Rings & Texture Safety Helpers
// Keeps OrbitControls axis intact via PerspectiveCamera.setViewOffset(...) on mobile sheets.

export function getSafeAnisotropy(renderer, target = 8) {
  const max = renderer?.capabilities?.getMaxAnisotropy?.() || 4;
  return Math.min(target, max);
}

export function applyMobileViewOffset(camera, width, height, detent = 'half', sheetOpen = false) {
  if (!camera) return;
  const isMobileOrTablet = width < 1024;
  if (!sheetOpen || !isMobileOrTablet) {
    camera.clearViewOffset();
    camera.updateProjectionMatrix();
    return;
  }
  const sheetFrac = detent === 'expanded' ? 0.65 : (detent === 'peek' ? 0.16 : 0.42);
  // Shift projection center upward so the globe sits squarely in the visible upper portion
  const yOffset = Math.round(height * sheetFrac * 0.48);
  camera.setViewOffset(width, height, 0, yOffset, width, height);
  camera.updateProjectionMatrix();
}

export function createSignalRings(THREE, scene, latLonToVec3, globeRadius = 1.0) {
  const group = new THREE.Group();
  group.name = 'relic-signal-rings';
  group.visible = false;
  scene.add(group);

  const rings = [0.06, 0.14, 0.24].map((r, i) => {
    const geo = new THREE.RingGeometry(r, r + 0.016, 48);
    const mat = new THREE.MeshBasicMaterial({
      color: i === 0 ? 0x10b981 : 0xfacc15,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: i === 0 ? 0.85 : 0.45,
      depthWrite: false
    });
    const mesh = new THREE.Mesh(geo, mat);
    group.add(mesh);
    return mesh;
  });

  let activeBand = 'warm';
  let centerLat = 0, centerLon = 0;

  function setTarget(lat, lon, bandId = 'warm') {
    centerLat = lat; centerLon = lon; activeBand = bandId;
    const pos = latLonToVec3(lat, lon, globeRadius + 0.032);
    group.position.copy(pos);
    group.lookAt(pos.clone().multiplyScalar(2));
    const colorMap = { locked: 0x10b981, hot: 0xf97316, warm: 0xfacc15, cold: 0x38bdf8 };
    const scaleMap = { locked: 0.65, hot: 1.05, warm: 1.55, cold: 2.35 };
    const hex = colorMap[bandId] ?? 0xfacc15;
    const sc = scaleMap[bandId] ?? 1.4;
    rings.forEach((m, i) => {
      m.material.color.setHex(hex);
      m.scale.setScalar(sc * (0.7 + i * 0.42));
      m.material.opacity = bandId === 'locked' ? (i === 0 ? 0.95 : 0.55) : (i === 0 ? 0.72 : 0.34);
    });
    group.visible = true;
  }

  function update(tSec) {
    if (!group.visible) return;
    const baseSc = activeBand === 'cold' ? 2.35 : (activeBand === 'warm' ? 1.55 : (activeBand === 'hot' ? 1.05 : 0.65));
    const pulse = activeBand === 'hot' || activeBand === 'locked' ? 1 + Math.sin(tSec * 4.5) * 0.12 : 1 + Math.sin(tSec * 2.1) * 0.06;
    rings.forEach((m, i) => {
      m.scale.setScalar(baseSc * (0.7 + i * 0.42) * (i === 0 ? 1 : pulse));
    });
    const p = latLonToVec3(centerLat, centerLon, globeRadius + 0.032);
    group.position.copy(p);
  }

  function hide() { group.visible = false; }

  return { group, setTarget, update, hide };
}
