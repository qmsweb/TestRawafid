/* ============================================================
   بناء العمارة: الأرضية الموحّدة، الجدران، الأبواب، السقوف، القاعات
   M3: جدار كامل في نهاية كل قاعة + باب واحد (2.6×3.4)، وقبة المفاهيم.
   ============================================================ */

import * as THREE from "three";
import { HALLS, PALETTE, WALL_T } from "./config.js";

function addBox(group, material, width, height, depth, x, y, z) {
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(width, height, depth),
    material
  );
  mesh.position.set(x, y, z);
  mesh.receiveShadow = true;
  group.add(mesh);
  return mesh;
}

/* جدار فاصل مصمت (بلا فتحات — القاعات مغلقة بالكامل، M5C) */
function buildDivider(group, materials, boundary, width, height, wallMaterial) {
  addBox(group, wallMaterial, width, height, WALL_T, 0, height / 2, boundary - WALL_T / 2);
}

function buildSideWalls(group, materials, hall) {
  const [zMin, zMax] = hall.z;
  const depth = zMax - zMin;
  const centerZ = (zMin + zMax) / 2;
  const limit = hall.width / 2;

  for (const side of [-1, 1]) {
    addBox(
      group,
      hall.dark ? materials.darkWall : materials.wall,
      WALL_T,
      hall.height,
      depth,
      side * (limit + WALL_T / 2),
      hall.height / 2,
      centerZ
    );
  }
}

function buildCeiling(group, materials, hall) {
  const [zMin, zMax] = hall.z;
  const depth = zMax - zMin;
  const centerZ = (zMin + zMax) / 2;
  addBox(
    group,
    hall.dark ? materials.darkCeiling : materials.ceiling,
    hall.width + WALL_T * 2,
    0.3,
    depth + WALL_T,
    0,
    hall.height + 0.15,
    centerZ
  );
}

/* سقف البهو بفتحة سماوية مربعة */
function buildAtriumCeiling(group, materials) {
  const [zMin, zMax] = HALLS[0].z;
  const height = HALLS[0].height;
  const hole = 4.6;
  const zHoleMin = 24 - hole / 2;
  const zHoleMax = 24 + hole / 2;
  const xHole = hole / 2;
  const ceilingY = height + 0.15;

  addBox(group, materials.ceiling, 16.8, 0.3, zMax - zHoleMax, 0, ceilingY, (zMax + zHoleMax) / 2);
  addBox(group, materials.ceiling, 16.8, 0.3, zHoleMin - zMin, 0, ceilingY, (zHoleMin + zMin) / 2);
  addBox(group, materials.ceiling, 16.8 / 2 - xHole, 0.3, hole, -(xHole + (16.8 / 2 - xHole) / 2), ceilingY, 24);
  addBox(group, materials.ceiling, 16.8 / 2 - xHole, 0.3, hole, xHole + (16.8 / 2 - xHole) / 2, ceilingY, 24);

  const frameY = height - 0.02;
  addBox(group, materials.trim, hole + 0.2, 0.08, 0.1, 0, frameY, zHoleMin);
  addBox(group, materials.trim, hole + 0.2, 0.08, 0.1, 0, frameY, zHoleMax);
  addBox(group, materials.trim, 0.1, 0.08, hole, -xHole, frameY, 24);
  addBox(group, materials.trim, 0.1, 0.08, hole, xHole, frameY, 24);

  const sky = new THREE.Mesh(
    new THREE.PlaneGeometry(hole, hole),
    materials.glow
  );
  sky.rotation.x = Math.PI / 2;
  sky.position.set(0, height + 0.02, 24);
  group.add(sky);
}

/* سقف قاعة المفاهيم: مسطّح كباقي القاعات (LAYOUT §3) */
function createInstancedBoxes(group, geometry, material, specs, colors = null) {
  if (!specs.length) return null;
  const mesh = new THREE.InstancedMesh(geometry, material, specs.length);
  const dummy = new THREE.Object3D();
  specs.forEach((spec, index) => {
    dummy.position.set(spec.x, spec.y, spec.z);
    dummy.rotation.set(0, spec.ry || 0, 0);
    dummy.scale.set(spec.w, spec.h, spec.d);
    dummy.updateMatrix();
    mesh.setMatrixAt(index, dummy.matrix);
    if (colors) mesh.setColorAt(index, colors[index]);
  });
  mesh.instanceMatrix.needsUpdate = true;
  if (colors && mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  mesh.receiveShadow = true;
  group.add(mesh);
  return mesh;
}

export function buildWorld(scene, materials) {
  const group = new THREE.Group();
  group.name = "architecture";
  scene.add(group);

  const baseboards = [];
  const accents = [];
  const accentColors = [];

  /* الأرضية الموحّدة */
  const floorGeometry = new THREE.PlaneGeometry(28, 106);
  const floor = new THREE.Mesh(floorGeometry, materials.floor);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0, -19);
  floor.receiveShadow = true;
  group.add(floor);

  const darkHall = HALLS.find((hall) => hall.dark);
  if (darkHall) {
    const darkDepth = darkHall.z[1] - darkHall.z[0];
    const darkFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(darkHall.width - 0.12, darkDepth - 0.12),
      materials.darkFloor
    );
    darkFloor.rotation.x = -Math.PI / 2;
    darkFloor.position.set(0, 0.004, (darkHall.z[0] + darkHall.z[1]) / 2);
    darkFloor.receiveShadow = true;
    group.add(darkFloor);
  }

  /* جدران القاعات وأسقفها + قواعد ومسات لونية */
  for (const hall of HALLS) {
    buildSideWalls(group, materials, hall);
    if (hall.id === "atrium") {
      buildAtriumCeiling(group, materials);
    } else {
      buildCeiling(group, materials, hall);
    }

    const [zMin, zMax] = hall.z;
    const depth = zMax - zMin;
    const centerZ = (zMin + zMax) / 2;
    const limit = hall.width / 2;

    for (const side of [-1, 1]) {
      baseboards.push({
        x: side * (limit - 0.035),
        y: 0.03,
        z: centerZ,
        w: 0.05,
        h: 0.06,
        d: depth - 0.02
      });
      accents.push({
        x: side * (limit - 0.009),
        y: 0.95,
        z: centerZ,
        w: 0.018,
        h: 0.04,
        d: depth - 0.5
      });
      accentColors.push(new THREE.Color(hall.accent).multiplyScalar(0.9));
    }
  }

  /* الجدران الفاصلة: جدار مصمت كامل */
  for (let i = 0; i < HALLS.length - 1; i += 1) {
    const current = HALLS[i];
    const next = HALLS[i + 1];
    const boundary = current.z[0];
    const width = Math.max(current.width, next.width) + WALL_T * 2;
    const height = Math.max(current.height, next.height);
    const wallMaterial =
      current.dark || next.dark ? materials.darkWall : materials.wallPlain;
    buildDivider(group, materials, boundary, width, height, wallMaterial);

    // قواعد أرضية متصلة على جانبي الجدار
    for (const face of [-1, 1]) {
      baseboards.push({
        x: 0,
        y: 0.03,
        z: boundary + face * 0.222,
        w: width,
        h: 0.06,
        d: 0.04
      });
    }
  }

  /* جدار المدخل عند z=30 وجدار المخرج عند z=-68 */
  const entrance = HALLS[0];
  addBox(
    group,
    materials.wallPlain,
    entrance.width + WALL_T * 2,
    entrance.height,
    WALL_T,
    0,
    entrance.height / 2,
    30
  );
  baseboards.push({
    x: 0,
    y: 0.03,
    z: 29.785,
    w: entrance.width + WALL_T * 2,
    h: 0.06,
    d: 0.04
  });

  const exitHall = HALLS[HALLS.length - 1];
  addBox(
    group,
    materials.wallPlain,
    exitHall.width + WALL_T * 2,
    exitHall.height,
    WALL_T,
    0,
    exitHall.height / 2,
    -68
  );
  baseboards.push({
    x: 0,
    y: 0.03,
    z: -67.785,
    w: exitHall.width + WALL_T * 2,
    h: 0.06,
    d: 0.04
  });

  /* عناصر مكرّرة */
  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  const baseboardMaterial = new THREE.MeshStandardMaterial({
    color: 0x000000,
    roughness: 0.6,
    metalness: 0.05,
    emissive: 0x000000
  });
  createInstancedBoxes(group, unitBox, baseboardMaterial, baseboards);

  // M11: خط طيني رفيع فوق القاعدة
  const clayLineMaterial = new THREE.MeshStandardMaterial({
    color: PALETTE.accent,
    roughness: 0.55,
    metalness: 0.05,
    emissive: 0x000000
  });
  const clayLines = baseboards.map((b) => ({
    x: b.x,
    y: 0.09,
    z: b.z,
    w: b.w,
    h: 0.02,
    d: b.d + 0.01
  }));
  createInstancedBoxes(group, unitBox, clayLineMaterial, clayLines);

  const accentMaterial = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.62,
    metalness: 0.04
  });
  createInstancedBoxes(group, unitBox, accentMaterial, accents, accentColors);

  return {
    group,
    dispose() {
      group.traverse((object) => {
        if (object.isMesh) object.geometry?.dispose?.();
        if (object.material?.dispose) object.material.dispose();
      });
      scene.remove(group);
    }
  };
}
