/* ============================================================
   إعدادات معرض النقد
   الألوان مأخوذة من متغيّرات الموقع (variables.css)، والظلال
   مشتقّة بمزج رمادي محايد فقط. الأبعاد والإحداثيات من SPEC §4.
   ============================================================ */

/* M10: هوية الصفحة (حبر/ورق/طين) — بلا تدرجات ولا ظلال */
export const PALETTE = {
  ink: "#14110D",
  inkDeep: "#1B1712",
  inkSoft: "#221C16",
  paper: "#F7F2E8",
  text: "#EFE7D9",
  accent: "#C2653F",
  line: "rgba(247,242,232,0.18)",

  // أسماء قديمة مبقاة كأسماء مستعارة لتجنّب كسر المراجع
  carbon: "#14110D",
  skyWash: "#F7F2E8",
  concrete: "#221C16",
  mist: "#221C16",
  blue: "#C2653F",
  mint: "#C2653F",
  lavender: "#C2653F",
  ember: "#C2653F",
  sun: "#C2653F",
  violet: "#C2653F",

  wall: "#1B1712",
  wallShade: "#221C16",
  ceiling: "#14110D",
  floor: "#241E18",
  plinth: "#221C16"
};

/* سمك الجدار 0.4 م، وفتحة القوس 4.2 م ارتفاعًا و3.2 م عرضًا */
export const WALL_T = 0.4;
export const ARCH = {
  width: 3.2,
  half: 1.6,
  height: 4.2,
  spring: 2.6
};

/* أبواب M3: فتحة مستطيلة واحدة في نهاية كل قاعة */
export const DOOR = {
  width: 2.6,
  half: 1.3,
  height: 3.4
};

/* القاعات من المدخل (z موجب) إلى المخرج (z سالب) */
export const HALLS = [
  {
    id: "atrium",
    title: "البهو",
    kind: "hall",
    z: [18, 30],
    width: 16,
    height: 11,
    accent: PALETTE.accent,
    accent2: PALETTE.accent
  },
  {
    id: "method",
    title: "المنهج",
    kind: "hall",
    z: [4, 18],
    width: 12,
    height: 8,
    accent: PALETTE.blue
  },
  {
    id: "pioneers",
    title: "الرواد",
    kind: "hall",
    z: [-10, 4],
    width: 14,
    height: 7.5,
    accent: PALETTE.ember
  },
  {
    id: "concepts",
    title: "المفاهيم",
    kind: "hall",
    z: [-26, -10],
    width: 12.7, // 12.7 ليقع الوجه الداخلي للجدارين عند ±6.35 (موضع بطاقات الجدارين في M3B)
    height: 8,
    accent: PALETTE.lavender,
    accent2: PALETTE.sun
  },
  {
    id: "application",
    title: "التطبيق",
    kind: "hall",
    z: [-34, -26],
    width: 13,
    height: 7.5,
    accent: PALETTE.mint
  },
  {
    id: "verse",
    title: "النص",
    kind: "hall",
    z: [-44, -34],
    width: 12,
    height: 9,
    accent: PALETTE.violet
  },
  {
    id: "film",
    title: "الفيلم",
    kind: "hall",
    z: [-54, -44],
    width: 11,
    height: 7,
    accent: PALETTE.accent,
    dark: true
  },
  {
    id: "lab",
    title: "المختبر والتقويم",
    kind: "hall",
    z: [-60, -54],
    width: 14,
    height: 7,
    accent: PALETTE.mint,
    accent2: PALETTE.sun
  },
  {
    id: "exit",
    title: "المخرج",
    kind: "hall",
    z: [-68, -60],
    width: 12,
    height: 10,
    accent: PALETTE.accent
  }
];

/* محطات الجولة التسع — موضع الكاميرا وهدف النظر */
export const STATIONS = [
  {
    id: "atrium",
    title: "البهو",
    line: "ثلاثة عوامل تتقاطع في كل نص: العرق، والبيئة، والزمان.",
    hero: "hall-atrium-hero",
    fill: 0.62,
    look: -1,
    fixed: true,
    pos: [0, 1.65, 21.8],
    target: [0, 3.6, 29.6]
  },
  {
    id: "method",
    title: "قاعة المنهج",
    line: "لا يقرأ النص معزولا عن العالم الذي أنتجه.",
    hero: "hall-method-hero",
    fill: 0.62,
    look: 1,
    pos: [0, 1.65, 14.6],
    target: [0, 1.95, 10.4]
  },
  {
    id: "pioneers",
    title: "قاعة الرواد",
    line: "من التأسيس الغربي إلى الامتداد العربي.",
    hero: "hall-pioneers-hero",
    fill: 0.62,
    look: 1,
    pos: [0, 1.65, -2.2],
    target: [0, 2.15, -8.45]
  },
  {
    id: "concepts",
    title: "قاعة المفاهيم",
    line: "ثمانية مصطلحات تفتح النص على سياقه.",
    hero: "hall-concepts-hero",
    fill: 0.62,
    look: 1,
    pos: [0, 1.65, -19.9],
    target: [0, 2.35, -25.65]
  },
  {
    id: "application",
    title: "قاعة التطبيق",
    line: "«الأيام»: سيرة تقرأ عصرها.",
    hero: "hall-application-hero",
    fill: 0.62,
    look: 1,
    pos: [0, 1.65, -29.2],
    target: [0, 2.3, -33.5]
  },
  {
    id: "verse",
    title: "قاعة النص",
    line: "بيت واحد يقرأ بثلاثية تين.",
    hero: "hall-verse-hero",
    fill: 0.68,
    look: 1,
    pos: [0, 1.65, -35.4],
    target: [0, 2.1, -42.0]
  },
  {
    id: "film",
    title: "قاعة الفيلم",
    line: "المنهج في ثلاث دقائق ونصف.",
    hero: "hall-film-hero",
    fill: 0.72,
    look: 1,
    pos: [0, 1.65, -45.3],
    target: [0, 2.3, -52.5]
  },
  {
    id: "lab",
    title: "المختبر والتقويم",
    line: "صنف الدليل، واختبر فهمك.",
    hero: "hall-lab-hero",
    fill: 0.62,
    look: 1,
    pos: [0, 1.65, -55.4],
    target: [0, 1.9, -59.2]
  },
  {
    id: "exit",
    title: "المخرج",
    line: "النص لا يشرح نفسه بنفسه.",
    hero: "hall-exit-hero",
    fill: 0.66,
    look: 1,
    pos: [0, 1.65, -61.2],
    target: [0, 2.1, -66.5]
  }
];

export const CAMERA = {
  fov: 60,
  near: 0.05,
  far: 220,
  eye: 1.65,
  duration: 2.4,
  maxYaw: (35 * Math.PI) / 180, // ±35°
  maxPitch: (12 * Math.PI) / 180, // ±12°
  sensitivity: 0.0028
};

export const QUALITY = {
  high: { pixelRatio: 2, shadows: true, dust: 280, anisotropy: 8 },
  low: { pixelRatio: 1, shadows: false, dust: 70, anisotropy: 4 }
};

/* حدود المسير بين القاعات (تُستخدم في التجوّل الحر) */
export const BOUNDARIES = [18, 4, -10, -26, -34, -44, -54, -60];

export function hallAtZ(z) {
  for (const hall of HALLS) {
    if (z >= hall.z[0] && z <= hall.z[1]) return hall;
  }
  return null;
}

export function detectQuality(forced) {
  if (forced === "low" || forced === "high") return forced;
  const cores = navigator.hardwareConcurrency || 8;
  const memory = navigator.deviceMemory || 8;
  const width = Math.min(window.screen?.width || 0, window.innerWidth || 0);
  const mobile = /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent);
  return cores >= 8 && memory >= 6 && width >= 900 && !mobile
    ? "high"
    : "low";
}

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

/* يمنع الخروج من حدود القاعة، ويسمح بالمرور من الأقواس فقط */
export function clampWalkPosition(position, previous) {
  position.y = CAMERA.eye;
  position.z = clamp(position.z, -67.55, 29.55);

  if (previous) {
    for (const boundary of BOUNDARIES) {
      const before = previous.z - boundary;
      const after = position.z - boundary;
      if (before * after < 0 && Math.abs(position.x) > DOOR.half - 0.15) {
        position.z = boundary + Math.sign(before) * 0.42;
      }
    }
  }

  const hall = hallAtZ(position.z);
  if (!hall) return position;

  const limit = hall.width / 2 - 0.42;
  position.x = clamp(position.x, -limit, limit);
  return position;
}
