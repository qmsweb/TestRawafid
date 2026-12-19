/* ============================================================
   الخامات المشتركة: ورق، جبس، رخام، نحاس، زجاج، حدود سوداء
   كل الأنسجة إجرائية (canvas) — بلا صور خارجية.
   ============================================================ */

import * as THREE from "three";
import { PALETTE } from "./config.js";

function seededRandom(seed = 1) {
  let value = seed >>> 0;
  return () => {
    value = (value * 1664525 + 1013904223) >>> 0;
    return value / 4294967296;
  };
}

function makeCanvas(size, draw) {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = Math.round(size);
  const ctx = canvas.getContext("2d");
  draw(ctx, canvas.width, canvas.height);
  return canvas;
}

function textureFromCanvas(canvas, anisotropy, { repeat = null } = {}) {
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = anisotropy;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  if (repeat) texture.repeat.set(repeat[0], repeat[1]);
  texture.needsUpdate = true;
  return texture;
}

/* رخام حبري داكن: عروق أفتح قليلًا على أرضية #241E18 (M11) */
function makeMarbleCanvas() {
  return makeCanvas(1024, (ctx, w, h) => {
    ctx.fillStyle = "#241E18";
    ctx.fillRect(0, 0, w, h);
    const random = seededRandom(7);

    // تدرّجات ناعمة واسعة
    for (let i = 0; i < 9; i += 1) {
      const gx = random() * w;
      const gy = random() * h;
      const radius = 120 + random() * 280;
      const grad = ctx.createRadialGradient(gx, gy, 0, gx, gy, radius);
      grad.addColorStop(0, "rgba(44,38,31,0.10)");
      grad.addColorStop(1, "rgba(44,38,31,0)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    }

    // عروق رمادية داكنة
    for (let i = 0; i < 42; i += 1) {
      const startX = random() * w;
      const startY = -40;
      const endX = startX + (random() - 0.5) * 460;
      const endY = h + 40;
      const midX = (startX + endX) / 2 + (random() - 0.5) * 240;
      const midY = h / 2 + (random() - 0.5) * 180;
      ctx.beginPath();
      ctx.moveTo(startX, startY);
      ctx.quadraticCurveTo(midX, midY, endX, endY);
      ctx.strokeStyle = `rgba(52,45,38,${0.14 + random() * 0.18})`;
      ctx.lineWidth = 0.7 + random() * 2.6;
      ctx.stroke();
    }
  });
}

/* ورق الجدران الحبري: داكن مع حبيبات وألياف ناعمة فاتحة قليلًا */
function makePaperCanvas() {
  return makeCanvas(512, (ctx, w, h) => {
    ctx.fillStyle = "#1B1712";
    ctx.fillRect(0, 0, w, h);
    const random = seededRandom(21);
    for (let i = 0; i < 4200; i += 1) {
      ctx.fillStyle = `rgba(239,231,217,${0.006 + random() * 0.022})`;
      ctx.fillRect(random() * w, random() * h, 1, 1);
    }
    // ألياف قصيرة تعطي إحساس الورق عند الإضاءة الجانبية
    ctx.lineWidth = 0.6;
    for (let i = 0; i < 340; i += 1) {
      const x = random() * w;
      const y = random() * h;
      const length = 4 + random() * 16;
      const angle = (random() - 0.5) * 0.5;
      ctx.strokeStyle = `rgba(239,231,217,${0.012 + random() * 0.028})`;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(angle) * length, y + Math.sin(angle) * length);
      ctx.stroke();
    }
  });
}

function makeRadialCanvas() {
  return makeCanvas(256, (ctx, w, h) => {
    const grad = ctx.createRadialGradient(
      w / 2,
      h / 2,
      0,
      w / 2,
      h / 2,
      w / 2
    );
    grad.addColorStop(0, "rgba(255,255,255,1)");
    grad.addColorStop(0.45, "rgba(255,255,255,0.55)");
    grad.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  });
}

/* تدرّج رأسي لشعاع الضوء */
function makeBeamCanvas() {
  const canvas = document.createElement("canvas");
  canvas.width = 16;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, "rgba(255,255,255,0.05)");
  grad.addColorStop(0.28, "rgba(255,255,255,0.5)");
  grad.addColorStop(1, "rgba(255,255,255,0.02)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 16, 256);
  return canvas;
}

export function createMaterials(renderer, quality = "high") {
  const anisotropy = renderer.capabilities.getMaxAnisotropy() || 1;

  const marbleTexture = textureFromCanvas(makeMarbleCanvas(), anisotropy, {
    repeat: [4, 18]
  });
  const paperTexture = textureFromCanvas(makePaperCanvas(), anisotropy, {
    repeat: [1.5, 1.5]
  });
  const radialTexture = textureFromCanvas(makeRadialCanvas(), anisotropy);
  radialTexture.wrapS = radialTexture.wrapT = THREE.ClampToEdgeWrapping;
  const beamCanvas = makeBeamCanvas();
  const beamTexture = new THREE.CanvasTexture(beamCanvas);
  beamTexture.colorSpace = THREE.SRGBColorSpace;
  beamTexture.anisotropy = anisotropy;
  beamTexture.wrapS = THREE.ClampToEdgeWrapping;
  beamTexture.wrapT = THREE.ClampToEdgeWrapping;
  beamTexture.needsUpdate = true;

  const glass =
    quality === "high"
      ? new THREE.MeshPhysicalMaterial({
          color: PALETTE.skyWash,
          metalness: 0,
          roughness: 0.06,
          transmission: 0.86,
          thickness: 0.55,
          ior: 1.42,
          transparent: true,
          opacity: 0.34,
          side: THREE.DoubleSide,
          depthWrite: false,
          envMapIntensity: 1.2
        })
      : new THREE.MeshStandardMaterial({
          color: PALETTE.skyWash,
          metalness: 0.05,
          roughness: 0.12,
          transparent: true,
          opacity: 0.34,
          side: THREE.DoubleSide,
          depthWrite: false,
          envMapIntensity: 0.9
        });

  const materials = {
    floor: new THREE.MeshStandardMaterial({
      map: marbleTexture,
      color: new THREE.Color(PALETTE.floor),
      roughness: 0.45,
      metalness: 0.06,
      emissive: 0x000000,
      envMapIntensity: 0.55
    }),
    wall: new THREE.MeshStandardMaterial({
      map: paperTexture,
      color: PALETTE.wall,
      roughness: 0.95,
      metalness: 0,
      emissive: 0x000000
    }),
    wallPlain: new THREE.MeshStandardMaterial({
      color: PALETTE.wall,
      roughness: 0.95,
      metalness: 0,
      emissive: 0x000000
    }),
    wallInside: new THREE.MeshStandardMaterial({
      map: paperTexture,
      color: PALETTE.wall,
      roughness: 0.95,
      metalness: 0,
      emissive: 0x000000,
      side: THREE.DoubleSide
    }),
    ceiling: new THREE.MeshStandardMaterial({
      color: PALETTE.ceiling,
      roughness: 0.95,
      metalness: 0,
      emissive: 0x000000
    }),
    darkWall: new THREE.MeshStandardMaterial({
      color: "#1B1712",
      roughness: 0.86,
      metalness: 0.02,
      emissive: 0x000000
    }),
    darkCeiling: new THREE.MeshStandardMaterial({
      color: "#14110D",
      roughness: 1,
      metalness: 0,
      emissive: 0x000000
    }),
    darkFloor: new THREE.MeshStandardMaterial({
      color: "#241E18",
      roughness: 0.48,
      metalness: 0.06,
      emissive: 0x000000,
      envMapIntensity: 0.5
    }),
    plinth: new THREE.MeshStandardMaterial({
      color: PALETTE.plinth,
      roughness: 0.55,
      metalness: 0.02
    }),
    trim: new THREE.MeshStandardMaterial({
      color: PALETTE.carbon,
      roughness: 0.58,
      metalness: 0.05
    }),
    brass: new THREE.MeshStandardMaterial({
      color: PALETTE.accent,
      metalness: 0.72,
      roughness: 0.34,
      envMapIntensity: 1.3
    }),
    wood: new THREE.MeshStandardMaterial({
      color: new THREE.Color(PALETTE.accent).lerp(new THREE.Color(PALETTE.paper), 0.62),
      roughness: 0.68,
      metalness: 0.02
    }),
    topGlow: new THREE.MeshBasicMaterial({
      color: PALETTE.paper,
      toneMapped: false
    }),
    glass,
    acrylic: glass,
    accent: new THREE.MeshStandardMaterial({
      color: PALETTE.accent,
      roughness: 0.65,
      metalness: 0.05
    }),
    glow: new THREE.MeshBasicMaterial({
      color: PALETTE.paper,
      toneMapped: false
    }),
    radialTexture,
    beamTexture,
    marbleTexture,
    paperTexture
  };

  materials.dispose = () => {
    marbleTexture.dispose();
    paperTexture.dispose();
    radialTexture.dispose();
    beamTexture.dispose();
    for (const value of Object.values(materials)) {
      if (value && value.isMaterial) value.dispose();
    }
  };

  return materials;
}

export function makeAccentMaterial(color) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: 0.6,
    metalness: 0.04
  });
}
