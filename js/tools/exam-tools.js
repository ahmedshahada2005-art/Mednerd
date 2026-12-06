/* ==========================================================================
   MEDNERD AI v2 — أدوات الامتحانات والمراجعة والبطاقات (Exam Tools)
   ========================================================================== */
(function () {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const FLASH_STORAGE_KEY = "mednerd_v2_flashcards";

  /* ==================== 1. MedExam System (نظام الامتحانات الشامل) ==================== */
  const MedExam = {
    state: {
      topic: "",
      questions: [],
      answers: {},
      submitted: false,
      timerSec: 0,
      timerId: null
    },

    cleanup() {
      if (this.state.timerId) {
        clearInterval(this.state.timerId);
        this.state.timerId = null;
      }
    },

    async run() {
      if (window.APP_STATE.isRequestInFlight) return;
      this.cleanup();

      const topicInp = ($("mex_topic")?.value || "").trim();
      const qType = $("mex_type")?.value || "mixed";
      const count = Math.min(Math.max(parseInt($("mex_count")?.value || "6", 10), 3), 15);
      const diff = $("mex_diff")?.value || "medium";
      const secPerQ = parseInt($("mex_timer")?.value || "60", 10) || 60;

      let fileText = "";
      try {
        const ex = await extractFile("mex_pdf");
        if (ex && (ex.type === "pdf-text" || ex.type === "text")) {
          fileText = ex.content.slice(0, 12000);
        }
      } catch (err) {
        renderToolError(err.message);
        return;
      }

      const source = (fileText ? `[ملف المحاضرة]:\n${fileText}\n\n` : "") + (topicInp ? `[الموضوع]: ${topicInp}` : "");
      if (!source.trim()) {
        renderToolError("يرجى رفع ملف PDF أو كتابة موضوع الامتحان أولاً.");
        return;
      }

      this.state.topic = topicInp || "امتحان طبي شامل";
      setToolLoadingState(true, "جارٍ توليد أسئلة الامتحان وتجهيز المؤقت...");
      $("toolOutputContainer").innerHTML = "";

      const sysPrompt = `أنت نظام امتحانات طبية أكاديمية. أنشئ (${count}) أسئلة بنمط (${qType}) ومستوى صعوبة (${diff}).
أخرج JSON فقط بهذا الهيكل:
{
  "questions": [
    {
      "id": 1,
      "type": "mcq | true_false | clinical_case | fill_blank",
      "domain": "الموضوع الفرعي",
      "prompt": "نص السؤال أو الحالة السريرية (أو جملة مع فراغ ___ لنوع fill_blank)",
      "options": ["خيار A", "خيار B", "خيار C", "خيار D"],
      "correctAnswer": 0,
      "correctRationale": "سبب صحة الإجابة",
      "wrongRationales": "سبب خطأ الخيارات الأخرى"
    }
  ]
}
ملاحظة: لنوع true_false اجعل options هي ["صح (True)", "خطأ (False)"]، ولنوع fill_blank اجعل correctAnswer الكلمة الصحيحة.`;

      try {
        const raw = await callGeminiAPI({
          systemInstruction: sysPrompt + (window.SAFE_RULES || ""),
          contents: [{ role: "user", parts: [{ text: source }] }]
        });
        const parsed = extractJsonBlock(raw);
        if (!Array.isArray(parsed.questions) || !parsed.questions.length) {
          throw new Error("لم يتم توليد أسئلة صالحة. أعد المحاولة.");
        }
        this.state.questions = parsed.questions;
        this.state.answers = {};
        this.state.submitted = false;
        this.state.timerSec = count * secPerQ;
        this.startTimer();
        this.renderUI();
      } catch (e) {
        renderToolError(e.message, () => this.run());
      } finally {
        setToolLoadingState(false);
      }
    },

    startTimer() {
      this.cleanup();
      this.state.timerId = setInterval(() => {
        if (this.state.submitted) {
          this.cleanup();
          return;
        }
        if (this.state.timerSec > 0) {
          this.state.timerSec--;
          const clk = $("mexTimerClock");
          if (clk) {
            const m = Math.floor(this.state.timerSec / 60);
            const s = this.state.timerSec % 60;
            clk.textContent = `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
          }
        } else {
          this.submit();
        }
      }, 1000);
    },

    setAnswer(idx, val) {
      if (this.state.submitted) return;
      this.state.answers[idx] = val;
      if (this.state.questions[idx].type !== "fill_blank") {
        this.renderUI();
      }
    },

    submit() {
      this.state.submitted = true;
      this.cleanup();
      this.state.questions.forEach((q, idx) => {
        const uAns = this.state.answers[idx];
        if (q.type === "fill_blank") {
          q._ok = String(uAns || "").trim().toLowerCase() === String(q.correctAnswer || "").trim().toLowerCase();
        } else {
          q._ok = Number(uAns) === Number(q.correctAnswer);
        }
      });
      this.renderUI();
    },

    renderUI() {
      const c = $("toolOutputContainer");
      if (!c) return;
      const m = Math.floor(this.state.timerSec / 60);
      const s = this.state.timerSec % 60;
      const total = this.state.questions.length;
      const score = this.state.questions.filter((q) => q._ok).length;

      const listHtml = this.state.questions
        .map((q, idx) => {
          const uAns = this.state.answers[idx];
          let body = "";
          if (q.type === "fill_blank") {
            body = `<input type="text" class="form-input" ${this.state.submitted ? "disabled" : ""} value="${escapeHtml(uAns || "")}" placeholder="اكتب الإجابة الناقصة..." oninput="window.MED_EXAM.setAnswer(${idx}, this.value)" />`;
          } else {
            body = (q.options || [])
              .map((opt, oIdx) => {
                let bg = "var(--bg-surface)";
                let border = "var(--border)";
                if (this.state.submitted) {
                  if (oIdx === Number(q.correctAnswer)) {
                    bg = "var(--success-soft)";
                    border = "var(--success)";
                  } else if (Number(uAns) === oIdx) {
                    bg = "var(--danger-soft)";
                    border = "var(--danger)";
                  }
                } else if (Number(uAns) === oIdx) {
                  bg = "var(--brand-soft)";
                  border = "var(--brand)";
                }
                return `<button type="button" onclick="window.MED_EXAM.setAnswer(${idx}, ${oIdx})" style="width:100%;text-align:start;padding:11px 14px;margin-bottom:8px;border-radius:11px;border:1.5px solid ${border};background:${bg};color:var(--text-main);cursor:pointer;font-size:14px;font-weight:700;">
                  ${oIdx + 1}. ${escapeHtml(opt)}
                </button>`;
              })
              .join("");
          }

          const review = this.state.submitted
            ? `<div style="margin-top:10px;padding:12px;border-radius:10px;background:${q._ok ? "var(--success-soft)" : "var(--danger-soft)"};font-size:13.5px;">
                <div><b>${q._ok ? "✓ إجابة صحيحة" : "✗ إجابة خاطئة"}</b> ${q.type === "fill_blank" ? `(الصحيح: ${escapeHtml(q.correctAnswer)})` : ""}</div>
                <div style="margin-top:4px;"><b>التعليل:</b> ${escapeHtml(q.correctRationale || "")}</div>
                ${q.wrongRationales ? `<div style="margin-top:3px;"><b>الخيارات الأخرى:</b> ${escapeHtml(q.wrongRationales)}</div>` : ""}
              </div>`
            : "";

          return `
            <div style="padding:16px;background:var(--bg-surface);border:1px solid var(--border);border-radius:14px;margin-bottom:14px;">
              <div style="display:flex;justify-content:space-between;font-size:12px;font-weight:800;color:var(--brand);margin-bottom:8px;">
                <span>سؤال ${idx + 1} / ${total} (${escapeHtml(q.type || "MCQ")})</span>
                <span>${escapeHtml(q.domain || "")}</span>
              </div>
              <p style="font-weight:800;font-size:15px;margin-bottom:12px;">${escapeHtml(q.prompt || "")}</p>
              ${body}
              ${review}
            </div>`;
        })
        .join("");

      c.innerHTML = `
        <div class="ai-output-box">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:14px;padding-bottom:10px;border-bottom:1px solid var(--border);">
            <div>
              <h3 style="margin:0;">${escapeHtml(this.state.topic)}</h3>
              <small style="color:var(--text-muted);">${
                this.state.submitted ? `النتيجة النهائية: ${score} من ${total} (${Math.round((score / total) * 100)}%)` : "وضع الامتحان الحقيقي — تُكشف الإجابات بعد التسليم"
              }</small>
            </div>
            <span id="mexTimerClock" style="padding:6px 14px;border-radius:999px;background:var(--danger-soft);color:var(--danger);font-family:monospace;font-weight:900;font-size:15px;">
              ${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}
            </span>
          </div>
          ${listHtml}
          ${
            !this.state.submitted
              ? `<button type="button" class="btn-primary" style="width:100%;background:var(--success);" onclick="window.MED_EXAM.submit()">
                  <i class="fa-solid fa-check-double"></i> تسليم الامتحان وتصحيح الإجابات
                </button>`
              : ""
          }
        </div>`;
    }
  };

  window.MED_EXAM = MedExam;

  registerMedTool({
    id: "med_exam",
    category: "exam",
    name: "MedExam System",
    icon: "fa-file-circle-check",
    badge: "امتحان موقّت",
    desc: "نظام امتحانات طبية شامل من PDF أو موضوع (MCQ، صح/خطأ، حالات سريرية، فراغات) مع مؤقت وتعليل الخيارات.",
    keywords: "medexam pdf mcq true false clinical cases fill blanks امتحانات طبية مؤقت",
    btn: ["fa-file-signature", "توليد وبدء الامتحان"],
    fields: [
      { id: "mex_pdf", type: "file", accept: ".pdf,.txt,application/pdf,text/plain", label: "إنشاء امتحان من ملف PDF أو TXT (اختياري):" },
      { id: "mex_topic", type: "textarea", rows: 3, label: "أو اكتب الموضوع / ألصق نص المحاضرة:", ph: "مثال: أمراض الكلى أو ألصق نصاً..." },
      [
        {
          id: "mex_type",
          type: "select",
          label: "نوع الأسئلة:",
          opts: [
            ["mixed", "مزيج شامل (MCQ + حالات + صح/خطأ + فراغات)"],
            ["mcq", "اختيار من متعدد (MCQ)"],
            ["clinical_case", "حالات سريرية (Clinical Cases)"],
            ["true_false", "صح أو خطأ (True / False)"],
            ["fill_blank", "ملء الفراغات (Fill in the Blanks)"]
          ]
        },
        { id: "mex_count", type: "number", label: "عدد الأسئلة (3 - 15):", def: 6, min: 3, max: 15 },
        {
          id: "mex_diff",
          type: "select",
          label: "مستوى الصعوبة:",
          opts: [["medium", "متوسط (جامعي)"], ["hard", "صعب (USMLE / إقامة)"], ["easy", "تمهيدي"]]
        },
        {
          id: "mex_timer",
          type: "select",
          label: "زمن السؤال:",
          opts: [["60", "60 ثانية / سؤال"], ["90", "90 ثانية / سؤال"], ["120", "120 ثانية / سؤال"]]
        }
      ]
    ],
    run: () => MedExam.run(),
    cleanup: () => MedExam.cleanup()
  });

  /* ==================== 2. MedFlash (بطاقات التكرار المتباعد SM-2) ==================== */
  const MedFlash = {
    state: { queue: [], index: 0, flipped: false },

    load() {
      try { return JSON.parse(localStorage.getItem(FLASH_STORAGE_KEY) || "[]"); } catch (_) { return []; }
    },

    save(cards) {
      try { localStorage.setItem(FLASH_STORAGE_KEY, JSON.stringify(cards)); } catch (_) {}
    },

    async run() {
      const subject = ($("mf_subject")?.value || "").trim() || "طب عام";
      const topicText = ($("mf_text")?.value || "").trim();
      const count = Math.min(Math.max(parseInt($("mf_count")?.value || "6", 10), 2), 20);

      let fileText = "";
      try {
        const ex = await extractFile("mf_pdf");
        if (ex && (ex.type === "pdf-text" || ex.type === "text")) fileText = ex.content.slice(0, 10000);
      } catch (err) {
        renderToolError(err.message);
        return;
      }

      const source = (fileText ? fileText + "\n" : "") + topicText;
      if (source.trim()) {
        if (window.APP_STATE.isRequestInFlight) return;
        setToolLoadingState(true, "جارٍ توليد بطاقات الاستذكار...");
        const sysPrompt = `أنشئ (${count}) بطاقة استذكار طبية عالية العائد للمادة (${subject}) بصيغة JSON فقط:
{ "cards": [{ "front": "السؤال", "back": "الإجابة الدقيقة" }] }`;

        try {
          const raw = await callGeminiAPI({
            systemInstruction: sysPrompt + (window.SAFE_RULES || ""),
            contents: [{ role: "user", parts: [{ text: source }] }]
          });
          const parsed = extractJsonBlock(raw);
          const newCards = (parsed.cards || []).map((c, idx) => ({
            id: "fc_" + Date.now() + "_" + idx,
            subject,
            front: c.front || "",
            back: c.back || "",
            repetitions: 0,
            interval: 0,
            easeFactor: 2.5,
            nextReview: Date.now()
          }));
          this.save([...newCards, ...this.load()]);
        } catch (e) {
          setToolLoadingState(false);
          renderToolError(e.message, () => this.run());
          return;
        } finally {
          setToolLoadingState(false);
        }
      }

      this.buildQueue();
      this.renderUI();
    },

    buildQueue() {
      const all = this.load();
      const now = Date.now();
      const due = all.filter((c) => !c.nextReview || c.nextReview <= now);
      this.state.queue = due.length ? due : all;
      this.state.index = 0;
      this.state.flipped = false;
    },

    rate(quality) {
      const cur = this.state.queue[this.state.index];
      if (!cur) return;
      const all = this.load();
      const target = all.find((c) => c.id === cur.id);
      if (target) {
        let rep = target.repetitions || 0;
        let ef = target.easeFactor || 2.5;
        let interval = target.interval || 0;
        if (quality < 3) {
          rep = 0;
          interval = 1;
        } else {
          if (rep === 0) interval = 1;
          else if (rep === 1) interval = 6;
          else interval = Math.round(interval * ef);
          rep++;
        }
        ef = Math.max(1.3, ef + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02)));
        target.repetitions = rep;
        target.easeFactor = Math.round(ef * 100) / 100;
        target.interval = interval;
        target.nextReview = Date.now() + interval * 86400000;
        this.save(all);
      }

      this.state.flipped = false;
      if (this.state.index < this.state.queue.length - 1) this.state.index++;
      else this.buildQueue();
      this.renderUI();
    },

    toggleFlip() {
      this.state.flipped = !this.state.flipped;
      this.renderUI();
    },

    addManual() {
      const sub = ($("mf_m_sub")?.value || "").trim() || "طب عام";
      const front = ($("mf_m_front")?.value || "").trim();
      const back = ($("mf_m_back")?.value || "").trim();
      if (!front || !back) return;
      const all = this.load();
      all.unshift({
        id: "fc_" + Date.now(),
        subject: sub,
        front,
        back,
        repetitions: 0,
        interval: 0,
        easeFactor: 2.5,
        nextReview: Date.now()
      });
      this.save(all);
      this.buildQueue();
      this.renderUI();
    },

    renderUI() {
      const c = $("toolOutputContainer");
      if (!c) return;
      const all = this.load();
      const cur = this.state.queue[this.state.index];

      c.innerHTML = `
        <div class="ai-output-box">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
            <h3 style="margin:0;"><i class="fa-solid fa-clone"></i> بطاقات MedFlash (SM-2)</h3>
            <span style="font-size:12.5px;font-weight:800;color:var(--brand);">الإجمالي: ${all.length} بطاقة</span>
          </div>

          ${
            cur
              ? `<div onclick="window.MED_FLASH.toggleFlip()" style="min-height:220px;padding:28px;border-radius:18px;border:2px solid var(--brand);background:${
                  this.state.flipped ? "var(--brand-soft)" : "var(--bg-surface)"
                };cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;margin-bottom:14px;">
                  <span style="font-size:12px;font-weight:800;color:var(--brand);margin-bottom:10px;">
                    ${escapeHtml(cur.subject)} • ${this.state.index + 1}/${this.state.queue.length} • ${this.state.flipped ? "الإجابة" : "السؤال"}
                  </span>
                  <div style="font-size:18px;font-weight:800;line-height:1.6;">
                    ${escapeHtml(this.state.flipped ? cur.back : cur.front)}
                  </div>
                  <small style="color:var(--text-muted);margin-top:14px;">اضغط على البطاقة لقلبها</small>
                </div>
                <div style="display:flex;justify-content:center;gap:10px;flex-wrap:wrap;margin-bottom:18px;">
                  <button type="button" class="btn-secondary" style="border-color:var(--danger);color:var(--danger);" onclick="window.MED_FLASH.rate(1)">صعبة (غداً)</button>
                  <button type="button" class="btn-primary" onclick="window.MED_FLASH.rate(3)">جيدة (SM-2)</button>
                  <button type="button" class="btn-primary" style="background:var(--success);" onclick="window.MED_FLASH.rate(5)">سهلة جداً</button>
                </div>`
              : `<p style="text-align:center;color:var(--text-muted);padding:20px;">لا توجد بطاقات محفوظة بعد. ولّد بطاقات من محاضرة أو أضف بطاقة يدوياً أدناه.</p>`
          }

          <div style="padding:14px;border-radius:12px;background:var(--bg-elevated);border:1px solid var(--border);">
            <div style="font-weight:800;font-size:13.5px;margin-bottom:8px;">إضافة بطاقة يدوياً</div>
            <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:8px;margin-bottom:8px;">
              <input type="text" id="mf_m_sub" class="form-input" placeholder="المادة..." />
              <input type="text" id="mf_m_front" class="form-input" placeholder="الوجه الأول (السؤال)..." />
              <input type="text" id="mf_m_back" class="form-input" placeholder="الوجه الثاني (الإجابة)..." />
            </div>
            <button type="button" class="btn-secondary" onclick="window.MED_FLASH.addManual()">حفظ البطاقة</button>
          </div>
        </div>`;
    }
  };

  window.MED_FLASH = MedFlash;

  registerMedTool({
    id: "med_flash",
    category: "exam",
    name: "MedFlash (SM-2)",
    icon: "fa-clone",
    badge: "بطاقات ذكية",
    desc: "بطاقات استذكار طبية بخوارزمية التكرار المتباعد SM-2: توليد من PDF أو نص، أو إضافة يدوية ومراجعة يومية.",
    keywords: "medflash flashcards spaced repetition sm2 بطاقات استذكار تكرار متباعد",
    btn: ["fa-layer-group", "فتح البطاقات / توليد بطاقات جديدة"],
    fields: [
      { id: "mf_pdf", type: "file", accept: ".pdf,.txt,application/pdf,text/plain", label: "رفع ملف محاضرة لتوليد بطاقات (اختياري):" },
      [
        { id: "mf_subject", type: "text", label: "اسم المادة:", ph: "مثال: علم الأدوية / الباطنة" },
        { id: "mf_count", type: "number", label: "عدد البطاقات الجديدة:", def: 6, min: 2, max: 20 }
      ],
      { id: "mf_text", type: "textarea", rows: 3, label: "أو ألصق نصاً (اتركه فارغاً لفتح بطاقاتك المحفوظة):", ph: "ألصق نصاً لتوليد بطاقات منه..." }
    ],
    run: () => MedFlash.run(),
    onMount: () => {
      if (MedFlash.load().length) {
        MedFlash.buildQueue();
        MedFlash.renderUI();
      }
    }
  });

  /* ==================== 3. Rapid Review ==================== */
  registerMedTool({
    id: "rapidreview",
    category: "exam",
    name: "Rapid Review",
    icon: "fa-bolt",
    badge: "مراجعة سريعة",
    desc: "جلسة مراجعة مركزة قبل الامتحان حسب الوقت المتاح: أهم النقاط، استرجاع نشط، واختبار ختامي.",
    keywords: "rapid review مراجعة سريعة امتحان وقت استرجاع",
    btn: ["fa-bolt", "ابدأ المراجعة السريعة"],
    loading: "جارٍ تجهيز جلسة المراجعة...",
    fields: [
      { id: "rr_topic", type: "text", label: "موضوع المراجعة:", ph: "مثال: فشل القلب (Heart Failure)" },
      {
        id: "rr_min",
        type: "select",
        label: "الوقت المتاح (دقيقة):",
        opts: [["10", "10 دقائق"], ["20", "20 دقيقة"], ["30", "30 دقيقة"], ["60", "60 دقيقة"]]
      }
    ],
    validate: (v) => (!v.rr_topic ? "أدخل موضوع المراجعة أولاً." : null),
    async prep(v) {
      const system = `أنت مدرّب مراجعة قبل الامتحان. صمّم جلسة تناسب ${v.rr_min} دقيقة: خطة زمنية مقسّمة، أهم النقاط الامتحانية (High-Yield)، أسئلة استرجاع نشط، واختبار ختامي من 5 أسئلة مع مفتاح الإجابة.`;
      return { system, parts: [{ text: v.rr_topic }] };
    }
  });
})();
