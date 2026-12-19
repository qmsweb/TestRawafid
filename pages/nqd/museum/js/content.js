/* ============================================================
   تحميل المحتوى النصي وأدوات مساعدة
   المصدر الوحيد: ./data/content.json (يُجلب وقت التشغيل)
   ============================================================ */

const CONTENT_URL = "./data/content.json";

/* يزيل التشكيل (الحركات) مع إبقاء التطويل U+0640 والهمزات */
const TASHKEEL_RE = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED]/g;

export function stripTashkeel(content) {
  if (!content || typeof content !== "object") return content;

  // احفظ verse.lines (البيتان يبقيان مشكّلين تمامًا)
  const verseLines = content.verse?.lines ? content.verse.lines.slice() : null;

  function walk(node) {
    if (Array.isArray(node)) return node.map(walk);
    if (node && typeof node === "object") {
      const out = {};
      for (const key of Object.keys(node)) out[key] = walk(node[key]);
      return out;
    }
    return typeof node === "string" ? node.replace(TASHKEEL_RE, "") : node;
  }

  const stripped = walk(content);
  if (verseLines) stripped.verse.lines = verseLines;
  return stripped;
}

export async function loadContent(url = CONTENT_URL) {
  const response = await fetch(url, { cache: "no-store" });
  if (!response.ok) {
    throw new Error(`تعذّر تحميل محتوى المعرض (${response.status})`);
  }
  const data = await response.json();
  // تُطبّق قبل تمرير المحتوى للمشهد فلا يظهر تشكيل في أي لوحة/بطاقة/سؤال
  return stripTashkeel(data);
}

export function stationById(content, id) {
  return (content?.stations || []).find((station) => station.id === id) || null;
}

export function stationHead(content, id) {
  return stationById(content, id)?.head || null;
}

/* يحوّل تفاصيل محطة إلى فقرات نصية بسيطة (للّوحة الجانبية) */
export function paragraphTexts(content, id) {
  const station = stationById(content, id);
  if (!station) return [];
  const out = [];
  for (const item of station.details || []) {
    if (item.type === "p" || item.type === "h3" || item.type === "h4") {
      if (item.text) out.push(item.text);
    } else if (item.type === "quote") {
      if (item.text) out.push(item.text);
    } else if (item.type === "article") {
      if (item.paragraphs?.length) out.push(...item.paragraphs);
    }
  }
  return out;
}

/* معرّف القاعة من معرّف المحطة (متطابقان في M1) */
export function hallIdForStation(stationId) {
  return stationId;
}
