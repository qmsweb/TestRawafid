/* ============================================================
   ابن فارس — جسر أدوات روافد
   ============================================================
   • يقرأ أوامر الأدوات التي يصدرها ابن فارس في نهاية الرد.
   • يعرض بطاقة أداة جاهزة داخل المحادثة (حاسبة، توثيق، عجلة، خطة).
   • يطبّق البيانات مباشرة إن كانت الأداة مفتوحة، أو يحفظها ويفتحها.
   • أداة QR غير مشمولة بقصد.
   ============================================================ */
(function () {
  "use strict";

  var PENDING_KEY = "ibnfaris-tool-pending-v1";
  var MAX_AGE_MS = 10 * 60 * 1000;
  var MAX_ACTIONS = 3;
  var MAX_GPA_COURSES = 40;
  var MAX_WHEEL_NAMES = 80;

  var script = document.currentScript;
  var BASE = (script && script.getAttribute("data-base")) || "/";
  if (BASE.charAt(BASE.length - 1) !== "/") BASE += "/";

  var TOOLS = {
    // المسارات تطابق _data/tools.yml؛ عند تغيير مسار أداة حدّث الملفين.
    gpa: {
      name: "حاسبة المعدل",
      short: "الحاسبة",
      path: BASE + "tools/gpa",
      icon:
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="2.5" width="16" height="19" rx="2.5"></rect><path d="M8 7h8"></path><path d="M8 12h.01"></path><path d="M12 12h.01"></path><path d="M16 12h.01"></path><path d="M8 16.5h.01"></path><path d="M12 16.5h.01"></path><path d="M16 16.5h.01"></path></svg>',
    },
    tawtheeq: {
      name: "توثيق المراجع",
      short: "التوثيق",
      path: BASE + "tools/tawtheeq-tool",
      icon:
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H19v17H6.5A2.5 2.5 0 0 0 4 22z"></path><path d="M4 5.5v14"></path><path d="M8 7.5h7"></path><path d="M8 11h5"></path></svg>',
    },
    wheel: {
      name: "العجلة الدوارة",
      short: "العجلة",
      path: BASE + "tools/wheel",
      icon:
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"></circle><path d="M12 3v18"></path><path d="M3 12h18"></path><path d="m5.6 5.6 12.8 12.8"></path><path d="M18.4 5.6 5.6 18.4"></path><circle cx="12" cy="12" r="2.2"></circle></svg>',
    },
    "study-plan": {
      name: "الخطة الدراسية",
      short: "الخطة",
      path: BASE + "tools/study-plan",
      icon:
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 19.5V5a2 2 0 0 1 2-2h12v18H6a2 2 0 0 1-2-1.5z"></path><path d="M8 7h7"></path><path d="M8 11h7"></path><path d="M8 15h4"></path></svg>',
    },
    quiz: {
      name: "اختبار تفاعلي",
      short: "الاختبار",
      path: BASE + "quiz/",
      icon:
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 4h8a2 2 0 0 1 2 2v14H6V6a2 2 0 0 1 2-2z"></path><path d="M9.5 3h5v3h-5z"></path><path d="M9 10.5l1.8 1.8 3.4-3.4"></path><path d="M9 16h6"></path></svg>',
    },
  };

  var TAWTHEEQ_TYPES = {
    book: "كتاب",
    journal: "مقال في دورية",
    thesis_pub: "رسالة منشورة",
    thesis_unpub: "رسالة غير منشورة",
    conference: "ورقة في مؤتمر",
    newspaper: "مقال في صحيفة",
  };

  // هذه الأدوات تستبدل حالة المستخدم الحالية، فتحتاج تأكيدًا صريحًا.
  var DESTRUCTIVE_TOOLS = {
    gpa: true,
    tawtheeq: true,
    wheel: true,
  };

  var GRADE_SCALE = {
    A: 4.0,
    "A-": 3.7,
    "B+": 3.3,
    B: 3.0,
    "B-": 2.7,
    "C+": 2.3,
    C: 2.0,
    "C-": 1.7,
    "D+": 1.3,
    D: 1.0,
    F: 0.0,
  };

  function text(value, max) {
    if (value == null) return "";
    return String(value)
      .replace(/[\u0000-\u001F\u007F]/g, " ")
      .replace(/[<>]/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, max || 160);
  }

  function number(value) {
    var parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }

  function currentTool() {
    var path = String(window.location.pathname || "")
      .replace(/\.html$/i, "")
      .replace(/\/+$/, "");

    if (/\/tools\/gpa$/.test(path)) return "gpa";
    if (/\/tools\/tawtheeq-tool$/.test(path)) return "tawtheeq";
    if (/\/tools\/wheel$/.test(path)) return "wheel";
    if (/\/tools\/study-plan(?:\/|$)/.test(path)) return "study-plan";

    return null;
  }

  function normalizeGrade(value) {
    var grade = text(value, 4).toUpperCase().replace(/[–—]/g, "-");
    grade = grade.replace(/\s+/g, "");
    return GRADE_SCALE[grade] !== undefined ? grade : "";
  }

  function normalizeGpa(data) {
    if (!data || typeof data !== "object") return null;

    var courses = [];
    var rows = Array.isArray(data.courses) ? data.courses : [];
    rows.slice(0, MAX_GPA_COURSES).forEach(function (row) {
      if (!row || typeof row !== "object") return;

      var hours = number(row.hours != null ? row.hours : row.creditHours);
      var grade = normalizeGrade(row.grade);
      var name = text(row.name || row.course, 120);

      if (!name && !grade && !(hours > 0)) return;

      courses.push({
        name: name,
        hours: hours && hours > 0 ? hours : null,
        grade: grade,
      });
    });

    if (courses.length === 0) return null;

    var previousGpa = number(data.previousGpa != null ? data.previousGpa : data.prevGpa);
    var previousHours = number(
      data.previousHours != null ? data.previousHours : data.prevHours
    );

    return {
      mode: data.mode === "cumulative" ? "cumulative" : "semester",
      previousGpa:
        previousGpa != null && previousGpa >= 0 && previousGpa <= 4
          ? previousGpa
          : null,
      previousHours:
        previousHours != null && previousHours > 0 ? previousHours : null,
      courses: courses,
    };
  }

  function normalizeTawtheeq(data) {
    if (!data || typeof data !== "object") return null;

    var type = text(data.type, 30).toLowerCase();
    var typeAliases = {
      article: "journal",
      magazine: "journal",
      thesis: "thesis_unpub",
      dissertation: "thesis_unpub",
      paper: "conference",
      web: "newspaper",
      كتاب: "book",
      دورية: "journal",
      مجلة: "journal",
      رسالة: "thesis_unpub",
      أطروحة: "thesis_unpub",
      مؤتمر: "conference",
      صحيفة: "newspaper",
    };
    if (typeAliases[type]) type = typeAliases[type];
    if (!TAWTHEEQ_TYPES[type]) return null;

    // نقبل الحقول مسطّحة كما في تعليمات النموذج، أو مجمّعة داخل fields.
    var source =
      data.fields && typeof data.fields === "object" ? data.fields : data;

    var fields = {};
    [
      "authors",
      "year",
      "title",
      "sourceName",
      "volume",
      "issue",
      "pages",
      "publisher",
      "location",
      "url",
      "fullDate",
      "bracketInfo",
    ].forEach(function (key) {
      var value = text(source[key], key === "url" ? 300 : 220);
      if (value) fields[key] = value;
    });

    if (!fields.title && !fields.authors) return null;

    return {
      type: type,
      fields: fields,
      copy: Boolean(data.copy),
    };
  }

  function normalizeNames(value) {
    var list = [];

    if (Array.isArray(value)) {
      list = value.slice(0, MAX_WHEEL_NAMES);
    } else if (typeof value === "string") {
      list = value.split(/[\n،,;]+/).slice(0, MAX_WHEEL_NAMES);
    }

    return list
      .map(function (name) {
        return text(name, 60);
      })
      .filter(Boolean);
  }

  function normalizeWheel(data) {
    if (!data || typeof data !== "object") return null;

    var names = normalizeNames(data.names != null ? data.names : data.entries);
    if (names.length === 0) return null;

    return {
      names: names,
      removeWinner: Boolean(data.removeWinner),
      spin: Boolean(data.spin),
    };
  }

  function normalizeStudyPlan(data) {
    if (!data || typeof data !== "object") return null;

    var plan = text(data.plan, 12).toLowerCase();
    if (plan !== "edu" && plan !== "aadab") plan = "";

    var course = text(data.course || data.courseCode, 20).toUpperCase();
    if (!/^[A-Z0-9][A-Z0-9-]{1,19}$/.test(course)) course = "";

    var year = text(data.year, 80);
    var semester = text(data.semester, 40);
    var category = text(data.category, 40);

    if (!plan && !course && !year && !semester && !category) return null;

    return {
      plan: plan,
      course: course,
      year: year,
      semester: semester,
      category: category,
    };
  }

  var QUIZ_MAX_PER_TYPE = 3;
  var QUIZ_MAX_TOTAL = 9;

  function normalizeQuizQuestion(raw) {
    if (!raw || typeof raw !== "object") return null;
    var type = text(raw.type, 20).toLowerCase();
    var question = text(raw.question, 1200);
    if (!question) return null;
    var explanation = text(raw.explanation, 800);
    var points = Number(raw.points) === 2 ? 2 : 1;

    if (type === "mcq" || type === "choice" || type === "multiple") {
      if (!Array.isArray(raw.choices)) return null;
      var choices = raw.choices
        .map(function (choice) { return text(choice, 300); })
        .filter(Boolean)
        .slice(0, 4);
      if (choices.length < 2) return null;
      var wanted = text(raw.answer, 300);
      if (!wanted) return null;
      var norm = function (value) { return value.replace(/\s+/g, " ").trim(); };
      var answer = null;
      choices.forEach(function (choice) {
        if (!answer && norm(choice) === norm(wanted)) answer = choice;
      });
      if (!answer) {
        var index = Number(wanted);
        if (Math.floor(index) === index && index >= 1 && index <= choices.length) {
          answer = choices[index - 1];
        }
      }
      if (!answer) return null;
      var mcq = { type: "mcq", question: question, choices: choices, answer: answer, points: points };
      if (explanation) mcq.explanation = explanation;
      return mcq;
    }

    if (type === "tf" || type === "truefalse" || type === "true_false" || type === "boolean") {
      var answerText = "";
      if (raw.answer === true) answerText = "صح";
      else if (raw.answer === false) answerText = "خطأ";
      else {
        var value = String(raw.answer == null ? "" : raw.answer).trim().toLowerCase();
        if (["صح", "صحيح", "صواب", "true", "نعم", "yes"].indexOf(value) !== -1) answerText = "صح";
        else if (["خطأ", "خطا", "خاطئ", "false", "لا", "no"].indexOf(value) !== -1) answerText = "خطأ";
      }
      if (!answerText) return null;
      var tf = { type: "tf", question: question, answer: answerText, points: points };
      if (explanation) tf.explanation = explanation;
      return tf;
    }

    if (type === "essay" || type === "short" || type === "short_answer") {
      var model = text(raw.answer, 2000);
      if (!model) return null;
      var essay = { type: "essay", question: question, answer: model, points: points };
      if (explanation) essay.explanation = explanation;
      return essay;
    }

    return null;
  }

  function normalizeQuiz(raw) {
    if (!raw || typeof raw !== "object") return null;
    var title = text(raw.title, 140);
    if (!title) return null;
    var subject = text(raw.subject, 80) || "";
    var list = Array.isArray(raw.questions) ? raw.questions : [];
    var counts = { mcq: 0, tf: 0, essay: 0 };
    var questions = [];

    list.forEach(function (item) {
      if (questions.length >= QUIZ_MAX_TOTAL) return;
      var question = normalizeQuizQuestion(item);
      if (!question) return;
      if (counts[question.type] >= QUIZ_MAX_PER_TYPE) return;
      counts[question.type] += 1;
      questions.push(question);
    });

    if (questions.length === 0) return null;
    return { title: title, subject: subject, questions: questions };
  }

  function normalize(action) {
    if (!action || typeof action !== "object") return null;

    var tool = text(action.tool, 30);
    if (!TOOLS[tool]) return null;

    var data = null;
    if (tool === "gpa") data = normalizeGpa(action.data);
    else if (tool === "tawtheeq") data = normalizeTawtheeq(action.data);
    else if (tool === "wheel") data = normalizeWheel(action.data);
    else if (tool === "study-plan") data = normalizeStudyPlan(action.data);
    else if (tool === "quiz") data = normalizeQuiz(action.data);

    if (!data) return null;

    return { tool: tool, data: data };
  }

  function computeGpa(data) {
    if (!data || !Array.isArray(data.courses)) return null;

    var points = 0;
    var hours = 0;
    var courses = 0;

    data.courses.forEach(function (course) {
      var grade = GRADE_SCALE[course.grade];
      if (grade === undefined || !(course.hours > 0)) return;

      points += grade * course.hours;
      hours += course.hours;
      courses += 1;
    });

    if (courses === 0) return null;

    var gpa = points / hours;

    if (
      data.mode === "cumulative" &&
      data.previousGpa != null &&
      data.previousHours > 0
    ) {
      var totalPoints = data.previousGpa * data.previousHours + points;
      var totalHours = data.previousHours + hours;
      gpa = totalHours > 0 ? totalPoints / totalHours : 0;
      return {
        gpa: gpa,
        hours: totalHours,
        semesterHours: hours,
        courses: courses,
        cumulative: true,
      };
    }

    return {
      gpa: gpa,
      hours: hours,
      semesterHours: hours,
      courses: courses,
      cumulative: false,
    };
  }

  function formatNumber(value) {
    return Number(value).toFixed(2);
  }

  function formatHours(value) {
    var count = Number(value);
    if (count === 1) return "ساعة واحدة";
    if (count === 2) return "ساعتان";
    if (count >= 3 && count <= 10) return count + " ساعات";
    return count + " ساعة";
  }

  function summary(action) {
    var data = action.data;
    var lines = [];
    var result = "";
    var note = "";

    if (action.tool === "gpa") {
      var computed = computeGpa(data);
      var validCourses = data.courses.length;

      lines.push(
        validCourses +
          (validCourses === 1 ? " مادة" : " مواد") +
          (computed ? " · " + formatHours(computed.semesterHours) : "")
      );

      if (computed) {
        result =
          "المعدل " +
          (computed.cumulative ? "التراكمي الجديد" : "الفصلي") +
          ": " +
          formatNumber(computed.gpa);

        var missingHours = data.courses.some(function (course) {
          return !(course.hours > 0);
        });
        if (missingHours) note = "بعض المواد تحتاج إدخال الساعات.";
      } else {
        note = "أكمل الساعات والدرجات داخل الحاسبة للحصول على النتيجة.";
      }
    } else if (action.tool === "tawtheeq") {
      lines.push(TAWTHEEQ_TYPES[data.type] || "مرجع");
      if (data.fields.title) lines.push(data.fields.title);
      if (data.fields.authors) lines.push(data.fields.authors);
    } else if (action.tool === "wheel") {
      lines.push(
        data.names.length +
          (data.names.length === 1 ? " اسم" : " أسماء") +
          (data.spin ? " · جاهزة للتدوير" : "")
      );
    } else if (action.tool === "study-plan") {
      if (data.plan) {
        lines.push(data.plan === "edu" ? "التربية في اللغة العربية" : "اللغة العربية وآدابها");
      }
      if (data.course) lines.push(data.course);
      if (data.year) lines.push(data.year.replace("السنة الدراسية", "السنة"));
      if (data.semester) lines.push(data.semester);
    } else if (action.tool === "quiz") {
      var counts = { mcq: 0, tf: 0, essay: 0 };
      data.questions.forEach(function (question) { counts[question.type] += 1; });
      lines.push(data.title);
      if (data.subject) lines.push(data.subject);
      var parts = [];
      if (counts.mcq) parts.push(counts.mcq + " اختيار من متعدد");
      if (counts.tf) parts.push(counts.tf + " صح وخطأ");
      if (counts.essay) parts.push(counts.essay + " مقالي");
      if (parts.length) lines.push(parts.join(" · "));
    }

    return { lines: lines, result: result, note: note };
  }

  function targetUrl(action) {
    var info = TOOLS[action.tool];
    if (!info) return "";

    if (action.tool === "study-plan" && action.data.course) {
      var plan = action.data.plan || "edu";
      return (
        BASE +
        "tools/study-plan/" +
        encodeURIComponent(plan) +
        "/" +
        encodeURIComponent(action.data.course)
      );
    }

    return info.path;
  }

  function savePending(action) {
    try {
      window.localStorage.setItem(
        PENDING_KEY,
        JSON.stringify({
          action: action,
          savedAt: Date.now(),
        })
      );
    } catch (error) {
      // التخزين قد يكون معطلاً؛ نكمل بالتنقل المباشر.
    }
  }

  function readPending() {
    try {
      var raw = window.localStorage.getItem(PENDING_KEY);
      if (!raw) return null;

      var saved = JSON.parse(raw);
      if (!saved || !saved.action || !Number.isFinite(Number(saved.savedAt))) {
        window.localStorage.removeItem(PENDING_KEY);
        return null;
      }

      if (Date.now() - Number(saved.savedAt) > MAX_AGE_MS) {
        window.localStorage.removeItem(PENDING_KEY);
        return null;
      }

      return saved.action;
    } catch (error) {
      return null;
    }
  }

  function clearPending() {
    try {
      window.localStorage.removeItem(PENDING_KEY);
    } catch (error) {
      // التخزين معطّل.
    }
  }

  function showToast(message) {    var toast = document.querySelector(".ibnfaris-tool-toast");
    if (!toast) {
      toast = document.createElement("div");
      toast.className = "ibnfaris-tool-toast";
      toast.setAttribute("role", "status");
      toast.setAttribute("aria-live", "polite");
      toast.dir = "rtl";
      toast.style.cssText = [
        "position:fixed",
        "z-index:100000",
        "left:50%",
        "bottom:24px",
        "transform:translateX(-50%)",
        "max-width:min(92vw,440px)",
        "padding:11px 18px",
        "border-radius:14px",
        "background:var(--rawafid-primary,var(--primary-color,CanvasText))",
        "color:var(--rawafid-on-primary,var(--if-on-sand,Canvas))",
        "font-family:var(--font-body,'IBM Plex Sans Arabic',sans-serif)",
        "font-size:14px",
        "line-height:1.6",
        "text-align:center",
        "box-shadow:var(--if-shadow-subtle,none)",
        "opacity:0",
        "transition:opacity .2s ease",
      ].join(";");
      document.body.appendChild(toast);
    }

    toast.textContent = message;
    window.requestAnimationFrame(function () {
      toast.style.opacity = "1";
    });

    window.clearTimeout(toast.__hideTimer);
    toast.__hideTimer = window.setTimeout(function () {
      toast.style.opacity = "0";
    }, 3600);
  }

  function dispatch(action) {
    document.dispatchEvent(
      new CustomEvent("ibnfaris:apply-tool", { detail: action })
    );
  }

  function closeChat(delay) {
    if (
      !window.IbnFarisSheet ||
      typeof window.IbnFarisSheet.close !== "function"
    ) {
      return;
    }

    window.setTimeout(function () {
      window.IbnFarisSheet.close();
    }, typeof delay === "number" ? delay : 0);
  }

  function open(action, options) {
    var normalized = normalize(action);
    if (!normalized) return "invalid";

    var auto = Boolean(options && options.auto);

    if (currentTool() === normalized.tool) {
      if (!auto && DESTRUCTIVE_TOOLS[normalized.tool]) {
        var confirmed = window.confirm(
          "سيتم استبدال البيانات الحالية في " +
            TOOLS[normalized.tool].name +
            ". هل تريد المتابعة؟"
        );
        if (!confirmed) return "cancelled";
      }

      dispatch(normalized);
      showToast("تم تطبيق بيانات ابن فارس على " + TOOLS[normalized.tool].short + ".");

      // نطوي المحادثة بعد التطبيق ليرى المستخدم الأداة والنتيجة مباشرة.
      closeChat(auto ? 0 : 450);

      return "applied";
    }

    savePending(normalized);

    var url = targetUrl(normalized);
    if (!url) return "invalid";

    if (auto) {
      // طلب حساب صريح: نطوي المحادثة/الودجة ثم ننتقل إلى الأداة، التي
      // تستهلك البيانات المحفوظة وتطبّقها تلقائياً عند تحميلها.
      showToast("أفتح " + TOOLS[normalized.tool].short + " وأطبّق البيانات…");
      closeChat(0);
      window.setTimeout(function () {
        window.location.assign(url);
      }, 180);
      return "navigating";
    }

    window.location.assign(url);
    return "navigating";
  }

  // أُبقيت هذه الدالة للتوافق مع النسخ القديمة من المحرك، لكنها لم تعد
  // تطبّق أو تنتقل تلقائياً: التطبيق يتطلب ضغطة صريحة من المستخدم.
  function autoApply() {
    return "manual";
  }

  function consumePending() {
    var pending = readPending();
    clearPending();

    if (!pending) return;

    var normalized = normalize(pending);
    if (!normalized || currentTool() !== normalized.tool) return;

    // ننتظر انتهاء استعادة حالة الأداة من التخزين المحلي.
    window.setTimeout(function () {
      dispatch(normalized);
      showToast("تم تطبيق بيانات ابن فارس على " + TOOLS[normalized.tool].short + ".");
    }, 260);
  }

  function publishQuiz(quiz) {
    var config = window.IBNAFARIS_CONFIG || {};
    var base = String(config.supabaseUrl || "").replace(/\/$/, "");
    var key = String(config.supabaseAnonKey || "");
    var auth = window.RawafidAuth || null;
    var token = auth && typeof auth.getAccessToken === "function" ? auth.getAccessToken() : null;

    if (!base || !key) return Promise.reject(new Error("config"));
    if (!token) return Promise.reject(new Error("auth"));

    return fetch(base + "/functions/v1/" + (config.functionName || "ibn-faris-chat"), {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: key,
        Authorization: "Bearer " + token,
      },
      body: JSON.stringify({ action: "publish-quiz", quiz: quiz }),
    }).then(function (response) {
      return response.json().catch(function () { return null; }).then(function (data) {
        if (!response.ok || !data || !data.ok) {
          throw new Error((data && data.error) || "publish_failed");
        }
        return data;
      });
    });
  }

  function createQuizCard(normalized) {
    var info = TOOLS.quiz;
    var details = summary(normalized);
    var base = (window.location.origin || "") + BASE;
    var card = document.createElement("div");
    card.className = "if-tool-card";
    card.setAttribute("dir", "rtl");
    card.setAttribute("data-tool", "quiz");

    var head = document.createElement("div");
    head.className = "if-tool-head";
    var icon = document.createElement("span");
    icon.className = "if-tool-icon";
    icon.setAttribute("aria-hidden", "true");
    icon.innerHTML = info.icon;
    var heads = document.createElement("div");
    heads.className = "if-tool-heads";
    var label = document.createElement("span");
    label.className = "if-tool-label";
    label.textContent = "اختبار جاهز";
    var title = document.createElement("strong");
    title.className = "if-tool-title";
    title.textContent = info.name;
    heads.appendChild(label);
    heads.appendChild(title);
    head.appendChild(icon);
    head.appendChild(heads);

    var body = document.createElement("div");
    body.className = "if-tool-body";
    if (details.lines.length > 0) {
      var meta = document.createElement("p");
      meta.className = "if-tool-meta";
      meta.textContent = details.lines.join(" · ");
      body.appendChild(meta);
    }
    var note = document.createElement("p");
    note.className = "if-tool-note";
    note.textContent = "شاركه مع أصدقائك برابط خاص لا يظهر في محركات البحث.";
    body.appendChild(note);

    var actions = document.createElement("div");
    actions.className = "if-tool-actions";

    var publish = document.createElement("button");
    publish.type = "button";
    publish.className = "if-tool-button";
    publish.textContent = "انشر الاختبار وشارك الرابط";
    actions.appendChild(publish);

    function showLink(url) {
      actions.innerHTML = "";
      var open = document.createElement("a");
      open.className = "if-tool-button";
      open.href = url;
      open.target = "_blank";
      open.rel = "noopener";
      open.textContent = "افتح الاختبار";
      actions.appendChild(open);

      var copy = document.createElement("button");
      copy.type = "button";
      copy.className = "if-tool-button";
      copy.textContent = "انسخ الرابط";
      copy.addEventListener("click", function () {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(url).then(function () {
            copy.textContent = "تم النسخ";
            showToast("نُسخ رابط الاختبار.");
          }, function () { showToast("انسخ الرابط يدويًا: " + url); });
        } else {
          showToast("انسخ الرابط يدويًا: " + url);
        }
      });
      actions.appendChild(copy);

      if (navigator.share) {
        var share = document.createElement("button");
        share.type = "button";
        share.className = "if-tool-button";
        share.textContent = "شارك";
        share.addEventListener("click", function () {
          navigator.share({ title: normalized.data.title, url: url }).catch(function () {});
        });
        actions.appendChild(share);
      }
    }

    publish.addEventListener("click", function () {
      publish.disabled = true;
      publish.textContent = "جارٍ النشر…";
      publishQuiz(normalized.data).then(function (data) {
        var url = base + String(data.path || ("/quiz/?id=" + data.id)).replace(/^\//, "");
        showLink(url);
        showToast("نُشر الاختبار. شارك الرابط مع من تشاء.");
      }).catch(function (error) {
        publish.disabled = false;
        publish.textContent = "انشر الاختبار وشارك الرابط";
        var reason = error && error.message;
        if (reason === "auth") showToast("سجّل الدخول بحساب Google أولاً لنشر الاختبار.");
        else showToast("تعذّر نشر الاختبار. حاول مرة أخرى.");
      });
    });

    card.appendChild(head);
    card.appendChild(body);
    card.appendChild(actions);
    return card;
  }

  function createCard(action) {
    var normalized = normalize(action);
    if (!normalized) return null;

    if (normalized.tool === "quiz") return createQuizCard(normalized);

    var info = TOOLS[normalized.tool];
    var details = summary(normalized);

    var card = document.createElement("div");
    card.className = "if-tool-card";
    card.setAttribute("dir", "rtl");
    card.setAttribute("data-tool", normalized.tool);

    var head = document.createElement("div");
    head.className = "if-tool-head";

    var icon = document.createElement("span");
    icon.className = "if-tool-icon";
    icon.setAttribute("aria-hidden", "true");
    icon.innerHTML = info.icon;

    var heads = document.createElement("div");
    heads.className = "if-tool-heads";

    var label = document.createElement("span");
    label.className = "if-tool-label";
    label.textContent = "أداة جاهزة";

    var title = document.createElement("strong");
    title.className = "if-tool-title";
    title.textContent = info.name;

    heads.appendChild(label);
    heads.appendChild(title);

    head.appendChild(icon);
    head.appendChild(heads);

    var body = document.createElement("div");
    body.className = "if-tool-body";

    if (details.lines.length > 0) {
      var meta = document.createElement("p");
      meta.className = "if-tool-meta";
      meta.textContent = details.lines.join(" · ");
      body.appendChild(meta);
    }

    if (details.result) {
      var result = document.createElement("p");
      result.className = "if-tool-result";
      result.textContent = details.result;
      body.appendChild(result);
    }

    if (details.note) {
      var note = document.createElement("p");
      note.className = "if-tool-note";
      note.textContent = details.note;
      body.appendChild(note);
    }

    if (DESTRUCTIVE_TOOLS[normalized.tool]) {
      var warning = document.createElement("p");
      warning.className = "if-tool-note";
      warning.textContent =
        "سيُستبدل ما في " +
        info.short +
        " الحالي بعد تأكيدك، لا يُدمج معه.";
      body.appendChild(warning);
    }

    var actions = document.createElement("div");
    actions.className = "if-tool-actions";

    var button = document.createElement("button");
    button.type = "button";
    button.className = "if-tool-button";
    button.textContent =
      currentTool() === normalized.tool
        ? "طبّق البيانات الآن"
        : "افتح " + info.short + " وطبّق البيانات";

    button.addEventListener("click", function () {
      var outcome = open(normalized);
      if (outcome === "applied") {
        button.textContent = "تم التطبيق";
        button.disabled = true;
      }
    });

    actions.appendChild(button);

    card.appendChild(head);
    card.appendChild(body);
    card.appendChild(actions);

    return card;
  }

  window.IbnFarisTools = {
    tools: TOOLS,
    currentTool: currentTool,
    normalize: normalize,
    open: open,
    autoApply: autoApply,
    createCard: createCard,
    summary: summary,
    computeGpa: computeGpa,
    targetUrl: targetUrl,
    gradeScale: GRADE_SCALE,
    maxActions: MAX_ACTIONS,
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", consumePending);
  } else {
    consumePending();
  }
})();
