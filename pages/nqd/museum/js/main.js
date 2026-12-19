/* ============================================================
   نقطة البداية: تهيئة WebGL، تحميل المحتوى والخطوط، بناء المشهد،
   الحلقة، إدارة الجودة، وواجهة التشخيص window.__museum.
   ============================================================ */

import * as THREE from "three";
import {
  CAMERA,
  HALLS,
  PALETTE,
  STATIONS,
  detectQuality
} from "./config.js";
import { loadContent } from "./content.js";
import { disposeAllTextures, initTypography, loadFonts } from "./typography.js";
import { createMaterials } from "./materials.js";
import { buildWorld } from "./world.js";
import { buildAtrium, buildMethod, buildPioneers, buildConcepts, buildApplication, buildVerse, buildFilm, buildLab, buildExit, loadPortraitTextures, loadFilmPoster } from "./exhibits.js";
import { setupLighting } from "./lighting.js";
import { createEffects } from "./effects.js";
import { CameraRig, frameHero, frameCheck } from "./camera.js";
import { Interactions } from "./interactions.js";
import { MuseumUI } from "./ui.js";

const params = new URLSearchParams(window.location.search);
const state = {
  ready: false,
  still: params.get("still") === "1",
  uiVisible: params.get("ui") !== "0",
  forcedQuality: params.get("q"),
  quality: "high",
  reducedMotion: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  elapsed: 0,
  fps: 60
};

document.body.classList.toggle("is-still", state.still);
document.body.classList.toggle("ui-hidden", !state.uiVisible);

let renderer = null;
let scene = null;
let camera = null;
let rig = null;
let ui = null;
let exhibits = null;
let methodExhibits = null;
let pioneerExhibits = null;
let conceptExhibits = null;
let applicationExhibits = null;
let verseExhibits = null;
let filmExhibits = null;
let labExhibits = null;
let exitExhibits = null;
let effects = null;
let interactions = null;
let exhibitGroups = null;
let activeHallId = null;
let dirty = true;
let rafId = 0;
let filmVideo = null;
let filmVideoTexture = null;
let filmEntered = false;

const clock = new THREE.Clock();
let fpsAccum = 0;
let fpsFrames = 0;
let lowMotionTime = 0;

/* ------------------------------------------------------------
   واجهة التشخيص (متاحة مبكرًا للاختبارات)
   ------------------------------------------------------------ */
const api = {
  ready: false,
  goTo(id) {
    if (!rig) return false;
    const index = rig.resolveIndex(id);
    if (index < 0) return false;
    goToIndex(index);
    return true;
  },
  next() {
    if (!rig) return false;
    return goToIndex(Math.min(rig.index + 1, STATIONS.length - 1));
  },
  prev() {
    if (!rig) return false;
    return goToIndex(Math.max(rig.index - 1, 0));
  },
  setStill(value) {
    state.still = Boolean(value);
    document.body.classList.toggle("is-still", state.still);
    rig?.setStill(state.still);
    if (state.still) {
      ui?.enter();
      renderNow();
    }
    dirty = true;
    return state.still;
  },
  stats() {
    const info = renderer?.info;
    return {
      ready: state.ready,
      quality: state.quality,
      still: state.still,
      station: rig ? STATIONS[rig.index]?.id : null,
      position: camera
        ? [
            Number(camera.position.x.toFixed(2)),
            Number(camera.position.y.toFixed(2)),
            Number(camera.position.z.toFixed(2))
          ]
        : null,
      transitioning: Boolean(rig?.transition),
      calls: info?.render.calls ?? 0,
      triangles: info?.render.triangles ?? 0,
      lines: info?.render.lines ?? 0,
      points: info?.render.points ?? 0,
      geometries: info?.memory.geometries ?? 0,
      textures: info?.memory.textures ?? 0,
      programs: info?.programs?.length ?? 0,
      fps: Math.round(state.fps),
      budget: {
        calls: 180,
        triangles: state.quality === "high" ? 250000 : 90000
      }
    };
  },
  frameCheck() {
    if (!scene || !camera) return [];
    const out = [];
    for (const station of STATIONS) {
      if (!station.hero) continue;
      const hero = scene.getObjectByName(station.hero);
      if (!hero) continue;
      positionCameraFor(station);
      const fc = frameCheck(camera, hero);
      out.push({
        id: station.id,
        pos: station.pos.map((v) => Math.round(v * 100) / 100),
        target: station.target.map((v) => Math.round(v * 100) / 100),
        ...fc
      });
    }
    return out;
  }
};
window.__museum = api;

function markDirty() {
  dirty = true;
}

function setActiveHall(hallId, keepId = null) {
  if (!exhibitGroups) return;
  for (const [id, hallGroup] of Object.entries(exhibitGroups)) {
    hallGroup.visible = id === hallId || id === keepId;
  }
  activeHallId = hallId;
  if (hallId === "film") enterFilm();
  else leaveFilm();
  showExitButtons(hallId === "exit");
}

/* عند مغادرة قاعة الفيلم: أوقف الفيديو، أعِد البوستر، وأخفِ زر التشغيل */
function leaveFilm() {
  if (filmVideo) filmVideo.pause();
  if (filmExhibits?.screenMaterial && filmExhibits.initialMap) {
    filmExhibits.screenMaterial.map = filmExhibits.initialMap;
    filmExhibits.screenMaterial.needsUpdate = true;
  }
  document.getElementById("film-overlay-play")?.setAttribute("hidden", "");
}

/* إنشاء نسيج الفيديو عند أول دخول لقاعة الفيلم فقط */
function enterFilm() {
  if (!filmExhibits) return;
  if (!filmEntered) {
    filmEntered = true;
    const video = document.getElementById("film-video");
    if (!video) return;
    filmVideo = video;
    const texture = new THREE.VideoTexture(video);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.minFilter = THREE.LinearFilter;
    texture.magFilter = THREE.LinearFilter;
    filmVideoTexture = texture;
    document.body.classList.add("museum-film-active");

    const playBtn = document.getElementById("film-play");
    const muteBtn = document.getElementById("film-mute");
    const progress = document.getElementById("film-progress");

    const setMuteIcon = () => {
      if (muteBtn) muteBtn.textContent = video.muted ? "🔇" : "🔊";
    };

    // إلغاء الكتم (volume=1) ثم التشغيل؛ عند رفض autoplay نرجع للكتم كي يشتغل
    const unmuteAndPlay = () => {
      video.muted = false;
      video.volume = 1;
      video.removeAttribute("muted");
      video.play().catch(() => {
        video.muted = true;
        video.play();
      });
      setMuteIcon();
    };

    // M8: أبقِ الشاشة على البوستر (بالعنوان) حتى يضغط الزائر زر التشغيل الكبير
    const overlayPlay = document.getElementById("film-overlay-play");
    if (overlayPlay) {
      overlayPlay.addEventListener("click", () => {
        if (!video || !filmExhibits) return;
        filmExhibits.screenMaterial.map = filmVideoTexture;
        filmExhibits.screenMaterial.needsUpdate = true;
        unmuteAndPlay();
        overlayPlay.setAttribute("hidden", "");
      });
    }

    if (playBtn) {
      playBtn.addEventListener("click", () => {
        if (!video) return;
        if (video.paused) unmuteAndPlay();
        else video.pause();
      });
    }
    if (muteBtn) {
      muteBtn.addEventListener("click", () => {
        video.muted = !video.muted;
        if (!video.muted) video.volume = 1;
        setMuteIcon();
      });
    }
    if (progress) {
      video.addEventListener("timeupdate", () => {
        if (video.duration) progress.value = (video.currentTime / video.duration) * 1000;
      });
      progress.addEventListener("input", () => {
        if (video.duration) video.currentTime = (progress.value / 1000) * video.duration;
      });
    }
  }

  // أظهر زر التشغيل الكبير عند كل دخول (قبل التشغيل)
  document.getElementById("film-overlay-play")?.removeAttribute("hidden");
}

/* زرّا المخرج الثابتان */
function showExitButtons(show) {
  document.body.classList.toggle("museum-exit-visible", Boolean(show));
}

function renderNow() {
  if (renderer && scene && camera) {
    renderer.render(scene, camera);
    dirty = false;
  }
}

/* FOV ثابت 60 كما في BRIEF-M3؛ لا يتغيّر بتغيّر النافذة */
function resolveFov() {
  return CAMERA.fov;
}

/* ------------------------------------------------------------
   التأطير التلقائي (BRIEF-M3E)
   ------------------------------------------------------------ */
function positionCameraFor(station) {
  camera.position.set(station.pos[0], station.pos[1], station.pos[2]);
  camera.lookAt(new THREE.Vector3(station.target[0], station.target[1], station.target[2]));
  camera.updateMatrixWorld();
}

/* يرجّع ناتج frameCheck لمحطة (يضع الكاميرا مؤقتًا) */
function frameCheckStation(station) {
  const hero = scene.getObjectByName(station.hero);
  if (!hero) return null;
  positionCameraFor(station);
  return frameCheck(camera, hero);
}

/* يحسب مواضع الكاميرا لكل محطة من مجموعة البطل، ويصحّحها آليًا */
function computeHeroFraming() {
  for (const station of STATIONS) {
    if (!station.hero || station.fixed) continue;
    const hero = scene.getObjectByName(station.hero);
    if (!hero) continue;

    const hall = HALLS.find((h) => h.id === station.id);
    const look = station.look ?? 1;
    const eye = 1.65;
    const margin = 0.55;
    const mobile = window.innerWidth < 640;
    let fill = mobile ? 0.9 : station.fill ?? 0.62;

    for (let iter = 0; iter < 60; iter += 1) {
      const frame = frameHero(camera, hero, fill, { look, eye });
      // حد القاعة: لا يتجاوز جدار المدخل ولا الجدار الخلفي
      if (hall) {
        frame.pos.z = Math.min(frame.pos.z, hall.z[1] - margin);
        frame.pos.z = Math.max(frame.pos.z, hall.z[0] + margin);
      }
      station.pos = [frame.pos.x, frame.pos.y, frame.pos.z];
      station.target = [frame.target.x, frame.target.y, frame.target.z];

      const fc = frameCheckStation(station);
      if (!fc) break;
      const largerDim = fc.hero[0] >= fc.hero[1] ? "w" : "h";
      const largerFrac = fc.screenFrac[largerDim];
      const minMargin = Math.min(
        fc.margins.top,
        fc.margins.bottom,
        fc.margins.left,
        fc.margins.right
      );

      if (minMargin < 0.04 || largerFrac > 0.78) {
        fill *= 0.95; // بعّد الكاميرا
        continue;
      }
      if (largerFrac < 0.60) {
        fill *= 1.05; // قرّب الكاميرا
        continue;
      }
      break; // نجح
    }
  }
}

function goToIndex(index) {
  if (!rig) return false;
  const clamped = Math.min(STATIONS.length - 1, Math.max(0, index));
  const previous = STATIONS[rig.index]?.id;
  rig.goTo(clamped);
  setActiveHall(
    STATIONS[clamped].id,
    state.still ? null : previous
  );
  ui?.setStation(clamped);
  ui?.closePanel();
  markDirty();
  if (state.still) renderNow();
  return true;
}

function step(delta) {
  if (!rig) return;
  const nextIndex = Math.min(
    STATIONS.length - 1,
    Math.max(0, rig.index + delta)
  );
  goToIndex(nextIndex);
}

function recenterView() {
  rig?.recenter();
  markDirty();
  if (state.still) renderNow();
}

function showFallback(message) {
  document.body.classList.add("museum-applying-fallback");
  ui?.el.loading?.classList.add("is-hidden");
  const fallback = document.getElementById("fallback");
  if (fallback) {
    fallback.hidden = false;
    const detail = fallback.querySelector("[data-fallback-message]");
    if (detail && message) detail.textContent = message;
  }
}

function hasWebGL() {
  try {
    const canvas = document.createElement("canvas");
    const gl =
      canvas.getContext("webgl2") ||
      canvas.getContext("webgl") ||
      canvas.getContext("experimental-webgl");
    if (!gl) return false;
    const lose = gl.getExtension("WEBGL_lose_context");
    lose?.loseContext();
    return true;
  } catch {
    return false;
  }
}

function applyQuality(nextQuality) {
  if (!renderer) return;
  state.quality = nextQuality;
  renderer.setPixelRatio(
    nextQuality === "low" ? 1 : Math.min(window.devicePixelRatio || 1, 2)
  );
  renderer.shadowMap.enabled = nextQuality === "high";
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  effects?.setQuality(nextQuality);
  ui?.setQuality(nextQuality);
  markDirty();
}

async function boot() {
  ui = new MuseumUI({
    stations: STATIONS,
    onNext: () => step(1),
    onPrev: () => step(-1),
    onSelect: (index) => goToIndex(index),
    onRecenter: recenterView,
    onEnter: () => markDirty()
  });

  if (!hasWebGL()) {
    showFallback("متصفحك لا يدعم WebGL المطلوب لعرض المعرض ثلاثي الأبعاد.");
    return;
  }

  ui.setProgress(0.06, "تجهيز المعرض…");
  let content = {};
  try {
    content = await loadContent();
  } catch (error) {
    console.warn("[museum] تعذر تحميل المحتوى، سيستخدم نص افتراضي.", error);
  }

  state.quality = detectQuality(state.forcedQuality);
  ui.setQuality(state.quality);
  document.body.dataset.quality = state.quality;

  const canvas = document.getElementById("scene");
  renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: "high-performance",
    stencil: false
  });
  renderer.setPixelRatio(
    state.quality === "low" ? 1 : Math.min(window.devicePixelRatio || 1, 2)
  );
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = state.quality === "high";
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  initTypography(renderer);
  ui.setProgress(0.2, "تحميل الخطوط…");
  await loadFonts();

  ui.setProgress(0.28, "تحميل صور الرواد…");
  const portraitTextures = await loadPortraitTextures(content, renderer);
  const filmPosterTexture = await loadFilmPoster(content);

  scene = new THREE.Scene();
  scene.background = new THREE.Color(PALETTE.carbon);
  api.scene = scene;
  api.THREE = THREE;

  camera = new THREE.PerspectiveCamera(
    resolveFov(),
    window.innerWidth / window.innerHeight,
    CAMERA.near,
    CAMERA.far
  );
  api.camera = camera;

  ui.setProgress(0.38, "بناء القاعات…");
  const materials = createMaterials(renderer, state.quality);
  const world = buildWorld(scene, materials);

  ui.setProgress(0.58, "إضاءة المعرض…");
  const lighting = setupLighting(scene, renderer, {
    quality: state.quality
  });

  ui.setProgress(0.74, "تثبيت المعروضات…");
  exhibits = buildAtrium(scene, materials, content);
  methodExhibits = buildMethod(scene, materials, content);
  pioneerExhibits = buildPioneers(scene, materials, content, portraitTextures);
  conceptExhibits = buildConcepts(scene, materials, content);
  applicationExhibits = buildApplication(scene, materials, content);
  verseExhibits = buildVerse(scene, materials, content);
  filmExhibits = buildFilm(scene, materials, content, filmPosterTexture);
  labExhibits = buildLab(scene, materials, content);
  exitExhibits = buildExit(scene, materials, content);

  exhibitGroups = {
    atrium: exhibits.group,
    method: methodExhibits.group,
    pioneers: pioneerExhibits.group,
    concepts: conceptExhibits.group,
    application: applicationExhibits.group,
    verse: verseExhibits.group,
    film: filmExhibits.group,
    lab: labExhibits.group,
    exit: exitExhibits.group
  };

  effects = createEffects(scene, materials, {
    quality: state.quality,
    reducedMotion: state.reducedMotion
  });

  ui.setProgress(0.86, "تأطير المعروضات…");
  computeHeroFraming();

  ui.setProgress(0.88, "ضبط الكاميرا…");
  rig = new CameraRig(camera, canvas, STATIONS, {
    still: state.still,
    reducedMotion: state.reducedMotion
  });
  rig.onArrive = (index) => {
    setActiveHall(STATIONS[index]?.id);
  };

  interactions = new Interactions(camera, canvas, (data) => {
    if (data.action === "lab") {
      ui.openInteractive("lab", content);
    } else if (data.action === "quiz") {
      ui.openInteractive("quiz", content);
    } else {
      ui.openPanel(data);
    }
    markDirty();
  });
  for (const item of exhibits.interactables) {
    interactions.register(item.object, item.data);
  }
  for (const item of methodExhibits.interactables || []) {
    interactions.register(item.object, item.data);
  }
  for (const item of pioneerExhibits.interactables || []) {
    interactions.register(item.object, item.data);
  }
  for (const item of conceptExhibits.interactables || []) {
    interactions.register(item.object, item.data);
  }
  for (const item of applicationExhibits.interactables || []) {
    interactions.register(item.object, item.data);
  }
  for (const item of verseExhibits.interactables || []) {
    interactions.register(item.object, item.data);
  }
  for (const item of labExhibits.interactables || []) {
    interactions.register(item.object, item.data);
  }

  const requested = params.get("stop");
  let startIndex = requested
    ? STATIONS.findIndex((station) => station.id === requested)
    : 0;
  if (startIndex < 0) startIndex = 0;

  rig.goTo(startIndex, { instant: true });
  ui.setStation(startIndex);
  ui.setProgress(0.96, "اللمسات الأخيرة…");

  /* أول إطار */
  renderer.render(scene, camera);
  state.ready = true;
  api.ready = true;
  document.body.dataset.museumReady = "1";
  ui.setReady();
  ui.setProgress(1, "المعرض جاهز");
  dirty = false;

  if (state.still) ui.enter();

  /* الحلقة */
  clock.start();
  rafId = window.requestAnimationFrame(tick);
}

let lastFrame = performance.now();

function tick(now) {
  rafId = window.requestAnimationFrame(tick);
  const dt = Math.min(0.05, Math.max(0, (now - lastFrame) / 1000));
  lastFrame = now;

  if (!state.still) {
    state.elapsed += dt;
    rig.update(dt);
    if (!state.reducedMotion) {
      exhibits.update(dt, state.elapsed);
      methodExhibits.update(dt, state.elapsed);
      pioneerExhibits.update(dt, state.elapsed);
      conceptExhibits.update(dt, state.elapsed);
      applicationExhibits.update(dt, state.elapsed);
      verseExhibits.update(dt, state.elapsed);
      filmExhibits.update(dt, state.elapsed);
      labExhibits.update(dt, state.elapsed);
      exitExhibits.update(dt, state.elapsed);
      effects.update(state.elapsed, dt);
    }
  }

  if (state.still && !dirty) return;
  dirty = false;

  renderer.render(scene, camera);

  fpsAccum += dt;
  fpsFrames += 1;
  if (fpsAccum >= 1) {
    state.fps = fpsFrames / fpsAccum;
    fpsAccum = 0;
    fpsFrames = 0;
    if (
      state.quality === "high" &&
      !state.forcedQuality &&
      state.fps < 40
    ) {
      lowMotionTime += 1;
      if (lowMotionTime >= 3) {
        lowMotionTime = 0;
        applyQuality("low");
      }
    } else {
      lowMotionTime = 0;
    }
  }
}

function onResize() {
  if (!renderer || !camera) return;
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.fov = resolveFov();
  camera.updateProjectionMatrix();
  if (state.still) renderNow();
}

window.addEventListener("resize", onResize);

/* لوحة المفاتيح: الأسهم بين المحطات، Esc لإغلاق اللوحات، F للتجول */
window.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    ui?.closePanel();
    markDirty();
    return;
  }
  if (!rig || ui?.isPanelOpen) return;
  if (event.key === "ArrowLeft") {
    event.preventDefault();
    step(1);
  } else if (event.key === "ArrowRight") {
    event.preventDefault();
    step(-1);
  }
});

boot().catch((error) => {
  console.warn("[museum] فشل تهيئة المشهد.", error);
  showFallback("تعذر تشغيل المشهد ثلاثي الأبعاد على هذا الجهاز.");
});

window.addEventListener("beforeunload", () => {
  window.cancelAnimationFrame(rafId);
  rig?.dispose();
  interactions?.dispose();
  exhibits?.dispose();
  methodExhibits?.dispose();
  pioneerExhibits?.dispose();
  conceptExhibits?.dispose();
  applicationExhibits?.dispose();
  effects?.dispose();
  disposeAllTextures();
  renderer?.dispose();
});
