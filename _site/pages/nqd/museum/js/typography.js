/* ============================================================
   مصنع اللوحات النصية (canvas → CanvasTexture)
   - تشكيل عربي صحيح عبر direction = rtl
   - تقسيم الأسطر بكلمة كاملة وقياس measureText
   - دقة عرض 2048px، مع الحفاظ على النسبة للّوحات الطويلة
   ============================================================ */

import * as THREE from "three";

const FONT_SANS =
  '"Thmanyah Sans", "Noto Sans Arabic", "IBM Plex Sans Arabic", sans-serif';
const FONT_SERIF =
  '"Thmanyah Serif Text", "Noto Naskh Arabic", "Noto Sans Arabic", serif';

let maxAnisotropy = 4;
const liveTextures = new Set();

export function initTypography(renderer) {
  maxAnisotropy = renderer.capabilities.getMaxAnisotropy() || 4;
}

/* ------------------------------------------------------------
   تحميل خطوط الموقع. المسار الصحيح للإنتاج هو ../../../fonts
   نسبةً إلى museum/index.html (أي /fonts في جذر الموقع).
   في معاينة محلية جذورها museum/ نفسها لا يكون الخط متاحًا،
   فنترك البديل العربي من النظام بدل طلب شبكي ينتهي بـ404.
   ------------------------------------------------------------ */
function fontsStylesheetHref() {
  const path = window.location.pathname;
  if (/^\/museum(\/|$)/.test(path)) return null;
  return "../../../fonts/fonts.css";
}

async function ensureFontStylesheet() {
  const href = fontsStylesheetHref();
  if (!href) return null;
  return new Promise((resolve) => {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = href;
    link.onload = () => resolve(href);
    link.onerror = () => resolve(null);
    document.head.appendChild(link);
    window.setTimeout(() => resolve(href), 2500);
  });
}

export async function loadFonts() {
  await ensureFontStylesheet();
  const loads = [
    '400 40px "Thmanyah Sans"',
    '500 40px "Thmanyah Sans"',
    '700 40px "Thmanyah Sans"',
    '900 40px "Thmanyah Sans"',
    '900 40px "Thmanyah Serif Text"'
  ].map((font) => document.fonts.load(font).catch(() => []));
  await Promise.allSettled(loads);
  await document.fonts.ready;
}

/* ------------------------------------------------------------
   أدوات لون ونص
   ------------------------------------------------------------ */
function parseHex(hex) {
  const clean = String(hex).replace("#", "").trim();
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((char) => char + char)
          .join("")
      : clean.padEnd(6, "0");
  return {
    r: parseInt(full.slice(0, 2), 16),
    g: parseInt(full.slice(2, 4), 16),
    b: parseInt(full.slice(4, 6), 16)
  };
}

function luminance(hex) {
  const { r, g, b } = parseHex(hex);
  const channel = (value) => {
    const v = value / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

function inkFor(bg) {
  // تباين عملي: الورق فوق الخلفيات الداكنة، والحبر فوق الفاتحة
  return luminance(bg) > 0.22 ? "#14110D" : "#F7F2E8";
}

function wrapWords(ctx, text, maxWidth) {
  const lines = [];
  const paragraphs = String(text ?? "").split("\n");
  for (const paragraph of paragraphs) {
    const words = paragraph.split(/\s+/).filter(Boolean);
    if (!words.length) {
      lines.push("");
      continue;
    }
    let line = "";
    for (const word of words) {
      const candidate = line ? `${line} ${word}` : word;
      if (!line || ctx.measureText(candidate).width <= maxWidth) {
        line = candidate;
      } else {
        lines.push(line);
        line = word;
      }
    }
    if (line) lines.push(line);
  }
  return lines.length ? lines : [""];
}

function fitText(ctx, text, family, weight, maxWidth, maxHeight, startSize, minSize = 16) {
  let size = Math.max(minSize, startSize);
  let lines = [];
  let lineHeight = 1.15;
  for (let attempt = 0; attempt < 90; attempt += 1) {
    ctx.font = `${weight} ${size}px ${family}`;
    lines = wrapWords(ctx, text, maxWidth);
    const total = lines.length * size * lineHeight;
    const fitsWidth = lines.every(
      (line) => ctx.measureText(line).width <= maxWidth + 1
    );
    if (fitsWidth && total <= maxHeight) {
      return { lines, size, lineHeight, height: total };
    }
    if (size <= minSize + 0.01) break;
    size = Math.max(minSize, size * 0.94);
  }
  return {
    lines,
    size,
    lineHeight,
    height: lines.length * size * lineHeight
  };
}

/* ------------------------------------------------------------
   makePanel — يعيد THREE.CanvasTexture جاهزة للوضع على Plane
   ------------------------------------------------------------ */
export function makePanel(options = {}) {
  const {
    text = "",
    sub = "",
    num = "",
    color = "#C2653F",
    tone = "paper",
    font = "sans",
    align = "right",
    widthM = 2,
    heightM = 1,
    padding = 0.1,
    dir = "rtl",
    rule = false,
    kicker = "",
    pixelWidth = 2048,
    titlePx = null,
    numPx = null,
    subPx = null,
    borderPx = 0,
    bg = ""
  } = options;

  let widthPx = Math.max(256, Math.round(pixelWidth));
  let heightPx = Math.max(256, Math.round((widthPx * heightM) / widthM));
  // سقف حجم النسيج للّوحات الطويلة دون تشويه النسبة
  const cap = 2048 * 2048;
  if (widthPx * heightPx > cap) {
    const scale = Math.sqrt(cap / (widthPx * heightPx));
    widthPx = Math.round(widthPx * scale);
    heightPx = Math.round(heightPx * scale);
  }

  const canvas = document.createElement("canvas");
  canvas.width = widthPx;
  canvas.height = heightPx;
  const ctx = canvas.getContext("2d");
  const W = widthPx;
  const H = heightPx;
  const scalePx = W / widthM;
  const pad = Math.max(18, padding * scalePx);
  const minFont = Math.max(10, 34 * (W / 1024));
  const contentW = Math.min(W - pad * 2, W * 0.92);
  const contentTop = Math.max(pad, H * 0.04);
  const contentBottom = Math.min(H - pad, H * 0.96);

  let background = "#F7F2E8";
  let foreground = "#14110D";
  let accent = color;

  if (tone === "ink") {
    background = "#14110D";
    foreground = "#EFE7D9";
  } else if (tone === "accent") {
    background = color;
    foreground = inkFor(color);
    accent = foreground;
  } else if (tone === "label") {
    background = "#F7F2E8";
    foreground = "#14110D";
  }

  if (bg) background = bg;

  ctx.fillStyle = background;
  ctx.fillRect(0, 0, W, H);
  ctx.direction = dir;
  ctx.textBaseline = "alphabetic";
  ctx.textAlign =
    align === "center" ? "center" : align === "left" ? "left" : "right";
  const anchorX =
    align === "center"
      ? W / 2
      : align === "left"
        ? (W - contentW) / 2
        : (W + contentW) / 2;

  const family = font === "serif" ? FONT_SERIF : FONT_SANS;
  const mainWeight = font === "serif" ? 900 : 700;

  let top = contentTop;
  if (kicker) {
    const kickerSize = Math.max(16, H * 0.052);
    ctx.font = `700 ${kickerSize}px ${FONT_SANS}`;
    ctx.fillStyle = tone === "paper" || tone === "label" ? color : foreground;
    ctx.fillText(String(kicker), anchorX, top + kickerSize * 0.86);
    top += kickerSize * 1.7;
  }
  if (num) {
    const numSize = numPx || Math.max(18, H * 0.072);
    ctx.font = `700 ${numSize}px ${FONT_SANS}`;
    ctx.fillStyle = tone === "paper" || tone === "label" ? color : accent;
    ctx.textAlign = align === "center" ? "center" : align === "left" ? "left" : "right";
    ctx.fillText(String(num), anchorX, top + numSize * 0.82);
    top += numSize * 1.55;
  }

  let subSize = sub ? (subPx || Math.max(18, H * 0.105)) : 0;
  let subLines = [];
  let subBlock = 0;
  if (sub) {
    for (let attempt = 0; attempt < 90; attempt += 1) {
      ctx.font = `500 ${subSize}px ${FONT_SANS}`;
      subLines = wrapWords(ctx, sub, contentW);
      const fitsWidth = subLines.every(
        (line) => ctx.measureText(line).width <= contentW + 1
      );
      const block = subLines.length * subSize * 1.32;
      if (fitsWidth && block <= H * 0.34) {
        subBlock = block;
        break;
      }
      subBlock = block;
      if (subSize <= minFont + 0.01) break;
      subSize = Math.max(minFont, subSize * 0.94);
    }
  }

  const gap = sub ? H * 0.03 : 0;
  const mainBottom = contentBottom - subBlock - gap;
  const mainHeight = Math.max(minFont * 1.15, mainBottom - top);
  const fitted = titlePx
    ? (() => {
        let size = titlePx;
        let lines = [];
        for (let attempt = 0; attempt < 40; attempt += 1) {
          ctx.font = `${mainWeight} ${size}px ${family}`;
          lines = wrapWords(ctx, text, contentW);
          const fitsWidth = lines.every(
            (line) => ctx.measureText(line).width <= contentW
          );
          const fitsHeight = lines.length * size * 1.15 <= mainHeight;
          if (fitsWidth && fitsHeight) break;
          if (size <= minFont + 0.01) break;
          size = Math.max(minFont, size * 0.94);
        }
        return {
          lines,
          size,
          lineHeight: 1.15,
          height: lines.length * size * 1.15
        };
      })()
    : fitText(
        ctx,
        text,
        family,
        mainWeight,
        contentW,
        mainHeight,
        Math.max(minFont, Math.min(mainHeight * 0.78, W * 0.24)),
        minFont
      );

  const mainBlockHeight = fitted.height;
  let baseline =
    top + (mainHeight - mainBlockHeight) / 2 + fitted.size * 0.8;
  ctx.fillStyle = foreground;
  ctx.textAlign =
    align === "center" ? "center" : align === "left" ? "left" : "right";
  ctx.direction = dir;
  for (const line of fitted.lines) {
    ctx.fillText(line, anchorX, baseline);
    baseline += fitted.size * fitted.lineHeight;
  }

  if (rule) {
    const ruleY =
      H - pad - subBlock - (sub ? gap * 0.35 : 0) - Math.max(2, H * 0.004);
    ctx.fillStyle = tone === "ink" ? "#EFE7D9" : "#14110D";
    ctx.fillRect(pad, ruleY, W - pad * 2, Math.max(3, H * 0.006));
  }

  if (sub) {
    ctx.font = `500 ${subSize}px ${FONT_SANS}`;
    ctx.fillStyle =
      tone === "ink" ? "rgba(255,255,255,0.82)" : "rgba(0,0,0,0.72)";
    ctx.textAlign =
      align === "center" ? "center" : align === "left" ? "left" : "right";
    let subBaseline = contentBottom - subBlock + subSize * 0.9;
    for (const line of subLines) {
      ctx.fillText(line, anchorX, subBaseline);
      subBaseline += subSize * 1.32;
    }
  }

  // M7/M10: الحدّ يُرسم داخل النسيج دائمًا — سماكة متناسبة (≥ 6px)
  const effectiveBorderPx = Math.max(6, Math.round(W * 0.012));
  ctx.strokeStyle = tone === "ink" ? "#EFE7D9" : "#14110D";
  ctx.lineWidth = effectiveBorderPx;
  ctx.strokeRect(
    effectiveBorderPx / 2,
    effectiveBorderPx / 2,
    W - effectiveBorderPx,
    H - effectiveBorderPx
  );

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAnisotropy;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  liveTextures.add(texture);
  return texture;
}

export function makePanelMaterial(texture, options = {}) {
  // M11: لوحات ورقية مقروءة دائمًا (غير متأثرة بإضاءة القاعة) عبر MeshBasicMaterial
  return new THREE.MeshBasicMaterial({
    map: texture,
    toneMapped: false,
    transparent: Boolean(options.transparent),
    opacity: options.opacity ?? 1,
    side: options.side ?? THREE.FrontSide,
    depthWrite: options.depthWrite ?? true
  });
}

export function disposeTexture(texture) {
  if (!texture) return;
  liveTextures.delete(texture);
  texture.dispose();
}

export function disposeAllTextures() {
  for (const texture of liveTextures) texture.dispose();
  liveTextures.clear();
}

export const TYPOGRAPHY_FONTS = { sans: FONT_SANS, serif: FONT_SERIF };
