/* ============================================================
   الكاميرا: جولة موجّهة (CatmullRom ثلاثي النقاط)، تحكم حر محدود
   بعد الوصول، ومشي حر اختياري مع تصادم مبسّط.
   ============================================================ */

import * as THREE from "three";
import { CAMERA } from "./config.js";

const V3 = THREE.Vector3;
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
}

/* ============================================================
   التأطير التلقائي (BRIEF-M3E):
   يحسب مسافة الكاميرا من صندوق مجموعة البطل بحيث يملأ البعد الأكبر
   نسبة `fill` من البعد المقابل في الإطار.
   ============================================================ */
export function frameHero(camera, heroObject, fill = 0.62, opts = {}) {
  const box = new THREE.Box3().setFromObject(heroObject);
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  const vFov = THREE.MathUtils.degToRad(camera.fov);
  const hFov = 2 * Math.atan(Math.tan(vFov / 2) * camera.aspect);
  let distance;
  if (camera.aspect < 1) {
    // M10: جوال (عمودي) — تأطير العرض فقط حتى لا يُقصّ عرض البطل
    const distH = (size.x / 2) / (Math.tan(hFov / 2) * 1.0);
    distance = distH + size.z / 2 + 0.6;
  } else {
    const distV = (size.y / 2) / (Math.tan(vFov / 2) * fill);
    const distH = (size.x / 2) / (Math.tan(hFov / 2) * fill);
    // البعد الأكبر للبطل هو من يحدد المسافة ليلتزم معيار 0.60–0.78
    distance = (size.x >= size.y ? distH : distV) + size.z / 2 + 0.6;
  }
  const look = opts.look ?? 1;
  const target = center.clone();
  const pos = new THREE.Vector3(
    center.x,
    opts.eye ?? 1.65,
    center.z + look * distance
  );
  return { pos, target, distance, size, center };
}

/* إسقاط صندوق البطل إلى NDC وحساب الحواف والنِسَب */
export function frameCheck(camera, heroObject) {
  const box = new THREE.Box3().setFromObject(heroObject);
  const size = box.getSize(new THREE.Vector3());
  camera.updateMatrixWorld();
  const corners = [];
  for (const sx of [-1, 1]) {
    for (const sy of [-1, 1]) {
      for (const sz of [-1, 1]) {
        corners.push(
          new THREE.Vector3(
            sx === 1 ? box.max.x : box.min.x,
            sy === 1 ? box.max.y : box.min.y,
            sz === 1 ? box.max.z : box.min.z
          )
        );
      }
    }
  }
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  const p = new THREE.Vector3();
  for (const c of corners) {
    p.copy(c).project(camera);
    minX = Math.min(minX, p.x);
    maxX = Math.max(maxX, p.x);
    minY = Math.min(minY, p.y);
    maxY = Math.max(maxY, p.y);
  }
  return {
    hero: [round1(size.x), round1(size.y)],
    screenFrac: {
      w: round3((maxX - minX) / 2),
      h: round3((maxY - minY) / 2)
    },
    margins: {
      top: round3((1 - maxY) / 2),
      bottom: round3((minY + 1) / 2),
      left: round3((minX + 1) / 2),
      right: round3((1 - maxX) / 2)
    },
    center: { x: round3((minX + maxX) / 2), y: round3((minY + maxY) / 2) }
  };
}

function round1(v) {
  return Math.round(v * 10) / 10;
}
function round3(v) {
  return Math.round(v * 1000) / 1000;
}

export class CameraRig {
  constructor(camera, domElement, stations, options = {}) {
    this.camera = camera;
    this.dom = domElement;
    this.stations = stations;
    this.still = Boolean(options.still);
    this.reducedMotion = Boolean(options.reducedMotion);
    this.index = 0;
    this.transition = null;
    this.baseYaw = 0;
    this.basePitch = 0;
    this.yaw = 0;
    this.pitch = 0;
    this.drag = null;
    this.onArrive = null;

    this._bind();
  }

  get currentStation() {
    return this.stations[this.index];
  }

  resolveIndex(target) {
    if (typeof target === "number") {
      return target >= 0 && target < this.stations.length ? target : -1;
    }
    return this.stations.findIndex((station) => station.id === target);
  }

  setBaseDirection(position, target) {
    const direction = target.clone().sub(position).normalize();
    this.baseYaw = Math.atan2(-direction.x, -direction.z);
    this.basePitch = Math.asin(clamp(direction.y, -1, 1));
    this.yaw = this.baseYaw;
    this.pitch = this.basePitch;
  }

  applyRotation() {
    this.camera.rotation.set(this.pitch, this.yaw, 0, "YXZ");
  }

  snapTo(position, target) {
    this.transition = null;
    this.camera.position.copy(position);
    this.setBaseDirection(position, target);
    this.applyRotation();
  }

  goTo(target, { instant = false, force = false } = {}) {
    const index = this.resolveIndex(target);
    if (index < 0) return false;
    const station = this.stations[index];
    const endPos = new V3(...station.pos);
    const endTarget = new V3(...station.target);

    if (
      index === this.index &&
      !force &&
      !instant &&
      !this.transition
    ) {
      return true;
    }

    this.index = index;

    if (instant || this.still || this.reducedMotion) {
      this.snapTo(endPos, endTarget);
      this.onArrive?.(index);
      return true;
    }

    const startPos = this.camera.position.clone();
    const startTarget = this.currentLookTarget();
    const distance = startPos.distanceTo(endPos);
    const mid = startPos.clone().lerp(endPos, 0.5);
    mid.y += Math.min(1.35, 0.55 + distance * 0.05);
    if (mid.y > 3.0) mid.y = 3.0;

    const midTarget = startTarget.clone().lerp(endTarget, 0.5);
    midTarget.y += 0.18;

    this.transition = {
      t: 0,
      startedAt: performance.now(),
      duration: CAMERA.duration,
      posCurve: new THREE.CatmullRomCurve3([startPos, mid, endPos], false, "catmullrom", 0.5),
      targetCurve: new THREE.CatmullRomCurve3(
        [startTarget, midTarget, endTarget],
        false,
        "catmullrom",
        0.5
      ),
      endPos,
      endTarget
    };
    return true;
  }

  currentLookTarget() {
    if (this.transition) {
      return this.transition.targetCurve.getPoint(this.transition.t);
    }
    const direction = new V3();
    this.camera.getWorldDirection(direction);
    return this.camera.position.clone().add(direction.multiplyScalar(6));
  }

  setStill(value) {
    this.still = Boolean(value);
    if (this.still && this.transition) {
      const end = this.transition;
      this.snapTo(end.endPos, end.endTarget);
    }
  }

  /* إعادة التمركز: العودة إلى اتجاه المحطة */
  recenter() {
    this.yaw = this.baseYaw;
    this.pitch = this.basePitch;
    this.applyRotation();
  }

  update(dt) {
    if (this.transition) {
      const transition = this.transition;
      const elapsed = (performance.now() - transition.startedAt) / 1000;
      transition.t = Math.min(1, elapsed / transition.duration);
      const progress = easeInOutCubic(transition.t);
      this.camera.position.copy(transition.posCurve.getPoint(progress));
      this.camera.lookAt(transition.targetCurve.getPoint(progress));
      if (transition.t >= 1) {
        this.snapTo(transition.endPos, transition.endTarget);
        this.onArrive?.(this.index);
      }
      return;
    }

    this.applyRotation();
  }

  _bind() {
    this._onPointerDown = (event) => {
      if (event.pointerType === "mouse" && event.button !== 0) return;
      this.drag = {
        id: event.pointerId,
        x: event.clientX,
        y: event.clientY
      };
      this.dom.setPointerCapture?.(event.pointerId);
      this.dom.classList.add("is-dragging");
    };

    this._onPointerMove = (event) => {
      if (!this.drag || event.pointerId !== this.drag.id) return;
      const dx = event.clientX - this.drag.x;
      const dy = event.clientY - this.drag.y;
      this.drag.x = event.clientX;
      this.drag.y = event.clientY;
      if (this.transition) return;

      const sensitivity = CAMERA.sensitivity;
      this.yaw = clamp(
        this.yaw - dx * sensitivity,
        this.baseYaw - CAMERA.maxYaw,
        this.baseYaw + CAMERA.maxYaw
      );
      this.pitch = clamp(
        this.pitch - dy * sensitivity,
        this.basePitch - CAMERA.maxPitch,
        this.basePitch + CAMERA.maxPitch
      );
    };

    this._onPointerUp = (event) => {
      if (!this.drag || event.pointerId !== this.drag.id) return;
      this.drag = null;
      this.dom.classList.remove("is-dragging");
    };

    this.dom.addEventListener("pointerdown", this._onPointerDown);
    this.dom.addEventListener("pointermove", this._onPointerMove);
    this.dom.addEventListener("pointerup", this._onPointerUp);
    this.dom.addEventListener("pointercancel", this._onPointerUp);
  }

  dispose() {
    this.dom.removeEventListener("pointerdown", this._onPointerDown);
    this.dom.removeEventListener("pointermove", this._onPointerMove);
    this.dom.removeEventListener("pointerup", this._onPointerUp);
    this.dom.removeEventListener("pointercancel", this._onPointerUp);
  }
}
