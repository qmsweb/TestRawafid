---
layout: blog
title: "ما تستطيع مدونة روافد فعله؟ عرض تجريبي لكل عناصر المقال"
description: "مقال تجريبي مخفي يستعرض كل ما يدعمه قالب المدونة في منصة روافد: الجداول والبطاقات والمخططات البيانية والخرائط الذهنية والخط الزمني والأكورديون والحواشي وأكثر."
author: "rawafid-edu"
date: 2026-12-09
tags:
  - "مقال تجريبي"
  - "المدونة"
  - "عرض العناصر"
  - "ماركداون"
---

> **مقال تجريبي مخفي** — لا يظهر في قائمة المقالات ولا في الصفحة الرئيسة، ويُفتح عبر رابطه المباشر فقط. الغرض منه استعراض العناصر التي يمكن استخدامها في مقالات روافد.

<style>
.page-content .demo-badges { display: flex; flex-wrap: wrap; gap: var(--space-sm); margin: var(--space-lg) 0; }
.page-content .demo-badge { font-size: var(--text-xs); font-weight: var(--font-bold); padding: 4px 12px; border-radius: 50px; background: var(--rawafid-primary-soft); color: var(--rawafid-primary); border: 1px solid var(--rawafid-border); }
.page-content .demo-badge.accent { background: var(--rawafid-accent); color: var(--rawafid-text); border-color: transparent; }

.page-content .demo-callout { border-radius: var(--radius-md); border: 1px solid var(--rawafid-border); border-right: 4px solid var(--rawafid-primary); background: var(--rawafid-surface); padding: var(--space-md); margin: var(--space-lg) 0; }
.page-content .demo-callout p { margin: 0; }
.page-content .demo-callout .demo-callout-title { display: block; font-weight: var(--font-bold); margin-bottom: var(--space-xs); }
.page-content .demo-callout.tip { border-right-color: var(--rawafid-success); }
.page-content .demo-callout.warn { border-right-color: var(--rawafid-error); }
.page-content .demo-callout.note { border-right-color: var(--rawafid-accent); }

.page-content .demo-cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: var(--space-md); margin: var(--space-lg) 0; }
.page-content .demo-card { background: var(--rawafid-surface); border: 1px solid var(--rawafid-border); border-radius: var(--radius-md); padding: var(--space-md); }
.page-content .demo-card .demo-card-icon { font-size: var(--text-2xl); color: var(--rawafid-primary); display: block; margin-bottom: var(--space-sm); }
.page-content .demo-card h4 { font-size: var(--text-lg); margin-bottom: var(--space-xs); }
.page-content .demo-card p { margin: 0; font-size: var(--text-sm); color: var(--rawafid-text-muted); text-align: right; }

.page-content .demo-cols { display: grid; grid-template-columns: 1fr 1fr; gap: var(--space-md); margin: var(--space-lg) 0; }
@media (max-width: 640px) { .page-content .demo-cols { grid-template-columns: 1fr; } }
.page-content .demo-col { background: var(--rawafid-bg); border-radius: var(--radius-md); padding: var(--space-md); }
.page-content .demo-col h4 { margin-bottom: var(--space-sm); color: var(--rawafid-primary); }

.page-content .demo-chart { background: var(--rawafid-surface); border: 1px solid var(--rawafid-border); border-radius: var(--radius-md); padding: var(--space-lg); margin: var(--space-lg) 0; }
.page-content .demo-chart-title { font-weight: var(--font-bold); margin-bottom: var(--space-md); display: block; }
.page-content .demo-bar-row { display: grid; grid-template-columns: 7.5em 1fr 3.5em; align-items: center; gap: var(--space-sm); margin-bottom: var(--space-sm); }
.page-content .demo-bar-label { font-size: var(--text-sm); color: var(--rawafid-text-muted); }
.page-content .demo-bar-track { display: block; background: var(--rawafid-bg); border-radius: 50px; height: 14px; overflow: hidden; }
.page-content .demo-bar-fill { display: block; height: 100%; width: var(--v); border-radius: 50px; background: linear-gradient(90deg, var(--rawafid-primary-dark), var(--rawafid-primary)); }
.page-content .demo-bar-fill.alt { background: var(--rawafid-accent); }
.page-content .demo-bar-value { font-size: var(--text-sm); font-weight: var(--font-bold); direction: ltr; text-align: left; }

.page-content .demo-donut-wrap { display: flex; align-items: center; gap: var(--space-lg); flex-wrap: wrap; }
.page-content .demo-donut { width: 140px; height: 140px; border-radius: 50%; flex: 0 0 auto; background: conic-gradient(var(--rawafid-primary) 0 45%, var(--rawafid-accent) 45% 75%, var(--rawafid-border) 75% 100%); display: grid; place-items: center; }
.page-content .demo-donut-hole { width: 92px; height: 92px; border-radius: 50%; background: var(--rawafid-surface); display: grid; place-items: center; font-weight: var(--font-bold); font-size: var(--text-sm); text-align: center; }
.page-content .demo-legend { list-style: none; padding: 0; margin: 0; }
.page-content .demo-legend li { display: flex; align-items: center; gap: var(--space-sm); margin-bottom: var(--space-xs); font-size: var(--text-sm); }
.page-content .demo-legend .dot { width: 12px; height: 12px; border-radius: 3px; display: inline-block; }

.page-content .demo-timeline { position: relative; list-style: none; padding: 0; margin: var(--space-lg) 0; }
.page-content .demo-timeline::before { content: ""; position: absolute; right: 9px; top: 6px; bottom: 6px; width: 2px; background: var(--rawafid-border); }
.page-content .demo-timeline li { position: relative; padding: 0 34px var(--space-lg) 0; margin: 0; }
.page-content .demo-timeline li::before { content: ""; position: absolute; right: 2px; top: 6px; width: 16px; height: 16px; border-radius: 50%; background: var(--rawafid-surface); border: 3px solid var(--rawafid-primary); }
.page-content .demo-timeline strong { display: block; margin-bottom: 2px; }
.page-content .demo-timeline span { font-size: var(--text-sm); color: var(--rawafid-text-muted); }

.page-content details.demo-acc { background: var(--rawafid-surface); border: 1px solid var(--rawafid-border); border-radius: var(--radius-sm); padding: var(--space-sm) var(--space-md); margin-bottom: var(--space-sm); }
.page-content details.demo-acc summary { cursor: pointer; font-weight: var(--font-bold); padding: var(--space-xs) 0; }
.page-content details.demo-acc[open] summary { color: var(--rawafid-primary); margin-bottom: var(--space-sm); }
.page-content details.demo-acc p { margin-bottom: var(--space-sm); }

.page-content .demo-steps { list-style: none; padding: 0; counter-reset: demo-step; margin: var(--space-lg) 0; }
.page-content .demo-steps li { counter-increment: demo-step; position: relative; padding-right: 46px; margin-bottom: var(--space-md); }
.page-content .demo-steps li::before { content: counter(demo-step); position: absolute; right: 0; top: 0; width: 32px; height: 32px; border-radius: 50%; background: var(--rawafid-primary); color: var(--rawafid-white); display: grid; place-items: center; font-weight: var(--font-bold); font-size: var(--text-sm); }

.page-content kbd { background: var(--rawafid-bg); border: 1px solid var(--rawafid-border); border-bottom-width: 3px; border-radius: 6px; padding: 1px 8px; font-family: var(--font-mono); font-size: 0.85em; direction: ltr; display: inline-block; }
.page-content mark { background: var(--rawafid-accent); color: var(--rawafid-text); border-radius: 4px; padding: 0 6px; }

.page-content figure.demo-fig { margin: var(--space-xl) 0; }
.page-content figure.demo-fig img { max-height: 380px; width: auto; max-width: 100%; }
.page-content figure.demo-fig figcaption { text-align: center; font-size: var(--text-sm); color: var(--rawafid-text-muted); margin-top: var(--space-sm); }

.page-content .demo-quote { margin: var(--space-lg) 0; padding-right: var(--space-md); border-right: 3px solid var(--rawafid-accent); font-style: italic; }
.page-content .demo-quote footer { margin-top: var(--space-xs); font-size: var(--text-sm); font-style: normal; color: var(--rawafid-text-muted); }

.page-content .demo-toc { background: var(--rawafid-bg); border: 1px solid var(--rawafid-border); border-radius: var(--radius-md); padding: var(--space-md) var(--space-lg); margin: var(--space-lg) 0; }
.page-content .demo-toc strong { display: block; margin-bottom: var(--space-sm); }
.page-content .demo-toc ol { margin: 0; columns: 2; column-gap: var(--space-xl); line-height: 1.8; }
@media (max-width: 640px) { .page-content .demo-toc ol { columns: 1; } }
</style>

<div class="demo-badges">
  <span class="demo-badge">مقال تجريبي</span>
  <span class="demo-badge">مخفي عن القائمة</span>
  <span class="demo-badge accent">جميع العناصر</span>
</div>

<div class="demo-toc">
<strong>محتويات العرض</strong>
<ol>
<li><a href="#s1">النصوص والتنسيق</a></li>
<li><a href="#s2">القوائم</a></li>
<li><a href="#s3">التنبيهات والبطاقات</a></li>
<li><a href="#s4">الجداول</a></li>
<li><a href="#s5">المخططات البيانية</a></li>
<li><a href="#s6">الخط الزمني والخطوات</a></li>
<li><a href="#s7">الأكورديون (تفاصيل قابلة للفتح)</a></li>
<li><a href="#s8">الخرائط الذهنية</a></li>
<li><a href="#s9">الصور والوسائط</a></li>
<li><a href="#s10">الأكواد والحواشي</a></li>
</ol>
</div>

## النصوص والتنسيق {#s1}

العادي، **العريض**، *المائل*، <del>المشطوب</del>، <mark>المظلّل بقلم</mark>، `كود سطري`، و[رابط تشعّبي](/blog/) إلى صفحة أخرى، ومفاتيح مثل <kbd>Ctrl</kbd> + <kbd>S</kbd>. ويُكتب الرمز العربي واللاتيني في السطر نفسه بلا تعارض.

> الاقتباس القياسي في روافد يأخذ خلفية من ألوان الهوية وشريطًا جانبيًا، ويصلح لنقل نصّ من مرجع أو لصياغة قاعدة.

<blockquote class="demo-quote">
«اللغةُ وعاءُ الفكر، ومن ملك ناصيةَ التعبير ملك ناصيةَ التأثير.»
<footer>— صياغة توضيحية للاقتباس مع نسبة</footer>
</blockquote>

## القوائم {#s2}

1. قائمة مرقّمة تناسب الخطوات المتتابعة.
2. العنصر الثاني.
   - قائمة متداخلة بنقطة.
   - عنصر آخر متداخل.
3. العنصر الثالث.

- قائمة نقطية لغير المرتّبات.
- يمكن مزج المرقّم والمُنقّط في المقال نفسه.

قائمة التعريفات (kramdown):

المفردة
: شرح المفردة، ويظهر بإزاحة واضحة تحت المصطلح.

التركيب
: شرح ثانٍ لإظهار الشكل عند تعدّد التعريفات.

## التنبيهات والبطاقات {#s3}

<div class="demo-callout">
<span class="demo-callout-title">ملاحظة</span>
<p>الشكل الافتراضي للتنبيه، بلون الهوية وشريط على اليمين.</p>
</div>

<div class="demo-callout tip">
<span class="demo-callout-title">فائدة</span>
<p>نسخة خضراء للفائدة العملية أو النصيحة داخل الدرس.</p>
</div>

<div class="demo-callout note">
<span class="demo-callout-title">تنويه</span>
<p>نسخة صفراء لما يحتاج انتباه القارئ دون أن يكون خطأً.</p>
</div>

<div class="demo-callout warn">
<span class="demo-callout-title">تحذير</span>
<p>نسخة حمراء للأخطاء الشائعة والمواضع التي يُحذّر منها.</p>
</div>

<div class="demo-cards">
  <div class="demo-card">
    <span class="demo-card-icon">◆</span>
    <h4>بطاقة أولى</h4>
    <p>شبكة بطاقات تتكيّف مع عرض الشاشة تلقائيًا.</p>
  </div>
  <div class="demo-card">
    <span class="demo-card-icon">◆</span>
    <h4>بطاقة ثانية</h4>
    <p>مناسبة لعرض المكوّنات أو المحاور جنبًا إلى جنب.</p>
  </div>
  <div class="demo-card">
    <span class="demo-card-icon">◆</span>
    <h4>بطاقة ثالثة</h4>
    <p>تصطف ثلاثيًا على الحاسوب وواحدًا على الهاتف.</p>
  </div>
</div>

<div class="demo-cols">
  <div class="demo-col">
    <h4>الطريقة الأولى</h4>
    <p>عمودان متجاوران للمقارنة بين منهجين أو نسختين من الدرس.</p>
  </div>
  <div class="demo-col">
    <h4>الطريقة الثانية</h4>
    <p>ينهاران إلى عمود واحد على الشاشات الضيقة.</p>
  </div>
</div>

## الجداول {#s4}

جدول ماركداون عادي، يُغلَّف تلقائيًا ليُمرَّر أفقيًا على الهاتف:

| المهارة | الوزن النسبي | مستوى الإتقان |
| --- | --- | --- |
| القراءة والفهم | 30٪ | جيد جدًا |
| الكتابة والتعبير | 30٪ | جيد |
| القواعد النحوية | 20٪ | متوسط |
| الحفظ والاستظهار | 20٪ | جيد |

### جدول مع مقارنة داخل الخلايا

| الوجه | الحفظ من القوائم | الاكتساب من السياق |
| --- | --- | --- |
| مصدر المفردة | قائمة معجمية | نص مقروء أو مسموع |
| ما يُتعلَّم | التعريف فقط | الاستخدام والتركيب والدلالة |
| الأثر في الكتابة | يبقى معرفةً معلّقة | انتقال تلقائي إلى الإنتاج |
| مدة البقاء | أقصر | أطول لارتباطه بسياق |

## المخططات البيانية {#s5}

### أعمدة أفقية (CSS فحسب)

<div class="demo-chart">
<span class="demo-chart-title">توزيع درجات التقويم المستمر</span>
<div class="demo-bar-row"><span class="demo-bar-label">المشاركة الصفية</span><span class="demo-bar-track"><span class="demo-bar-fill" style="--v: 90%"></span></span><span class="demo-bar-value">18/20</span></div>
<div class="demo-bar-row"><span class="demo-bar-label">الواجبات</span><span class="demo-bar-track"><span class="demo-bar-fill" style="--v: 75%"></span></span><span class="demo-bar-value">15/20</span></div>
<div class="demo-bar-row"><span class="demo-bar-label">المشروع</span><span class="demo-bar-track"><span class="demo-bar-fill alt" style="--v: 85%"></span></span><span class="demo-bar-value">17/20</span></div>
<div class="demo-bar-row"><span class="demo-bar-label">الاختبار القصير</span><span class="demo-bar-track"><span class="demo-bar-fill alt" style="--v: 60%"></span></span><span class="demo-bar-value">12/20</span></div>
</div>

### مخطط دائري مجوَّف

<div class="demo-chart">
<span class="demo-chart-title">توزيع وقت الحصة (45 دقيقة)</span>
<div class="demo-donut-wrap">
  <div class="demo-donut"><div class="demo-donut-hole">45<span style="font-size: 0.75em">دقيقة</span></div></div>
  <ul class="demo-legend">
    <li><span class="dot" style="background: var(--rawafid-primary)"></span> شرح وتمهيد 45٪</li>
    <li><span class="dot" style="background: var(--rawafid-accent)"></span> نشاط طلابي 30٪</li>
    <li><span class="dot" style="background: var(--rawafid-border)"></span> تقويم وختام 25٪</li>
  </ul>
</div>
</div>

## الخط الزمني والخطوات {#s6}

<ul class="demo-timeline">
  <li><strong>التمهيد</strong><span>ربط الدرس بخبرة الطالب السابقة.</span></li>
  <li><strong>العرض</strong><span>تقديم المفردات الجديدة داخل سياق نصّي.</span></li>
  <li><strong>التطبيق</strong><span>أنشطة فردية وثنائية على المفردات.</span></li>
  <li><strong>التقويم</strong><span>قياس الأثر بجملة كتابية قصيرة.</span></li>
</ul>

<ol class="demo-steps">
  <li><strong>اختر النص</strong> — نصّ في مستوى أعلى قليلًا من لغة الطالب.</li>
  <li><strong>اقرأ بحرية</strong> — بلا واجب مرافق يفسد الدافعية.</li>
  <li><strong>اكتب أثرًا</strong> — جملة إعادة صياغة واحدة كافية.</li>
</ol>

## الأكورديون (تفاصيل قابلة للفتح) {#s7}

<details class="demo-acc">
<summary>ما الفرق بين المقال المخفي والمقال المنشور؟</summary>
<p>المقال المخفي هو ملف front matter بلا <code>visible: true</code>، فلا يظهر في الرئيسة ولا في قائمة المدونة، لكن رابطه المباشر يعمل ويُفهرس من محركات البحث إلا إذا مُنع صراحةً. أما المنشور فيظهر في القوائم.</p>
</details>

<details class="demo-acc">
<summary>هل تُحفظ هذه العناصر عند الطباعة؟</summary>
<p>العناصر المبنية بـ CSS تُطبع كما تظهر، وزر الطباعة في أعلى المقال يهيّئ الصفحة لذلك. أما الأكورديون المغلق فلا يُطبع محتواه إلا بعد فتحه.</p>
</details>

<details class="demo-acc">
<summary>وأثرها في الوضع الداكن؟</summary>
<p>كل الألوان مأخوذة من متغيّرات نظام التصميم، فتتبدّل تلقائيًا مع تبديل الثيم من زر الوضع الليلي.</p>
</details>

## الخرائط الذهنية {#s8}

تُكتب الخريطة داخل كتلة كود باسم `markmap` وتُرسم تلقائيًا، مع أزرار التكبير والحفظ كصورة:

```markmap
# عناصر مقال روافد
## النصوص
- عناوين
- عريض ومائل
- اقتباس
## البيانات
- جدول
- مخطط أعمدة
- مخطط دائري
## التنسيق المتقدّم
- تنبيهات
- بطاقات
- أكورديون
## الرسوم
- خريطة ذهنية
- خط زمني
```

بنية متعدّدة المستويات:

```markmap
# بناء الدرس
## التخطيط
### الأهداف
- معرفية
- مهارية
### الوسائل
- نصّ أساسي
- وسائط مساندة
## التنفيذ
### التمهيد
- سؤال محفّز
- استدعاء سابق
### الأنشطة
- فردي
- ثنائي
- جماعي
## التقويم
### قبلي
- تشخيصي
### بنائي
- ملاحظة أداء
### ختامي
- مخرج كتابي
```

## الصور والوسائط {#s9}

صورة داخل النص تُوضع تلقائيًا في الوسط بحدود وزوايا موحدة:

<figure class="demo-fig">
<img src="/images/rawafid-one.png" alt="هوية منصة روافد">
<figcaption>شكل 1: صورة داخل النص مع شرح أسفلها.</figcaption>
</figure>

ويمكن إدراج صورة مرافقة لمقطع صوتي أو فيديو مضمَّن بـ HTML عند الحاجة، كما في صفحات الأفلام.

## الأكواد والحواشي {#s10}

كتلة كود مع تلوين الصياغة:

```python
# مثال توضيحي: حساب معدّل الطالب
def average(grades):
    return sum(grades) / len(grades)

print(average([88, 92, 79, 95]))
```

وحاشية سفلية تُرقَّم تلقائيًا وتظهر في آخر المقال[^1].

---

[^1]: الحواشي مدعومة في ماركداون روافد، وتُجمع تلقائيًا في نهاية الصفحة، وهي أنسب من الأقواس للتوثيق القصير.

*نصّ تجريبي للاختبار التقني؛ يُحذف أو يُعاد استخدامه بعد التحقق من التنسيق.*
