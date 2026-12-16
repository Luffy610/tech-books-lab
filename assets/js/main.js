/* ==========================================================================
   tech-books-lab — Shared Interactive Behavior
   ========================================================================== */

(function () {
  const THEME_STORAGE_KEY = "tech-books-lab-theme";

  function getPreferredTheme() {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === "light" || saved === "dark") {
      return saved;
    }
    if (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches) {
      return "dark";
    }
    return "light";
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    const toggleBtn = document.getElementById("theme-toggle");
    if (toggleBtn) {
      const isDark = theme === "dark";
      toggleBtn.setAttribute("aria-pressed", String(isDark));
      toggleBtn.textContent = isDark ? "☀ Light mode" : "🌙 Dark mode";
    }
  }

  function initThemeToggle() {
    applyTheme(getPreferredTheme());

    const toggleBtn = document.getElementById("theme-toggle");
    if (!toggleBtn) return;

    toggleBtn.addEventListener("click", function () {
      const current = document.documentElement.getAttribute("data-theme") || "light";
      const next = current === "dark" ? "light" : "dark";
      localStorage.setItem(THEME_STORAGE_KEY, next);
      applyTheme(next);
    });
  }

  /**
   * Optional declarative breadcrumb builder for pages using data-breadcrumb attributes.
   * Static <nav class="breadcrumb"> markup continues to work with zero JS required.
   */
  function initBreadcrumbs() {
    const nav = document.querySelector("[data-auto-breadcrumb]");
    if (!nav || nav.children.length > 0) return;

    const rootHref = nav.getAttribute("data-root-href") || "../../../index.html";
    const bookTitle = nav.getAttribute("data-book-title");
    const bookHref = nav.getAttribute("data-book-href") || "./index.html";
    const currentLabel = nav.getAttribute("data-current") || document.title;

    const parts = [
      { label: "Bookshelf", href: rootHref }
    ];

    if (bookTitle) {
      parts.push({ label: bookTitle, href: bookHref });
    }

    parts.push({ label: currentLabel, href: null });

    parts.forEach(function (part, idx) {
      if (idx > 0) {
        const sep = document.createElement("span");
        sep.className = "breadcrumb-sep";
        sep.textContent = "/";
        nav.appendChild(sep);
      }
      if (part.href) {
        const link = document.createElement("a");
        link.href = part.href;
        link.textContent = part.label;
        nav.appendChild(link);
      } else {
        const cur = document.createElement("span");
        cur.className = "breadcrumb-current";
        cur.textContent = part.label;
        nav.appendChild(cur);
      }
    });
  }

  function initCodeCopyButtons() {
    const blocks = document.querySelectorAll(".code-block");
    blocks.forEach(function (block) {
      const btn = block.querySelector(".copy-btn");
      const code = block.querySelector("pre code") || block.querySelector("pre");
      if (!btn || !code) return;

      btn.addEventListener("click", function () {
        const text = code.innerText;
        if (!navigator.clipboard) return;
        navigator.clipboard.writeText(text).then(function () {
          const original = btn.textContent;
          btn.textContent = "Copied!";
          setTimeout(function () {
            btn.textContent = original;
          }, 1500);
        });
      });
    });
  }

  function initQuiz() {
    const quizRoot = document.querySelector("[data-quiz]");
    if (!quizRoot) return;

    const questions = Array.from(quizRoot.querySelectorAll(".quiz-question"));
    const scoreEl = document.getElementById("quiz-score");
    const resetBtn = document.getElementById("quiz-reset");
    const total = questions.length;
    const answers = new Map();

    function updateScore() {
      if (!scoreEl) return;
      let correctCount = 0;
      answers.forEach(function (isCorrect) {
        if (isCorrect) correctCount += 1;
      });
      scoreEl.textContent = `Score: ${correctCount} / ${total} (${answers.size} answered)`;
    }

    questions.forEach(function (questionEl, qIdx) {
      const correctIdx = Number(questionEl.getAttribute("data-correct"));
      const explanation = questionEl.getAttribute("data-explanation") || "";
      const options = Array.from(questionEl.querySelectorAll(".quiz-option"));
      const feedbackEl = questionEl.querySelector(".quiz-feedback");

      options.forEach(function (optBtn, oIdx) {
        optBtn.addEventListener("click", function () {
          if (answers.has(qIdx)) return;

          const isCorrect = oIdx === correctIdx;
          answers.set(qIdx, isCorrect);

          options.forEach(function (btn, idx) {
            btn.disabled = true;
            if (idx === correctIdx) {
              btn.classList.add("is-correct");
            } else if (idx === oIdx && !isCorrect) {
              btn.classList.add("is-wrong");
            }
          });

          if (feedbackEl) {
            feedbackEl.classList.remove("is-correct", "is-wrong");
            feedbackEl.classList.add("is-visible", isCorrect ? "is-correct" : "is-wrong");
            feedbackEl.textContent = (isCorrect ? "Correct! " : "Not quite. ") + explanation;
          }

          updateScore();
        });
      });
    });

    if (resetBtn) {
      resetBtn.addEventListener("click", function () {
        answers.clear();
        questions.forEach(function (questionEl) {
          const options = questionEl.querySelectorAll(".quiz-option");
          options.forEach(function (btn) {
            btn.disabled = false;
            btn.classList.remove("is-correct", "is-wrong");
          });
          const feedbackEl = questionEl.querySelector(".quiz-feedback");
          if (feedbackEl) {
            feedbackEl.classList.remove("is-visible", "is-correct", "is-wrong");
            feedbackEl.textContent = "";
          }
        });
        updateScore();
      });
    }

    updateScore();
  }

  document.addEventListener("DOMContentLoaded", function () {
    initThemeToggle();
    initBreadcrumbs();
    initCodeCopyButtons();
    initQuiz();
  });
})();
