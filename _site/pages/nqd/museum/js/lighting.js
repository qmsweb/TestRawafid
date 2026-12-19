/* ============================================================
   الإضاءة (M10: هوية الحبر/الورق/طين):
   - AmbientLight(0x2a2118, 0.35) + HemisphereLight(#3a2f24, #0c0a08, 0.35)
   - بقع دافئة 0xffdcb0 شدة 1.1، زاوية 34°، penumbra 0.9 على كل معروض
   - ظلال ناعمة PCFSoft في high فقط
   ============================================================ */

import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { HALLS, PALETTE } from "./config.js";

const WARM = 0xffdcb0;
const DEG = (n) => (n * Math.PI) / 180;

export function setupLighting(scene, renderer, { quality = "high" } = {}) {
  const group = new THREE.Group();
  group.name = "lighting";
  scene.add(group);

  /* بيئة انعكاسات ناعمة (للزجاج والنحاس) */
  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const envTarget = pmrem.fromScene(room, 0.04);
  scene.environment = envTarget.texture;
  scene.environmentIntensity = quality === "high" ? 0.25 : 0.18;
  pmrem.dispose();

  const ambient = new THREE.AmbientLight(0x2a2118, 0.6);
  group.add(ambient);

  const hemisphere = new THREE.HemisphereLight(0x3a2f24, 0x0c0a08, 0.5);
  group.add(hemisphere);

  /* M11: نقاط جدارية دافئة في كل قاعة (باستثناء قاعة الفيلم الداكنة) */
  for (const hall of HALLS) {
    if (hall.dark) continue;
    const midZ = (hall.z[0] + hall.z[1]) / 2;
    for (const x of [-4.5, 4.5]) {
      const wallLight = new THREE.PointLight(0xffd9a8, 4, 9, 1.6);
      wallLight.position.set(x, 5.2, midZ);
      group.add(wallLight);
    }
  }

  /* بقعة دافئة على معروض */
  function warmSpot(position, target, intensity = 40, angle = 38, color = WARM) {
    const spot = new THREE.SpotLight(color, intensity, 14, DEG(angle), 0.9, 1);
    spot.position.set(...position);
    spot.target.position.set(...target);
    group.add(spot);
    group.add(spot.target);
    return spot;
  }

  /* البهو */
  warmSpot([0, 10.7, 24.6], [0, 1.32, 24.6], 45);
  for (const x of [-3.3, 0, 3.3]) {
    warmSpot([x, 8.4, 27.0], [x, 2.75, 27.0]);
  }
  warmSpot([0, 7.4, 27.6], [0, 4.2, 29.75]);
  // M11: بركة ضوء أسفل لوحة العنوان
  warmSpot([0, 8.5, 27.5], [0, 2, 29.6], 32);

  /* قاعة المنهج: ثلاث مسلّات + لوحة التعريف + مبادئ */
  for (const x of [-3.4, 0, 3.4]) {
    warmSpot([x, 6.4, 11.8], [x, 1.95, 10.4]);
  }
  warmSpot([4.4, 5.4, 12.2], [5.4, 1.95, 12.0]);
  warmSpot([-3.6, 5.6, 9.4], [-5.2, 1.9, 9.2]);

  /* قاعة الرواد */
  for (const x of [-3.6, 0, 3.6]) {
    warmSpot([x, 4.45, -7.0], [x, 2.35, -8.45]);
  }
  warmSpot([0, 4.6, -3.2], [0, 0.4, -3.2], 35, 40);

  /* قاعة المفاهيم */
  const cardX = [-3.0, -1.0, 1.0, 3.0];
  for (const y of [3.15, 1.42]) {
    for (const x of cardX) {
      warmSpot([x, y + 1.15, -24.1], [x, y, -25.65]);
    }
  }
  warmSpot([0, 6.0, -23.9], [0, 4.55, -25.65]);
  warmSpot([0, 4.4, -19.0], [0, 0.4, -19.0], 35, 40);

  /* قاعة التطبيق */
  warmSpot([0, 5.4, -31.8], [0, 2.55, -33.5]);
  for (const x of [-4.5, 4.5]) {
    warmSpot([x, 5.4, -29.4], [x, 1.6, -30.8]);
  }

  /* قاعة النص */
  warmSpot([0, 7.5, -39.5], [0, 3.15, -43.55], 35, 45);

  /* قاعة المختبر: بقعة على الكشكين */
  warmSpot([-1.25, 5.4, -56.4], [-1.25, 1.1, -57.6]);
  warmSpot([1.25, 5.4, -56.4], [1.25, 1.1, -57.6]);

  /* المخرج */
  warmSpot([0, 5.4, -65.8], [0, 2.75, -67.55]);

  return {
    group,
    update() {},
    dispose() {
      envTarget.dispose();
      scene.environment = null;
      scene.remove(group);
      group.traverse((object) => {
        if (object.isLight) object.dispose?.();
      });
    }
  };
}
