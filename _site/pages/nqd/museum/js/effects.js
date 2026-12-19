/* ============================================================
   المؤثرات: شعاع سماوي إضافي ناعم وغبار متلألئ داخل الشعاع فقط.
   لا planes تدرّج على الأرض (BRIEF-M3 A3).
   ============================================================ */

import * as THREE from "three";
import { PALETTE } from "./config.js";

function beamTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 32;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  const gradient = ctx.createLinearGradient(0, 0, 0, 512);
  gradient.addColorStop(0, "rgba(255,255,255,0)");
  gradient.addColorStop(0.18, "rgba(255,255,255,0.55)");
  gradient.addColorStop(0.55, "rgba(255,255,255,0.18)");
  gradient.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 32, 512);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.ClampToEdgeWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.needsUpdate = true;
  return texture;
}

function makeDust(count, quality) {
  const positions = new Float32Array(count * 3);
  const seeds = new Float32Array(count);
  for (let i = 0; i < count; i += 1) {
    const y = 0.7 + Math.random() * 9.8;
    const radius = 3.4 - (y / 10.5) * 1.6;
    const angle = Math.random() * Math.PI * 2;
    const radial = Math.sqrt(Math.random()) * radius;
    positions[i * 3] = Math.cos(angle) * radial;
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = 24 + Math.sin(angle) * radial;
    seeds[i] = Math.random();
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute("seed", new THREE.BufferAttribute(seeds, 1));

  const material = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(PALETTE.paper) },
      uOpacity: { value: 0.55 },
      uSize: { value: quality === "high" ? 0.03 : 0.026 }
    },
    vertexShader: `
      attribute float seed;
      uniform float uTime;
      uniform float uSize;
      varying float vTwinkle;
      void main() {
        vTwinkle = 0.25 + 0.75 * abs(sin(uTime * 1.6 + seed * 41.0));
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = uSize * (0.55 + 0.8 * vTwinkle) * (320.0 / max(1.0, -mv.z));
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying float vTwinkle;
      void main() {
        float d = length(gl_PointCoord - vec2(0.5));
        float alpha = smoothstep(0.5, 0.08, d);
        gl_FragColor = vec4(uColor, alpha * uOpacity * (0.35 + 0.65 * vTwinkle));
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false
  });

  const points = new THREE.Points(geometry, material);
  points.renderOrder = 3;
  return { points, geometry, material, positions, seeds, count };
}

export function createEffects(scene, materials, { quality = "high", reducedMotion = false } = {}) {
  const group = new THREE.Group();
  group.name = "effects";
  scene.add(group);

  const beamMap = beamTexture();
  const beamMaterial = new THREE.MeshBasicMaterial({
    map: beamMap,
    color: PALETTE.skyWash,
    transparent: true,
    opacity: 0.08,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
    toneMapped: false
  });
  const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(1.9, 3.55, 10.4, 56, 1, true),
    beamMaterial
  );
  beam.position.set(0, 5.7, 24);
  beam.renderOrder = 4;
  group.add(beam);

  const dustCount = quality === "high" ? 115 : 40;
  const dust = reducedMotion ? null : makeDust(dustCount, quality);
  if (dust) group.add(dust.points);

  return {
    group,
    update(elapsed, dt) {
      if (!dust) return;
      dust.material.uniforms.uTime.value = elapsed;
      const positions = dust.geometry.attributes.position.array;
      for (let i = 0; i < dust.count; i += 1) {
        let y = positions[i * 3 + 1] - dt * (0.05 + dust.seeds[i] * 0.1);
        if (y < 0.6) y = 10.4;
        positions[i * 3 + 1] = y;
        positions[i * 3] +=
          Math.sin(elapsed * 0.3 + dust.seeds[i] * 12) * dt * 0.015;
      }
      dust.geometry.attributes.position.needsUpdate = true;
    },
    setQuality(nextQuality) {
      if (!dust) return;
      dust.geometry.setDrawRange(
        0,
        nextQuality === "high" ? dust.count : Math.min(40, dust.count)
      );
      dust.material.uniforms.uSize.value =
        nextQuality === "high" ? 0.03 : 0.026;
    },
    dispose() {
      beamMap.dispose();
      group.traverse((object) => {
        if (object.isMesh || object.isPoints) {
          object.geometry?.dispose?.();
          object.material?.dispose?.();
        }
      });
      scene.remove(group);
    }
  };
}
