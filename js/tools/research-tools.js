/* ==========================================================================
   MEDNERD AI v2 — البحث العلمي، التشريح، ومنظم الدراسة (Research & Planner)
   ========================================================================== */
(function () {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const PLANNER_KEY = "mednerd_v2_planner";

  /* ==================== 1. Research Lab & Live PubMed ==================== */
  const ResearchLab = {
    async searchPubMedLive(query) {
      const sUrl = `https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi?db=pubmed&term=${encodeURIComponent(query)}&retmax=6&retmode=json&sort=relevance`;
      const sResp = await fetch(sUrl);
      if (!sResp.ok) throw new Error("NCBI PubMed ESearch HTTP " + sResp.status);
      const sData = await sResp.json();
      const ids = sData?.esearchresult?.idlist || [];
      if (!ids.length) return [];

      const mUrl = `https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esummary.fcgi?db=pubmed&id=${ids.join(",")}&retmode=json`;
      const mResp = await fetch(mUrl);
      if (!mResp.ok) throw new Error("NCBI PubMed ESummary HTTP " + mResp.status);
      const mData = await mResp.json();
      const resObj = mData?.result || {};

      return ids
        .map((id) => {
          const item = resObj[id];
          if (!item) return null;
          const authors = Array.isArray(item.authors) ? item.authors.slice(0, 3).map((a) => a.name).join(", ") : "";
          const doiObj = Array.isArray(item.articleids) ? item.articleids.find((x) => x.idtype === "doi") : null;
          return {
            pmid: id,
            title: item.title || "",
            journal: item.fulljournalname || item.source || "",
            pubdate: item.pubdate || "",
            authors,
            doi: doiObj ? doiObj.value : "",
            url: `https://pubmed.ncbi.nlm.nih.gov/${id}/`
          };
        })
        .filter(Boolean);
    },

    computeBiostats2x2(rawStr) {
      const parts = String(rawStr || "").split(/[,،\s]+/).map(Number).filter((n) => !isNaN(n));
      if (parts.length < 4) return null;
      const [a, b, c, d] = parts; // TP, FP, FN, TN
      const sens = a / Math.max(1, a + c);
      const spec = d / Math.max(1, b + d);
      const ppv = a / Math.max(1, a + b);
      const npv = d / Math.max(1, c + d);
      const or = (a * d) / Math.max(0.001, b * c);
      const r1 = a / Math.max(1, a + b);
      const r2 = c / Math.max(1, c + d);
      const rr = r1 / Math.max(0.0001, r2);
      const arr = Math.abs(r1 - r2);
      const nnt = arr > 0 ? Math.round(1 / arr) : Infinity;
      return { sens, spec, ppv, npv, or, rr, arr, nnt };
    },

    async run() {
      const mod = $("rl_module")?.value || "pubmed_search";
      const queryOrText = ($("rl_text")?.value || "").trim();
      const statsRaw = ($("rl_stats")?.value || "").trim();

      if (mod === "biostats") {
        const st = this.computeBiostats2x2(statsRaw);
        if (!st) {
          renderToolError("أدخل 4 أرقام للجدول الرباعي (TP, FP, FN, TN) مفصولة بفاصلة، مثال: 45, 15, 20, 80");
          return;
        }
        $("toolOutputContainer").innerHTML = `
          <div class="ai-output-box">
            <h3 style="margin-top:0;"><i class="fa-solid fa-square-root-variable"></i> حاسبة الإحصاء الحيوي (2x2)</h3>
            <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:10px;">
              <div style="background:var(--bg-surface);border:1px solid var(--border);border-radius:12px;padding:12px;text-align:center;"><div style="font-size:22px;font-weight:900;color:var(--brand);">${(st.sens * 100).toFixed(1)}%</div><small>Sensitivity</small></div>
              <div style="background:var(--bg-surface);border:1px solid var(--border);border-radius:12px;padding:12px;text-align:center;"><div style="font-size:22px;font-weight:900;color:var(--brand);">${(st.spec * 100).toFixed(1)}%</div><small>Specificity</small></div>
              <div style="background:var(--bg-surface);border:1px solid var(--border);border-radius:12px;padding:12px;text-align:center;"><div style="font-size:22px;font-weight:900;color:var(--brand);">${(st.ppv * 100).toFixed(1)}%</div><small>PPV</small></div>
              <div style="background:var(--bg-surface);border:1px solid var(--border);border-radius:12px;padding:12px;text-align:center;"><div style="font-size:22px;font-weight:900;color:var(--brand);">${(st.npv * 100).toFixed(1)}%</div><small>NPV</small></div>
              <div style="background:var(--bg-surface);border:1px solid var(--border);border-radius:12px;padding:12px;text-align:center;"><div style="font-size:22px;font-weight:900;color:var(--brand);">${st.or.toFixed(2)}</div><small>Odds Ratio (OR)</small></div>
              <div style="background:var(--bg-surface);border:1px solid var(--border);border-radius:12px;padding:12px;text-align:center;"><div style="font-size:22px;font-weight:900;color:var(--brand);">${st.rr.toFixed(2)}</div><small>Relative Risk (RR)</small></div>
              <div style="background:var(--bg-surface);border:1px solid var(--border);border-radius:12px;padding:12px;text-align:center;"><div style="font-size:22px;font-weight:900;color:var(--success);">${isFinite(st.nnt) ? st.nnt : "∞"}</div><small>NNT (ARR ${(st.arr * 100).toFixed(1)}%)</small></div>
            </div>
          </div>`;
        return;
      }

      if (!queryOrText) {
        renderToolError("يرجى إدخال موضوع البحث أو نص الورقة البحثية أولاً.");
        return;
      }

      if (mod === "pubmed_search") {
        setToolLoadingState(true, "جارٍ البحث الحي في PubMed (NCBI)...");
        $("toolOutputContainer").innerHTML = "";
        try {
          const articles = await this.searchPubMedLive(queryOrText);
          if (!articles.length) {
            $("toolOutputContainer").innerHTML = `<div class="ai-output-box"><p>لم يُعثر على نتائج في PubMed. جرّب مصطلحات إنجليزية أدق.</p></div>`;
            return;
          }
          $("toolOutputContainer").innerHTML = `
            <div class="ai-output-box">
              <div style="font-size:13px;font-weight:800;color:var(--success);margin-bottom:12px;">
                ✓ نتائج حية وحقيقية من PubMed (NCBI)
              </div>
              ${articles
                .map(
                  (a) => `
                <div style="padding:14px;background:var(--bg-surface);border:1px solid var(--border);border-radius:12px;margin-bottom:10px;">
                  <a href="${a.url}" target="_blank" rel="noopener" style="font-weight:800;color:var(--brand);text-decoration:none;display:block;margin-bottom:4px;">
                    ${escapeHtml(a.title)} <i class="fa-solid fa-arrow-up-right-from-square" style="font-size:11px;"></i>
                  </a>
                  <div style="font-size:12.5px;color:var(--text-muted);margin-bottom:6px;">
                    <b>Authors:</b> ${escapeHtml(a.authors || "N/A")} • <b>Journal:</b> ${escapeHtml(a.journal)} (${escapeHtml(a.pubdate)})
                  </div>
                  <div style="display:flex;gap:8px;flex-wrap:wrap;font-size:12px;">
                    <span class="tool-badge">PMID: ${escapeHtml(a.pmid)}</span>
                    ${a.doi ? `<span class="tool-badge" style="color:var(--success);">DOI: ${escapeHtml(a.doi)}</span>` : ""}
                  </div>
                </div>`
                )
                .join("")}
            </div>`;
        } catch (e) {
          renderToolError(e.message, () => this.run());
        } finally {
          setToolLoadingState(false);
        }
        return;
      }

      if (window.APP_STATE.isRequestInFlight) return;
      setToolLoadingState(true, "جارٍ معالجة المهمة البحثية...");
      $("toolOutputContainer").innerHTML = "";

      const prompts = {
        pico: "أنت خبير منهجية بحث طبي. صغ إطار PICO الكامل واقترح 3 أسئلة بحثية واستراتيجية بحث MeSH Terms لـ PubMed دون اختراع أي PMID أو DOI.",
        summarizer: "أنت باحث طبي. لخص الورقة البحثية وفق هيكل IMRaD (Objective, Methods, Key Results, Limitations, Clinical Takeaway).",
        appraisal: "أنت خبير طب مسند بالدليل (EBM). قم بالتقييم النقدي (Critical Appraisal) للدراسة المرفقة مع تحليل التحيز والصدق الداخلي والخارجي.",
        references: "أنت أمين مكتبة طبية. نسّق المراجع المقدمة بصيغتي Vancouver و APA بدقة دون اختراع أي أرقام غير موجودة."
      };

      try {
        const md = await callGeminiAPI({
          systemInstruction: (prompts[mod] || prompts.pico) + (window.SAFE_RULES || ""),
          contents: [{ role: "user", parts: [{ text: queryOrText }] }]
        });
        renderToolOutput(md);
      } catch (e) {
        renderToolError(e.message, () => this.run());
      } finally {
        setToolLoadingState(false);
      }
    }
  };

  registerMedTool({
    id: "research_lab",
    category: "science",
    name: "Research Lab & PubMed",
    icon: "fa-microscope",
    badge: "بحث علمي",
    desc: "بحث حي وحقيقي في PubMed (PMID وDOI فعليان)، باني PICO، تقييم نقدي للدراسات، وحاسبة إحصاء حيوي 2x2.",
    keywords: "research lab pico pubmed critical appraisal biostatistics vancouver بحث علمي",
    btn: ["fa-magnifying-glass", "تشغيل أداة البحث العلمي"],
    fields: [
      {
        id: "rl_module",
        type: "select",
        label: "الأداة البحثية:",
        opts: [
          ["pubmed_search", "بحث حي في PubMed (جلب PMID و DOI حقيقي)"],
          ["pico", "باني PICO ومولد الأسئلة البحثية"],
          ["summarizer", "ملخص الأوراق البحثية (IMRaD)"],
          ["appraisal", "التقييم النقدي للدراسات (Critical Appraisal)"],
          ["biostats", "حاسبة الإحصاء الحيوي 2x2 (Sens/Spec/OR/RR/NNT)"],
          ["references", "منظم المراجع (Vancouver / APA)"]
        ]
      },
      { id: "rl_text", type: "textarea", rows: 4, label: "كلمات PubMed (بالإنجليزية) / سؤال البحث / نص الورقة:", ph: "مثال: SGLT2 inhibitors heart failure preserved ejection fraction" },
      { id: "rl_stats", type: "text", label: "بيانات الجدول الرباعي 2x2 (TP, FP, FN, TN):", ph: "مثال: 45, 15, 20, 80" }
    ],
    run: () => ResearchLab.run()
  });

  /* ==================== 2. AnatomyVision ==================== */
  registerMedTool({
    id: "anatomy",
    category: "science",
    name: "AnatomyVision",
    icon: "fa-bone",
    badge: "تشريح",
    desc: "شرح التراكيب التشريحية، علاقاتها المجاورة، التروية والتعصيب، وأهميتها السريرية مع دعم رفع الصور التشريحية.",
    keywords: "anatomy vision structures nerves vessels تشريح تراكيب صور عظام عضلات",
    btn: ["fa-bone", "شرح التركيب والعلاقات التشريحية"],
    loading: "جارٍ إعداد الشرح التشريحي...",
    fields: [
      { id: "an_q", type: "text", label: "اسم التركيب التشريحي أو السؤال:", ph: "مثال: Cavernous Sinus أو Brachial Plexus" },
      { id: "an_img", type: "file", accept: "image/png,image/jpeg,image/webp", label: "إرفاق صورة تشريحية (اختياري - PNG, JPG, WEBP):" }
    ],
    validate: (v, f) => (!v.an_q && !f.an_img ? "يرجى إدخال اسم التركيب أو إرفاق صورة." : null),
    async prep(v) {
      const system = `أنت أستاذ علم التشريح السريري. اشرح التركيب أو الصورة ضمن أقسام:
1. الموقع الدقيق والنظرة العامة.
2. العلاقات التشريحية المجاورة (أمام، خلف، أعلى، أسفل، أنسي، وحشي).
3. التروية الدموية والتعصيب والتصريف اللمفاوي.
4. الوظيفة والأهمية السريرية والإصابات الشائعة.`;
      const parts = [{ text: v.an_q ? `التركيب التشريحي: ${v.an_q}` : "اشرح التراكيب الظاهرة في الصورة المرفقة وعلاقاتها وأهميتها السريرية." }];
      const img = await extractFile("an_img");
      if (img && img.type === "image") parts.push({ inlineData: { mimeType: img.mimeType, data: img.base64 } });
      return { system, parts };
    }
  });

  /* ==================== 3. MedPlanner (منظم البرامج الدراسية الذكي) ==================== */
  const MedPlanner = {
    load() {
      try { return JSON.parse(localStorage.getItem(PLANNER_KEY) || '{"tasks":[]}'); } catch (_) { return { tasks: [] }; }
    },

    save(data) {
      try { localStorage.setItem(PLANNER_KEY, JSON.stringify(data)); } catch (_) {}
    },

    run() {
      const course = ($("pl_course")?.value || "").trim();
      if (!course) {
        this.render();
        return;
      }

      const count = Math.min(Math.max(parseInt($("pl_count")?.value || "6", 10), 1), 60);
      const dur = Math.min(Math.max(parseInt($("pl_dur")?.value || "45", 10), 15), 240);
      const examDateStr = $("pl_exam_date")?.value || "";
      const dailyHours = Math.min(Math.max(parseFloat($("pl_daily")?.value || "4"), 1), 14);
      const restDay = $("pl_rest")?.value || "Friday";

      const data = this.load();
      const dayNames = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
      const start = new Date();
      start.setHours(0, 0, 0, 0);
      const examDate = examDateStr ? new Date(examDateStr + "T00:00:00") : new Date(start.getTime() + 21 * 86400000);
      const maxMinPerDay = Math.max(45, Math.round(dailyHours * 60));

      let offset = 0;
      let usedToday = 0;

      const nextDate = () => {
        for (let g = 0; g < 180; g++) {
          const d = new Date(start.getTime() + offset * 86400000);
          if (dayNames[d.getDay()] === restDay) {
            offset++;
            usedToday = 0;
            continue;
          }
          if (usedToday + dur > maxMinPerDay && usedToday > 0) {
            offset++;
            usedToday = 0;
            continue;
          }
          return d.toISOString().slice(0, 10);
        }
        return start.toISOString().slice(0, 10);
      };

      for (let i = 1; i <= count; i++) {
        const dt = nextDate();
        usedToday += dur;
        const title = `${course} — محاضرة ${i}/${count}`;
        data.tasks.push({ id: "t_" + Date.now() + "_" + i, course, title, date: dt, dur, type: "lecture", done: false });

        // مراجعة متباعدة بعد يوم و4 أيام
        [1, 4].forEach((gap) => {
          const rd = new Date(new Date(dt + "T00:00:00").getTime() + gap * 86400000);
          if (rd <= examDate) {
            data.tasks.push({
              id: "r_" + Date.now() + "_" + i + "_" + gap,
              course,
              title: `مراجعة متباعدة (+${gap} يوم): ${title}`,
              date: rd.toISOString().slice(0, 10),
              dur: 25,
              type: "revision",
              done: false
            });
          }
        });
      }

      data.tasks.sort((a, b) => (a.date || "").localeCompare(b.date || ""));
      this.save(data);
      this.render();
    },

    toggle(id) {
      const data = this.load();
      const t = data.tasks.find((x) => x.id === id);
      if (t) {
        t.done = !t.done;
        this.save(data);
        this.render();
      }
    },

    del(id) {
      const data = this.load();
      data.tasks = data.tasks.filter((x) => x.id !== id);
      this.save(data);
      this.render();
    },

    reschedule() {
      const data = this.load();
      const today = new Date().toISOString().slice(0, 10);
      let idx = 0;
      data.tasks.forEach((t) => {
        if (!t.done && t.date < today) {
          t.date = new Date(Date.now() + Math.floor(idx / 2) * 86400000).toISOString().slice(0, 10);
          idx++;
        }
      });
      data.tasks.sort((a, b) => (a.date || "").localeCompare(b.date || ""));
      this.save(data);
      this.render();
    },

    clearAll() {
      this.save({ tasks: [] });
      this.render();
    },

    exportCSV() {
      const data = this.load();
      if (!data.tasks.length) return;
      const rows = [["Date", "Course", "Task", "Minutes", "Status"]];
      data.tasks.forEach((t) => rows.push([t.date, t.course, t.title, t.dur, t.done ? "Done" : "Pending"]));
      const csv = "\uFEFF" + rows.map((r) => r.map((c) => `"${String(c || "").replace(/"/g, '""')}"`).join(",")).join("\n");
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8;" }));
      a.download = "mednerd-schedule.csv";
      a.click();
    },

    render() {
      const c = $("toolOutputContainer");
      if (!c) return;
      const data = this.load();
      const done = data.tasks.filter((t) => t.done).length;
      const pct = data.tasks.length ? Math.round((done / data.tasks.length) * 100) : 0;

      c.innerHTML = `
        <div class="ai-output-box">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:14px;">
            <h3 style="margin:0;"><i class="fa-solid fa-calendar-check"></i> جدولك الدراسي (${done}/${data.tasks.length} — ${pct}%)</h3>
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              <button type="button" class="btn-secondary" style="padding:5px 10px;font-size:12px;" onclick="window.MED_PLANNER.reschedule()">إعادة جدولة المتأخر</button>
              <button type="button" class="btn-secondary" style="padding:5px 10px;font-size:12px;" onclick="window.MED_PLANNER.exportCSV()">تصدير CSV</button>
              <button type="button" class="btn-secondary" style="padding:5px 10px;font-size:12px;border-color:var(--danger);color:var(--danger);" onclick="window.MED_PLANNER.clearAll()">مسح الكل</button>
            </div>
          </div>

          ${
            !data.tasks.length
              ? `<p style="text-align:center;color:var(--text-muted);padding:18px;">لا توجد مهام مجدولة بعد. أدخل اسم المادة بالأعلى واضغط توليد.</p>`
              : data.tasks
                  .slice(0, 60)
                  .map(
                    (t) => `
                  <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:9px 12px;margin-bottom:6px;border-radius:10px;background:${
                    t.done ? "var(--success-soft)" : "var(--bg-surface)"
                  };border:1px solid var(--border);${t.done ? "opacity:0.65;text-decoration:line-through;" : ""}">
                    <label style="display:flex;align-items:center;gap:8px;cursor:pointer;flex:1;font-size:13.5px;">
                      <input type="checkbox" ${t.done ? "checked" : ""} onchange="window.MED_PLANNER.toggle('${t.id}')" />
                      <span><b>${escapeHtml(t.title)}</b> <small style="color:var(--text-muted);">(${escapeHtml(t.date)} • ${t.dur}د)</small></span>
                    </label>
                    <button type="button" onclick="window.MED_PLANNER.del('${t.id}')" style="background:none;border:none;color:var(--danger);font-weight:900;cursor:pointer;">×</button>
                  </div>`
                  )
                  .join("")
          }
        </div>`;
    }
  };

  window.MED_PLANNER = MedPlanner;

  registerMedTool({
    id: "med_planner",
    category: "study",
    name: "MedPlanner — منظم الدراسة",
    icon: "fa-calendar-days",
    badge: "جدول ذكي",
    desc: "منظم برامج دراسية ذكي يتكيف مع تاريخ الامتحان ويوم العطلة مع جدولة تلقائية للمراجعة المتباعدة وتصدير CSV.",
    keywords: "medplanner study schedule calendar منظم برامج دراسية جدول مذاكرة",
    btn: ["fa-calendar-check", "توليد / عرض البرنامج الدراسي"],
    fields: [
      [
        { id: "pl_course", type: "text", label: "اسم المادة (أو اتركه فارغاً لعرض جدولك):", ph: "مثال: أمراض القلب" },
        { id: "pl_count", type: "number", label: "عدد المحاضرات:", def: 6, min: 1, max: 60 },
        { id: "pl_dur", type: "number", label: "مدة المحاضرة (دقيقة):", def: 45, min: 15, max: 240 }
      ],
      [
        { id: "pl_exam_date", type: "date", label: "تاريخ الامتحان:" },
        { id: "pl_daily", type: "number", label: "ساعات الدراسة يومياً:", def: 4, min: 1, max: 14 },
        {
          id: "pl_rest",
          type: "select",
          label: "يوم العطلة الأسبوعي:",
          opts: [["Friday", "الجمعة"], ["Saturday", "السبت"], ["Sunday", "الأحد"], ["None", "بدون عطلة"]]
        }
      ]
    ],
    run: () => MedPlanner.run(),
    onMount: () => {
      if (MedPlanner.load().tasks.length) MedPlanner.render();
    }
  });
})();
