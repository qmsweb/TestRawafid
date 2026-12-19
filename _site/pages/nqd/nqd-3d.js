/* ============================================================
   «النقد الحديث» — طبقة العناصر ثلاثية الأبعاد والتحسينات
   منشور ورقي ثلاثي، حلقة رواد، بطاقات مفاهيم.
   لا تعتمد على app.js ولا تعدّله.
   ============================================================ */
(function () {
  "use strict";

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  /* ----------------------------------------------------------
     ترويسة الهاتف: تقلّص عند التمرير + شريط تقدّم القراءة
     ---------------------------------------------------------- */
  var nav = document.getElementById("nqd-nav");
  var progressBar = document.getElementById("nqd-progress-bar");
  var scrollFrame = 0;

  function updateScrollUI() {
    scrollFrame = 0;
    var y = window.scrollY || document.documentElement.scrollTop || 0;

    if (nav) {
      nav.classList.toggle("is-compact", y > 24);
    }

    if (progressBar) {
      var max = document.documentElement.scrollHeight - window.innerHeight;
      var ratio = max > 0 ? Math.min(1, Math.max(0, y / max)) : 0;
      progressBar.style.transform = "scaleX(" + ratio.toFixed(4) + ")";
    }
  }

  function requestScrollUI() {
    if (scrollFrame) {
      return;
    }
    scrollFrame = window.requestAnimationFrame(updateScrollUI);
  }

  window.addEventListener("scroll", requestScrollUI, { passive: true });
  window.addEventListener("resize", requestScrollUI);
  updateScrollUI();

  /* إبقاء التبويب النشط داخل مدى التمرير الأفقي للترويسة */
  var navMenu = document.getElementById("nqd-menu");

  if (navMenu && "MutationObserver" in window) {
    var navLinks = Array.prototype.slice.call(navMenu.querySelectorAll("a"));

    /* في RTL تختلف إشارة scrollLeft بين المتصفحات:
       «سالب» (كروم/فايرفوكس) أو «عكسي» (سفاري). نكشفها مرة واحدة. */
    var rtlScrollModel = "";

    function detectScrollModel() {
      if (rtlScrollModel) {
        return rtlScrollModel;
      }
      var before = navMenu.scrollLeft;
      navMenu.scrollLeft = 1;
      rtlScrollModel = navMenu.scrollLeft === 0 ? "negative" : "reverse";
      navMenu.scrollLeft = before;
      return rtlScrollModel;
    }

    /* نُمرّر شريط الترويسة أفقيًا فقط؛ لا نُحرّك الصفحة أبدًا */
    function centerActiveTab() {
      var active = navMenu.querySelector("a.is-active");
      if (!active) {
        return;
      }

      var max = navMenu.scrollWidth - navMenu.clientWidth;
      if (max < 1) {
        return;
      }

      /* left = active.offsetLeft - menu.clientWidth/2 + active.offsetWidth/2
         مع تصحيح إزاحة القائمة داخل الترويسة (offsetParent مشترك) */
      var base = 0;
      if (active.offsetParent && active.offsetParent === navMenu.offsetParent) {
        base = navMenu.offsetLeft;
      }
      var left = active.offsetLeft - base
        - navMenu.clientWidth / 2
        + active.offsetWidth / 2;

      var direction = window.getComputedStyle(navMenu).direction;
      if (direction === "rtl") {
        left = detectScrollModel() === "negative" ? left - max : max - left;
      }

      navMenu.scrollTo({
        left: Math.round(left),
        behavior: reduceMotion.matches ? "auto" : "smooth"
      });
    }

    var lastActiveTab = navMenu.querySelector("a.is-active");

    // كشف النموذج مبكرًا حتى لا يقطع أول تمرير سلس
    if (navMenu.scrollWidth > navMenu.clientWidth + 1) {
      detectScrollModel();
    }

    var navObserver = new MutationObserver(function () {
      var active = navMenu.querySelector("a.is-active");
      // لا نُعيد التمرير إلا عند تغيّر التبويب النشط فعلًا
      if (active === lastActiveTab) {
        return;
      }
      lastActiveTab = active;
      centerActiveTab();
    });

    navLinks.forEach(function (link) {
      navObserver.observe(link, { attributes: true, attributeFilter: ["class"] });
    });
  }

  /* ----------------------------------------------------------
     منشور الثلاثية: خطوات 120° + سحب يُقرّب لأقرب خطوة
     ---------------------------------------------------------- */
  var prism = document.querySelector("[data-prism-3d]");

  if (prism) {
    var hint = document.querySelector("[data-prism-hint]");
    var coarsePointer = window.matchMedia("(pointer: coarse)");
    var stepDeg = 120;
    var angle = 0;
    var dragging = false;
    var pointerId = null;
    var dragStarted = false;
    var startX = 0;
    var startY = 0;
    var startAngle = 0;
    // عتبة px قبل اعتبار اللمس سحبًا أفقيًا مقصودًا
    var dragThreshold = 10;
    var snapFrame = 0;
    var autoTimer = 0;
    var prismInView = false;
    var prismInteracted = false;
    var autoDelay = 8000;

    function renderPrism() {
      prism.style.transform = "rotateY(" + angle + "deg)";
    }

    function stopPrismAuto() {
      if (autoTimer) {
        window.clearTimeout(autoTimer);
        autoTimer = 0;
      }
    }

    function startPrismAuto() {
      if (reduceMotion.matches || prismInteracted || !prismInView || document.hidden) {
        return;
      }
      stopPrismAuto();
      autoTimer = window.setTimeout(function () {
        autoTimer = 0;
        if (!prismInView || prismInteracted) {
          return;
        }
        angle += stepDeg;
        renderPrism();
        startPrismAuto();
      }, autoDelay);
    }

    function dismissHint() {
      if (hint) {
        hint.classList.add("is-dismissed");
      }
    }

    function snapToStep(target) {
      if (snapFrame) {
        window.cancelAnimationFrame(snapFrame);
      }
      if (reduceMotion.matches) {
        prism.classList.remove("is-dragging");
        angle = target;
        renderPrism();
        return;
      }
      // ننتظر إطارًا واحدًا بلا انتقال حتى يُلتقط الموضع ثم نُحرّك نحو الخطوة
      snapFrame = window.requestAnimationFrame(function () {
        snapFrame = 0;
        prism.classList.remove("is-dragging");
        angle = target;
        renderPrism();
      });
    }

    /* الأجهزة اللمسية: لا سحب، فالتبديل عبر الأزرار فقط.
       لذلك نبدّل نص التعليق ونضمن مساحة لمس مريحة للأزرار. */
    if (coarsePointer.matches) {
      var prismCaption = document.querySelector(".nqd-prism__caption");
      if (prismCaption) {
        prismCaption.textContent = prismCaption.textContent.replace(
          "اسحب للدوران",
          "استخدم الزرين للدوران"
        );
      }
    }

    document.querySelectorAll("[data-prism-dir]").forEach(function (button) {
      if (coarsePointer.matches) {
        button.style.minHeight = "44px";
        button.style.minWidth = "44px";
      }
      button.addEventListener("click", function () {
        var direction = Number(button.getAttribute("data-prism-dir")) || 1;
        if (dragging) {
          return;
        }
        prismInteracted = true;
        dismissHint();
        stopPrismAuto();
        if (snapFrame) {
          window.cancelAnimationFrame(snapFrame);
          snapFrame = 0;
          prism.classList.remove("is-dragging");
        }
        angle += direction * stepDeg;
        renderPrism();
      });
    });

    /* الأجهزة اللمسية: لا نسجّل السحب إطلاقًا حتى يبقى تمرير الصفحة حرًّا.
       التبديل يبقى عبر الأزرار فقط. */
    function onPrismPointerDown(event) {
      if (event.pointerType === "mouse" && event.button !== 0) {
        return;
      }
      // نتجاهل الإصبع الثاني حتى لا تقفز زاوية المنشور
      if (pointerId !== null && event.pointerId !== pointerId) {
        return;
      }
      // لا احتجاز ولا منع لسلوك اللمس: نسجّل نقطة البداية فقط
      pointerId = event.pointerId;
      startX = event.clientX;
      startY = event.clientY;
      startAngle = angle;
      dragStarted = false;
    }

    function onPrismPointerMove(event) {
      if (event.pointerId !== pointerId) {
        return;
      }

      var dx = event.clientX - startX;
      var dy = event.clientY - startY;

      if (!dragStarted) {
        // السحب يبدأ فقط عند نية أفقية واضحة؛ التمرير الرأسي يبقى للصفحة
        if (Math.abs(dx) <= dragThreshold || Math.abs(dx) <= Math.abs(dy)) {
          return;
        }
        dragStarted = true;
        dragging = true;
        prismInteracted = true;
        dismissHint();
        stopPrismAuto();
        prism.classList.add("is-dragging");
        // نُعيد ضبط نقطة البداية على العتبة حتى لا يقفز المنشور 5° فجأة
        startX = event.clientX - (dx > 0 ? dragThreshold : -dragThreshold);
        startAngle = angle;
        dx = event.clientX - startX;
        // وهنا فقط نحتجز المؤشر، بعد أن صار السحب فعليًا
        try {
          prism.setPointerCapture(pointerId);
        } catch (error) {
          void error;
        }
      }

      angle = startAngle + dx * 0.5;
      renderPrism();
    }

    function endDrag(event, cancelled) {
      if (event && event.pointerId !== pointerId) {
        return;
      }

      var wasDragging = dragStarted;
      var id = pointerId;

      pointerId = null;
      dragStarted = false;
      dragging = false;

      if (wasDragging && id !== null) {
        try {
          prism.releasePointerCapture(id);
        } catch (error) {
          void error;
        }
      }

      if (!wasDragging) {
        return;
      }

      if (cancelled) {
        // pointercancel يعني غالبًا تمريرًا رأسيًا للصفحة:
        // نُنهي الحالة بهدوء دون التقاط لأقرب خطوة (بلا قفزة زاوية)
        prism.classList.remove("is-dragging");
        return;
      }

      snapToStep(Math.round(angle / stepDeg) * stepDeg);
    }

    function onPrismPointerUp(event) {
      endDrag(event, false);
    }

    function onPrismPointerCancel(event) {
      endDrag(event, true);
    }

    if (!coarsePointer.matches) {
      prism.addEventListener("pointerdown", onPrismPointerDown);
      prism.addEventListener("pointermove", onPrismPointerMove);
      prism.addEventListener("pointerup", onPrismPointerUp);
      prism.addEventListener("pointercancel", onPrismPointerCancel);
    }

    if ("IntersectionObserver" in window) {
      var prismObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          prismInView = entry.isIntersecting;
          if (prismInView) {
            startPrismAuto();
          } else {
            stopPrismAuto();
          }
        });
      }, { threshold: 0.2 });
      prismObserver.observe(prism);
    } else {
      prismInView = true;
      startPrismAuto();
    }

    document.addEventListener("visibilitychange", function () {
      if (document.hidden) {
        stopPrismAuto();
      } else {
        startPrismAuto();
      }
    });

    if (reduceMotion.addEventListener) {
      reduceMotion.addEventListener("change", function () {
        if (reduceMotion.matches) {
          stopPrismAuto();
        } else {
          startPrismAuto();
        }
      });
    }

    renderPrism();
  }

  /* ----------------------------------------------------------
     حلقة الرواد: دوران أفقي بأزرار، وتُوقف خارج الشاشة
     ---------------------------------------------------------- */
  var ring = document.querySelector("[data-ring]");

  if (ring) {
    var ringCards = ring.querySelectorAll(".nqd-ring__card");
    var ringStatus = document.getElementById("nqd-ring-status");
    var ringIndex = 0;
    var ringTimer = 0;
    var ringInView = false;
    var ringInteracted = false;
    var ringDelay = 9000;

    function renderRing() {
      ring.style.setProperty("--ring-rotate", (-ringIndex * 120) + "deg");
      ringCards.forEach(function (card, index) {
        card.classList.toggle("is-active", index === ringIndex);
        card.classList.toggle("is-side", index !== ringIndex);
      });
      if (!ringStatus || !ringCards.length) {
        return;
      }
      var current = ringCards[ringIndex];
      var title = current ? current.querySelector("h3") : null;
      ringStatus.textContent = (ringIndex + 1) + " / " + ringCards.length
        + (title ? " — " + title.textContent : "");
    }

    function stopRingAuto() {
      if (ringTimer) {
        window.clearTimeout(ringTimer);
        ringTimer = 0;
      }
    }

    function startRingAuto() {
      if (reduceMotion.matches || ringInteracted || !ringInView || document.hidden) {
        return;
      }
      stopRingAuto();
      ringTimer = window.setTimeout(function () {
        ringTimer = 0;
        if (!ringInView || ringInteracted) {
          return;
        }
        ringIndex = (ringIndex + 1) % ringCards.length;
        renderRing();
        startRingAuto();
      }, ringDelay);
    }

    document.querySelectorAll("[data-ring-dir]").forEach(function (button) {
      button.addEventListener("click", function () {
        ringInteracted = true;
        stopRingAuto();
        var direction = Number(button.getAttribute("data-ring-dir")) || 1;
        ringIndex = (ringIndex + direction + ringCards.length) % ringCards.length;
        renderRing();
      });
    });

    if ("IntersectionObserver" in window) {
      var ringObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          ringInView = entry.isIntersecting;
          if (ringInView) {
            startRingAuto();
          } else {
            stopRingAuto();
          }
        });
      }, { threshold: 0.2 });
      ringObserver.observe(ring);
    } else {
      ringInView = true;
      startRingAuto();
    }

    document.addEventListener("visibilitychange", function () {
      if (document.hidden) {
        stopRingAuto();
      } else {
        startRingAuto();
      }
    });

    if (reduceMotion.addEventListener) {
      reduceMotion.addEventListener("change", function () {
        if (reduceMotion.matches) {
          stopRingAuto();
        } else {
          startRingAuto();
        }
      });
    }

    renderRing();
  }

  /* ----------------------------------------------------------
     بطاقات المفاهيم: قلب ثلاثي الأبعاد
     ---------------------------------------------------------- */
  document.querySelectorAll("[data-flip]").forEach(function (card) {
    card.addEventListener("click", function () {
      var flipped = !card.classList.contains("is-flipped");
      card.classList.toggle("is-flipped", flipped);
      card.setAttribute("aria-pressed", String(flipped));
    });
  });

  /* ----------------------------------------------------------
     المختبر: مزامنة نقاط الخطوات التسع مع شريط app.js
     ---------------------------------------------------------- */
  var labTrack = document.querySelector(".nqd-lab__track");
  var labSteps = document.querySelectorAll(".nqd-lab__step");

  if (labTrack && labSteps.length) {
    function syncLabSteps() {
      var done = parseInt(labTrack.getAttribute("aria-valuenow"), 10) || 0;
      labSteps.forEach(function (step, index) {
        step.classList.toggle("is-on", index < done);
      });
    }

    if ("MutationObserver" in window) {
      new MutationObserver(syncLabSteps).observe(labTrack, {
        attributes: true,
        attributeFilter: ["aria-valuenow"]
      });
    }
    syncLabSteps();
  }

  /* ----------------------------------------------------------
     الاختبار: إظهار أفضل نتيجة داخل شاشة النتيجة أيضًا
     ---------------------------------------------------------- */
  var quizBest = document.getElementById("nqd-quiz-best");
  var quizResultBest = document.getElementById("nqd-quiz-result-best");

  if (quizBest && quizResultBest) {
    function syncQuizBest() {
      quizResultBest.textContent = quizBest.textContent;
    }

    if ("MutationObserver" in window) {
      new MutationObserver(syncQuizBest).observe(quizBest, {
        childList: true,
        characterData: true,
        subtree: true
      });
    }
    syncQuizBest();
  }

  /* ----------------------------------------------------------
     شريط التنقّل السفلي: الرابط النشط + لوحة «المزيد»
     مستقل تمامًا عن app.js وعن مراقب الترويسة.
     ---------------------------------------------------------- */
  var tabbar = document.querySelector(".nqd-tabbar");

  if (tabbar) {
    var tabLinks = Array.prototype.slice.call(tabbar.querySelectorAll('a[href^="#"]'));
    var sheet = document.getElementById("nqd-sheet");
    var sheetPanel = sheet ? sheet.querySelector(".nqd-sheet__panel") : null;
    var sheetClose = sheet ? sheet.querySelector(".nqd-sheet__close") : null;
    var moreButton = tabbar.querySelector(".nqd-tabbar__more");
    var sheetReturnFocus = null;

    /* المحطة الحالية: القسم الذي يعبر شريط منتصف الشاشة */
    if (tabLinks.length && "IntersectionObserver" in window) {
      var tabObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) {
            return;
          }
          tabLinks.forEach(function (link) {
            var active = link.getAttribute("href") === "#" + entry.target.id;
            link.classList.toggle("is-active", active);
            if (active) {
              link.setAttribute("aria-current", "location");
            } else {
              link.removeAttribute("aria-current");
            }
          });
        });
      }, { rootMargin: "-42% 0px -52% 0px", threshold: 0 });

      tabLinks.forEach(function (link) {
        var section = document.querySelector(link.getAttribute("href"));
        if (section) {
          tabObserver.observe(section);
        }
      });
    }

    function isSheetOpen() {
      return !!sheet && !sheet.hidden;
    }

    function openSheet() {
      if (!sheet || isSheetOpen()) {
        return;
      }
      sheetReturnFocus = document.activeElement;
      if (!sheetReturnFocus || sheetReturnFocus === document.body) {
        sheetReturnFocus = moreButton;
      }
      sheet.hidden = false;
      if (moreButton) {
        moreButton.setAttribute("aria-expanded", "true");
      }
      var firstLink = sheet.querySelector("ul a");
      if (firstLink) {
        firstLink.focus();
      }
    }

    function closeSheet(restoreFocus) {
      if (!isSheetOpen()) {
        return;
      }
      sheet.hidden = true;
      if (moreButton) {
        moreButton.setAttribute("aria-expanded", "false");
      }
      var target = restoreFocus && sheetReturnFocus && sheetReturnFocus.focus
        ? sheetReturnFocus
        : moreButton;
      sheetReturnFocus = null;
      if (target && target.focus) {
        target.focus();
      }
    }

    if (moreButton) {
      moreButton.addEventListener("click", function () {
        if (isSheetOpen()) {
          closeSheet(true);
        } else {
          openSheet();
        }
      });
    }

    if (sheetClose) {
      sheetClose.addEventListener("click", function () {
        closeSheet(true);
      });
    }

    if (sheet) {
      /* النقر على الخلفية يغلق، والنقر على رابط يغلق ثم ينقل التركيز للمحطة */
      sheet.addEventListener("click", function (event) {
        if (event.target === sheet) {
          closeSheet(true);
          return;
        }
        var link = event.target.closest ? event.target.closest('a[href^="#"]') : null;
        if (!link || !sheet.contains(link)) {
          return;
        }
        closeSheet(false);
        var section = document.querySelector(link.getAttribute("href"));
        if (!section) {
          return;
        }
        if (!section.hasAttribute("tabindex")) {
          section.setAttribute("tabindex", "-1");
        }
        section.focus({ preventScroll: true });
      });
    }

    /* Esc يغلق، وTab يدور داخل اللوحة */
    document.addEventListener("keydown", function (event) {
      if (!isSheetOpen()) {
        return;
      }
      if (event.key === "Escape") {
        event.preventDefault();
        closeSheet(true);
        return;
      }
      if (event.key !== "Tab" || !sheetPanel) {
        return;
      }
      var focusable = sheetPanel.querySelectorAll('a[href], button:not([disabled])');
      if (!focusable.length) {
        return;
      }
      var first = focusable[0];
      var last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    });

    /* عند العودة إلى سطح المكتب تُغلق اللوحة تصفيرًا للحالة */
    var sheetMedia = window.matchMedia("(min-width: 900px)");

    function handleSheetMedia() {
      if (sheetMedia.matches && isSheetOpen()) {
        closeSheet(false);
      }
    }

    if (sheetMedia.addEventListener) {
      sheetMedia.addEventListener("change", handleSheetMedia);
    }
  }
})();
