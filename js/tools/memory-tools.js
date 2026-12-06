/* ==========================================================================
   MEDNERD AI v2 — أدوات الذاكرة والخرائط الذهنية (Memory Tools)
   ========================================================================== */
(function () {
  "use strict";

  const $ = (id) => document.getElementById(id);

  /* 1. MedWhy Chain */
  registerMedTool({
    id: "medwhy",
    category: "memory",
    name: "MedWhy Chain",
    icon: "fa-link",
    badge: "سلسلة سببية",
    desc: "بناء سلسلة سببية متدرجة تشرح لماذا تحدث الظاهرة أو الآلية المرضية خطوة بخطوة من السبب للنتيجة.",
    keywords: "why chain mechanism pathophysiology سلسلة لماذا اليات مرضية فيزيولوجية سبب نتيجة",
    btn: ["fa-link", "بناء السلسلة السببية"],
    loading: "جارٍ بناء السلسلة السببية...",
    fields: [
      { id: "mw_q", type: "text", label: "الظاهرة السريرية أو الآلية الفيزيولوجية:", ph: "مثال: لماذا يحدث الحماض الكيتوني السكري (DKA) عند نقص الإنسولين؟" },
      {
        id: "mw_depth",
        type: "select",
        label: "مستوى التفصيل:",
        opts: [
          ["متوازن وشامل لطلاب الطب", "متوازن وشامل لطلاب الطب"],
          ["عميق جداً (المسارات الجزيئية والمستقبلات)", "عميق جداً (المسارات الجزيئية والمستقبلات)"]
        ]
      }
    ],
    validate: (v) => (!v.mw_q ? "يرجى إدخال الظاهرة أو الآلية المراد تفكيكها." : null),
    async prep(v) {
      const system = `أنت خبير في الفيزيولوجيا المرضية. ابنِ سلسلة سببية منظمة تشرح لماذا وكيف تحدث الظاهرة.
1. مستوى العمق: ${v.mw_depth}.
2. انتقل خطوة بخطوة (الخطوة 1 ⬅ الخطوة 2 ⬅ ...) من المسبب الأولي إلى النتيجة السريرية.
3. اختتم بـ "خلاصة تكاملية" مع المصطلحات الإنجليزية الأساسية.`;
      return { system, parts: [{ text: v.mw_q }] };
    }
  });

  /* 2. MedMnemonic */
  registerMedTool({
    id: "mnemonic",
    category: "memory",
    name: "MedMnemonic",
    icon: "fa-lightbulb",
    badge: "اختصارات",
    desc: "ابتكار وسائل تذكر واختصارات (Acronyms) وروابط ذهنية لحفظ القوائم الطبية مع عرض المعلومة الأصلية بجانبها.",
    keywords: "mnemonic memory acronyms حفظ اختصارات ذاكرة قوائم ادوية اعصاب",
    btn: ["fa-lightbulb", "ابتكار وسائل التذكر"],
    loading: "جارٍ ابتكار وسائل التذكر...",
    fields: [
      { id: "mn_list", type: "textarea", rows: 5, label: "القائمة أو المعلومات المراد حفظها:", ph: "مثال: أفرع العصب الوجهي، أو أسباب التهاب البنكرياس الحاد..." },
      {
        id: "mn_style",
        type: "select",
        label: "أسلوب التذكر:",
        opts: [
          ["اختصارات إنجليزية وعربية + قصة ربط ذهني", "شامل (اختصارات + قصة ربط ذهني)"],
          ["اختصارات حروف أولى إنجليزية (English Acronyms)", "اختصارات إنجليزية (Acronyms)"],
          ["جمل وقصص عربية سهلة التخيل", "جمل وقصص عربية سهلة التخيل"]
        ]
      }
    ],
    validate: (v) => (!v.mn_list ? "يرجى إدخال القائمة أو المعلومات المراد حفظها." : null),
    async prep(v) {
      const system = `أنت خبير في تقنيات الذاكرة الطبية.
1. أنشئ وسائل تذكر بأسلوب: (${v.mn_style}).
2. حافظ على الدقة العلمية التامة ولا تحرّف أي مصطلح ليناسب الاختصار.
3. اعرض جدولاً يقابل كل حرف/عنصر بالمعلومة الأصلية الكاملة بالعربية والإنجليزية.`;
      return { system, parts: [{ text: v.mn_list }] };
    }
  });

  /* 3. MindMap Studio (خريطة ذهنية تفاعلية بالسحب والتكبير والتصدير) */
  const MindMapStudio = {
    state: {
      tree: null,
      panX: 50,
      panY: 35,
      scale: 1,
      isPanning: false,
      startX: 0,
      startY: 0,
      dragNode: null,
      dragOffsetX: 0,
      dragOffsetY: 0
    },

    TAG_COLORS: {
      core:      { bg: "#0d9488", border: "#0f766e", text: "#ffffff", label: "مفهوم رئيسي" },
      patho:     { bg: "#fef3c7", border: "#d97706", text: "#78350f", label: "آلية مرضية" },
      clinical:  { bg: "#dcfce7", border: "#15803d", text: "#14532d", label: "سريري/أعراض" },
      diagnosis: { bg: "#e0e7ff", border: "#4338ca", text: "#1e1b4b", label: "تشخيص" },
      pharma:    { bg: "#fce7f3", border: "#be185d", text: "#831843", label: "علاج/أدوية" },
      redflag:   { bg: "#fee2e2", border: "#dc2626", text: "#7f1d1d", label: "علامة خطر" }
    },

    async run() {
      if (window.APP_STATE.isRequestInFlight) return;
      const topic = ($("mm_topic")?.value || "").trim();
      const depth = $("mm_depth")?.value || "3 مستويات متوازنة";
      const focus = $("mm_focus")?.value || "شامل";

      if (!topic) {
        renderToolError("يرجى إدخال الموضوع الطبي أو نص المحاضرة أولاً.");
        return;
      }

      setToolLoadingState(true, "جارٍ بناء الخريطة الذهنية التفاعلية...");
      $("toolOutputContainer").innerHTML = "";

      const sysPrompt = `أنت خبير هيكلة معرفية طبية. حوّل الموضوع إلى شجرة خريطة ذهنية بصيغة JSON فقط:
{
  "id": "root",
  "label": "عنوان المفهوم الرئيسي",
  "tag": "core",
  "note": "ملخص دقيق في سطر واحد",
  "children": [
    {
      "id": "n1",
      "label": "عنوان الفرع (2-6 كلمات)",
      "tag": "patho | clinical | diagnosis | pharma | redflag",
      "note": "توضيح علمي مختصر",
      "children": []
    }
  ]
}
العمق: ${depth} | التركيز: ${focus}.`;

      try {
        const raw = await callGeminiAPI({
          systemInstruction: sysPrompt + (window.SAFE_RULES || ""),
          contents: [{ role: "user", parts: [{ text: topic }] }]
        });
        const treeData = extractJsonBlock(raw);
        this.prepareTree(treeData, 0);
        this.state.tree = treeData;
        this.state.panX = 50;
        this.state.panY = 35;
        this.state.scale = 1;
        this.computeLayout();
        this.mountCanvas();
      } catch (e) {
        renderToolError(e.message, () => this.run());
      } finally {
        setToolLoadingState(false);
      }
    },

    prepareTree(node, depth, idxObj = { c: 1 }) {
      node.id = node.id || "node_" + idxObj.c++;
      node.tag = this.TAG_COLORS[node.tag] ? node.tag : depth === 0 ? "core" : "clinical";
      node.collapsed = false;
      node.customX = null;
      node.customY = null;
      if (!Array.isArray(node.children)) node.children = [];
      node.children.forEach((ch) => this.prepareTree(ch, depth + 1, idxObj));
    },

    computeLayout() {
      const root = this.state.tree;
      if (!root) return;
      let leafIndex = 0;
      const levelGapX = 245;
      const leafGapY = 80;

      const assign = (node, depth) => {
        const defX = 60 + depth * levelGapX;
        if (!node.children.length || node.collapsed) {
          const defY = 60 + leafIndex++ * leafGapY;
          node.x = node.customX === null ? defX : node.customX;
          node.y = node.customY === null ? defY : node.customY;
          return node.y;
        }
        const ys = node.children.map((ch) => assign(ch, depth + 1));
        const midY = (ys[0] + ys[ys.length - 1]) / 2;
        node.x = node.customX === null ? defX : node.customX;
        node.y = node.customY === null ? midY : node.customY;
        return node.y;
      };
      assign(root, 0);
    },

    mountCanvas() {
      const c = $("toolOutputContainer");
      if (!c) return;
      const legendHtml = Object.values(this.TAG_COLORS)
        .map((v) => `<span style="display:inline-flex;align-items:center;gap:4px;"><span style="width:9px;height:9px;border-radius:50%;background:${v.border};display:inline-block;"></span>${v.label}</span>`)
        .join("");

      c.innerHTML = `
        <div class="ai-output-box">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:10px;">
            <h3 style="margin:0;"><i class="fa-solid fa-sitemap"></i> لوحة الخريطة الذهنية التفاعلية</h3>
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              <button type="button" class="btn-secondary" style="padding:5px 10px;font-size:12px;" onclick="window.MED_MINDMAP.zoom(1.18)">+</button>
              <button type="button" class="btn-secondary" style="padding:5px 10px;font-size:12px;" onclick="window.MED_MINDMAP.zoom(0.84)">−</button>
              <button type="button" class="btn-secondary" style="padding:5px 10px;font-size:12px;" onclick="window.MED_MINDMAP.resetLayout()">إعادة ترتيب</button>
              <button type="button" class="btn-primary" style="padding:5px 12px;font-size:12px;" onclick="window.MED_MINDMAP.exportSVG()">تصدير SVG</button>
              <button type="button" class="btn-primary" style="padding:5px 12px;font-size:12px;background:var(--success);" onclick="window.MED_MINDMAP.exportPNG()">تصدير PNG</button>
            </div>
          </div>
          <div id="mmViewport" style="position:relative;width:100%;height:500px;background:var(--bg-surface);border:1px solid var(--border);border-radius:14px;overflow:hidden;cursor:grab;touch-action:none;">
            <svg id="mmSvg" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
              <g id="mmTransformGroup"></g>
            </svg>
            <div style="position:absolute;bottom:10px;inset-inline-start:10px;display:flex;gap:8px;flex-wrap:wrap;background:var(--bg-surface);padding:5px 10px;border-radius:10px;border:1px solid var(--border);font-size:11.5px;font-weight:700;">
              ${legendHtml}
            </div>
          </div>
          <div id="mmInspector" style="display:none;margin-top:10px;padding:10px 14px;border-radius:10px;background:var(--bg-elevated);border:1px solid var(--border);font-size:13.5px;"></div>
        </div>`;

      this.bindEvents();
      this.renderGraph();
    },

    bindEvents() {
      const vp = $("mmViewport");
      if (!vp) return;
      vp.onwheel = (e) => {
        e.preventDefault();
        this.zoom(e.deltaY < 0 ? 1.1 : 0.9);
      };
      vp.onpointerdown = (e) => {
        if (e.target.closest(".mm-node")) return;
        this.state.isPanning = true;
        this.state.startX = e.clientX - this.state.panX;
        this.state.startY = e.clientY - this.state.panY;
        vp.setPointerCapture(e.pointerId);
      };
      vp.onpointermove = (e) => {
        if (this.state.dragNode) {
          const pt = this.screenToWorld(e.clientX, e.clientY);
          this.state.dragNode.customX = pt.x - this.state.dragOffsetX;
          this.state.dragNode.customY = pt.y - this.state.dragOffsetY;
          this.state.dragNode.x = this.state.dragNode.customX;
          this.state.dragNode.y = this.state.dragNode.customY;
          this.renderGraph();
          return;
        }
        if (!this.state.isPanning) return;
        this.state.panX = e.clientX - this.state.startX;
        this.state.panY = e.clientY - this.state.startY;
        this.updateTransform();
      };
      vp.onpointerup = () => {
        this.state.isPanning = false;
        this.state.dragNode = null;
      };
    },

    screenToWorld(cx, cy) {
      const rect = $("mmSvg").getBoundingClientRect();
      return {
        x: (cx - rect.left - this.state.panX) / this.state.scale,
        y: (cy - rect.top - this.state.panY) / this.state.scale
      };
    },

    updateTransform() {
      const g = $("mmTransformGroup");
      if (g) g.setAttribute("transform", `translate(${this.state.panX},${this.state.panY}) scale(${this.state.scale})`);
    },

    zoom(f) {
      this.state.scale = Math.min(Math.max(this.state.scale * f, 0.35), 2.5);
      this.updateTransform();
    },

    resetLayout() {
      const clear = (n) => { n.customX = null; n.customY = null; n.children.forEach(clear); };
      if (this.state.tree) clear(this.state.tree);
      this.state.panX = 50;
      this.state.panY = 35;
      this.state.scale = 1;
      this.computeLayout();
      this.renderGraph();
    },

    findNode(id, cur = this.state.tree) {
      if (!cur) return null;
      if (cur.id === id) return cur;
      for (const ch of cur.children) {
        const found = this.findNode(id, ch);
        if (found) return found;
      }
      return null;
    },

    renderGraph() {
      const g = $("mmTransformGroup");
      if (!g || !this.state.tree) return;
      this.updateTransform();

      const links = [], nodes = [];
      const walk = (n) => {
        nodes.push(n);
        if (!n.collapsed) {
          n.children.forEach((ch) => {
            links.push({ s: n, t: ch });
            walk(ch);
          });
        }
      };
      walk(this.state.tree);

      const W = 195, H = 52;
      let html = "";

      links.forEach(({ s, t }) => {
        const x1 = s.x + W, y1 = s.y + H / 2, x2 = t.x, y2 = t.y + H / 2;
        const cx = x1 + (x2 - x1) * 0.5;
        const col = (this.TAG_COLORS[t.tag] || this.TAG_COLORS.clinical).border;
        html += `<path d="M ${x1} ${y1} C ${cx} ${y1}, ${cx} ${y2}, ${x2} ${y2}" fill="none" stroke="${col}" stroke-width="2.2" stroke-opacity="0.75"/>`;
      });

      nodes.forEach((n) => {
        const th = this.TAG_COLORS[n.tag] || this.TAG_COLORS.clinical;
        const shortLbl = String(n.label || "").length > 26 ? String(n.label).slice(0, 24) + "…" : String(n.label || "");
        const hasKids = n.children.length > 0;
        html += `
          <g class="mm-node" data-id="${escapeHtml(n.id)}" transform="translate(${n.x},${n.y})" style="cursor:move;">
            <rect width="${W}" height="${H}" rx="12" ry="12" fill="${th.bg}" stroke="${th.border}" stroke-width="2"/>
            <text x="${W / 2}" y="${H / 2 + 5}" text-anchor="middle" fill="${th.text}" font-family="Cairo, sans-serif" font-size="13" font-weight="700" style="pointer-events:none;">${escapeHtml(shortLbl)}</text>
            ${hasKids ? `
              <g class="mm-toggle" data-id="${escapeHtml(n.id)}" transform="translate(${W - 10},${H / 2})" style="cursor:pointer;">
                <circle r="9" fill="#fff" stroke="${th.border}" stroke-width="2"/>
                <text y="4" text-anchor="middle" fill="${th.border}" font-size="13" font-weight="800">${n.collapsed ? "+" : "−"}</text>
              </g>` : ""}
          </g>`;
      });

      g.innerHTML = html;

      g.querySelectorAll(".mm-node").forEach((el) => {
        const id = el.getAttribute("data-id");
        el.onpointerdown = (e) => {
          if (e.target.closest(".mm-toggle")) return;
          e.stopPropagation();
          const n = this.findNode(id);
          if (!n) return;
          const ins = $("mmInspector");
          if (ins) {
            ins.style.display = "block";
            ins.innerHTML = `<b>${escapeHtml(n.label)}</b>` + (n.note ? ` — ${escapeHtml(n.note)}` : "");
          }
          const pt = this.screenToWorld(e.clientX, e.clientY);
          this.state.dragNode = n;
          this.state.dragOffsetX = pt.x - n.x;
          this.state.dragOffsetY = pt.y - n.y;
        };
      });

      g.querySelectorAll(".mm-toggle").forEach((btn) => {
        btn.onclick = (e) => {
          e.stopPropagation();
          const n = this.findNode(btn.getAttribute("data-id"));
          if (n) {
            n.collapsed = !n.collapsed;
            this.computeLayout();
            this.renderGraph();
          }
        };
      });
    },

    buildSvgStr() {
      const g = $("mmTransformGroup");
      if (!g) return "";
      const b = g.getBBox();
      const pad = 36;
      const w = Math.max(Math.ceil(b.width + pad * 2), 600);
      const h = Math.max(Math.ceil(b.height + pad * 2), 400);
      return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><rect width="100%" height="100%" fill="#ffffff"/><g transform="translate(${-b.x + pad},${-b.y + pad})">${g.innerHTML}</g></svg>`;
    },

    exportSVG() {
      const s = this.buildSvgStr();
      if (!s) return;
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([s], { type: "image/svg+xml;charset=utf-8" }));
      a.download = "mednerd-mindmap.svg";
      a.click();
    },

    exportPNG() {
      const s = this.buildSvgStr();
      if (!s) return;
      const img = new Image();
      const url = URL.createObjectURL(new Blob([s], { type: "image/svg+xml;charset=utf-8" }));
      img.onload = () => {
        const cv = document.createElement("canvas");
        cv.width = img.width * 2;
        cv.height = img.height * 2;
        const ctx = cv.getContext("2d");
        ctx.scale(2, 2);
        ctx.drawImage(img, 0, 0);
        URL.revokeObjectURL(url);
        cv.toBlob((blob) => {
          const a = document.createElement("a");
          a.href = URL.createObjectURL(blob);
          a.download = "mednerd-mindmap.png";
          a.click();
        }, "image/png");
      };
      img.src = url;
    }
  };

  window.MED_MINDMAP = MindMapStudio;

  registerMedTool({
    id: "mindmap_studio",
    category: "memory",
    name: "MindMap Studio",
    icon: "fa-sitemap",
    badge: "خرائط ذهنية",
    desc: "لوحة خرائط ذهنية طبية تفاعلية قابلة للسحب والتكبير والطي مع تصدير مباشر بصيغتي SVG وPNG.",
    keywords: "mindmap studio tree diagram svg png خريطة ذهنية خرائط شجرة تفاعلية",
    btn: ["fa-sitemap", "توليد الخريطة الذهنية التفاعلية"],
    fields: [
      { id: "mm_topic", type: "textarea", rows: 4, label: "الموضوع الطبي أو نص المحاضرة:", ph: "ألصق فقرات المحاضرة أو اكتب اسم المرض/المفهوم..." },
      [
        {
          id: "mm_depth",
          type: "select",
          label: "عمق الشجرة المعرفية:",
          opts: [["3 مستويات متوازنة", "3 مستويات متوازنة"], ["4 مستويات تفصيلية عميقة", "4 مستويات تفصيلية عميقة"]]
        },
        {
          id: "mm_focus",
          type: "select",
          label: "زاوية التركيز:",
          opts: [
            ["شامل (آلية + سريريات + تدبير)", "شامل (آلية + سريريات + تدبير)"],
            ["تركيز تشخيصي وتفريقي", "تركيز تشخيصي وتفريقي"],
            ["تركيز دوائي وفيزيولوجي", "تركيز دوائي وفيزيولوجي"]
          ]
        }
      ]
    ],
    run: () => MindMapStudio.run()
  });
})();
