/* ==========================================================================
   MEDNERD AI v2 — أدوات التفكير السريري والمحاكاة (Clinical Tools)
   ========================================================================== */
(function () {
  "use strict";

  const $ = (id) => document.getElementById(id);

  /* ==================== 1. MedPatient (المريض الافتراضي التفاعلي) ==================== */
  const MedPatient = {
    history: [],
    systemPrompt: `أنت مريض افتراضي في محاكاة تعليمية لطلاب الطب للتدرب على أخذ القصة المرضية (History Taking).
1. تحدث بلسان المريض فقط وبأسلوب واقعي، ولا تكشف كل معلومات الحالة دفعة واحدة؛ أجب فقط عما يسأله الطالب.
2. لا تذكر اسم التشخيص النهائي أثناء الحوار أبداً.
3. عندما يُطلب منك [تقييم الأداء السريري النهائي] اخرج من دور المريض وقدم تقريراً أكاديمياً يشمل: التشخيص التفريقي والمرجّح، النقاط الإيجابية في أسئلة الطالب، العلامات المنذرة (Red Flags) التي أغفلها، ونصائح لتحسين التواصل السريري.`,

    cleanup() {
      this.history = [];
    },

    async start() {
      if (window.APP_STATE.isRequestInFlight) return;
      const complaint = ($("mp_complaint")?.value || "").trim() || "ألم صدري حاد بدأ منذ ساعتين لدى رجل عمره 54 عاماً";
      const level = $("mp_level")?.value || "متوسط";

      setToolLoadingState(true, "جارٍ تهيئة المريض الافتراضي...");
      $("toolOutputContainer").innerHTML = "";

      this.history = [
        {
          role: "user",
          parts: [
            {
              text: `ابدأ سيناريو مريض افتراضي جديد وفق: (الشكوى: ${complaint} | الصعوبة: ${level}). قدّم نفسك كالمريض باختصار (العمر والشكوى الرئيسية في جملتين فقط) وانتظر أسئلة الطالب.`
            }
          ]
        }
      ];

      try {
        const opening = await callGeminiAPI({
          systemInstruction: this.systemPrompt + (window.SAFE_RULES || ""),
          contents: this.history,
          generationConfig: { maxOutputTokens: 2048 }
        });
        this.history.push({ role: "model", parts: [{ text: opening }] });
        this.renderChatUI(opening);
      } catch (e) {
        renderToolError(e.message, () => this.start());
      } finally {
        setToolLoadingState(false);
      }
    },

    renderChatUI(firstReply) {
      const c = $("toolOutputContainer");
      if (!c) return;
      c.innerHTML = `
        <div class="ai-output-box">
          <h3 style="margin-top:0;"><i class="fa-solid fa-hospital-user"></i> غرفة المقابلة السريرية الافتراضية</h3>
          <div id="mpChatLog" class="chat-container"></div>
          <div style="display:flex;gap:8px;margin-bottom:12px;">
            <input type="text" id="mpQuestionInput" class="form-input" placeholder="وجّه سؤالك التالي للمريض (مثال: متى بدأ الألم؟ هل ينتشر؟)..." />
            <button type="button" id="mpSendBtn" class="btn-primary" onclick="window.MED_PATIENT.sendQuestion()">
              <i class="fa-solid fa-paper-plane"></i> إرسال
            </button>
          </div>
          <button type="button" id="mpEvalBtn" class="btn-secondary" style="border-color:var(--success);color:var(--success);" onclick="window.MED_PATIENT.evaluate()">
            <i class="fa-solid fa-clipboard-check"></i> إنهاء المقابلة وتقييم أدائي
          </button>
          <div id="mpEvalBox"></div>
        </div>`;

      this.appendBubble("patient", firstReply);
      const inp = $("mpQuestionInput");
      if (inp) {
        inp.addEventListener("keydown", (e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            this.sendQuestion();
          }
        });
      }
    },

    appendBubble(role, text) {
      const log = $("mpChatLog");
      if (!log) return;
      const b = document.createElement("div");
      b.className = "chat-bubble " + (role === "user" ? "user" : "patient");
      const title = role === "user" ? "الطالب (أنت):" : "المريض الافتراضي:";
      b.innerHTML = `<div style="font-weight:800;font-size:12px;margin-bottom:4px;">${title}</div><div>${
        role === "user" ? escapeHtml(text) : renderSafeMarkdown(text)
      }</div>`;
      log.appendChild(b);
      log.scrollTop = log.scrollHeight;
    },

    async sendQuestion() {
      if (window.APP_STATE.isRequestInFlight) return;
      const inp = $("mpQuestionInput");
      const q = (inp?.value || "").trim();
      if (!q) return;

      inp.value = "";
      this.appendBubble("user", q);
      this.history.push({ role: "user", parts: [{ text: q }] });

      const sendBtn = $("mpSendBtn");
      const evalBtn = $("mpEvalBtn");
      window.APP_STATE.isRequestInFlight = true;
      if (sendBtn) sendBtn.disabled = true;
      if (evalBtn) evalBtn.disabled = true;

      try {
        const reply = await callGeminiAPI({
          systemInstruction: this.systemPrompt + (window.SAFE_RULES || ""),
          contents: this.history,
          generationConfig: { maxOutputTokens: 2048 }
        });
        this.history.push({ role: "model", parts: [{ text: reply }] });
        this.appendBubble("patient", reply);
      } catch (e) {
        this.history.pop();
        inp.value = q;
        const log = $("mpChatLog");
        if (log && log.lastElementChild) log.removeChild(log.lastElementChild);
        const box = $("mpEvalBox");
        if (box) box.innerHTML = `<div class="error-alert">${escapeHtml(e.message)}</div>`;
      } finally {
        window.APP_STATE.isRequestInFlight = false;
        if (sendBtn) sendBtn.disabled = false;
        if (evalBtn) evalBtn.disabled = false;
      }
    },

    async evaluate() {
      if (window.APP_STATE.isRequestInFlight) return;
      const sendBtn = $("mpSendBtn");
      const evalBtn = $("mpEvalBtn");
      const box = $("mpEvalBox");

      window.APP_STATE.isRequestInFlight = true;
      if (sendBtn) sendBtn.disabled = true;
      if (evalBtn) evalBtn.disabled = true;
      if (box) box.innerHTML = `<div style="margin-top:14px;font-weight:700;color:var(--brand);">جارٍ إعداد تقرير التقييم السريري...</div>`;

      const evalPrompt =
        "[تقييم الأداء السريري النهائي]: انتهت المقابلة. قدّم تقييماً تعليمياً منظماً يشمل: 1) ملخص الحالة والتشخيص التفريقي والمرجّح. 2) النقاط الإيجابية في أسئلة الطالب. 3) العلامات المنذرة (Red Flags) التي أغفلها. 4) توجيهات لتحسين أخذ القصة المرضية.";

      try {
        const report = await callGeminiAPI({
          systemInstruction: this.systemPrompt + (window.SAFE_RULES || ""),
          contents: [...this.history, { role: "user", parts: [{ text: evalPrompt }] }]
        });
        if (box) {
          box.innerHTML = `
            <div style="margin-top:16px;padding:18px;border-radius:14px;background:var(--success-soft);border:1px solid var(--success);">
              <h3 style="color:var(--success);margin-top:0;"><i class="fa-solid fa-award"></i> تقرير تقييم الأداء السريري</h3>
              <div>${renderSafeMarkdown(report)}</div>
            </div>`;
          addExportBar(box.firstElementChild, report, "mednerd-patient-evaluation");
        }
      } catch (e) {
        if (box) box.innerHTML = `<div class="error-alert">${escapeHtml(e.message)}</div>`;
      } finally {
        window.APP_STATE.isRequestInFlight = false;
        if (sendBtn) sendBtn.disabled = false;
        if (evalBtn) evalBtn.disabled = false;
      }
    }
  };

  window.MED_PATIENT = MedPatient;

  registerMedTool({
    id: "medpatient",
    category: "clinical",
    name: "MedPatient",
    icon: "fa-user-doctor",
    badge: "مريض افتراضي",
    desc: "محاكاة مريض افتراضي تفاعلي للتدرب على أخذ القصة المرضية (History Taking) مع تقييم شامل للأداء السريري.",
    keywords: "patient simulation clinical history osce مريض افتراضي قصة مرضية سريري مقابلة",
    btn: ["fa-stethoscope", "بدء مقابلة المريض الافتراضي"],
    warn: "هذه المحاكاة مخصصة للتدريب الطلابي فقط، ولا تمثل استشارة طبية أو تشخيصاً حقيقياً.",
    fields: [
      [
        { id: "mp_complaint", type: "text", label: "الشكوى الرئيسية أو الجهاز الطبي:", ph: "مثال: ألم بطني حاد في الربع السفلي الأيمن" },
        {
          id: "mp_level",
          type: "select",
          label: "مستوى صعوبة الحالة:",
          opts: [
            ["كلاسيكي واضح للتدريب الأساسي", "كلاسيكي واضح"],
            ["متوسط يتطلب تفريقاً تشخيصياً دقيقاً", "متوسط (تفريق تشخيصي)"],
            ["متقدم مع أعراض غير نمطية", "متقدم (أعراض غير نمطية)"]
          ]
        }
      ]
    ],
    run: () => MedPatient.start(),
    cleanup: () => MedPatient.cleanup()
  });

  /* ==================== 2. Differential Diagnosis Trainer ==================== */
  registerMedTool({
    id: "diff_dx_trainer",
    category: "clinical",
    name: "Differential Diagnosis Trainer",
    icon: "fa-code-branch",
    badge: "تشخيص تفريقي",
    desc: "مدرب التشخيص التفريقي المنهجي: تحليل الأعراض، تمثيل المشكلة، ترتيب الاحتمالات الخطيرة والشائعة، واقتراح الفحوصات المرجّحة.",
    keywords: "differential diagnosis trainer ddx clinical reasoning تشخيص تفريقي",
    btn: ["fa-stethoscope", "بناء مصفوفة التشخيص التفريقي"],
    loading: "جارٍ بناء مصفوفة التشخيص التفريقي...",
    warn: "أداة تعليمية للتفكير التشخيصي فقط؛ لا تُعد تشخيصاً لمريض حقيقي.",
    fields: [
      { id: "ddx_pres", type: "textarea", rows: 4, label: "قصة المريض والأعراض السريرية:", ph: "العمر، الجنس، الشكوى الرئيسية، وتفاصيل القصة..." },
      [
        { id: "ddx_vitals", type: "text", label: "العلامات الحيوية والفحص السريري:", ph: "مثال: BP 90/60, HR 118, Temp 39.2..." },
        {
          id: "ddx_stage",
          type: "select",
          label: "مرحلة التدريب:",
          opts: [
            ["تحليل كامل + خطة فحوصات", "تحليل كامل + خطة فحوصات"],
            ["التركيز على العلامات الخطيرة (Must-Not-Miss Red Flags)", "التركيز على العلامات الخطيرة (Red Flags)"]
          ]
        }
      ]
    ],
    validate: (v) => (!v.ddx_pres ? "يرجى إدخال قصة المريض والأعراض أولاً." : null),
    async prep(v) {
      const system = `أنت استشاري تشخيص سريري. طبّق التفكير السريري المنهجي على الحالة (${v.ddx_stage}):
1. تمثيل المشكلة السريرية (Problem Representation) بلغة طبية دقيقة.
2. قائمة التشخيصات التفريقية المصنفة:
   - تشخيصات خطيرة لا يجوز إغفالها (Must-Not-Miss / Life-Threatening).
   - التشخيصات الأكثر شيوعاً (Most Likely).
3. الفحوصات المرجّحة (Discriminating Tests) وكيف يغيّر كل فحص الاحتمال التشخيصي.
4. التشخيص المرجّح وتعليله السريري مع بيان حدود الاستنتاج.`;
      return {
        system,
        parts: [{ text: `القصة السريرية:\n${v.ddx_pres}\n\nالعلامات الحيوية والفحص:\n${v.ddx_vitals || "غير محددة"}` }]
      };
    }
  });

  /* ==================== 3. MedChaos ==================== */
  registerMedTool({
    id: "medchaos",
    category: "clinical",
    name: "MedChaos",
    icon: "fa-diagram-project",
    badge: "تنظيم حالات",
    desc: "تنظيم الحالات السريرية المعقدة: فصل المهم عن الثانوي، ترتيب قائمة المشكلات، وتحديد المعطيات الناقصة.",
    keywords: "chaos case organize problem list حالة تنظيم مشكلات تفكير سريري",
    btn: ["fa-diagram-project", "نظّم الحالة السريرية"],
    loading: "جارٍ تنظيم معطيات الحالة...",
    fields: [
      { id: "mc_case", type: "textarea", rows: 6, label: "وصف الحالة (حتى لو كانت غير مرتبة):", ph: "ألصق معطيات الحالة السريرية هنا..." }
    ],
    validate: (v) => (!v.mc_case ? "يرجى إدخال وصف الحالة أولاً." : null),
    async prep(v) {
      const system = `أنت أستاذ تفكير سريري. نظّم الحالة في الأقسام التالية:
1. ملخص سريري موجز.
2. المعطيات المهمة مقابل المعطيات الثانوية.
3. قائمة المشكلات (Problem List) مرتبة حسب الأولوية السريرية.
4. المعطيات الناقصة والأسئلة المقترحة لاستكمال الصورة.
5. خطوات التفكير السريري المنظمة.`;
      return { system, parts: [{ text: v.mc_case }] };
    }
  });

  /* ==================== 4. OSCE Judge ==================== */
  registerMedTool({
    id: "oscejudge",
    category: "clinical",
    name: "OSCE Judge",
    icon: "fa-gavel",
    badge: "تقييم OSCE",
    desc: "قارن خطواتك وإجاباتك بقائمة معايير مناسبة لمحطة OSCE: العناصر المكتملة والناقصة والدرجة وملاحظات التحسين.",
    keywords: "osce judge تقييم معايير checklist اداء سريري",
    btn: ["fa-gavel", "قيّم أدائي في المحطة"],
    loading: "جارٍ تقييم الأداء وفق معايير OSCE...",
    fields: [
      { id: "oj_station", type: "text", label: "عنوان محطة OSCE:", ph: "مثال: أخذ قصة مرضية لألم بطني حاد" },
      { id: "oj_steps", type: "textarea", rows: 6, label: "خطواتك أو إجاباتك بالترتيب:", ph: "اكتب ما فعلته أو قلته للمريض خطوة بخطوة..." }
    ],
    validate: (v) => (!v.oj_station || !v.oj_steps ? "يرجى إدخال عنوان المحطة وخطواتك." : null),
    async prep(v) {
      const system = `أنت ممتحن OSCE. ضع قائمة معايير تقييم تعليمية مناسبة للمحطة، ثم قارن أداء الطالب بها في جدول (المعيار | الحالة: مكتمل/ناقص/خاطئ | الملاحظة)، مع درجة تقديرية ونصائح عملية للتحسين.`;
      return { system, parts: [{ text: `المحطة: ${v.oj_station}\n\nأداء الطالب:\n${v.oj_steps}` }] };
    }
  });
})();
