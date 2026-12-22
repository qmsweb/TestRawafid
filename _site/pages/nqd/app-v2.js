(function () {
  "use strict";

  var root = document.documentElement;
  var THEME_KEY = "nqd-theme";
  var QUIZ_KEY = "nqd-quiz-best-v2";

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

  /* ---------- الثيم ---------- */
  var themeToggle = document.getElementById("themeToggle");

  function currentTheme() {
    return root.getAttribute("data-theme") === "dark" ? "dark" : "light";
  }

  function applyTheme(theme, persist) {
    var isDark = theme === "dark";
    root.setAttribute("data-theme", isDark ? "dark" : "light");
    if (themeToggle) {
      themeToggle.setAttribute("aria-pressed", String(isDark));
      themeToggle.setAttribute("aria-label", isDark ? "التبديل إلى الوضع النهاري" : "التبديل إلى الوضع الليلي");
      var icon = themeToggle.querySelector(".theme-toggle__icon");
      var label = themeToggle.querySelector(".theme-toggle__text");
      if (icon) {
        icon.textContent = isDark ? "☀" : "☾";
      }
      if (label) {
        label.textContent = isDark ? "نهاري" : "ليلي";
      }
    }
    if (persist) {
      storageSet(THEME_KEY, isDark ? "dark" : "light");
    }
  }

  applyTheme(currentTheme(), false);

  if (themeToggle) {
    themeToggle.addEventListener("click", function () {
      applyTheme(currentTheme() === "dark" ? "light" : "dark", true);
    });
  }

  /* ---------- قائمة المحطات / الدرج ---------- */
  var stationsToggle = document.getElementById("stationsToggle");
  var stationsMenu = document.getElementById("stationsMenu");
  var stationsClose = document.getElementById("stationsClose");
  var drawerScrim = document.getElementById("drawerScrim");

  function menuIsOpen() {
    return Boolean(stationsMenu && stationsMenu.classList.contains("is-open"));
  }

  function setMenu(open, returnFocus) {
    if (!stationsMenu || !stationsToggle) {
      return;
    }
    stationsMenu.classList.toggle("is-open", open);
    stationsToggle.setAttribute("aria-expanded", String(open));
    stationsMenu.setAttribute("aria-hidden", String(!open));
    if (drawerScrim) {
      drawerScrim.hidden = !open;
    }
    document.body.classList.toggle("nav-open", open);
    if (open) {
      if (stationsClose) {
        stationsClose.focus({ preventScroll: true });
      }
    } else if (returnFocus) {
      stationsToggle.focus({ preventScroll: true });
    }
  }

  if (stationsToggle && stationsMenu) {
    stationsToggle.addEventListener("click", function (event) {
      event.stopPropagation();
      setMenu(!menuIsOpen(), false);
    });

    if (stationsClose) {
      stationsClose.addEventListener("click", function () {
        setMenu(false, true);
      });
    }

    if (drawerScrim) {
      drawerScrim.addEventListener("click", function () {
        setMenu(false, true);
      });
    }

    stationsMenu.querySelectorAll("a").forEach(function (link) {
      link.addEventListener("click", function () {
        setMenu(false, false);
      });
    });

    document.addEventListener("click", function (event) {
      if (!menuIsOpen()) {
        return;
      }
      if (stationsMenu.contains(event.target) || stationsToggle.contains(event.target)) {
        return;
      }
      setMenu(false, false);
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && menuIsOpen()) {
        setMenu(false, true);
      }
    });

    window.addEventListener("resize", function () {
      if (window.innerWidth > 900 && menuIsOpen()) {
        setMenu(false, false);
      }
    });
  }

  /* ---------- شريط التقدم والفهرس والهامش ---------- */
  var readProgress = document.getElementById("readProgress");
  var marginText = document.getElementById("marginText");
  var railLinks = Array.prototype.slice.call(document.querySelectorAll(".rail-link"));
  var sections = Array.prototype.slice.call(document.querySelectorAll("section[data-margin]"));
  var activeSectionId = null;
  var scrollScheduled = false;

  function updateScrollUI() {
    scrollScheduled = false;
    var doc = document.documentElement;

    if (readProgress) {
      var max = doc.scrollHeight - window.innerHeight;
      var ratio = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      readProgress.style.width = (ratio * 100).toFixed(1) + "%";
    }

    if (!sections.length) {
      return;
    }

    var header = document.getElementById("siteHeader");
    var headerH = header ? header.offsetHeight : 64;
    var marker = window.scrollY + headerH + 120;
    var current = sections[0];

    sections.forEach(function (section) {
      var top = section.getBoundingClientRect().top + window.scrollY;
      if (top <= marker) {
        current = section;
      }
    });

    if (doc.scrollHeight - window.innerHeight - window.scrollY < 4) {
      current = sections[sections.length - 1];
    }

    if (current && current.id !== activeSectionId) {
      activeSectionId = current.id;
      if (marginText) {
        marginText.textContent = current.getAttribute("data-margin") || "";
      }
      railLinks.forEach(function (link) {
        var active = link.getAttribute("data-section") === current.id;
        link.classList.toggle("is-active", active);
        if (active) {
          link.setAttribute("aria-current", "location");
        } else {
          link.removeAttribute("aria-current");
        }
      });
    }
  }

  function scheduleScrollUI() {
    if (scrollScheduled) {
      return;
    }
    scrollScheduled = true;
    window.requestAnimationFrame(updateScrollUI);
  }

  window.addEventListener("scroll", scheduleScrollUI, { passive: true });
  window.addEventListener("resize", scheduleScrollUI);
  updateScrollUI();

  /* ---------- تبويبات ---------- */
  document.querySelectorAll('[role="tablist"]').forEach(function (tablist) {
    var tabs = Array.prototype.slice.call(tablist.querySelectorAll('[role="tab"]'));
    if (!tabs.length) {
      return;
    }

    function activateTab(index, moveFocus) {
      tabs.forEach(function (tab, tabIndex) {
        var selected = tabIndex === index;
        tab.setAttribute("aria-selected", String(selected));
        tab.tabIndex = selected ? 0 : -1;
        var panelId = tab.getAttribute("aria-controls");
        var panel = panelId ? document.getElementById(panelId) : null;
        if (panel) {
          panel.hidden = !selected;
        }
      });
      if (moveFocus && tabs[index]) {
        tabs[index].focus({ preventScroll: true });
      }
    }

    tabs.forEach(function (tab, index) {
      tab.addEventListener("click", function () {
        activateTab(index, false);
      });
      tab.addEventListener("keydown", function (event) {
        var next = null;
        if (event.key === "ArrowLeft") {
          next = index + 1;
        } else if (event.key === "ArrowRight") {
          next = index - 1;
        } else if (event.key === "Home") {
          next = 0;
        } else if (event.key === "End") {
          next = tabs.length - 1;
        }
        if (next === null) {
          return;
        }
        event.preventDefault();
        activateTab((next + tabs.length) % tabs.length, true);
      });
    });
  });

  /* ---------- أكورديون ---------- */
  document.querySelectorAll("[data-accordion]").forEach(function (container) {
    var triggers = Array.prototype.slice.call(container.querySelectorAll(".acc-trigger"));
    var single = container.getAttribute("data-single") === "true";

    function setItem(trigger, open) {
      trigger.setAttribute("aria-expanded", String(open));
      var panelId = trigger.getAttribute("aria-controls");
      var panel = panelId ? document.getElementById(panelId) : null;
      if (panel) {
        panel.hidden = !open;
      }
    }

    triggers.forEach(function (trigger) {
      trigger.addEventListener("click", function () {
        var open = trigger.getAttribute("aria-expanded") !== "true";
        if (open && single) {
          triggers.forEach(function (other) {
            if (other !== trigger) {
              setItem(other, false);
            }
          });
        }
        setItem(trigger, open);
      });
    });
  });

  /* ---------- مختار المحطات والسنوات ---------- */
  document.querySelectorAll("[data-chooser]").forEach(function (chooser) {
    var buttons = Array.prototype.slice.call(chooser.querySelectorAll(".chooser-btn"));

    function activateButton(button) {
      buttons.forEach(function (item) {
        var active = item === button;
        item.setAttribute("aria-expanded", String(active));
        var panelId = item.getAttribute("data-panel");
        var panel = panelId ? document.getElementById(panelId) : null;
        if (panel) {
          panel.hidden = !active;
        }
      });
    }

    buttons.forEach(function (button) {
      button.addEventListener("click", function () {
        activateButton(button);
      });
    });
  });

  /* ---------- ظهور هادئ عند التمرير ---------- */
  var reduceMotion = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : { matches: false };
  var revealElements = Array.prototype.slice.call(document.querySelectorAll(".reveal"));

  if (!revealElements.length) {
    /* لا شيء */
  } else if (reduceMotion.matches || !("IntersectionObserver" in window)) {
    revealElements.forEach(function (element) {
      element.classList.add("is-visible");
    });
  } else {
    var revealObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) {
          return;
        }
        entry.target.classList.add("is-visible");
        revealObserver.unobserve(entry.target);
      });
    }, {
      threshold: 0.06,
      rootMargin: "0px 0px -40px 0px"
    });

    revealElements.forEach(function (element) {
      revealObserver.observe(element);
    });
  }

  /* ---------- المختبر ---------- */
  function initLab() {
    var grid = document.getElementById("labGrid");
    var count = document.getElementById("labCount");
    var fill = document.getElementById("labFill");
    var track = document.querySelector(".lab-track");
    var loading = document.getElementById("labLoading");
    var error = document.getElementById("labError");
    var reset = document.getElementById("labReset");
    var complete = document.getElementById("labComplete");

    if (!grid || !count || !fill || !track) {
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
      count.textContent = done + " / " + total;
      fill.style.width = total ? ((done / total) * 100).toFixed(2) + "%" : "0%";
      track.setAttribute("aria-valuenow", String(done));
      track.setAttribute("aria-valuemax", String(total));
      track.setAttribute("aria-valuetext", progressLabel);
      if (complete) {
        complete.hidden = done < total || total === 0;
      }
    }

    function applyAnswer(cardElement, card, chosenId) {
      var isCorrect = chosenId === card.category;
      var status = cardElement.querySelector(".lab-status");
      var why = cardElement.querySelector(".lab-why");
      var buttons = cardElement.querySelectorAll(".lab-choice");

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

    function answerCard(cardElement, card, chosenId) {
      if (state.answers[card.id]) {
        return;
      }
      state.answers[card.id] = chosenId;
      applyAnswer(cardElement, card, chosenId);
      updateProgress();
    }

    function renderCards(shouldShuffle) {
      grid.textContent = "";
      var cards = shouldShuffle ? shuffle(state.cards) : state.cards;

      cards.forEach(function (card) {
        var article = document.createElement("article");
        article.className = "lab-card";
        article.setAttribute("data-card-id", card.id);

        var text = document.createElement("p");
        text.className = "lab-text";
        text.textContent = card.text;

        var choices = document.createElement("div");
        choices.className = "lab-choices";
        choices.setAttribute("role", "group");
        choices.setAttribute("aria-label", "صنف البطاقة: " + card.text);

        state.categories.forEach(function (category) {
          var button = document.createElement("button");
          button.type = "button";
          button.className = "lab-choice";
          button.textContent = category.label;
          button.setAttribute("data-category", category.id);
          button.title = category.label + " — " + category.hint;
          button.addEventListener("click", function () {
            answerCard(article, card, category.id);
          });
          choices.appendChild(button);
        });

        var status = document.createElement("p");
        status.className = "lab-status";
        status.setAttribute("role", "status");
        status.hidden = true;

        var why = document.createElement("p");
        why.className = "lab-why";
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
        renderCards(true);
        updateProgress();
      });
    }

    loadLab();
  }

  /* ---------- الاختبار ---------- */
  function initQuiz() {
    var panel = document.getElementById("quizPanel");
    var body = document.getElementById("quizBody");
    var questionElement = document.getElementById("quizQuestion");
    var choicesElement = document.getElementById("quizChoices");
    var feedback = document.getElementById("quizFeedback");
    var nextButton = document.getElementById("quizNext");
    var restartButton = document.getElementById("quizRestart");
    var resultElement = document.getElementById("quizResult");
    var resultScore = document.getElementById("quizResultScore");
    var resultBest = document.getElementById("quizResultBest");
    var resultNote = document.getElementById("quizResultNote");
    var stepElement = document.getElementById("quizProgress");
    var bestElement = document.getElementById("quizBest");
    var loading = document.getElementById("quizLoading");
    var error = document.getElementById("quizError");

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
      var text = "أفضل نتيجة: "
        + (state.best === null ? "—" : state.best + " / " + state.questions.length);
      bestElement.textContent = text;
      if (resultBest) {
        resultBest.textContent = text;
      }
    }

    function resultMessage(score, total) {
      if (score === total) {
        return "فهم متين لثلاثية تين، ولحدود المنهج التاريخي أيضًا.";
      }
      if (score >= Math.ceil(total * 0.6)) {
        return "أساس جيد. راجع مواضع الخطأ، ثم أعد الاختبار لتثبيت الفروق بين العرق والبيئة والزمان.";
      }
      return "عد إلى قسم الثلاثية والإجراءات، ثم إلى المختبر؛ فالتصنيف العملي يثبت الفروق بين العوامل الثلاثة.";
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
        button.className = "quiz-choice";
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

      var buttons = choicesElement.querySelectorAll(".quiz-choice");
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
        correction.className = "quiz-answer-line";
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
      var firstChoice = choicesElement.querySelector(".quiz-choice");
      if (firstChoice) {
        firstChoice.focus({ preventScroll: true });
      }
    });

    loadQuiz();
  }

  function onReady(callback) {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", callback);
    } else {
      callback();
    }
  }

  onReady(function () {
    initLab();
    initQuiz();
  });
})();
