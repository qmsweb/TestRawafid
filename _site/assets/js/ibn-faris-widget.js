/* ============================================================
   ابن فارس — اللوحة السفلية العائمة
   ============================================================
   • تفتح محادثة ابن فارس فوق أي صفحة من صفحات روافد دون مغادرتها.
   • تُحمّل التنسيقات والسكربتات مرّة واحدة، عند أول فتح (أو عند
     المرور على شعار الشريط) حتى يبقى فتح اللوحة سريعاً وسلساً.
   • تعمل كتحسين تدريجي: بدون JavaScript يبقى شعار الشريط رابطاً إلى
     صفحة /ibn-faris/ كاملة، ويُرسل نموذج السؤال إليها مباشرة.
   ============================================================ */
(function () {
  "use strict";

  var script = document.currentScript;
  var BASE = (script && script.getAttribute("data-base")) || "/";
  if (BASE.charAt(BASE.length - 1) !== "/") BASE += "/";

  var ASSETS = {
    css: BASE + "assets/css/ibn-faris.css",
    marked: BASE + "assets/js/vendor/marked.min.js",
    purify: BASE + "assets/js/vendor/purify.min.js",
    config: BASE + "assets/js/ibn-faris-config.js",
    supabase: BASE + "assets/js/vendor/supabase.min.js",
    auth: BASE + "assets/js/rawafid-auth.js",
    engine: BASE + "assets/js/ibn-faris.js",
  };

  var state = {
    overlay: null,
    sheet: null,
    instance: null,
    lastFocus: null,
    isOpen: false,
    pending: false,
    ready: null,
    css: null,
    sideMode: null,
    historyPushed: false,
  };

  // ----------------------------------------------------------
  // أيقونة نشاط شعار الشريط السفلي
  // ----------------------------------------------------------
  var ACTIVITY_ICON =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg>';
  var streamingActivity = false;

  function ensureActivityBadge(mark) {
    if (!mark || mark.querySelector(".if-fab-activity")) return;

    var badge = document.createElement("span");
    badge.className = "if-fab-activity";
    badge.setAttribute("aria-hidden", "true");
    badge.innerHTML = ACTIVITY_ICON;
    mark.appendChild(badge);
  }

  function syncActivity() {
    var active = streamingActivity && !state.isOpen;
    var marks = document.querySelectorAll("[data-if-bar-mark]");

    for (var index = 0; index < marks.length; index += 1) {
      var mark = marks[index];
      ensureActivityBadge(mark);
      mark.classList.toggle("is-activity", active);

      if (active) {
        mark.setAttribute(
          "aria-label",
          "ابن فارس يكتب الآن. افتح المحادثة لعرض الرد."
        );
        mark.setAttribute("title", "ابن فارس يكتب الآن");
      } else {
        mark.setAttribute("aria-label", "افتح محادثة ابن فارس");
        mark.setAttribute("title", "ابن فارس");
      }
    }
  }

  document.addEventListener("ibnfaris:streaming", function (event) {
    streamingActivity = Boolean(event.detail && event.detail.streaming);
    syncActivity();
  });

  // Safari قد يجعل هدف النقر عقدة نصية داخل الزر، و`closest` لا تعمل عليها.
  function elementFrom(target) {
    if (!target) return null;
    if (target.nodeType === 1) return target;
    return target.parentElement || null;
  }

  function triggerFrom(target) {
    var element = elementFrom(target);
    return element && element.closest
      ? element.closest("[data-if-open]")
      : null;
  }

  // ----------------------------------------------------------
  // تحميل الموارد
  // ----------------------------------------------------------
  function loadCss() {
    if (state.css) return state.css;

    state.css = new Promise(function (resolve, reject) {
      var link = document.createElement("link");
      link.rel = "stylesheet";
      link.href = ASSETS.css;
      link.setAttribute("data-ibnfaris-css", "");
      link.onload = resolve;
      link.onerror = function () {
        // لو تعذّر تحميل التنسيق لا نفتح لوحة بلا شكل؛ نرجع إلى الصفحة الكاملة.
        state.css = null;
        reject(new Error("ibnfaris_css_failed"));
      };
      document.head.appendChild(link);
    });

    return state.css;
  }

  function loadScript(src) {
    return new Promise(function (resolve, reject) {
      var settled = false;
      var element = document.createElement("script");

      // شبكة الجوال قد تعلّق طلبًا بلا خطأ ولا تحميل؛ مهلة صريحة تمنع
      // بقاء اللوحة في انتظار أبدي (كانت تُعلّق الفتح أحيانًا).
      var timer = window.setTimeout(function () {
        if (settled) return;
        settled = true;
        element.onload = element.onerror = null;
        reject(new Error("ibnfaris_asset_timeout"));
      }, 9000);

      element.src = src;
      element.async = false;
      element.onload = function () {
        if (settled) return;
        settled = true;
        window.clearTimeout(timer);
        resolve();
      };
      element.onerror = function () {
        if (settled) return;
        settled = true;
        window.clearTimeout(timer);
        reject(new Error("ibnfaris_asset_failed"));
      };
      document.head.appendChild(element);
    });
  }

  function prefetch() {
    loadCss().catch(function () {});
  }

  function ensureReady() {
    if (state.ready) return state.ready;

    state.ready = loadCss()
      // مكتبات Markdown تُحمَّل قبل المحرّك: المحرّك يرسم المحادثة المحفوظة
      // فور تحميله، فإن تأخّرت المكتبات ظهر السجل كـ Markdown خام.
      // فشلها غير قاتل؛ المحرك يعرض النص الخام عند غيابها.
      .then(function () {
        return Promise.all([
          loadScript(ASSETS.marked).catch(function () {}),
          loadScript(ASSETS.purify).catch(function () {}),
        ]);
      })
      .then(function () {
        return loadScript(ASSETS.config);
      })
      // مكتبة Supabase وسكربت الجلسة يحتاجان إلى الإعدادات أعلاه.
      // فشلهما لا يمنع فتح اللوحة؛ البوابة تعرض رسالة واضحة.
      .then(function () {
        return loadScript(ASSETS.supabase).catch(function () {});
      })
      .then(function () {
        return loadScript(ASSETS.auth).catch(function () {});
      })
      .then(function () {
        return loadScript(ASSETS.engine);
      })
      .then(function () {
        if (!window.IbnFarisChat) throw new Error("ibnfaris_engine_missing");
      })
      .catch(function (error) {
        state.ready = null;
        throw error;
      });

    return state.ready;
  }

  // ----------------------------------------------------------
  // بناء اللوحة من القالب
  // ----------------------------------------------------------
  function ensureOverlay() {
    if (state.overlay) return state.overlay;

    var template = document.getElementById("if-widget-template");
    if (!template || !template.content) return null;

    document.body.appendChild(template.content.cloneNode(true));

    state.overlay = document.getElementById("if-overlay");
    if (!state.overlay) return null;

    state.sheet = state.overlay.querySelector(".if-sheet");

    // على الجوال تفتح اللوحة بعد تسجيل الدخول بارتفاع أعلى قليلًا
    // (CSS يتولّى القياس عبر .if-sheet--authed) مع بقاء السحب والطي كما هما.
    var appRoot = state.sheet && state.sheet.querySelector(".if-app");
    if (appRoot) {
      var syncAuthedHeight = function () {
        state.sheet.classList.toggle(
          "if-sheet--authed",
          appRoot.getAttribute("data-auth") === "in"
        );
      };
      syncAuthedHeight();
      if (window.MutationObserver) {
        new MutationObserver(syncAuthedHeight).observe(appRoot, {
          attributes: true,
          attributeFilter: ["data-auth"],
        });
      }
    }

    state.overlay.addEventListener("click", function (event) {
      if (event.target === state.overlay) close();
    });

    state.overlay.addEventListener("click", function (event) {
      var element = elementFrom(event.target);
      var closer =
        element && element.closest
          ? element.closest("[data-if-close]")
          : null;
      if (!closer) return;
      event.preventDefault();
      close();
    });

    document.addEventListener("keydown", onKeydown);
    initSheetDrag();

    return state.overlay;
  }

  // ----------------------------------------------------------
  // سحب اللوحة لأعلى من المقبض
  // ----------------------------------------------------------
  var drag = null;

  function overlayMaxHeight() {
    if (!state.overlay) return 0;

    var styles = window.getComputedStyle(state.overlay);
    var padding =
      (parseFloat(styles.paddingTop) || 0) +
      (parseFloat(styles.paddingBottom) || 0);

    return Math.max(0, state.overlay.clientHeight - padding);
  }

  function measureBaseHeight() {
    if (!state.overlay || !state.sheet) return 0;

    var overlay = state.overlay;
    var sheet = state.sheet;
    var wasExpanded = overlay.classList.contains("is-expanded");
    var previousHeight = sheet.style.height;

    overlay.classList.remove("is-expanded");
    sheet.style.height = "";
    var height = sheet.getBoundingClientRect().height;
    sheet.style.height = previousHeight;
    if (wasExpanded) overlay.classList.add("is-expanded");

    return height;
  }

  function resetSheetSize() {
    drag = null;
    if (!state.overlay || !state.sheet) return;

    state.overlay.classList.remove("is-dragging", "is-expanded");
    state.sheet.style.height = "";
  }

  function onHandlePointerDown(event) {
    if (!state.isOpen || !state.sheet) return;
    if (event.pointerType === "mouse" && event.button !== 0) return;

    var sheet = state.sheet;
    var overlay = state.overlay;
    var rect = sheet.getBoundingClientRect();
    var max = overlayMaxHeight();
    var base = Math.min(measureBaseHeight(), max);
    var startHeight = Math.min(rect.height, max);

    drag = {
      pointerId: event.pointerId,
      startY: event.clientY,
      startHeight: startHeight,
      lastY: event.clientY,
      lastTime: event.timeStamp,
      velocity: 0,
      height: startHeight,
      base: base,
      max: max,
      wasExpanded: overlay.classList.contains("is-expanded"),
      handle: event.currentTarget,
    };

    sheet.style.height = startHeight + "px";
    overlay.classList.add("is-dragging");

    if (event.cancelable) event.preventDefault();

    var handle = event.currentTarget;
    if (handle.setPointerCapture) {
      try {
        handle.setPointerCapture(event.pointerId);
      } catch (error) {}
    }
  }

  function onHandlePointerMove(event) {
    if (!drag || event.pointerId !== drag.pointerId) return;
    if (event.cancelable) event.preventDefault();

    var now = event.timeStamp;
    if (now > drag.lastTime) {
      drag.velocity = (drag.lastY - event.clientY) / (now - drag.lastTime);
      drag.lastY = event.clientY;
      drag.lastTime = now;
    }

    var next = drag.startHeight + (drag.startY - event.clientY);
    // نسمح بالنزول تحت الارتفاع الأساسي حتى يمكن طيّ اللوحة بالكامل.
    next = Math.min(drag.max, Math.max(0, next));
    drag.height = next;
    state.sheet.style.height = Math.round(next) + "px";
  }

  function onHandlePointerUp(event) {
    if (!drag || event.pointerId !== drag.pointerId) return;

    var overlay = state.overlay;
    var sheet = state.sheet;
    var handle = drag.handle;
    var range = drag.max - drag.base;
    var extra = drag.height - drag.base;
    var velocity = drag.velocity;
    var base = drag.base;
    var max = drag.max;
    var wasExpanded = drag.wasExpanded;
    var dragHeight = drag.height;

    drag = null;

    if (handle && handle.releasePointerCapture) {
      try {
        handle.releasePointerCapture(event.pointerId);
      } catch (error) {}
    }

    // السحب لأسفل بمسافة كافية يطوي اللوحة بالكامل، لا يعيدها فقط.
    var closeThreshold = Math.max(60, base * 0.45);
    var shouldClose =
      dragHeight <= closeThreshold ||
      (velocity < -0.9 && dragHeight < base - 24);

    overlay.classList.remove("is-dragging");

    if (shouldClose) {
      close();
      return;
    }

    var shouldExpand;
    if (wasExpanded) {
      // من الوضع المكبّر: السحب لأعلى يبقيه مكبّرًا، وأي سحب واضح
      // لأسفل يعيد الحجم السابق، والسحب الكبير يطويه بالكامل.
      shouldExpand = true;
      if (extra < -16 || velocity < -0.55) shouldExpand = false;
    } else {
      var ratio = range > 0 ? extra / range : 0;
      if (velocity > 0.55) {
        shouldExpand = true;
      } else if (velocity < -0.55) {
        shouldExpand = false;
      } else {
        shouldExpand = ratio > 0.35;
      }
    }

    if (shouldExpand) {
      overlay.classList.add("is-expanded");
      sheet.style.height = max + "px";
      return;
    }

    overlay.classList.remove("is-expanded");
    sheet.style.height = base + "px";

    // بعد انتهاء الحركة نعيد الارتفاع للتنسيق الطبيعي.
    window.setTimeout(function () {
      if (!state.isOpen || drag) return;
      if (!overlay.classList.contains("is-expanded")) {
        sheet.style.height = "";
      }
    }, 320);
  }

  function toggleSheetExpanded() {
    if (!state.isOpen || !state.overlay || !state.sheet) return;

    if (state.overlay.classList.contains("is-expanded")) {
      state.overlay.classList.remove("is-expanded");
      state.sheet.style.height = "";
      return;
    }

    state.overlay.classList.add("is-expanded");
    state.sheet.style.height = overlayMaxHeight() + "px";
  }

  function initSheetDrag() {
    var handle =
      state.sheet && state.sheet.querySelector(".if-sheet-handle");
    if (!handle || handle.hasAttribute("data-if-drag")) return;

    handle.setAttribute("data-if-drag", "");
    handle.addEventListener("pointerdown", onHandlePointerDown);
    handle.addEventListener("pointermove", onHandlePointerMove);
    handle.addEventListener("pointerup", onHandlePointerUp);
    handle.addEventListener("pointercancel", onHandlePointerUp);

    // بديل لوحة المفاتيح: Enter/المسافة تطوي أو توسّع، والسهمان لأعلى/أسفل.
    handle.addEventListener("keydown", function (event) {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        toggleSheetExpanded();
      } else if (event.key === "ArrowUp") {
        event.preventDefault();
        if (!state.overlay.classList.contains("is-expanded")) {
          toggleSheetExpanded();
        }
      } else if (event.key === "ArrowDown") {
        event.preventDefault();
        if (state.overlay.classList.contains("is-expanded")) {
          toggleSheetExpanded();
        }
      }
    });
  }

  window.addEventListener("resize", function () {
    if (!state.isOpen || !state.overlay) return;

    applyLayoutMode();

    if (drag) return;

    if (isSideMode()) {
      if (state.overlay.classList.contains("is-expanded")) {
        state.sheet.style.height = "";
      }
      return;
    }

    if (state.overlay.classList.contains("is-expanded")) {
      state.sheet.style.height = overlayMaxHeight() + "px";
    }
  });

  window.addEventListener("popstate", function () {
    if (state.isOpen) close(true);
  });



  function focusables() {
    if (!state.sheet) return [];

    return Array.prototype.filter.call(
      state.sheet.querySelectorAll(
        'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])'
      ),
      function (element) {
        return !!(
          element.offsetWidth ||
          element.offsetHeight ||
          element.getClientRects().length
        );
      }
    );
  }

  function setPageInert(enabled) {
    var children = document.body.children;

    for (var index = 0; index < children.length; index += 1) {
      var element = children[index];
      if (element === state.overlay) continue;
      if (/^(SCRIPT|STYLE|TEMPLATE|LINK)$/.test(element.tagName)) continue;

      if (enabled) {
        if (!element.hasAttribute("inert")) {
          element.setAttribute("inert", "");
          element.setAttribute("data-if-inert", "");
        }
      } else if (element.hasAttribute("data-if-inert")) {
        element.removeAttribute("inert");
        element.removeAttribute("data-if-inert");
      }
    }
  }

  // على اللابتوب والآيباد: لوحة جانبية على اليمين مع إبقاء الصفحة قابلة للاستخدام.
  function isSideMode() {
    return window.matchMedia("(min-width: 768px)").matches;
  }

  function applyLayoutMode(force) {
    var side = isSideMode();
    if (!force && state.sideMode === side) return;
    state.sideMode = side;

    document.body.classList.toggle("if-side-open", side);
    document.body.classList.toggle("if-locked", !side);

    // على الوضع الجانبي يختفي شريط الصفحة السفلي، فلا حاجة لحشوته.
    if (document.querySelector("[data-if-bar]")) {
      document.body.classList.toggle("if-bar-active", !side);
    }

    setPageInert(!side);

    if (state.sheet) {
      state.sheet.setAttribute("aria-modal", side ? "false" : "true");
    }

    if (side) {
      drag = null;
      if (state.overlay) {
        state.overlay.classList.remove("is-dragging", "is-expanded");
      }
      if (state.sheet) state.sheet.style.height = "";
      return;
    }

    if (state.overlay && state.overlay.classList.contains("is-expanded")) {
      state.sheet.style.height = overlayMaxHeight() + "px";
    }
  }

  function onKeydown(event) {
    if (!state.isOpen) return;

    if (event.key === "Escape" || event.key === "Esc") {
      event.preventDefault();
      close();
      return;
    }

    if (event.key !== "Tab" || !state.sheet || isSideMode()) return;

    var items = focusables();
    if (!items.length) return;

    var first = items[0];
    var last = items[items.length - 1];

    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  // ----------------------------------------------------------
  // الفتح والإغلاق
  // ----------------------------------------------------------
  function fallback(trigger) {
    var href =
      trigger && trigger.tagName === "A" && trigger.getAttribute("href");
    window.location.href = href || BASE + "ibn-faris/";
  }

  function open(trigger, options) {
    if (state.isOpen || state.pending) return Promise.resolve(false);

    var skipHistory = Boolean(options && options.skipHistory);
    var query =
      options && typeof options.query === "string"
        ? options.query.trim()
        : "";

    state.pending = true;
    state.lastFocus =
      trigger || (document.activeElement !== document.body
        ? document.activeElement
        : null);

    var overlay = ensureOverlay();

    return ensureReady()
      .then(function () {
        var app = document.getElementById("if-app");
        if (!app) throw new Error("ibnfaris_app_missing");

        if (!state.instance) {
          state.instance =
            window.IbnFarisChat.mount(app, { focus: false }) ||
            app.__ibnFarisApi ||
            null;
        }

        overlay.hidden = false;
        overlay.setAttribute("aria-hidden", "false");

        // إجبار إعادة التنسيق حتى تعمل حركة الانزلاق.
        void overlay.offsetHeight;
        overlay.classList.add("is-open");
        applyLayoutMode(true);

        state.isOpen = true;
        state.pending = false;
        syncActivity();

        // سؤال جاهز من شريط الصفحة: يُرسل مباشرة بعد تجهيز اللوحة.
        var sent = true;
        if (query && state.instance && typeof state.instance.ask === "function") {
          try {
            sent = state.instance.ask(query) !== false;
          } catch (error) {
            // لا نُفشل فتح اللوحة بسبب سؤال لم يُقبل.
            sent = false;
          }
        }

        // نضيف حالة تاريخ حتى يغلق زر الرجوع في الجوال اللوحة بدل مغادرة الصفحة.
        if (!skipHistory && !state.historyPushed && window.history && history.pushState) {
          try {
            history.pushState({ ibnfaris: true }, "");
            state.historyPushed = true;
          } catch (error) {
            state.historyPushed = false;
          }
        }

        window.requestAnimationFrame(function () {
          if (state.instance) {
            state.instance.focus();
            return;
          }
          var field = app.querySelector("#if-input");
          if (field && !field.disabled && !state.instance) {
            try {
              field.focus({ preventScroll: true });
            } catch (error) {
              field.focus();
            }
          }
        });

        return sent;
      })
      .catch(function () {
        state.pending = false;
        if (overlay) {
          overlay.hidden = true;
          overlay.setAttribute("aria-hidden", "true");
        }
        fallback(trigger);
        return false;
      });
  }

  function close(fromPopstate, options) {
    if (!state.isOpen || !state.overlay) return;

    var skipHistory = !!(options && options.skipHistory);
    var popHistory = state.historyPushed;
    state.historyPushed = false;

    state.isOpen = false;
    state.overlay.classList.remove("is-open");
    state.overlay.setAttribute("aria-hidden", "true");
    document.body.classList.remove("if-locked", "if-side-open");
    if (document.querySelector("[data-if-bar]")) {
      document.body.classList.add("if-bar-active");
    }
    setPageInert(false);
    state.sideMode = null;
    syncActivity();

    if (!fromPopstate && popHistory && !skipHistory) {
      try {
        window.history.back();
      } catch (error) {
        // المتصفح لا يدعم التاريخ أو الحالة غير متاحة.
      }
    }

    window.setTimeout(function () {
      if (!state.isOpen && state.overlay) {
        state.overlay.hidden = true;
        resetSheetSize();
      }
    }, 320);

    var target = state.lastFocus;
    state.lastFocus = null;

    if (target && typeof target.focus === "function") {
      try {
        target.focus({ preventScroll: true });
      } catch (error) {
        target.focus();
      }
    }
  }

  // ----------------------------------------------------------
  // الأحداث
  // ----------------------------------------------------------
  document.addEventListener("click", function (event) {
    if (event.defaultPrevented) return;

    var trigger = triggerFrom(event.target);
    if (!trigger) return;

    if (
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }

    event.preventDefault();
    open(trigger);
  });

  document.addEventListener(
    "pointerenter",
    function (event) {
      if (triggerFrom(event.target)) {
        prefetch();
      }
    },
    true
  );

  document.addEventListener(
    "focusin",
    function (event) {
      if (triggerFrom(event.target)) {
        prefetch();
      }
    },
    true
  );

  if ("requestIdleCallback" in window) {
    window.requestIdleCallback(prefetch, { timeout: 4000 });
  } else {
    window.setTimeout(prefetch, 2500);
  }

  syncActivity();

  window.IbnFarisSheet = { open: open, close: close };

  // إن كان المستخدم قد نقر قبل تحميل هذا السكربت، نفتح اللوحة الآن.
  if (window.__ibnFarisPendingOpen) {
    var pendingTrigger = window.__ibnFarisPendingOpen;
    window.__ibnFarisPendingOpen = null;
    open(pendingTrigger);
  }

  // العودة من تسجيل الدخول عبر Google: نفتح اللوحة تلقائياً لأن الجلسة
  // بدأت من شريط الصفحة، فتظهر المحادثة مباشرة بعد التحقق.
  function resumeAfterAuth() {
    if (!document.querySelector("[data-if-bar]")) return;

    var marker = null;
    try {
      var raw = window.sessionStorage.getItem("rawafid-auth-return");
      marker = raw ? JSON.parse(raw) : null;
    } catch (error) {
      marker = null;
    }

    if (!marker) return;
    if (Date.now() - Number(marker.at || 0) > 10 * 60 * 1000) return;

    // لا نضيف حالة تاريخ هنا: Supabase سينظّف رابط ?code بعد تبادل الرمز،
    // وإضافة حالة إضافية قد تعيد المستخدم إلى رابط المعاودة عند الرجوع.
    open(null, { skipHistory: true });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", resumeAfterAuth);
  } else {
    resumeAfterAuth();
  }
})();
