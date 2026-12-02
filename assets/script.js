/* ==========================================================================
   IT2011 AI & ML Lab Sheets — Interactive Script
   - Theme toggle (Light / Dark) persisted in localStorage
   - Exact verbatim Copy-to-Clipboard (with file:// fallback)
   - Lightweight offline Python syntax highlighter
   - Sidebar TOC scroll-spy & mobile drawer toggle
   - Hub page live lab search/filter
   ========================================================================== */

(function () {
  "use strict";

  /* ------------------------------------------------------------------------
     1. Theme Management
     ------------------------------------------------------------------------ */
  const THEME_KEY = "it2011-theme";
  const root = document.documentElement;

  function applyTheme(theme) {
    if (theme === "dark") {
      root.setAttribute("data-theme", "dark");
    } else {
      root.removeAttribute("data-theme");
    }
    const btn = document.getElementById("theme-toggle");
    if (btn) {
      const isDark = theme === "dark";
      btn.setAttribute("aria-label", isDark ? "Switch to light mode" : "Switch to dark mode");
      btn.innerHTML = isDark
        ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg><span>Light</span>'
        : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg><span>Dark</span>';
    }
  }

  function initTheme() {
    let saved = null;
    try {
      saved = localStorage.getItem(THEME_KEY);
    } catch (_) {}
    const preferred =
      saved ||
      (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches
        ? "dark"
        : "light");
    applyTheme(preferred);

    const btn = document.getElementById("theme-toggle");
    if (btn) {
      btn.addEventListener("click", () => {
        const next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
        applyTheme(next);
        try {
          localStorage.setItem(THEME_KEY, next);
        } catch (_) {}
      });
    }
  }

  /* ------------------------------------------------------------------------
     2. Offline Python Syntax Highlighter (non-destructive)
        Stores the exact raw code in `codeEl.dataset.rawCode` BEFORE highlighting
        so Copy always returns 100% verbatim source code.
     ------------------------------------------------------------------------ */
  const PY_KEYWORDS = new Set([
    "False", "None", "True", "and", "as", "assert", "async", "await",
    "break", "class", "continue", "def", "del", "elif", "else", "except",
    "finally", "for", "from", "global", "if", "import", "in", "is",
    "lambda", "nonlocal", "not", "or", "pass", "raise", "return", "try",
    "while", "with", "yield"
  ]);

  const PY_BUILTINS = new Set([
    "print", "len", "range", "int", "float", "str", "list", "dict", "set",
    "tuple", "bool", "input", "enumerate", "zip", "sum", "min", "max",
    "abs", "round", "type", "sorted", "display"
  ]);

  function escapeHtml(str) {
    return str
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  // Single-pass tokenizer for Python so strings & comments are never corrupted
  const TOKEN_REGEX =
    /(#[^\n]*)|(^%[^\n]*)|([fFrRbBuU]?(?:"""[\s\S]*?"""|'''[\s\S]*?'''|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'))|(\b\d+(?:\.\d+)?\b)|(\b[A-Za-z_][A-Za-z0-9_]*\b)/gm;

  function highlightPython(raw) {
    let result = "";
    let lastIndex = 0;
    let match;

    TOKEN_REGEX.lastIndex = 0;
    while ((match = TOKEN_REGEX.exec(raw)) !== null) {
      if (match.index > lastIndex) {
        result += escapeHtml(raw.slice(lastIndex, match.index));
      }

      const [full, comment, magic, strLit, numLit, ident] = match;
      if (comment) {
        result += '<span class="tok-com">' + escapeHtml(comment) + "</span>";
      } else if (magic) {
        result += '<span class="tok-mag">' + escapeHtml(magic) + "</span>";
      } else if (strLit) {
        result += '<span class="tok-str">' + escapeHtml(strLit) + "</span>";
      } else if (numLit) {
        result += '<span class="tok-num">' + escapeHtml(numLit) + "</span>";
      } else if (ident) {
        if (PY_KEYWORDS.has(ident)) {
          result += '<span class="tok-kw">' + escapeHtml(ident) + "</span>";
        } else if (PY_BUILTINS.has(ident)) {
          result += '<span class="tok-bi">' + escapeHtml(ident) + "</span>";
        } else {
          result += escapeHtml(ident);
        }
      } else {
        result += escapeHtml(full);
      }

      lastIndex = TOKEN_REGEX.lastIndex;
    }

    if (lastIndex < raw.length) {
      result += escapeHtml(raw.slice(lastIndex));
    }
    return result;
  }

  /* ------------------------------------------------------------------------
     3. Copy-to-Clipboard for Code Blocks
     ------------------------------------------------------------------------ */
  const COPY_ICON =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></svg><span>Copy</span>';
  const CHECK_ICON =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg><span>Copied!</span>';

  function copyTextToClipboard(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text);
    }
    return new Promise((resolve, reject) => {
      const textarea = document.createElement("textarea");
      textarea.value = text;
      textarea.style.position = "fixed";
      textarea.style.top = "-9999px";
      textarea.style.left = "-9999px";
      document.body.appendChild(textarea);
      textarea.focus();
      textarea.select();
      try {
        const ok = document.execCommand("copy");
        document.body.removeChild(textarea);
        ok ? resolve() : reject(new Error("execCommand failed"));
      } catch (err) {
        document.body.removeChild(textarea);
        reject(err);
      }
    });
  }

  function initCodeBlocks() {
    const cards = document.querySelectorAll(".code-card");
    cards.forEach((card) => {
      const codeEl = card.querySelector("pre code");
      const copyBtn = card.querySelector(".copy-btn");
      if (!codeEl) return;

      // Capture exact verbatim code before highlighting
      const rawCode = codeEl.textContent.replace(/^\n/, "").replace(/\n\s*$/, "");
      codeEl.dataset.rawCode = rawCode;
      codeEl.innerHTML = highlightPython(rawCode);

      if (copyBtn) {
        copyBtn.innerHTML = COPY_ICON;
        let resetTimer = null;
        copyBtn.addEventListener("click", () => {
          copyTextToClipboard(codeEl.dataset.rawCode)
            .then(() => {
              copyBtn.classList.add("copied");
              copyBtn.innerHTML = CHECK_ICON;
              clearTimeout(resetTimer);
              resetTimer = setTimeout(() => {
                copyBtn.classList.remove("copied");
                copyBtn.innerHTML = COPY_ICON;
              }, 1800);
            })
            .catch(() => {
              copyBtn.querySelector("span").textContent = "Failed";
            });
        });
      }
    });
  }

  /* ------------------------------------------------------------------------
     4. Mobile TOC Drawer & Scroll-Spy
     ------------------------------------------------------------------------ */
  function initToc() {
    const toggleBtn = document.getElementById("mobile-toc-toggle");
    const sidebar = document.getElementById("toc-sidebar");

    if (toggleBtn && sidebar) {
      toggleBtn.addEventListener("click", () => {
        const isOpen = sidebar.classList.toggle("open");
        toggleBtn.setAttribute("aria-expanded", String(isOpen));
      });
    }

    const tocLinks = Array.from(document.querySelectorAll(".toc-list a[href^='#']"));
    if (!tocLinks.length) return;

    const sections = tocLinks
      .map((link) => {
        const id = link.getAttribute("href").slice(1);
        const el = document.getElementById(id);
        return el ? { link, el } : null;
      })
      .filter(Boolean);

    function updateActive() {
      const scrollPos = window.scrollY + 110;
      let current = sections[0];
      for (const item of sections) {
        if (item.el.offsetTop <= scrollPos) {
          current = item;
        }
      }
      tocLinks.forEach((l) => l.classList.remove("active"));
      if (current) current.link.classList.add("active");
    }

    window.addEventListener("scroll", updateActive, { passive: true });
    updateActive();
  }

  /* ------------------------------------------------------------------------
     5. Hub Page Live Filter (index.html)
     ------------------------------------------------------------------------ */
  function initHubSearch() {
    const input = document.getElementById("lab-search");
    const cards = Array.from(document.querySelectorAll(".lab-card"));
    const emptyMsg = document.getElementById("empty-search");
    if (!input || !cards.length) return;

    input.addEventListener("input", () => {
      const q = input.value.trim().toLowerCase();
      let visibleCount = 0;

      cards.forEach((card) => {
        const haystack = (card.dataset.search || card.textContent).toLowerCase();
        const matches = !q || haystack.includes(q);
        card.classList.toggle("hidden", !matches);
        if (matches) visibleCount++;
      });

      if (emptyMsg) {
        emptyMsg.classList.toggle("visible", visibleCount === 0);
      }
    });
  }

  /* ------------------------------------------------------------------------
     Boot
     ------------------------------------------------------------------------ */
  document.addEventListener("DOMContentLoaded", () => {
    initTheme();
    initCodeBlocks();
    initToc();
    initHubSearch();
  });
})();

