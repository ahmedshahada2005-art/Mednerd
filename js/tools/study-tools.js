/* ==========================================================================
   MEDNERD AI v2 — أدوات المذاكرة والفهم (Study Tools)
   ========================================================================== */
(function () {
  "use strict";

  async function gatherTextFromFileOrRaw(fileId, rawText) {
    let text = "";
    let notice = "";
    const ex = await extractFile(fileId);
    if (ex) {
      if (ex.type === "image") throw new Error("هذا الحقل يقبل ملفات PDF نصية أو TXT فقط.");
      text += ex.content + "\n\n";
      if (ex.totalPages && ex.totalPages > ex.processedPages) {
        notice = `تنبيه: الملف يحتوي ${ex.totalPages} صفحة؛ تمت معالجة أول ${ex.processedPages} صفحة فقط.`;
      }
    }
    if (rawText) text += rawText;
    return { text: text.trim(), notice };
  }

  /* 1. MedRecall */
  registerMedTool({
    id: "medrecall",
    category: "study",
    name: "MedRecall",
    icon: "fa-brain",
    badge: "مذاكرة",
    desc: "تحويل نصوص المحاضرات إلى أسئلة اختيار من متعدد (MCQs)، أسئلة قصيرة، وبطاقات استذكار مع التفسير العلمي.",
    keywords: "mcqs flashcards questions quiz اسئلة امتحانات بطاقات استذكار مراجعة محاضرات",
    btn: ["fa-wand-magic-sparkles", "إنشاء الأسئلة والبطاقات"],
    loading: "جارٍ صياغة الأسئلة والبطاقات...",
    fields: [
      { id: "mr_text", type: "textarea", rows: 6, label: "نص المحاضرة أو الملاحظات العلمية:", ph: "ألصق فقرات المحاضرة هنا..." },
      [
        {
          id: "mr_type",
          type: "select",
          label: "نوع المخرجات:",
          opts: [
            ["MCQs", "أسئلة اختيار من متعدد (MCQs)"],
            ["Short Questions", "أسئلة مقالية قصيرة"],
            ["Flashcards", "بطاقات استذكار (سؤال/جواب)"],
            ["Mixed", "مزيج (MCQs + Flashcards)"]
          ]
        },
        {
          id: "mr_diff",
          type: "select",
          label: "مستوى الصعوبة:",
          opts: [
            ["متوسط أكاديمي", "متوسط أكاديمي"],
            ["أساسي مباشر", "أساسي مباشر"],
            ["متقدم وسريري (Clinical Vignettes)", "متقدم وسريري"]
          ]
        },
        { id: "mr_count", type: "number", label: "العدد (3 - 15):", def: 5, min: 3, max: 15 }
      ],
      { id: "mr_strict", type: "check", label: "الالتزام الصارم بمعلومات النص فقط." }
    ],
    validate: (v) => (!v.mr_text ? "يرجى إدخال نص المحاضرة أو الملاحظات أولاً." : null),
    async prep(v) {
      const n = Math.min(Math.max(parseInt(v.mr_count, 10) || 5, 3), 15);
      const system = `أنت أستاذ طب خبير في القياس والتقويم الطبي. حوّل محتوى المحاضرة إلى أسئلة وبطاقات دقيقة.
1. النوع: (${v.mr_type})، العدد: (${n})، الصعوبة: (${v.mr_diff}).
2. أبقِ المصطلحات الطبية بالإنجليزية بجانب السياق العربي.
3. أظهر الإجابة الصحيحة والتفسير العلمي لكل سؤال.
4. ${v.mr_strict ? "التزم حصرياً بالنص المقدم ولا تضف أي معلومة من خارجه." : "اعتمد أساساً على النص، وأي إضافة خارجه ضعها تحت عنوان صريح: [معلومة إضافية]."}`;
      return { system, parts: [{ text: `نص المحاضرة:\n\n${v.mr_text}` }] };
    }
  });

  /* 2. FeynmanMed */
  registerMedTool({
    id: "feynman",
    category: "study",
    name: "FeynmanMed",
    icon: "fa-graduation-cap",
    badge: "فهم عميق",
    desc: "شرح المفاهيم الطبية والعلمية بثلاثة مستويات: مبسط جداً، أكاديمي لطلاب الطب، ومتقدم بالآليات الفيزيولوجية.",
    keywords: "feynman explain levels concept شرح فاينمان تبسيط مفاهيم فيزيولوجيا",
    btn: ["fa-layer-group", "توليد الشرح بالمستويات الثلاثة"],
    loading: "جارٍ إعداد الشرح...",
    fields: [
      { id: "fy_topic", type: "text", label: "المفهوم الطبي أو العلمي المراد شرحه:", ph: "مثال: Starling's Law of the Heart" },
      { id: "fy_context", type: "textarea", rows: 3, label: "سياق إضافي أو نقاط للتركيز (اختياري):", ph: "مثال: ركز على علاقته بفشل القلب..." }
    ],
    validate: (v) => (!v.fy_topic ? "يرجى إدخال المفهوم المراد شرحه." : null),
    async prep(v) {
      const system = `أنت معلم طبي خبير بتقنية فاينمان. اشرح المفهوم بثلاثة مستويات منفصلة:
- المستوى الأول (مبسط جداً): شرح لغير المختصين مع تشبيه تقريبي.
- المستوى الثاني (أكاديمي): التعريف الدقيق والمكونات والأهمية السريرية مع المصطلحات الإنجليزية.
- المستوى الثالث (متقدم): الآليات الفيزيولوجية والجزيئية خطوة بخطوة.`;
      return { system, parts: [{ text: `المفهوم: ${v.fy_topic}` + (v.fy_context ? `\nسياق إضافي: ${v.fy_context}` : "") }] };
    }
  });

  /* 3. Page Intelligence */
  registerMedTool({
    id: "pageintel",
    category: "study",
    name: "Page Intelligence",
    icon: "fa-file-lines",
    badge: "تحليل PDF",
    desc: "معالجة ملفات PDF محلياً أو نصوص المحاضرات لاستخراج الأفكار، المصطلحات، الآليات، والأسئلة المتوقعة.",
    keywords: "pdf lecture summary notes terms تلخيص ملفات محاضرات مصطلحات",
    btn: ["fa-microchip", "تحليل المحاضرة واستخراج النقاط"],
    loading: "جارٍ استخراج النص وتحليله...",
    fields: [
      { id: "pi_file", type: "file", accept: ".pdf,.txt,application/pdf,text/plain", label: "رفع ملف محاضرة (PDF نصي أو TXT):" },
      { id: "pi_raw", type: "textarea", rows: 5, label: "أو ألصق نص المحاضرة مباشرة:", ph: "يمكنك لصق النص هنا أو الجمع بين الملف والنص..." },
      { id: "pi_strict", type: "check", label: "الالتزام الصارم بالمصدر (عدم إضافة معلومات خارجية)." }
    ],
    validate: (v, f) => (!v.pi_raw && !f.pi_file ? "يرجى رفع ملف (PDF أو TXT) أو لصق النص." : null),
    async prep(v) {
      const { text, notice } = await gatherTextFromFileOrRaw("pi_file", v.pi_raw);
      if (!text) throw new Error("لم يتم العثور على نص قابل للتحليل.");
      const system = `أنت محلل محتوى أكاديمي طبي. نظّم المحاضرة في الأقسام التالية:
1. العناوين والأفكار الأساسية.
2. قاموس المصطلحات والتعريفات (مع المصطلح الإنجليزي).
3. الآليات الفيزيولوجية أو المرضية المذكورة.
4. أسئلة مراجعة متوقعة (High-Yield) مع إجاباتها.
5. النقاط المعقدة التي تحتاج مراجعة إضافية.
${v.pi_strict ? "وضع الالتزام بالمصدر مفعّل: لا تضف أي معلومة غير موجودة في النص." : "أي توضيح من خارج النص ميّزه بعبارة [إضافة توضيحية]."}`;
      return { system, parts: [{ text }], notice };
    }
  });

  /* 4. MedSummary */
  registerMedTool({
    id: "medsummary",
    category: "study",
    name: "MedSummary",
    icon: "fa-list-check",
    badge: "تلخيص",
    desc: "تلخيص المحاضرات والملفات (PDF نصي/TXT/نص) مع الأفكار الرئيسية والتعريفات والآليات وأسئلة المراجعة.",
    keywords: "summary summarize تلخيص ملخص محاضرة ملف pdf",
    btn: ["fa-list-check", "لخّص المحتوى"],
    loading: "جارٍ التلخيص...",
    fields: [
      { id: "ms_file", type: "file", accept: ".pdf,.txt,application/pdf,text/plain", label: "ملف المحاضرة (PDF نصي أو TXT):" },
      { id: "ms_raw", type: "textarea", rows: 5, label: "أو ألصق النص:", ph: "ألصق النص هنا..." },
      {
        id: "ms_depth",
        type: "select",
        label: "مستوى التفصيل:",
        opts: [["موجز", "موجز"], ["متوسط", "متوسط"], ["مفصل", "مفصل"]]
      },
      { id: "ms_strict", type: "check", label: "الالتزام الصارم بالمحتوى (دون معلومات خارجية)." }
    ],
    validate: (v, f) => (!v.ms_raw && !f.ms_file ? "يرجى رفع ملف أو لصق نص." : null),
    async prep(v) {
      const { text, notice } = await gatherTextFromFileOrRaw("ms_file", v.ms_raw);
      if (!text) throw new Error("لم يُعثر على نص قابل للتلخيص.");
      const system = `أنت ملخّص أكاديمي طبي. لخّص بمستوى (${v.ms_depth}) في أقسام: الأفكار الرئيسية، التعريفات والآليات، نقاط امتحانية بارزة، وأسئلة مراجعة مع إجاباتها. ${
        v.ms_strict ? "التزم بمحتوى النص فقط." : "أي إضافة خارجية ضعها تحت [إضافة خارج النص]."
      }`;
      return { system, parts: [{ text }], notice };
    }
  });

  /* 5. MedTerms */
  registerMedTool({
    id: "medterms",
    category: "study",
    name: "MedTerms",
    icon: "fa-spell-check",
    badge: "مصطلحات",
    desc: "شرح المصطلحات الطبية وترجمتها وأصل الكلمة وأجزائها (البادئة، الجذر، اللاحقة) مع أمثلة وبطاقات مراجعة.",
    keywords: "terms terminology مصطلحات ترجمة اصل الكلمة بادئة لاحقة",
    btn: ["fa-spell-check", "اشرح المصطلحات"],
    loading: "جارٍ شرح المصطلحات...",
    fields: [
      { id: "mt_terms", type: "textarea", rows: 5, label: "المصطلحات (سطر لكل مصطلح):", ph: "مثال:\nHepatosplenomegaly\nBradycardia\nNephrolithiasis" }
    ],
    validate: (v) => (!v.mt_terms ? "أدخل مصطلحاً واحداً على الأقل." : null),
    async prep(v) {
      const system = `أنت خبير مصطلحات طبية. اعرض لكل مصطلح جدولاً يتضمن: المصطلح، الترجمة العربية، المعنى الدقيق، أجزاء الكلمة (Prefix / Root / Suffix)، ومثالاً سريرياً، ثم بطاقات مراجعة سريعة.`;
      return { system, parts: [{ text: v.mt_terms }] };
    }
  });

  /* 6. MedTale */
  registerMedTool({
    id: "medtale",
    category: "study",
    name: "MedTale",
    icon: "fa-book-open",
    badge: "قصص طبية",
    desc: "تحويل المفاهيم الطبية المعقدة إلى قصص مترابطة تساعد على الفهم والتذكر مع جدول ربط علمي.",
    keywords: "tale story قصة قصص حكاية تذكر فهم",
    btn: ["fa-book-open", "اكتب القصة التعليمية"],
    loading: "جارٍ تأليف القصة...",
    fields: [
      { id: "tl_topic", type: "text", label: "المفهوم الطبي:", ph: "مثال: آلية الصدمة النزفية" },
      {
        id: "tl_style",
        type: "select",
        label: "أسلوب القصة:",
        opts: [
          ["قصة قصيرة", "قصة قصيرة"],
          ["مغامرة", "مغامرة"],
          ["حوار بين شخصيات", "حوار بين شخصيات"],
          ["لغز مشوّق", "لغز مشوّق"]
        ]
      }
    ],
    validate: (v) => (!v.tl_topic ? "أدخل المفهوم الطبي أولاً." : null),
    async prep(v) {
      const system = `أنت كاتب تعليمي طبي. حوّل المفهوم إلى ${v.tl_style} مترابطة بدقة علمية تامة، ثم ألحق بها جدولاً يربط كل عنصر في القصة بالمعلومة العلمية الحقيقية، و5 أسئلة مراجعة مع إجاباتها.`;
      return { system, parts: [{ text: v.tl_topic }] };
    }
  });
})();
