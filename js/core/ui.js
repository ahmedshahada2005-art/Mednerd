/* ==========================================================================
   MEDNERD AI v2 — محرك الواجهة، تسجيل الأدوات، النوافذ، الثيم، والفلترة
   ========================================================================== */
(function () {
  "use strict";

  const CFG = window.MEDNERD_CONFIG || {};
  const SKEYS = CFG.STORAGE || { THEME: "mednerd_theme", LANG: "mednerd_lang" };

  window.TOOLS = window.TOOLS || [];
  window.LANG = localStorage.getItem(SKEYS.LANG) === "en" ? "en" : "ar";

  window.APP_STATE = {
    currentCategory: "all",
    activeToolId: null,
    isRequestInFlight: false,
    lastRetryCallback: null,
    activeCleanup: null
  };

  const $ = (id) => document.getElementById(id);

  /* ==================== تسجيل الأدوات من الملفات المنفصلة ==================== */
  function registerMedTool(toolDef) {
    if (!toolDef || !toolDef.id) return;
    const idx = window.TOOLS.findIndex((t) => t.id === toolDef.id);
    if (idx === -1) window.TOOLS.push(toolDef);
    else window.TOOLS[idx] = toolDef;

    if (document.readyState !== "loading") {
      updateCategoryCounts();
      filterTools();
    }
  }

  /* ==================== الثيم واللغة والقائمة الجانبية ==================== */
  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    const icon = $("themeIcon");
    if (icon) icon.className = theme === "dark" ? "fa-solid fa-sun" : "fa-solid fa-moon";
  }

  function toggleTheme() {
    const next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
    applyTheme(next);
    try { localStorage.setItem(SKEYS.THEME, next); } catch (_) {}
  }

  function toggleLang() {
    window.LANG = window.LANG === "ar" ? "en" : "ar";
    document.documentElement.lang = window.LANG;
    document.documentElement.dir = window.LANG === "en" ? "ltr" : "rtl";
    try { localStorage.setItem(SKEYS.LANG, window.LANG); } catch (_) {}
    const btn = $("langToggleBtn");
    if (btn) btn.textContent = window.LANG === "en" ? "AR" : "EN";
    filterTools();
  }

  function toggleSidebar(forceState) {
    const sb = $("appSidebar");
    const bd = $("sidebarBackdrop");
    if (!sb || !bd) return;
    const shouldOpen = typeof forceState === "boolean" ? forceState : !sb.classList.contains("open");
    sb.classList.toggle("open", shouldOpen);
    bd.classList.toggle("open", shouldOpen);
  }

  /* ==================== عرض الشبكة والفلترة ==================== */
  function updateCategoryCounts() {
    const counts = { all: window.TOOLS.length };
    window.TOOLS.forEach((t) => {
      const cat = t.category || "study";
      counts[cat] = (counts[cat] || 0) + 1;
    });
    document.querySelectorAll("[data-cat-count]").forEach((el) => {
      const key = el.getAttribute("data-cat-count");
      el.textContent = counts[key] || 0;
    });
  }

  function setCategory(cat, btnEl) {
    window.APP_STATE.currentCategory = cat;
    document.querySelectorAll(".nav-item[data-cat]").forEach((b) => b.classList.remove("active"));
    if (btnEl) btnEl.classList.add("active");
    else {
      const target = document.querySelector(`.nav-item[data-cat="${cat}"]`);
      if (target) target.classList.add("active");
    }
    toggleSidebar(false);
    filterTools();
  }

  function filterTools() {
    const q = ($("searchInput")?.value || "").trim().toLowerCase();
    const cat = window.APP_STATE.currentCategory;
    const filtered = window.TOOLS.filter((t) => {
      const matchCat = cat === "all" || t.category === cat;
      const hay = `${t.name || ""} ${t.desc || ""} ${t.keywords || ""} ${t.badge || ""}`.toLowerCase();
      return matchCat && (!q || hay.includes(q));
    });
    renderTools(filtered);
  }

  function renderTools(list) {
    const container = $("toolsContainer");
    if (!container) return;

    if (!list.length) {
      container.innerHTML = `
        <div style="text-align:center;padding:48px 20px;color:var(--text-muted);font-weight:700;">
          لا توجد أدوات مطابقة لبحثك حالياً.
        </div>`;
      return;
    }

    container.innerHTML = `
      <div class="tools-grid">
        ${list
          .map(
            (t) => `
          <article class="tool-card" data-tool-id="${escapeHtml(t.id)}" tabindex="0" role="button" onclick="openToolWorkspace('${escapeHtml(t.id)}')">
            <div>
              <div class="tool-header">
                <div class="tool-icon"><i class="fa-solid ${escapeHtml(t.icon || "fa-wand-magic-sparkles")}"></i></div>
                <span class="tool-badge">${escapeHtml(t.badge || "أداة")}</span>
              </div>
              <h3 class="tool-name">${escapeHtml(t.name)}</h3>
              <p class="tool-desc">${escapeHtml(t.desc || "")}</p>
            </div>
            <div class="tool-footer">
              <span>${window.LANG === "en" ? "Open Tool" : "فتح الأداة"}</span>
              <i class="fa-solid fa-arrow-left"></i>
            </div>
          </article>`
          )
          .join("")}
      </div>`;
  }

  /* ==================== بناء النماذج وإدارة نافذة العمل ==================== */
  function fieldHTML(f, inRow) {
    const lab = f.type === "check" ? "" : `<label class="form-label" for="${f.id}">${escapeHtml(f.label || "")}</label>`;
    let ctl = "";
    if (f.type === "text") {
      ctl = `<input type="text" id="${f.id}" class="form-input" placeholder="${escapeHtml(f.ph || "")}">`;
    } else if (f.type === "textarea") {
      ctl = `<textarea id="${f.id}" class="form-textarea" rows="${f.rows || 4}" placeholder="${escapeHtml(f.ph || "")}"></textarea>`;
    } else if (f.type === "number") {
      ctl = `<input type="number" id="${f.id}" class="form-input" value="${f.def ?? ""}" min="${f.min ?? ""}" max="${f.max ?? ""}">`;
    } else if (f.type === "date") {
      ctl = `<input type="date" id="${f.id}" class="form-input" value="${f.def || ""}">`;
    } else if (f.type === "file") {
      ctl = `<input type="file" id="${f.id}" class="form-input" accept="${escapeHtml(f.accept || "")}">`;
    } else if (f.type === "select") {
      ctl = `<select id="${f.id}" class="form-select">${(f.opts || [])
        .map((o) => `<option value="${escapeHtml(o[0])}">${escapeHtml(o[1])}</option>`)
        .join("")}</select>`;
    } else if (f.type === "check") {
      ctl = `<label style="display:flex;align-items:center;gap:8px;font-size:13.5px;font-weight:700;cursor:pointer;">
        <input type="checkbox" id="${f.id}" ${f.checked !== false ? "checked" : ""}>
        <span>${escapeHtml(f.label || "")}</span>
      </label>`;
    }
    return inRow ? `<div>${lab}${ctl}</div>` : `<div class="form-group">${lab}${ctl}</div>`;
  }

  function buildToolFormHTML(tool) {
    const fields = (tool.fields || [])
      .map((f) => (Array.isArray(f) ? `<div class="form-row">${f.map((x) => fieldHTML(x, true)).join("")}</div>` : fieldHTML(f, false)))
      .join("");

    const btnIcon = (tool.btn && tool.btn[0]) || "fa-play";
    const btnText = (tool.btn && tool.btn[1]) || "تشغيل الأداة";

    return `
      ${fields}
      <div class="toolbar-actions">
        <button type="button" class="btn-primary" id="primaryActionBtn" onclick="runActiveTool()">
          <i class="fa-solid ${escapeHtml(btnIcon)}"></i> <span>${escapeHtml(btnText)}</span>
        </button>
        <button type="button" class="btn-secondary" onclick="resetCurrentTool()">
          <i class="fa-solid fa-rotate-right"></i> <span>إعادة ضبط</span>
        </button>
      </div>
      ${tool.warn ? `<div class="warning-alert"><i class="fa-solid fa-circle-info"></i><span>${escapeHtml(tool.warn)}</span></div>` : ""}
      <div id="toolOutputContainer" aria-live="polite"></div>`;
  }

  function runCleanupIfAny() {
    if (typeof window.APP_STATE.activeCleanup === "function") {
      try { window.APP_STATE.activeCleanup(); } catch (_) {}
      window.APP_STATE.activeCleanup = null;
    }
  }

  function openToolWorkspace(toolId) {
    const tool = window.TOOLS.find((t) => t.id === toolId);
    if (!tool) return;

    runCleanupIfAny();
    window.APP_STATE.activeToolId = toolId;
    window.APP_STATE.activeCleanup = typeof tool.cleanup === "function" ? tool.cleanup : null;

    $("modalToolTitle").textContent = tool.name;
    $("modalToolSubtitle").textContent = tool.desc || "";
    $("workspaceBodyContent").innerHTML = buildToolFormHTML(tool);
    $("workspaceModal").style.display = "flex";
    document.body.classList.add("modal-open");

    if (typeof tool.onMount === "function") {
      try { tool.onMount(); } catch (e) { console.error(e); }
    }
  }

  function closeWorkspace() {
    if (typeof window.cancelToolRequest === "function") window.cancelToolRequest();
    runCleanupIfAny();
    window.APP_STATE.activeToolId = null;
    window.APP_STATE.isRequestInFlight = false;
    const modal = $("workspaceModal");
    if (modal) modal.style.display = "none";
    document.body.classList.remove("modal-open");
  }

  function resetCurrentTool() {
    if (window.APP_STATE.isRequestInFlight) return;
    if (window.APP_STATE.activeToolId) openToolWorkspace(window.APP_STATE.activeToolId);
  }

  async function runActiveTool() {
    if (window.APP_STATE.isRequestInFlight) return;
    const tool = window.TOOLS.find((t) => t.id === window.APP_STATE.activeToolId);
    if (!tool) return;

    // إذا كانت الأداة مخصصة ولديها دالة run مستقلة
    if (typeof tool.run === "function") {
      return tool.run();
    }

    // قراءة الحقول للأدوات القياسية
    const values = {};
    const files = {};
    (tool.fields || []).flat().forEach((fd) => {
      const el = $(fd.id);
      if (!el) return;
      if (fd.type === "check") values[fd.id] = el.checked;
      else if (fd.type === "file") files[fd.id] = !!(el.files && el.files.length);
      else values[fd.id] = (el.value || "").trim();
    });

    const err = typeof tool.validate === "function" ? tool.validate(values, files) : null;
    if (err) {
      renderToolError(err);
      return;
    }

    setToolLoadingState(true, tool.loading || "جارٍ المعالجة...");
    $("toolOutputContainer").innerHTML = "";

    try {
      const prepared = await tool.prep(values);
      const output = await callGeminiAPI({
        systemInstruction: (prepared.system || "") + (window.SAFE_RULES || ""),
        contents: [{ role: "user", parts: prepared.parts }]
      });
      if (typeof tool.render === "function") tool.render(output, values);
      else renderToolOutput(output, prepared.notice || "");
    } catch (e) {
      renderToolError(e.message || "حدث خطأ غير متوقع.", runActiveTool);
    } finally {
      setToolLoadingState(false);
    }
  }

  /* ==================== عرض النتائج والأخطاء والتصدير ==================== */
  function setToolLoadingState(isLoading, text = "جارٍ المعالجة...") {
    window.APP_STATE.isRequestInFlight = isLoading;
    const btn = $("primaryActionBtn");
    if (!btn) return;
    btn.disabled = isLoading;
    if (isLoading) {
      btn.dataset.origHtml = btn.innerHTML;
      btn.innerHTML = `<span class="loading-spinner"></span><span>${escapeHtml(text)}</span>`;
    } else if (btn.dataset.origHtml) {
      btn.innerHTML = btn.dataset.origHtml;
    }
  }

  function copyTextSafe(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).catch(() => {});
    }
    return Promise.resolve();
  }

  function addExportBar(container, text, fileBase) {
    if (!container || !text) return;
    const bar = document.createElement("div");
    bar.className = "toolbar-actions";
    bar.style.marginTop = "16px";
    bar.style.paddingTop = "12px";
    bar.style.borderTop = "1px solid var(--border)";

    const copyBtn = document.createElement("button");
    copyBtn.type = "button";
    copyBtn.className = "btn-secondary";
    copyBtn.innerHTML = `<i class="fa-solid fa-copy"></i> <span>نسخ النتيجة</span>`;
    copyBtn.onclick = () => {
      copyTextSafe(text).then(() => {
        copyBtn.querySelector("span").textContent = "تم النسخ!";
        setTimeout(() => (copyBtn.querySelector("span").textContent = "نسخ النتيجة"), 1800);
      });
    };

    const dlBtn = document.createElement("button");
    dlBtn.type = "button";
    dlBtn.className = "btn-secondary";
    dlBtn.innerHTML = `<i class="fa-solid fa-download"></i> <span>تنزيل .md</span>`;
    dlBtn.onclick = () => {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([text], { type: "text/markdown;charset=utf-8" }));
      a.download = (fileBase || "mednerd-output") + ".md";
      a.click();
    };

    bar.append(copyBtn, dlBtn);
    container.appendChild(bar);
  }

  function renderToolOutput(markdown, notice = "") {
    const c = $("toolOutputContainer");
    if (!c) return;
    c.innerHTML = "";
    if (notice) {
      const n = document.createElement("div");
      n.className = "warning-alert";
      n.textContent = notice;
      c.appendChild(n);
    }
    const box = document.createElement("div");
    box.className = "ai-output-box";
    box.innerHTML = `<div>${renderSafeMarkdown(markdown)}</div>`;
    addExportBar(box, markdown, window.APP_STATE.activeToolId || "mednerd");
    c.appendChild(box);
  }

  function renderToolError(message, retryFn = null) {
    const c = $("toolOutputContainer");
    if (!c) return;
    c.innerHTML = "";
    const box = document.createElement("div");
    box.className = "error-alert";
    box.innerHTML = `<div><i class="fa-solid fa-circle-exclamation"></i> ${escapeHtml(message)}</div>`;
    if (typeof retryFn === "function") {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "btn-secondary";
      btn.style.alignSelf = "flex-start";
      btn.innerHTML = `<i class="fa-solid fa-rotate-right"></i> إعادة المحاولة`;
      btn.onclick = retryFn;
      box.appendChild(btn);
    }
    c.appendChild(box);
  }

  /* ==================== التهيئة عند تحميل الصفحة ==================== */
  window.addEventListener("DOMContentLoaded", () => {
    applyTheme(localStorage.getItem(SKEYS.THEME) || "light");
    updateCategoryCounts();
    filterTools();

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        if ($("apiKeyModal")?.style.display === "flex") closeApiKeyModal();
        else if ($("workspaceModal")?.style.display === "flex") closeWorkspace();
      }
    });
  });

  // تصدير الدوال عالمياً
  window.registerMedTool = registerMedTool;
  window.toggleTheme = toggleTheme;
  window.toggleLang = toggleLang;
  window.toggleSidebar = toggleSidebar;
  window.setCategory = setCategory;
  window.filterTools = filterTools;
  window.openToolWorkspace = openToolWorkspace;
  window.closeWorkspace = closeWorkspace;
  window.resetCurrentTool = resetCurrentTool;
  window.runActiveTool = runActiveTool;
  window.setToolLoadingState = setToolLoadingState;
  window.renderToolOutput = renderToolOutput;
  window.renderToolError = renderToolError;
  window.addExportBar = addExportBar;
  window.copyTextSafe = copyTextSafe;
})();
