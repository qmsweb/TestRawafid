/* ============================================================
   معروضات المعرض: البهو، قاعة المنهج، قاعة الرواد، ولوحات الإرشاد.
   كل اللوحات تُرسم عبر typography.js، والصور من images/*.svg.
   ============================================================ */

import * as THREE from "three";
import { HALLS, PALETTE } from "./config.js";
import { makePanel, makePanelMaterial, TYPOGRAPHY_FONTS } from "./typography.js";

const { sans: FONT_SANS, serif: FONT_SERIF } = TYPOGRAPHY_FONTS;

/* لوحة مسطّحة (PlaneGeometry FrontSide) — بلا أي إطار هندسي (M7) */
function flatPanel(texture, widthM, heightM, materials, options = {}) {
  const group = new THREE.Group();
  const plane = new THREE.Mesh(
    new THREE.PlaneGeometry(widthM, heightM),
    makePanelMaterial(texture)
  );
  group.add(plane);
  group.userData.panel = plane;
  return group;
}

/* ملصق التطبيق (M7): غلاف «الأيام» + شريط السنوات السبع داخل نسيج واحد 3.0×3.8 */
function makeApplicationPosterTexture(details) {
  const widthM = 3.0;
  const heightM = 3.8;
  const W = 1200;
  const H = Math.round((W * heightM) / widthM);
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#F7F2E8";
  ctx.fillRect(0, 0, W, H);

  const border = Math.max(6, Math.round(W * 0.012));
  const pad = Math.round(W * 0.025);
  ctx.direction = "rtl";
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";

  // غلاف الكتاب في الأعلى
  const coverTitleY = H * 0.30;
  ctx.fillStyle = "#14110D";
  let size = 240;
  for (let attempt = 0; attempt < 60; attempt += 1) {
    ctx.font = `900 ${size}px ${FONT_SERIF}`;
    if (ctx.measureText("الأيام").width <= W - pad * 2) break;
    size = Math.max(90, size * 0.94);
  }
  ctx.font = `900 ${size}px ${FONT_SERIF}`;
  ctx.fillText("الأيام", W / 2, coverTitleY);

  ctx.font = `500 66px ${FONT_SANS}`;
  ctx.fillText("طه حسين", W / 2, coverTitleY + 66 * 1.55);

  // فاصل طيني بين الغلاف والسنوات
  const ruleY = H * 0.44;
  ctx.fillStyle = PALETTE.accent;
  ctx.fillRect(pad, ruleY, W - pad * 2, Math.max(4, Math.round(H * 0.006)));

  // شريط السنوات السبع (44px) مع عناوين صغيرة
  const timeline = parseApplicationTimeline(details);
  const years = timeline.map((t) => t.year).join(" · ");
  const titles = timeline.map((t) => shortLine(t.title, 10)).join(" · ");

  ctx.fillStyle = "#14110D";
  ctx.font = `700 44px ${FONT_SANS}`;
  ctx.fillText(years, W / 2, H * 0.56);

  ctx.fillStyle = "rgba(0,0,0,0.72)";
  ctx.font = `400 26px ${FONT_SANS}`;
  ctx.fillText(titles, W / 2, H * 0.56 + 26 * 1.6);

  // حدّ حبري داخل النسيج
  ctx.strokeStyle = "#14110D";
  ctx.lineWidth = border;
  ctx.strokeRect(border / 2, border / 2, W - border, H - border);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

/* لوحة عنوان البهو: العنوان + «المنهج التاريخي» + سطر التلميح داخل نسيج واحد (M7) */
function makeAtriumTitleTexture(title) {
  const widthM = 7.4;
  const heightM = 3.6;
  const W = 2048;
  const H = Math.round((W * heightM) / widthM);
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#F7F2E8";
  ctx.fillRect(0, 0, W, H);

  const border = Math.max(6, Math.round(W * 0.012));
  const pad = W * 0.025;
  ctx.direction = "rtl";
  ctx.textBaseline = "alphabetic";

  // العنوان (fitText)
  ctx.textAlign = "center";
  const maxWidth = W - pad * 2;
  let size = 280;
  for (let attempt = 0; attempt < 60; attempt += 1) {
    ctx.font = `900 ${size}px ${FONT_SERIF}`;
    if (ctx.measureText(title).width <= maxWidth) break;
    size = Math.max(90, size * 0.94);
  }
  ctx.font = `900 ${size}px ${FONT_SERIF}`;
  ctx.fillStyle = "#14110D";
  ctx.fillText(title, W / 2, H * 0.44);

  ctx.font = `500 72px ${FONT_SANS}`;
  ctx.fillText("محطات في النقد الأدبي", W / 2, H * 0.44 + 72 * 1.7);

  ctx.font = `400 48px ${FONT_SANS}`;
  ctx.fillStyle = "rgba(20,17,13,0.6)";
  ctx.fillText("اسحب للدوران · ← → للتنقل", W / 2, H * 0.44 + 72 * 1.7 + 48 * 1.9);

  // الحدّ الحبري داخل النسيج
  ctx.strokeStyle = "#14110D";
  ctx.lineWidth = border;
  ctx.strokeRect(border / 2, border / 2, W - border, H - border);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

function addContactShadow(group, materials, x, z, width, depth, opacity = 0.2) {
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(width, depth),
    new THREE.MeshBasicMaterial({
      map: materials.radialTexture,
      color: PALETTE.carbon,
      transparent: true,
      opacity: Math.min(0.2, opacity),
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -2,
      toneMapped: false
    })
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(x, 0.006, z);
  mesh.renderOrder = 1;
  group.add(mesh);
  return mesh;
}

function roundedRectShape(width, depth, radius) {
  const x = -width / 2;
  const y = -depth / 2;
  const r = Math.min(radius, width / 2, depth / 2);
  const shape = new THREE.Shape();
  shape.moveTo(x + r, y);
  shape.lineTo(x + width - r, y);
  shape.quadraticCurveTo(x + width, y, x + width, y + r);
  shape.lineTo(x + width, y + depth - r);
  shape.quadraticCurveTo(x + width, y + depth, x + width - r, y + depth);
  shape.lineTo(x + r, y + depth);
  shape.quadraticCurveTo(x, y + depth, x, y + depth - r);
  shape.lineTo(x, y + r);
  shape.quadraticCurveTo(x, y, x + r, y);
  shape.closePath();
  return shape;
}

function roundedBoxGeometry(width, depth, height, radius) {
  const geometry = new THREE.ExtrudeGeometry(
    roundedRectShape(width, depth, radius),
    { depth: height, bevelEnabled: false, curveSegments: 12 }
  );
  geometry.rotateX(-Math.PI / 2);
  return geometry;
}

function hangingWire(materials, x, yTop, yBottom, z) {
  const height = Math.max(0.1, yTop - yBottom);
  const wire = new THREE.Mesh(
    new THREE.CylinderGeometry(0.006, 0.006, height, 6),
    materials.trim
  );
  wire.position.set(x, yBottom + height / 2, z);
  return wire;
}

/* ------------------------------------------------------------
   البهو
   ------------------------------------------------------------ */
export function buildAtrium(scene, materials, content) {
  const group = new THREE.Group();
  group.name = "atrium-exhibits";
  scene.add(group);

  const interactables = [];
  const animated = [];

  const hero = new THREE.Group();
  hero.name = "hall-atrium-hero";
  group.add(hero);

  /* شعار المدخل: نسيج واحد 7.4×3.6 عند (0,4.1,29.6) */
  const title = String(content?.title || "معرض المنهج التاريخي").split("|")[0].trim();
  const logoTexture = makeAtriumTitleTexture(title);
  const logo = flatPanel(logoTexture, 7.4, 3.6, materials);
  logo.position.set(0, 4.1, 29.6);
  logo.rotation.y = Math.PI;
  hero.add(logo);

  // M13: على الجوال (نسبة عمودية) صغّر العنوان ليدخل الإطار كاملًا دون قصّ
  const viewAspect = window.innerWidth / window.innerHeight;
  if (viewAspect < 1) {
    const hFov = 2 * Math.atan(Math.tan(Math.PI / 6) * viewAspect);
    const camDist = 8.0;
    const visibleHalf = camDist * Math.tan(hFov / 2);
    const scale = Math.min(1, (visibleHalf * 0.9) / 3.7);
    logo.scale.set(scale, scale, 1);
  }
  interactables.push({
    object: logo.userData.panel,
    data: {
      title: "معرض المنهج التاريخي",
      body:
        content?.hero?.line ||
        "ثلاثة عوامل تتقاطع في كل نص: العرق، والبيئة، والزمان."
    }
  });

  /* مقعد واسع: 3.0×0.45×0.8 عند (0, 0.22, 25.2) */
  const bench = new THREE.Mesh(
    new THREE.BoxGeometry(3.0, 0.45, 0.8),
    new THREE.MeshStandardMaterial({
      color: "#2A221A",
      roughness: 0.6,
      metalness: 0.02
    })
  );
  bench.position.set(0, 0.225, 25.2);
  bench.castShadow = true;
  bench.receiveShadow = true;
  group.add(bench);

  // حافة كريمية 0.03 حول محيط المقعد العلوي
  const creamMat = new THREE.MeshStandardMaterial({
    color: "#EFE7D9",
    roughness: 0.5,
    metalness: 0.03
  });
  const benchEdgeSpecs = [
    { w: 3.06, h: 0.03, d: 0.03, x: 0, y: 0.45, z: 0.4 },
    { w: 3.06, h: 0.03, d: 0.03, x: 0, y: 0.45, z: -0.4 },
    { w: 0.03, h: 0.03, d: 0.86, x: 1.5, y: 0.45, z: 0 },
    { w: 0.03, h: 0.03, d: 0.86, x: -1.5, y: 0.45, z: 0 }
  ];
  for (const spec of benchEdgeSpecs) {
    const edge = new THREE.Mesh(
      new THREE.BoxGeometry(spec.w, spec.h, spec.d),
      creamMat
    );
    edge.position.set(spec.x, spec.y, spec.z);
    group.add(edge);
  }
  addContactShadow(group, materials, 0, 25.2, 3.4, 1.4, 0.2);

  return {
    group,
    interactables,
    update(dt) {
      for (const step of animated) step(dt);
    },
    dispose() {
      scene.remove(group);
      group.traverse((object) => {
        if (object.isMesh) object.geometry?.dispose?.();
      });
    }
  };
}

/* ------------------------------------------------------------
   صور الرواد (JPG) — تُحمّل قبل أول إطار
   ------------------------------------------------------------ */
export async function loadPortraitTextures(content, renderer) {
  const anisotropy = renderer.capabilities.getMaxAnisotropy() || 1;
  const textures = {};

  await Promise.all(
    (content?.pioneers || []).map(async (pioneer) => {
      try {
        const image = new Image();
        image.decoding = "async";
        await new Promise((resolve, reject) => {
          image.onload = resolve;
          image.onerror = reject;
          image.src = pioneer.img;
        });

        const canvas = document.createElement("canvas");
        canvas.width = 1024;
        canvas.height = 1280;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(image, 0, 0, canvas.width, canvas.height);

        const texture = new THREE.CanvasTexture(canvas);
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.anisotropy = anisotropy;
        texture.minFilter = THREE.LinearMipmapLinearFilter;
        texture.needsUpdate = true;
        textures[pioneer.id] = texture;
      } catch {
        textures[pioneer.id] = null;
      }
    })
  );
  return textures;
}

/* ------------------------------------------------------------
   قاعة المنهج
   ------------------------------------------------------------ */
export function buildMethod(scene, materials, content) {
  const group = new THREE.Group();
  group.name = "method-exhibits";
  scene.add(group);

  const animated = [];
  const interactables = [];
  const station = (content?.stations || []).find((item) => item.id === "method");
  const factors = content?.hero?.factors || [];
  const colors = ["#EFE7D9", "#EFE7D9", "#EFE7D9"];
  const hero = new THREE.Group();
  hero.name = "hall-method-hero";
  group.add(hero);
  // LAYOUT §1 + M3E §12: صف واحد عند z=10.4، جسم 3.2 ارتفاعًا
  const positions = [
    [-3.4, 10.4],
    [0, 10.4],
    [3.4, 10.4]
  ];
  const height = 3.2;
  const depth = 1.1;
  const width = 1.35;
  const frontZ = 10.4 + depth / 2; // 10.95

  positions.forEach(([x, z], index) => {
    const color = colors[index];
    const geometry = roundedBoxGeometry(width, depth, height, 0.14);
    const body = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({
      color,
      roughness: 0.68,
      metalness: 0.03
    }));
    body.position.set(x, height / 2, z);
    body.castShadow = true;
    body.receiveShadow = true;
    hero.add(body);

    // M11: شريط علوي طيني 0.12
    const topStrip = new THREE.Mesh(
      new THREE.BoxGeometry(width, 0.12, depth),
      new THREE.MeshStandardMaterial({
        color: PALETTE.accent,
        roughness: 0.55,
        metalness: 0.05
      })
    );
    topStrip.position.set(x, height - 0.06, z);
    topStrip.castShadow = true;
    hero.add(topStrip);

    const factor = factors[index] || { num: "", label: "", sub: "" };
    const texture = makePanel({
      num: factor.num,
      text: factor.label,
      sub: factor.sub,
      color: PALETTE.accent,
      tone: "paper",
      font: "serif",
      widthM: 1.18,
      heightM: 2.0,
      padding: 0.09,
      pixelWidth: 1024,
      numPx: 88,
      titlePx: 128,
      subPx: 44,
      borderPx: 2
    });
    // لوحة ملتصقة بالوجه الأمامي للمسلّة (M8: مركزها y=1.75)
    const panel = flatPanel(texture, 1.18, 2.0, materials);
    panel.position.set(x, 1.75, 10.951);
    hero.add(panel);
    interactables.push({
      object: panel.userData.panel,
      data: {
        title: factor.label,
        body: `${factor.sub}\n${content?.hero?.line || ""}`.trim()
      }
    });

    addContactShadow(group, materials, x, z, 1.8, 1.5, 0.2);
  });

  /* جدار يسار: لوحة «ثلاثة مبادئ» واحدة 2.0×1.5 (M10) */
  const principles = (station?.details || [])
    .filter((item) => item.type === "article")
    .slice(0, 3);
  const principleText = principles
    .map((p, i) => `0${i + 1}. ${p.paragraphs?.[0] || ""}`)
    .join("\n");
  const principlesTexture = makePanel({
    kicker: "ثلاثة مبادئ",
    text: principleText,
    color: PALETTE.accent,
    tone: "paper",
    font: "sans",
    widthM: 2.0,
    heightM: 1.5,
    padding: 0.08,
    pixelWidth: 1024,
    titlePx: 32
  });
  const principlesPanel = flatPanel(principlesTexture, 2.0, 1.5, materials);
  principlesPanel.position.set(-5.82, 1.9, 9.2);
  principlesPanel.rotation.y = Math.PI / 2;
  group.add(principlesPanel);

  /* مقعدان: 2.2×0.42×0.55 عند (±3.0, 0.21, 15.3) */
  function buildBench(x) {
    const bench = new THREE.Mesh(
      new THREE.BoxGeometry(2.2, 0.42, 0.55),
      materials.wallPlain
    );
    bench.position.set(x, 0.21, 15.3);
    bench.castShadow = true;
    bench.receiveShadow = true;
    group.add(bench);

    for (const y of [0.02, 0.42]) {
      const rim = new THREE.Mesh(
        new THREE.BoxGeometry(2.2, 0.02, 0.55),
        materials.trim
      );
      rim.position.set(x, y, 15.3);
      group.add(rim);
    }
    addContactShadow(group, materials, x, 15.3, 2.5, 0.9, 0.2);
  }

  buildBench(-3.0);
  buildBench(3.0);

  return {
    group,
    interactables,
    update(dt) {
      for (const step of animated) step(dt);
    },
    dispose() {
      scene.remove(group);
      group.traverse((object) => {
        if (object.isMesh) object.geometry?.dispose?.();
      });
    }
  };
}

/* ------------------------------------------------------------
   قاعة الرواد
   ------------------------------------------------------------ */
export function buildPioneers(scene, materials, content, portraitTextures = {}) {
  const group = new THREE.Group();
  group.name = "pioneers-exhibits";
  scene.add(group);

  const interactables = [];
  const pioneers = content?.pioneers || [];
  const hero = new THREE.Group();
  hero.name = "hall-pioneers-hero";
  group.add(hero);

  /* جدار معرض حر: 10.0×4.6×0.28 عند (0, 2.3, -8.6) */
  const wall = new THREE.Mesh(
    new THREE.BoxGeometry(10.0, 4.6, 0.28),
    materials.wallPlain
  );
  wall.position.set(0, 2.3, -8.6);
  wall.castShadow = true;
  wall.receiveShadow = true;
  hero.add(wall);

  // M11: حافة كريمية رفيعة 0.02 حول محيط الجدار
  const creamEdge = new THREE.MeshBasicMaterial({ color: "#EFE7D9", toneMapped: false });
  const edgeSpecs = [
    { w: 10.0, h: 0.02, x: 0, y: 4.6 },
    { w: 10.0, h: 0.02, x: 0, y: 0.0 },
    { w: 0.02, h: 4.6, x: -5.0, y: 2.3 },
    { w: 0.02, h: 4.6, x: 5.0, y: 2.3 }
  ];
  for (const spec of edgeSpecs) {
    const edge = new THREE.Mesh(
      new THREE.BoxGeometry(spec.w, spec.h, 0.02),
      creamEdge
    );
    edge.position.set(spec.x, spec.y, -8.45);
    hero.add(edge);
  }
  addContactShadow(group, materials, 0, -8.6, 10.4, 1.0, 0.24);

  // شريط ember أفقي (0.04) عند y=3.85، من x=-4.0 إلى +4.0
  const emberStrip = new THREE.Mesh(
    new THREE.BoxGeometry(8.0, 0.04, 0.03),
    new THREE.MeshBasicMaterial({ color: PALETTE.ember, toneMapped: false })
  );
  emberStrip.position.set(0, 3.85, -8.44);
  hero.add(emberStrip);

  /* الصور الثلاث على وجه الجدار الأمامي (z=-8.45): 2.2×2.7، إطار أسود 0.05 */
  const rowX = [-3.6, 0, 3.6];
  const portraitY = 2.35;
  const wallZ = -8.45;

  pioneers.slice(0, 3).forEach((pioneer, index) => {
    if (!pioneer) return;
    const x = rowX[index];

    const texture = portraitTextures[pioneer.id];
    let portrait;
    if (texture) {
      portrait = flatPanel(texture, 2.2, 2.7, materials);
    } else {
      const fallback = makePanel({
        text: pioneer.mono || pioneer.name,
        sub: pioneer.name,
        tone: "paper",
        font: "serif",
        widthM: 2.2,
        heightM: 2.7,
        padding: 0.1
      });
      portrait = flatPanel(fallback, 2.2, 2.7, materials);
    }
    portrait.position.set(x, portraitY, wallZ);
    hero.add(portrait);
    interactables.push({
      object: portrait.userData.panel,
      data: {
        title: pioneer.name,
        body: `${pioneer.dates}\n${pioneer.role} · ${pioneer.country}\n${pioneer.line}`
      }
    });

    // لوحة الاسم: 1.9×0.5 تحت كل صورة، اسم 56px وتواريخ 40px (LTR)
    const labelTexture = makePanel({
      text: pioneer.name,
      sub: `\u200E${pioneer.dates}\u200E`,
      tone: "paper",
      font: "serif",
      widthM: 1.9,
      heightM: 0.5,
      padding: 0.04,
      pixelWidth: 1024,
      titlePx: 56,
      subPx: 40,
      borderPx: 3
    });
    const label = flatPanel(labelTexture, 1.9, 0.5, materials, {
      border: 0.02
    });
    label.position.set(x, 0.62, wallZ + 0.02);
    hero.add(label);
    interactables.push({
      object: label.userData.panel,
      data: {
        title: pioneer.name,
        body: `${pioneer.dates}\n${pioneer.line}`
      }
    });
  });

  /* مقعد مقعّر: قطر 1.2 عند (0, 0.225, -4.9)، داكن #2A221A + حافة كريمية #EFE7D9 */
  const benchPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.6, 0.0),
    new THREE.Vector2(0.6, 0.45),
    new THREE.Vector2(0.22, 0.41),
    new THREE.Vector2(0.0, 0.39)
  ];
  const bench = new THREE.Mesh(
    new THREE.LatheGeometry(benchPts, 64),
    new THREE.MeshStandardMaterial({
      color: "#2A221A",
      roughness: 0.6,
      metalness: 0.02
    })
  );
  bench.position.set(0, 0, -4.9);
  bench.castShadow = true;
  bench.receiveShadow = true;
  group.add(bench);

  // حافة سفلية كريمية #EFE7D9 بسماكة 0.03
  const bottomEdge = new THREE.Mesh(
    new THREE.TorusGeometry(0.6, 0.03, 8, 80),
    new THREE.MeshStandardMaterial({
      color: "#EFE7D9",
      roughness: 0.5,
      metalness: 0.03
    })
  );
  bottomEdge.rotation.x = Math.PI / 2;
  bottomEdge.position.set(0, 0.025, -4.9);
  group.add(bottomEdge);

  // وسادة علوية بلون ember فاتح (0.18 شفافية)
  const emberLight = new THREE.Color(PALETTE.ember).lerp(
    new THREE.Color(PALETTE.paper),
    0.62
  );
  const cushion = new THREE.Mesh(
    new THREE.CylinderGeometry(0.48, 0.48, 0.05, 64),
    new THREE.MeshStandardMaterial({
      color: emberLight,
      transparent: true,
      opacity: 0.18,
      roughness: 0.7,
      metalness: 0
    })
  );
  cushion.position.set(0, 0.4, -4.9);
  group.add(cushion);

  addContactShadow(group, materials, 0, -4.9, 1.6, 1.6, 0.2);

  return {
    group,
    interactables,
    update() {},
    dispose() {
      scene.remove(group);
      for (const texture of Object.values(portraitTextures)) {
        texture?.dispose?.();
      }
      group.traverse((object) => {
        if (object.isMesh) object.geometry?.dispose?.();
      });
    }
  };
}


/* ------------------------------------------------------------
   قاعة المفاهيم — «جدار المصطلحات» (LAYOUT §3)
   ثماني بطاقات تفتح اللوحة الجانبية عند النقر + لوحة بيان + مقعد.
   ------------------------------------------------------------ */
export function buildConcepts(scene, materials, content) {
  const group = new THREE.Group();
  group.name = "concepts-exhibits";
  scene.add(group);

  const interactables = [];
  const concepts = content?.concepts || [];
  const cardW = 1.7;
  const cardH = 1.45;
  const wallZ = -25.65;
  const hero = new THREE.Group();
  hero.name = "hall-concepts-hero";
  group.add(hero);
  const cardX = [3.05, 1.02, -1.02, -3.05];

  for (let i = 0; i < 8; i += 1) {
    const col = i % 4;
    const row = Math.floor(i / 4);
    // 01–04 (صف علوي) و05–08 (صف سفلي) من اليمين إلى اليسار
    const x = cardX[col];
    const y = row === 0 ? 3.25 : 1.45;
    const concept = concepts[i] || { num: "", title: "", sub: "", definition: "" };

    const frontTexture = makePanel({
      num: concept.num,
      text: concept.title,
      sub: concept.sub,
      color: PALETTE.accent,
      bg: i % 2 === 0 ? PALETTE.paper : "#EFE7D9",
      tone: "paper",
      font: "serif",
      widthM: cardW,
      heightM: cardH,
      padding: 0.08,
      pixelWidth: 1024,
      titlePx: 120,
      numPx: 96,
      subPx: 44,
      borderPx: 15
    });

    const card = new THREE.Mesh(
      new THREE.PlaneGeometry(cardW, cardH),
      makePanelMaterial(frontTexture)
    );
    card.position.set(x, y, wallZ);
    hero.add(card);

    // النقر يفتح اللوحة الجانبية بالمصطلح + التعريف الكامل (لا قلب)
    interactables.push({
      object: card,
      data: {
        title: concept.title,
        body: concept.definition || concept.sub || ""
      }
    });
  }

  /* لوحة البيان: 4.6×1.0 عند y=4.85 فوق البطاقات */
  const statementTexture = makePanel({
    kicker: "المفاهيم",
    text: "ثمانية مصطلحات تفتح النص على سياقه",
    sub: "اضغط على أي بطاقة لقراءة التعريف الكامل",
    color: PALETTE.violet,
    tone: "paper",
    font: "serif",
    widthM: 4.6,
    heightM: 1.0,
    padding: 0.09,
    pixelWidth: 2048,
    titlePx: 68,
    subPx: 28
  });
  const statement = flatPanel(statementTexture, 4.6, 1.0, materials);
  statement.position.set(0, 4.85, wallZ);
  hero.add(statement);
  interactables.push({
    object: statement.userData.panel,
    data: {
      title: "ثمانية مصطلحات",
      body: "اضغط على أي بطاقة لقراءة التعريف الكامل لكل مصطلح."
    }
  });

  // شريط lavender علوي فوق لوحة البيان
  const colorBar = new THREE.Mesh(
    new THREE.BoxGeometry(4.6, 0.1, 0.03),
    new THREE.MeshBasicMaterial({ color: PALETTE.lavender, toneMapped: false })
  );
  colorBar.position.set(0, 4.85 + 0.5 + 0.05, wallZ);
  hero.add(colorBar);

  /* مقعد دائري: قطر 1.2 ارتفاع 0.45 عند (0, 0.225, -19.5) */
  const bench = new THREE.Mesh(
    new THREE.CylinderGeometry(0.6, 0.6, 0.45, 72),
    new THREE.MeshStandardMaterial({
      color: "#2A221A",
      roughness: 0.6,
      metalness: 0.02
    })
  );
  bench.position.set(0, 0.225, -19.5);
  bench.castShadow = true;
  bench.receiveShadow = true;
  group.add(bench);

  const benchRim = new THREE.Mesh(
    new THREE.TorusGeometry(0.6, 0.03, 8, 80),
    new THREE.MeshStandardMaterial({
      color: "#EFE7D9",
      roughness: 0.5,
      metalness: 0.03
    })
  );
  benchRim.rotation.x = Math.PI / 2;
  benchRim.position.set(0, 0.45, -19.5);
  group.add(benchRim);
  addContactShadow(group, materials, 0, -19.5, 1.6, 1.6, 0.2);

  /* أرضية: حلقتان رفيعتان lavender + black نصف قطر 1.6/1.7 */
  const ringMaterial = (color) =>
    new THREE.MeshBasicMaterial({ color, toneMapped: false, side: THREE.DoubleSide });
  const lavenderRing = new THREE.Mesh(
    new THREE.RingGeometry(1.6, 1.63, 96),
    ringMaterial(PALETTE.lavender)
  );
  lavenderRing.rotation.x = -Math.PI / 2;
  lavenderRing.position.set(0, 0.007, -19.5);
  group.add(lavenderRing);

  const blackRing = new THREE.Mesh(
    new THREE.RingGeometry(1.7, 1.73, 96),
    ringMaterial(PALETTE.carbon)
  );
  blackRing.rotation.x = -Math.PI / 2;
  blackRing.position.set(0, 0.008, -19.5);
  group.add(blackRing);

  return {
    group,
    interactables,
    update() {},
    dispose() {
      scene.remove(group);
      group.traverse((object) => {
        if (object.isMesh) object.geometry?.dispose?.();
      });
    }
  };
}


/* ------------------------------------------------------------
   قاعة التطبيق — «منصات مفتوحة» (M3B)
   غلاف «الأيام» + ثلاث منصات رمزية + خط زمني + لوحة «عدسة المنهج».
   ------------------------------------------------------------ */
const TIMELINE_YEARS = ["1889", "1902", "1914", "1917", "1926", "1929", "1950"];

function parseApplicationTimeline(details) {
  const stations = [];
  let current = null;
  for (const item of details || []) {
    if (item.type === "h4") {
      current = { title: item.text, paragraph: "", effect: "", tags: [] };
      stations.push(current);
      continue;
    }
    if (!current) continue;
    if (item.type === "p") {
      if (!current.paragraph) current.paragraph = item.text;
      else if (!current.effect && item.text.startsWith("أثر المنهج")) current.effect = item.text;
    } else if (item.type === "list" && !current.tags.length) {
      current.tags = item.items || [];
    }
  }
  return stations.slice(0, 7).map((station, index) => ({
    ...station,
    year: TIMELINE_YEARS[index] || ""
  }));
}

function shortLine(text, max = 82) {
  const value = String(text || "").replace(/\s+/g, " ").trim();
  return value.length > max ? `${value.slice(0, max - 1)}…` : value;
}

export function buildApplication(scene, materials, content) {
  const group = new THREE.Group();
  group.name = "application-exhibits";
  scene.add(group);

  const interactables = [];
  const station = (content?.stations || []).find(
    (item) => item.id === "application"
  );
  const triad = content?.verse?.triad || [];
  const hero = new THREE.Group();
  hero.name = "hall-application-hero";
  group.add(hero);

  /* ملصق واحد 3.0×3.8 عند (0, 2.5, -33.45): غلاف «الأيام» + السنوات السبع داخل النسيج */
  const posterTexture = makeApplicationPosterTexture(station?.details);
  const poster = flatPanel(posterTexture, 3.0, 3.8, materials);
  poster.position.set(0, 2.5, -33.45);
  hero.add(poster);
  interactables.push({
    object: poster.userData.panel,
    data: {
      title: "«الأيام»",
      body: parseApplicationTimeline(station?.details)
        .map((t) => `${t.year} · ${t.title}`)
        .join("\n")
    }
  });

  /* منصتان (لا ثلاث) على الجانبين عند x=±4.5، z=-30.8 */
  const baseMaterial = new THREE.MeshStandardMaterial({
    color: PALETTE.wall,
    roughness: 0.95,
    metalness: 0
  });
  const z = -30.8;
  const platformPositions = [
    { x: -4.5, triadIndex: 1, kind: "env" },
    { x: 4.5, triadIndex: 0, kind: "race" }
  ];

  platformPositions.forEach((spec) => {
    // قاعدة 1.2×1.05×1.2
    const base = new THREE.Mesh(
      new THREE.BoxGeometry(1.2, 1.05, 1.2),
      baseMaterial
    );
    base.position.set(spec.x, 0.525, z);
    base.castShadow = true;
    base.receiveShadow = true;
    group.add(base);

    // حدّ أسود علوي 0.02
    const topFrame = new THREE.Mesh(
      new THREE.BoxGeometry(1.2, 0.02, 1.2),
      materials.trim
    );
    topFrame.position.set(spec.x, 1.05, z);
    group.add(topFrame);

    const topY = 1.05;
    if (spec.kind === "env") {
      const colors = [PALETTE.paper, "#EFE7D9", PALETTE.accent];
      for (let t = 0; t < 3; t += 1) {
        const layer = new THREE.Mesh(
          new THREE.BoxGeometry(0.75 - t * 0.12, 0.12, 0.5),
          new THREE.MeshStandardMaterial({
            color: colors[t],
            roughness: 0.7,
            metalness: 0.02
          })
        );
        layer.position.set(spec.x, topY + 0.08 + t * 0.16, z);
        group.add(layer);
      }
      const water = new THREE.Mesh(
        new THREE.BoxGeometry(0.77, 0.05, 0.12),
        new THREE.MeshStandardMaterial({
          color: PALETTE.accent,
          roughness: 0.2,
          metalness: 0.1
        })
      );
      water.position.set(spec.x, topY + 0.02, z + 0.18);
      group.add(water);
    } else {
      const scroll = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.18, 0.7, 28),
        materials.wallPlain
      );
      scroll.rotation.z = Math.PI / 2;
      scroll.position.set(spec.x, topY + 0.24, z);
      group.add(scroll);
      const belt = new THREE.Mesh(
        new THREE.TorusGeometry(0.19, 0.02, 8, 36),
        materials.trim
      );
      belt.rotation.y = Math.PI / 2;
      belt.position.set(spec.x + 0.18, topY + 0.24, z);
      group.add(belt);
      const letterTexture = makePanel({
        text: "ع",
        tone: "paper",
        font: "serif",
        widthM: 0.28,
        heightM: 0.28,
        padding: 0.02,
        pixelWidth: 256,
        borderPx: 2
      });
      const letter = new THREE.Mesh(
        new THREE.PlaneGeometry(0.28, 0.28),
        makePanelMaterial(letterTexture)
      );
      letter.position.set(spec.x, topY + 0.24, z + 0.21);
      group.add(letter);
    }

    // لوحة تعريف على وجه القاعدة الأمامي، خط 42px
    const triadItem = triad[spec.triadIndex] || { label: "", text: "" };
    const labelTexture = makePanel({
      text: triadItem.label,
      sub: shortLine(triadItem.text, 56),
      tone: "paper",
      font: "sans",
      widthM: 1.0,
      heightM: 0.42,
      padding: 0.04,
      pixelWidth: 512,
      titlePx: 42,
      subPx: 26,
      borderPx: 3
    });
    const label = flatPanel(labelTexture, 1.0, 0.42, materials, {
      border: 0.02
    });
    label.position.set(spec.x, 0.72, z + 0.61);
    group.add(label);
    interactables.push({
      object: label.userData.panel,
      data: { title: triadItem.label, body: triadItem.text }
    });

    addContactShadow(group, materials, spec.x, z, 1.7, 1.7, 0.2);
  });

  return {
    group,
    interactables,
    update() {},
    dispose() {
      scene.remove(group);
      posterTexture.dispose();
      group.traverse((object) => {
        if (object.isMesh) object.geometry?.dispose?.();
      });
    }
  };
}

/* ------------------------------------------------------------
   لوحة البيت (قاعة النص): خلفية حبر + شريط طيني + بيتان Serif
   ------------------------------------------------------------ */
function makeVersePanelTexture(verse) {
  const widthM = 7.4;
  const heightM = 3.2;
  const W = 2048;
  const H = Math.round((W * heightM) / widthM);
  const scale = W / widthM;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#14110D";
  ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = PALETTE.accent;
  ctx.fillRect(0, 0, W, 0.04 * scale);

  const pad = 0.1 * scale;
  ctx.direction = "rtl";
  ctx.textBaseline = "alphabetic";

  ctx.textAlign = "right";
  ctx.fillStyle = "rgba(239,231,217,0.7)";
  ctx.font = `400 36px ${FONT_SANS}`;
  ctx.fillText(verse.kicker || "", W - pad, pad + 36);

  const lines = verse.lines || [];
  const topArea = pad + 36 + 48;
  const bottomArea = H - pad - 30 - 24;
  const maxWidth = W - pad * 2;
  const maxHeight = Math.max(100, bottomArea - topArea);
  let size = 200;
  for (let attempt = 0; attempt < 90; attempt += 1) {
    ctx.font = `900 ${size}px ${FONT_SERIF}`;
    const fitsWidth = lines.every((l) => ctx.measureText(l).width <= maxWidth);
    if (fitsWidth && lines.length * size * 1.3 <= maxHeight) break;
    if (size <= 90) break;
    size = Math.max(90, size * 0.94);
  }
  ctx.textAlign = "center";
  ctx.fillStyle = "#EFE7D9";
  ctx.font = `900 ${size}px ${FONT_SERIF}`;
  const blockH = lines.length * size * 1.3;
  let baseline = topArea + (maxHeight - blockH) / 2 + size * 0.8;
  for (const line of lines) {
    ctx.fillText(line, W / 2, baseline);
    baseline += size * 1.3;
  }

  ctx.textAlign = "left";
  ctx.fillStyle = "rgba(239,231,217,0.6)";
  ctx.font = `400 30px ${FONT_SANS}`;
  ctx.fillText("المنهج التاريخي", pad, H - pad - 10);

  // الحدّ داخل النسيج (نص فاتح على خلفية داكنة)
  const border = Math.max(6, Math.round(W * 0.012));
  ctx.strokeStyle = "#EFE7D9";
  ctx.lineWidth = border;
  ctx.strokeRect(border / 2, border / 2, W - border, H - border);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

/* ------------------------------------------------------------
   قاعة النص (z -44…-34)
   ------------------------------------------------------------ */
export function buildVerse(scene, materials, content) {
  const group = new THREE.Group();
  group.name = "verse-exhibits";
  scene.add(group);

  const interactables = [];
  const hero = new THREE.Group();
  hero.name = "hall-verse-hero";
  group.add(hero);

  const verse = content?.verse || {};
  const triad = verse.triad || [];

  const panelTexture = makeVersePanelTexture(verse);

  const panel = new THREE.Mesh(
    new THREE.PlaneGeometry(7.4, 3.2),
    makePanelMaterial(panelTexture)
  );
  panel.position.set(0, 3.15, -43.55);
  hero.add(panel);
  interactables.push({
    object: panel,
    data: { title: "مطلع المعلقة", body: verse.note || "" }
  });

  const xs = [-2.2, 0, 2.2];
  triad.slice(0, 3).forEach((item, index) => {
    const x = xs[index];
    const z = -41.4;
    const base = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 0.85, 1.1),
      materials.wallPlain
    );
    base.position.set(x, 0.425, z);
    base.castShadow = true;
    base.receiveShadow = true;
    hero.add(base);

    const texture = makePanel({
      text: item.label,
      sub: shortLine(item.text, 52),
      color: PALETTE.accent,
      tone: "paper",
      font: "sans",
      widthM: 1.35,
      heightM: 0.95,
      padding: 0.06,
      pixelWidth: 1024,
      titlePx: 60,
      subPx: 40
    });
    const tilt = new THREE.Group();
    tilt.position.set(x, 1.32, z);
    tilt.rotation.x = THREE.MathUtils.degToRad(-18);
    hero.add(tilt);
    const plane = new THREE.Mesh(
      new THREE.PlaneGeometry(1.35, 0.95),
      makePanelMaterial(texture)
    );
    tilt.add(plane);
    interactables.push({
      object: plane,
      data: { title: item.label, body: item.text }
    });
    addContactShadow(group, materials, x, z, 1.6, 1.6, 0.2);
  });

  return {
    group,
    interactables,
    update() {},
    dispose() {
      scene.remove(group);
      group.traverse((object) => {
        if (object.isMesh) object.geometry?.dispose?.();
      });
    }
  };
}

/* تحميل ملصق الفيلم (M9: بدون عنوان متراكب — البوستر الأصلي فقط) */
export async function loadFilmPoster(content) {
  const url = content?.film?.poster || "../images/film-poster.jpg";
  try {
    const image = new Image();
    await new Promise((resolve, reject) => {
      image.onload = resolve;
      image.onerror = reject;
      image.src = url;
    });
    const texture = new THREE.Texture(image);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.magFilter = THREE.LinearFilter;
    texture.needsUpdate = true;
    return texture;
  } catch {
    return null;
  }
}

/* ------------------------------------------------------------
   قاعة الفيلم (z -54…-44)
   ------------------------------------------------------------ */
export function buildFilm(scene, materials, content, posterTexture) {
  const group = new THREE.Group();
  group.name = "film-exhibits";
  scene.add(group);

  const interactables = [];
  const hero = new THREE.Group();
  hero.name = "hall-film-hero";
  group.add(hero);

  const fallback = makePanel({
    text: "المنهج في ثلاث دقائق ونصف",
    tone: "ink",
    font: "serif",
    widthM: 7.2,
    heightM: 4.05,
    padding: 0.1,
    pixelWidth: 2048,
    titlePx: 120
  });
  const initialMap = posterTexture || fallback;
  const screenMaterial = new THREE.MeshBasicMaterial({
    map: initialMap,
    toneMapped: false,
    color: 0xffffff
  });
  const screen = new THREE.Mesh(
    new THREE.PlaneGeometry(7.2, 4.05),
    screenMaterial
  );
  screen.position.set(0, 3.05, -53.4);
  screen.name = "film-screen";
  hero.add(screen);

  const frame = new THREE.Mesh(
    new THREE.PlaneGeometry(7.2 + 0.16, 4.05 + 0.16),
    materials.trim
  );
  frame.position.set(0, 3.05, -53.4 - 0.008);
  hero.add(frame);

  const brassFrame = new THREE.Mesh(
    new THREE.PlaneGeometry(7.2 + 0.2, 4.05 + 0.2),
    materials.brass
  );
  brassFrame.position.set(0, 3.05, -53.4 - 0.016);
  hero.add(brassFrame);

  const caption = content?.film?.caption || "";
  const captionTexture = makePanel({
    text: caption,
    tone: "ink",
    font: "sans",
    widthM: 3.6,
    heightM: 0.4,
    padding: 0.04,
    pixelWidth: 1024,
    titlePx: 26
  });
  const captionPanel = flatPanel(captionTexture, 3.6, 0.4, materials);
  // أسفل الشاشة/الإطار بمسافة 0.3 م، بلا تقاطع (M8)
  captionPanel.position.set(0, 0.42, -53.25);
  group.add(captionPanel);

  const seatGeometry = new THREE.BoxGeometry(0.55, 0.4, 0.5);
  const seatMaterial = new THREE.MeshStandardMaterial({
    color: PALETTE.carbon,
    roughness: 0.82,
    metalness: 0.02
  });
  const seats = new THREE.InstancedMesh(seatGeometry, seatMaterial, 12);
  const dummy = new THREE.Object3D();
  let seatIndex = 0;
  for (const sz of [-46.6, -48.2, -49.8]) {
    for (const sx of [-2.7, -0.9, 0.9, 2.7]) {
      dummy.position.set(sx, 0.2, sz);
      dummy.updateMatrix();
      seats.setMatrixAt(seatIndex, dummy.matrix);
      seatIndex += 1;
    }
  }
  seats.instanceMatrix.needsUpdate = true;
  group.add(seats);

  for (const sx of [-3.6, -1.2, 1.2, 3.6]) {
    const strip = new THREE.Mesh(
      new THREE.PlaneGeometry(0.3, 9),
      new THREE.MeshBasicMaterial({ color: 0x3a3a3a })
    );
    strip.rotation.x = -Math.PI / 2;
    strip.position.set(sx, 0.012, -47);
    group.add(strip);
  }

  return {
    group,
    interactables,
    screen,
    screenMaterial,
    initialMap,
    update() {},
    dispose() {
      scene.remove(group);
      group.traverse((object) => {
        if (object.isMesh) object.geometry?.dispose?.();
      });
    }
  };
}

/* ------------------------------------------------------------
   قاعة المختبر والتقويم (z -60…-54)
   ------------------------------------------------------------ */
function wrapText(ctx, text, maxWidth) {
  const words = String(text || "").replace(/\s+/g, " ").trim().split(" ");
  const lines = [];
  let line = "";
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width <= maxWidth || !line) {
      line = test;
    } else {
      lines.push(line);
      line = word;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function drawEvalColumn(ctx, label, text, color, x, w, top, bottom) {
  ctx.fillStyle = color;
  ctx.fillRect(x, top, w, 46);
  ctx.fillStyle = "#EFE7D9";
  ctx.font = `700 34px ${FONT_SANS}`;
  ctx.textAlign = "center";
  ctx.fillText(label, x + w / 2, top + 33);

  ctx.font = `400 26px ${FONT_SANS}`;
  ctx.textAlign = "right";
  ctx.fillStyle = "#14110D";
  const bodyLines = wrapText(ctx, text, w - 30);
  let y = top + 46 + 30;
  for (const line of bodyLines) {
    if (y + 26 > bottom) break;
    ctx.fillText(line, x + w - 15, y);
    y += 34;
  }
}

/* ملصق المختبر (M10): عنوان القاعة + عمودان (طيني/حبر) + سطر النتيجة داخل نسيج واحد 5.0×2.4 */
function makeLabPosterTexture(evalData) {
  const widthM = 5.0;
  const heightM = 2.4;
  const W = 1600;
  const H = Math.round((W * heightM) / widthM);
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#F7F2E8";
  ctx.fillRect(0, 0, W, H);

  const border = Math.max(6, Math.round(W * 0.012));
  const pad = Math.round(W * 0.03);
  ctx.direction = "rtl";
  ctx.textBaseline = "alphabetic";

  ctx.textAlign = "center";
  ctx.fillStyle = "#14110D";
  ctx.font = `900 74px ${FONT_SERIF}`;
  ctx.fillText("المختبر والتقويم", W / 2, pad + 74);

  const gap = Math.round(W * 0.04);
  const colW = (W - pad * 2 - gap) / 2;
  const colTop = pad + 74 + 40;
  const colBottom = H - pad - 96;

  const pro = evalData?.pro || {};
  const con = evalData?.con || {};
  drawEvalColumn(ctx, pro.label || "ما يفعله", pro.text || "", PALETTE.accent, W - pad - colW, colW, colTop, colBottom);
  drawEvalColumn(ctx, con.label || "ما يغفله", con.text || "", PALETTE.inkSoft, pad, colW, colTop, colBottom);

  // سطر النتيجة: fitText ضمن 92% من العرض (بحد أقصى سطرين)
  const result = String(evalData?.result || "").replace(/\s*\n+\s*/g, " ");
  const maxResultWidth = W * 0.92;
  ctx.textAlign = "center";
  ctx.fillStyle = "#14110D";
  let resultSize = 30;
  let resultLines = [];
  for (let attempt = 0; attempt < 40; attempt += 1) {
    ctx.font = `700 ${resultSize}px ${FONT_SANS}`;
    resultLines = wrapText(ctx, result, maxResultWidth);
    if (resultLines.length <= 2) break;
    resultSize = Math.max(20, resultSize * 0.94);
  }
  const resultBottom = H - pad - 18;
  for (let i = 0; i < resultLines.length; i += 1) {
    ctx.fillText(resultLines[i], W / 2, resultBottom - (resultLines.length - 1 - i) * (resultSize * 1.2));
  }

  ctx.strokeStyle = "#14110D";
  ctx.lineWidth = border;
  ctx.strokeRect(border / 2, border / 2, W - border, H - border);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

export function buildLab(scene, materials, content) {
  const group = new THREE.Group();
  group.name = "lab-exhibits";
  scene.add(group);

  const interactables = [];
  const hero = new THREE.Group();
  hero.name = "hall-lab-hero";
  group.add(hero);

  const evalData = content?.eval || {};
  const pro = evalData.pro || {};
  const con = evalData.con || {};
  const result = evalData.result || "";

  const kioskSpecs = [
    { x: -1.25, num: "08", title: "المختبر — صنف الدليل", kind: "lab" },
    { x: 1.25, num: "06", title: "التقويم — اختبر فهمك", kind: "quiz" }
  ];
  kioskSpecs.forEach((spec) => {
    const base = new THREE.Mesh(
      new THREE.BoxGeometry(1.2, 1.0, 0.7),
      materials.wallPlain
    );
    base.position.set(spec.x, 0.5, -57.6);
    base.castShadow = true;
    base.receiveShadow = true;
    group.add(base);

    const screenTexture = makePanel({
      num: spec.num,
      text: spec.title,
      color: PALETTE.accent,
      tone: "paper",
      font: "sans",
      widthM: 0.9,
      heightM: 0.75,
      padding: 0.04,
      pixelWidth: 1024,
      numPx: 40,
      titlePx: 64,
      borderPx: 3
    });
    const tilt = new THREE.Group();
    tilt.position.set(spec.x, 1.10, -57.6 + 0.22);
    tilt.rotation.x = -0.28;
    tilt.rotation.y = 0;
    group.add(tilt);
    const screen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.9, 0.75),
      makePanelMaterial(screenTexture)
    );
    tilt.add(screen);
    interactables.push({
      object: screen,
      data: { action: spec.kind, title: spec.title }
    });
    addContactShadow(group, materials, spec.x, -57.6, 1.6, 1.2, 0.2);
  });

  /* ملصق واحد 5.0×2.4 على الجدار الخلفي عند (0, 3.0, -59.68) */
  const labPosterTexture = makeLabPosterTexture(evalData);
  const labPoster = flatPanel(labPosterTexture, 5.0, 2.4, materials);
  labPoster.position.set(0, 3.0, -59.68);
  hero.add(labPoster);
  interactables.push({
    object: labPoster.userData.panel,
    data: {
      title: "المختبر والتقويم",
      body: `${pro.label || "ما يفعله"}: ${pro.text || ""}\n${con.label || "ما يغفله"}: ${con.text || ""}\n${result}`
    }
  });

  return {
    group,
    interactables,
    update() {},
    dispose() {
      scene.remove(group);
      labPosterTexture.dispose();
      group.traverse((object) => {
        if (object.isMesh) object.geometry?.dispose?.();
      });
    }
  };
}

/* ------------------------------------------------------------
   المخرج (z -68…-60)
   ------------------------------------------------------------ */
/* ملصق المخرج (M8): الاقتباس + الخلاصة + العلامة + الشكر + عمودا المراجع + سطر الإرشاد */
function makeExitPosterTexture(conclusion, references) {
  const widthM = 5.4;
  const heightM = 3.2;
  const W = 1500;
  const H = Math.round((W * heightM) / widthM);
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#F7F2E8";
  ctx.fillRect(0, 0, W, H);

  const border = Math.max(6, Math.round(W * 0.012));
  const pad = Math.round(W * 0.03);
  ctx.direction = "rtl";
  ctx.textBaseline = "alphabetic";

  ctx.textAlign = "center";
  ctx.fillStyle = "#14110D";

  ctx.font = `900 56px ${FONT_SERIF}`;
  let y = pad + 56;
  for (const line of wrapText(ctx, conclusion?.quote || "", W - pad * 2)) {
    ctx.fillText(line, W / 2, y);
    y += 56 * 1.5;
  }

  y += 16;
  ctx.font = `400 32px ${FONT_SANS}`;
  ctx.fillStyle = "rgba(20,17,13,0.85)";
  for (const line of wrapText(ctx, conclusion?.text || "", W - pad * 2)) {
    ctx.fillText(line, W / 2, y);
    y += 32 * 1.5;
  }

  y += 18;
  ctx.fillStyle = "#14110D";
  ctx.font = `700 28px ${FONT_SANS}`;
  ctx.fillText("مختبر النقد الأدبي", W / 2, y);
  y += 28 * 1.6;
  ctx.fillText("شكرا لزيارتكم", W / 2, y);
  y += 28 * 1.6;

  // عمودان صغيران للمراجع (أول 8) بخط 30px
  y += 8;
  const refs = (references || []).slice(0, 8);
  const colGap = Math.round(W * 0.08);
  const colW = (W - pad * 2 - colGap) / 2;
  const refTop = y;
  ctx.font = `400 30px ${FONT_SANS}`;
  ctx.fillStyle = "rgba(20,17,13,0.72)";
  ctx.textAlign = "right";
  const colSpecs = [
    { lines: refs.slice(0, 4), right: W - pad },
    { lines: refs.slice(4, 8), right: pad + colW }
  ];
  colSpecs.forEach((col) => {
    col.lines.forEach((ref, ri) => {
      ctx.fillText(shortLine(ref, 28), col.right, refTop + ri * 34);
    });
  });
  y = refTop + 4 * 34;

  // سطر إرشاد صغير
  y += 14;
  ctx.textAlign = "center";
  ctx.fillStyle = "rgba(20,17,13,0.55)";
  ctx.font = `400 22px ${FONT_SANS}`;
  ctx.fillText("اضغط Esc للخروج من أي لوحة · زر الوضع النصي أعلى الصفحة", W / 2, y);

  ctx.strokeStyle = "#14110D";
  ctx.lineWidth = border;
  ctx.strokeRect(border / 2, border / 2, W - border, H - border);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

export function buildExit(scene, materials, content) {
  const group = new THREE.Group();
  group.name = "exit-exhibits";
  scene.add(group);

  const interactables = [];
  const hero = new THREE.Group();
  hero.name = "hall-exit-hero";
  group.add(hero);

  const conclusion = content?.conclusion || {};
  const references = content?.references || [];

  /* ملصق واحد 5.4×3.2 عند (0, 2.6, -67.55): اقتباس + خلاصة + علامة + شكر + مراجع */
  const exitTexture = makeExitPosterTexture(conclusion, references);
  const exitPoster = flatPanel(exitTexture, 5.4, 3.2, materials);
  exitPoster.position.set(0, 2.6, -67.55);
  hero.add(exitPoster);
  interactables.push({
    object: exitPoster.userData.panel,
    data: {
      title: "الخلاصة",
      body: `${conclusion.quote || ""}\n${conclusion.text || ""}`
    }
  });

  return {
    group,
    interactables,
    update() {},
    dispose() {
      scene.remove(group);
      exitTexture.dispose();
      group.traverse((object) => {
        if (object.isMesh) object.geometry?.dispose?.();
      });
    }
  };
}
