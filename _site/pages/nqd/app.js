(function () {
  "use strict";

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  var finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
  var nav = document.getElementById("nqd-nav");
  var navToggle = nav ? nav.querySelector(".nqd-nav__toggle") : null;
  var navMenu = nav ? nav.querySelector(".nqd-nav__menu") : null;

  function setNav(open) {
    if (!nav || !navToggle) {
      return;
    }
    nav.classList.toggle("is-open", open);
    navToggle.setAttribute("aria-expanded", String(open));
    navToggle.setAttribute("aria-label", open ? "إغلاق القائمة" : "فتح القائمة");
  }

  if (navToggle) {
    navToggle.addEventListener("click", function () {
      setNav(!nav.classList.contains("is-open"));
    });
  }

  if (navMenu) {
    navMenu.querySelectorAll("a").forEach(function (link) {
      link.addEventListener("click", function () {
        setNav(false);
      });
    });
  }

  document.addEventListener("click", function (event) {
    if (nav && nav.classList.contains("is-open") && !nav.contains(event.target)) {
      setNav(false);
    }
  });

  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && nav && nav.classList.contains("is-open")) {
      setNav(false);
      if (navToggle) {
        navToggle.focus();
      }
    }
  });

  window.addEventListener("resize", function () {
    if (nav && window.innerWidth > 780 && nav.classList.contains("is-open")) {
      setNav(false);
    }
  });

  document.querySelectorAll('a[href^="#"]').forEach(function (link) {
    link.addEventListener("click", function (event) {
      if (link.classList.contains("nqd-skip")) {
        return;
      }
      var hash = link.getAttribute("href");
      if (!hash || hash === "#") {
        return;
      }
      var target = document.querySelector(hash);
      if (!target) {
        return;
      }
      event.preventDefault();
      target.scrollIntoView({
        behavior: reduceMotion.matches ? "auto" : "smooth",
        block: "start"
      });
      try {
        if (window.history && window.history.replaceState) {
          window.history.replaceState(null, "", hash);
        }
      } catch (error) {
        void error;
      }
      if (nav && nav.classList.contains("is-open")) {
        setNav(false);
      }
    });
  });

  var tabs = Array.prototype.slice.call(document.querySelectorAll(".nqd-tab"));
  var panels = Array.prototype.slice.call(document.querySelectorAll(".nqd-timeline__panel"));

  function activateTab(index, moveFocus) {
    if (!tabs.length) {
      return;
    }
    tabs.forEach(function (tab, tabIndex) {
      var selected = tabIndex === index;
      tab.setAttribute("aria-selected", String(selected));
      tab.tabIndex = selected ? 0 : -1;
    });
    panels.forEach(function (panel, panelIndex) {
      var selected = panelIndex === index;
      panel.hidden = !selected;
      if (selected) {
        panel.classList.remove("is-entering");
        void panel.offsetWidth;
        panel.classList.add("is-entering");
      }
    });
    if (tabs[index]) {
      tabs[index].scrollIntoView({
        behavior: reduceMotion.matches ? "auto" : "smooth",
        block: "nearest",
        inline: "nearest"
      });
    }
    if (moveFocus) {
      tabs[index].focus();
    }
  }

  if (tabs.length) {
    tabs.forEach(function (tab, index) {
      tab.addEventListener("click", function () {
        activateTab(index, false);
      });
      tab.addEventListener("keydown", function (event) {
        var next = null;
        if (event.key === "ArrowLeft") {
          next = index + 1;
        }
        if (event.key === "ArrowRight") {
          next = index - 1;
        }
        if (event.key === "Home") {
          next = 0;
        }
        if (event.key === "End") {
          next = tabs.length - 1;
        }
        if (next === null) {
          return;
        }
        event.preventDefault();
        activateTab((next + tabs.length) % tabs.length, true);
      });
    });
  }

  var conceptButtons = Array.prototype.slice.call(document.querySelectorAll(".nqd-concept__toggle"));

  function setConcept(button, open) {
    var card = button.closest(".nqd-concept");
    var detailId = button.getAttribute("aria-controls");
    var detail = detailId ? document.getElementById(detailId) : null;
    var icon = button.querySelector("i");
    button.setAttribute("aria-expanded", String(open));
    if (card) {
      card.classList.toggle("is-open", open);
    }
    if (detail) {
      detail.hidden = !open;
    }
    if (icon) {
      icon.textContent = open ? "−" : "+";
    }
  }

  conceptButtons.forEach(function (button) {
    button.addEventListener("click", function () {
      var isOpen = button.getAttribute("aria-expanded") === "true";
      conceptButtons.forEach(function (other) {
        if (other !== button) {
          setConcept(other, false);
        }
      });
      setConcept(button, !isOpen);
    });
  });

  var tip = document.getElementById("nqd-floating-tip");
  var refs = Array.prototype.slice.call(document.querySelectorAll(".nqd-ref"));

  if (tip && refs.length) {
    var currentRef = null;
    var pinnedRef = null;

    function positionTip(ref) {
      var rect = ref.getBoundingClientRect();
      var width = tip.offsetWidth;
      var height = tip.offsetHeight;
      var pad = 12;
      var left = rect.left + rect.width / 2 - width / 2;
      left = Math.max(pad, Math.min(left, window.innerWidth - width - pad));
      var top = rect.top - height - 12;
      if (top < pad) {
        top = rect.bottom + 12;
      }
      if (top + height > window.innerHeight - pad) {
        top = Math.max(pad, window.innerHeight - height - pad);
      }
      tip.style.left = left + "px";
      tip.style.top = top + "px";
    }

    function showTip(ref) {
      currentRef = ref;
      tip.textContent = ref.getAttribute("data-tip") || "";
      tip.style.left = "-9999px";
      tip.style.top = "-9999px";
      tip.classList.add("is-visible");
      tip.setAttribute("aria-hidden", "false");
      window.requestAnimationFrame(function () {
        positionTip(ref);
      });
    }

    function hideTip(force, ref) {
      if (!force && pinnedRef) {
        return;
      }
      if (!force && ref && currentRef !== ref) {
        return;
      }
      tip.classList.remove("is-visible");
      tip.setAttribute("aria-hidden", "true");
      currentRef = null;
    }

    refs.forEach(function (ref) {
      ref.addEventListener("pointerenter", function () {
        if (!pinnedRef) {
          showTip(ref);
        }
      });
      ref.addEventListener("pointerleave", function () {
        if (pinnedRef !== ref) {
          hideTip(false, ref);
        }
      });
      ref.addEventListener("focus", function () {
        if (pinnedRef && pinnedRef !== ref) {
          pinnedRef.classList.remove("is-open");
          pinnedRef = null;
        }
        showTip(ref);
      });
      ref.addEventListener("blur", function () {
        if (pinnedRef !== ref) {
          hideTip(false, ref);
        }
      });
      ref.addEventListener("click", function () {
        if (pinnedRef === ref) {
          ref.classList.remove("is-open");
          pinnedRef = null;
          hideTip(true);
          return;
        }
        if (pinnedRef) {
          pinnedRef.classList.remove("is-open");
        }
        pinnedRef = ref;
        ref.classList.add("is-open");
        showTip(ref);
      });
    });

    document.addEventListener("click", function (event) {
      if (pinnedRef && !pinnedRef.contains(event.target) && event.target !== tip) {
        pinnedRef.classList.remove("is-open");
        pinnedRef = null;
        hideTip(true);
      }
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && pinnedRef) {
        pinnedRef.classList.remove("is-open");
        pinnedRef = null;
        hideTip(true);
      }
    });

    window.addEventListener("scroll", function () {
      if (currentRef && tip.classList.contains("is-visible")) {
        positionTip(currentRef);
      }
    }, { passive: true });

    window.addEventListener("resize", function () {
      if (currentRef && tip.classList.contains("is-visible")) {
        positionTip(currentRef);
      }
    });
  }

  if (finePointer.matches && !reduceMotion.matches) {
    document.querySelectorAll("[data-tilt]").forEach(function (element) {
      var frame = 0;

      function reset() {
        if (frame) {
          window.cancelAnimationFrame(frame);
          frame = 0;
        }
        element.classList.remove("is-tilting");
        element.style.setProperty("--nqd-rx", "0deg");
        element.style.setProperty("--nqd-ry", "0deg");
      }

      element.addEventListener("pointermove", function (event) {
        var rect = element.getBoundingClientRect();
        var px = (event.clientX - rect.left) / rect.width;
        var py = (event.clientY - rect.top) / rect.height;
        var rx = (0.5 - py) * 8;
        var ry = (px - 0.5) * 10;
        if (frame) {
          window.cancelAnimationFrame(frame);
        }
        frame = window.requestAnimationFrame(function () {
          element.classList.add("is-tilting");
          element.style.setProperty("--nqd-rx", rx.toFixed(2) + "deg");
          element.style.setProperty("--nqd-ry", ry.toFixed(2) + "deg");
          frame = 0;
        });
      });

      element.addEventListener("pointerleave", reset);
      element.addEventListener("pointercancel", reset);
    });
  }

  var revealElements = Array.prototype.slice.call(document.querySelectorAll("[data-reveal]"));

  if (revealElements.length && "IntersectionObserver" in window && !reduceMotion.matches) {
    var pending = revealElements.filter(function (element) {
      return element.getBoundingClientRect().top > window.innerHeight * 0.92;
    });

    pending.forEach(function (element) {
      element.classList.add("is-pending");
    });

    var revealObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) {
          return;
        }
        entry.target.classList.remove("is-pending");
        entry.target.classList.add("is-visible");
        revealObserver.unobserve(entry.target);
      });
    }, {
      threshold: 0.08,
      rootMargin: "0px 0px -50px 0px"
    });

    pending.forEach(function (element) {
      revealObserver.observe(element);
    });
  }

  var navLinks = Array.prototype.slice.call(document.querySelectorAll(".nqd-nav__menu a[href^='#']"));

  if (navLinks.length && "IntersectionObserver" in window) {
    var sections = navLinks.map(function (link) {
      return document.querySelector(link.getAttribute("href"));
    }).filter(Boolean);

    var sectionObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) {
          return;
        }
        navLinks.forEach(function (link) {
          var active = link.getAttribute("href") === "#" + entry.target.id;
          link.classList.toggle("is-active", active);
          if (active) {
            link.setAttribute("aria-current", "location");
          } else {
            link.removeAttribute("aria-current");
          }
        });
      });
    }, {
      rootMargin: "-42% 0px -52% 0px",
      threshold: 0
    });

    sections.forEach(function (section) {
      sectionObserver.observe(section);
    });
  }
})();

/* ==========================================================================
   NQD interactive modules — analysis lab + comprehension quiz
   إضافة معزولة في نهاية الملف؛ لا تعتمد على ما سبقها.
   ========================================================================== */
(function () {
  "use strict";

  var LAB_KEY = "nqd.lab.v1";
  var QUIZ_KEY = "nqd.quiz.best";

  function storageGet(key) {
    try {
      return window.localStorage.getItem(key);
    } catch (error) {
      void error;
      return null;
    }
  }

  function storageSet(key, value) {
    try {
      window.localStorage.setItem(key, value);
    } catch (error) {
      void error;
    }
  }

  function storageRemove(key) {
    try {
      window.localStorage.removeItem(key);
    } catch (error) {
      void error;
    }
  }

  function shuffle(items) {
    var copy = items.slice();
    for (var i = copy.length - 1; i > 0; i -= 1) {
      var j = Math.floor(Math.random() * (i + 1));
      var temp = copy[i];
      copy[i] = copy[j];
      copy[j] = temp;
    }
    return copy;
  }

  function onReady(callback) {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", callback);
    } else {
      callback();
    }
  }

  function initLab() {
    var grid = document.getElementById("nqd-lab-grid");
    var progressText = document.getElementById("nqd-lab-progress-text");
    var progressFill = document.getElementById("nqd-lab-progress-fill");
    var track = document.querySelector(".nqd-lab__track");
    var loading = document.getElementById("nqd-lab-loading");
    var error = document.getElementById("nqd-lab-error");
    var reset = document.getElementById("nqd-lab-reset");
    var complete = document.getElementById("nqd-lab-complete");

    if (!grid || !progressText || !progressFill || !track) {
      return;
    }

    var state = { categories: [], cards: [], answers: {} };
    var total = 0;

    function categoryLabel(categoryId) {
      for (var i = 0; i < state.categories.length; i += 1) {
        if (state.categories[i].id === categoryId) {
          return state.categories[i].label;
        }
      }
      return categoryId;
    }

    function updateProgress() {
      var done = Object.keys(state.answers).length;
      var progressLabel = done + " من " + total;
      progressText.textContent = progressLabel;
      progressFill.style.width = total ? ((done / total) * 100).toFixed(2) + "%" : "0%";
      track.setAttribute("aria-valuenow", String(done));
      track.setAttribute("aria-valuemax", String(total));
      track.setAttribute("aria-valuetext", progressLabel);
      if (complete) {
        complete.hidden = done < total || total === 0;
      }
    }

    function applyAnswer(cardElement, card, chosenId) {
      var isCorrect = chosenId === card.category;
      var status = cardElement.querySelector(".nqd-lab-card__status");
      var why = cardElement.querySelector(".nqd-lab-card__why");
      var buttons = cardElement.querySelectorAll(".nqd-lab-card__choice");

      cardElement.classList.add("is-answered");
      cardElement.classList.add(isCorrect ? "is-correct" : "is-wrong");

      Array.prototype.forEach.call(buttons, function (button) {
        var categoryId = button.getAttribute("data-category");
        button.disabled = true;
        if (categoryId === card.category) {
          button.classList.add("is-correct");
        }
        if (!isCorrect && categoryId === chosenId) {
          button.classList.add("is-wrong");
        }
      });

      if (status) {
        status.hidden = false;
        status.classList.add(isCorrect ? "is-correct" : "is-wrong");
        status.textContent = isCorrect
          ? "✓ إجابة صحيحة"
          : "✕ ليس التصنيف الصحيح — الصواب: " + categoryLabel(card.category);
      }

      if (why) {
        why.hidden = false;
        why.textContent = card.why;
      }
    }

    function persistLab() {
      storageSet(LAB_KEY, JSON.stringify({
        count: Object.keys(state.answers).length,
        answers: state.answers
      }));
    }

    function answerCard(cardElement, card, chosenId) {
      if (state.answers[card.id]) {
        return;
      }
      state.answers[card.id] = chosenId;
      applyAnswer(cardElement, card, chosenId);
      persistLab();
      updateProgress();
    }

    function renderCards(shuffled) {
      grid.textContent = "";
      var cards = shuffled ? shuffle(state.cards) : state.cards;

      cards.forEach(function (card) {
        var article = document.createElement("article");
        article.className = "nqd-lab-card";
        article.setAttribute("data-card-id", card.id);

        var text = document.createElement("p");
        text.className = "nqd-lab-card__text";
        text.textContent = card.text;

        var choices = document.createElement("div");
        choices.className = "nqd-lab-card__choices";
        choices.setAttribute("role", "group");
        choices.setAttribute("aria-label", "صنف البطاقة: " + card.text);

        state.categories.forEach(function (category) {
          var button = document.createElement("button");
          button.type = "button";
          button.className = "nqd-lab-card__choice";
          button.textContent = category.label;
          button.setAttribute("data-category", category.id);
          button.title = category.label + " — " + category.hint;
          button.addEventListener("click", function () {
            answerCard(article, card, category.id);
          });
          choices.appendChild(button);
        });

        var status = document.createElement("p");
        status.className = "nqd-lab-card__status";
        status.setAttribute("role", "status");
        status.hidden = true;

        var why = document.createElement("p");
        why.className = "nqd-lab-card__why";
        why.hidden = true;

        article.appendChild(text);
        article.appendChild(choices);
        article.appendChild(status);
        article.appendChild(why);

        if (state.answers[card.id]) {
          applyAnswer(article, card, state.answers[card.id]);
        }

        grid.appendChild(article);
      });
    }

    function restoreAnswers() {
      var raw = storageGet(LAB_KEY);
      if (!raw) {
        return;
      }

      try {
        var stored = JSON.parse(raw);
        var answers = stored && typeof stored === "object" ? stored.answers : null;
        if (!answers || typeof answers !== "object") {
          return;
        }

        var validCards = {};
        var validCategories = {};
        state.cards.forEach(function (card) {
          validCards[card.id] = true;
        });
        state.categories.forEach(function (category) {
          validCategories[category.id] = true;
        });

        Object.keys(answers).forEach(function (cardId) {
          var categoryId = answers[cardId];
          if (validCards[cardId] && validCategories[categoryId]) {
            state.answers[cardId] = categoryId;
          }
        });
      } catch (error) {
        void error;
      }
    }

    function loadLab() {
      if (loading) {
        loading.hidden = false;
      }
      if (error) {
        error.hidden = true;
      }
      if (reset) {
        reset.disabled = true;
      }

      fetch("data/lab.json", { cache: "no-store" })
        .then(function (response) {
          if (!response.ok) {
            throw new Error("HTTP " + response.status);
          }
          return response.json();
        })
        .then(function (data) {
          if (!data || !Array.isArray(data.categories) || !Array.isArray(data.cards)) {
            throw new Error("Invalid lab data");
          }

          var categories = data.categories.filter(function (category) {
            return category && typeof category.id === "string" && typeof category.label === "string";
          });
          var validCategoryIds = {};
          categories.forEach(function (category) {
            validCategoryIds[category.id] = true;
          });

          var cards = data.cards.filter(function (card) {
            return card && typeof card.id === "string" && typeof card.text === "string"
              && typeof card.why === "string" && validCategoryIds[card.category];
          });

          if (!categories.length || !cards.length) {
            throw new Error("Empty lab data");
          }

          state.categories = categories;
          state.cards = cards;
          state.answers = {};
          total = cards.length;
          restoreAnswers();
          renderCards(false);
          updateProgress();

          if (loading) {
            loading.hidden = true;
          }
          if (reset) {
            reset.disabled = false;
          }
        })
        .catch(function (fetchError) {
          if (loading) {
            loading.hidden = true;
          }
          if (error) {
            error.hidden = false;
          }
          if (reset) {
            reset.disabled = false;
          }
          void fetchError;
        });
    }

    if (reset) {
      reset.addEventListener("click", function () {
        if (!state.cards.length) {
          loadLab();
          return;
        }
        state.answers = {};
        storageRemove(LAB_KEY);
        renderCards(true);
        updateProgress();
      });
    }

    loadLab();
  }

  function initQuiz() {
    var panel = document.getElementById("nqd-quiz-panel");
    var body = document.getElementById("nqd-quiz-body");
    var questionElement = document.getElementById("nqd-quiz-question");
    var choicesElement = document.getElementById("nqd-quiz-choices");
    var feedback = document.getElementById("nqd-quiz-feedback");
    var nextButton = document.getElementById("nqd-quiz-next");
    var restartButton = document.getElementById("nqd-quiz-restart");
    var resultElement = document.getElementById("nqd-quiz-result");
    var resultScore = document.getElementById("nqd-quiz-result-score");
    var resultNote = document.getElementById("nqd-quiz-result-note");
    var stepElement = document.getElementById("nqd-quiz-progress");
    var bestElement = document.getElementById("nqd-quiz-best");
    var loading = document.getElementById("nqd-quiz-loading");
    var error = document.getElementById("nqd-quiz-error");

    if (!panel || !body || !questionElement || !choicesElement || !feedback
      || !nextButton || !restartButton || !resultElement || !resultScore
      || !resultNote || !stepElement || !bestElement) {
      return;
    }

    var state = { questions: [], index: 0, score: 0, answered: false, best: null };

    function updateBest() {
      if (state.best !== null && state.questions.length && state.best > state.questions.length) {
        state.best = state.questions.length;
      }
      bestElement.textContent = "أفضل نتيجة: "
        + (state.best === null ? "—" : state.best + " / " + state.questions.length);
    }

    function resultMessage(score, total) {
      if (score === total) {
        return "فهم متين لثلاثية تين، ولحدود المنهج التاريخي أيضا.";
      }
      if (score >= Math.ceil(total * 0.6)) {
        return "أساس جيد. راجع مواضع الخطأ، ثم أعد الاختبار لتثبيت الفروق بين العرق والبيئة والزمان.";
      }
      return "عد إلى قسم المفاهيم، ثم إلى مختبر التحليل؛ فالتصنيف العملي يثبت الفروق بين العوامل الثلاثة.";
    }

    function renderQuestion() {
      var question = state.questions[state.index];
      if (!question) {
        return;
      }

      state.answered = false;
      stepElement.textContent = "سؤال " + (state.index + 1) + " من " + state.questions.length;
      questionElement.textContent = question.question;
      choicesElement.textContent = "";
      feedback.hidden = true;
      feedback.textContent = "";
      feedback.classList.remove("is-correct", "is-wrong");
      nextButton.hidden = true;
      nextButton.textContent = state.index === state.questions.length - 1
        ? "عرض النتيجة"
        : "السؤال التالي";
      resultElement.hidden = true;
      body.hidden = false;

      question.choices.forEach(function (choice, index) {
        var button = document.createElement("button");
        button.type = "button";
        button.className = "nqd-quiz__choice";
        button.textContent = choice;
        button.setAttribute("data-index", String(index));
        button.setAttribute("aria-pressed", "false");
        button.addEventListener("click", function () {
          answerQuestion(index);
        });
        choicesElement.appendChild(button);
      });
    }

    function answerQuestion(choiceIndex) {
      if (state.answered) {
        return;
      }

      var question = state.questions[state.index];
      if (!question) {
        return;
      }

      state.answered = true;
      var isCorrect = choiceIndex === question.answer;
      if (isCorrect) {
        state.score += 1;
      }

      var buttons = choicesElement.querySelectorAll(".nqd-quiz__choice");
      Array.prototype.forEach.call(buttons, function (button, index) {
        button.disabled = true;
        button.setAttribute("aria-pressed", String(index === choiceIndex));
        if (index === question.answer) {
          button.classList.add("is-correct");
        }
        if (!isCorrect && index === choiceIndex) {
          button.classList.add("is-wrong");
        }
      });

      feedback.textContent = "";
      feedback.classList.add(isCorrect ? "is-correct" : "is-wrong");
      feedback.hidden = false;

      var title = document.createElement("strong");
      title.textContent = isCorrect ? "✓ إجابة صحيحة" : "✕ إجابة غير صحيحة";
      feedback.appendChild(title);

      if (!isCorrect) {
        var correction = document.createElement("p");
        correction.className = "nqd-quiz__answer-line";
        correction.textContent = "الإجابة الصحيحة: " + question.choices[question.answer];
        feedback.appendChild(correction);
      }

      var explanation = document.createElement("p");
      explanation.textContent = question.explain;
      feedback.appendChild(explanation);

      nextButton.hidden = false;
      nextButton.focus({ preventScroll: true });
    }

    function showResult() {
      body.hidden = true;
      resultElement.hidden = false;
      resultScore.textContent = "أجبت عن " + state.score + " من " + state.questions.length;
      resultNote.textContent = resultMessage(state.score, state.questions.length);

      if (state.best === null || state.score > state.best) {
        state.best = state.score;
        storageSet(QUIZ_KEY, String(state.best));
      }
      updateBest();
      restartButton.focus({ preventScroll: true });
    }

    function loadQuiz() {
      if (loading) {
        loading.hidden = false;
      }
      if (error) {
        error.hidden = true;
      }
      panel.hidden = true;

      fetch("data/quiz.json", { cache: "no-store" })
        .then(function (response) {
          if (!response.ok) {
            throw new Error("HTTP " + response.status);
          }
          return response.json();
        })
        .then(function (data) {
          if (!data || !Array.isArray(data.questions) || !data.questions.length) {
            throw new Error("Invalid quiz data");
          }

          var questions = data.questions.filter(function (question) {
            return question && typeof question.question === "string"
              && Array.isArray(question.choices) && question.choices.length === 4
              && typeof question.answer === "number"
              && question.answer >= 0 && question.answer < question.choices.length
              && typeof question.explain === "string";
          });

          if (!questions.length) {
            throw new Error("Empty quiz data");
          }

          state.questions = questions;
          state.index = 0;
          state.score = 0;
          state.answered = false;

          var storedBest = storageGet(QUIZ_KEY);
          var parsedBest = storedBest === null ? null : parseInt(storedBest, 10);
          state.best = isFinite(parsedBest) && parsedBest >= 0 ? parsedBest : null;

          updateBest();
          if (loading) {
            loading.hidden = true;
          }
          panel.hidden = false;
          renderQuestion();
        })
        .catch(function (fetchError) {
          if (loading) {
            loading.hidden = true;
          }
          if (error) {
            error.hidden = false;
          }
          panel.hidden = true;
          void fetchError;
        });
    }

    nextButton.addEventListener("click", function () {
      if (!state.answered) {
        return;
      }
      if (state.index < state.questions.length - 1) {
        state.index += 1;
        renderQuestion();
        questionElement.focus({ preventScroll: true });
      } else {
        showResult();
      }
    });

    restartButton.addEventListener("click", function () {
      state.index = 0;
      state.score = 0;
      state.answered = false;
      renderQuestion();
      var firstChoice = choicesElement.querySelector(".nqd-quiz__choice");
      if (firstChoice) {
        firstChoice.focus({ preventScroll: true });
      }
    });

    loadQuiz();
  }

  onReady(function () {
    initLab();
    initQuiz();
  });
})();
