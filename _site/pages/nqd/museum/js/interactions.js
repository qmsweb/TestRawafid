/* ============================================================
   التفاعل: raycast على المعروضات، تمييز المؤشر، وفتح اللوحة.
   ============================================================ */

import * as THREE from "three";

export class Interactions {
  constructor(camera, domElement, onSelect) {
    this.camera = camera;
    this.dom = domElement;
    this.onSelect = onSelect;
    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.targets = [];
    this.press = null;
    this.enabled = true;
    this._bind();
  }

  register(object, data) {
    if (!object) return;
    object.traverse((child) => {
      if (child.isMesh) {
        child.userData.museumData = data;
        this.targets.push(child);
      }
    });
  }

  setEnabled(value) {
    this.enabled = Boolean(value);
  }

  pick(event) {
    const rect = this.dom.getBoundingClientRect();
    this.pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects(this.targets, false);
    for (const hit of hits) {
      if (hit.object.visible && hit.object.userData.museumData) {
        return hit.object.userData.museumData;
      }
    }
    return null;
  }

  _bind() {
    this._onDown = (event) => {
      this.press = {
        id: event.pointerId,
        x: event.clientX,
        y: event.clientY
      };
    };

    this._onMove = (event) => {
      if (!this.enabled) return;
      const data = this.pick(event);
      this.dom.classList.toggle("is-hovering", Boolean(data));
    };

    this._onUp = (event) => {
      if (!this.enabled || !this.press || this.press.id !== event.pointerId) {
        this.press = null;
        return;
      }
      const distance = Math.hypot(
        event.clientX - this.press.x,
        event.clientY - this.press.y
      );
      this.press = null;
      if (distance > 8) return;
      const data = this.pick(event);
      if (data) this.onSelect?.(data);
    };

    this.dom.addEventListener("pointerdown", this._onDown);
    this.dom.addEventListener("pointermove", this._onMove);
    this.dom.addEventListener("pointerup", this._onUp);
    this.dom.addEventListener("pointercancel", this._onUp);
  }

  dispose() {
    this.dom.removeEventListener("pointerdown", this._onDown);
    this.dom.removeEventListener("pointermove", this._onMove);
    this.dom.removeEventListener("pointerup", this._onUp);
    this.dom.removeEventListener("pointercancel", this._onUp);
  }
}
