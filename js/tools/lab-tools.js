/* ==========================================================================
   MEDNERD AI v2 — أدوات المختبر و ECG و ABG والتداخلات الدوائية (Lab Tools)
   ========================================================================== */
(function () {
  "use strict";

  const $ = (id) => document.getElementById(id);

  /* ==================== 1. ABG Analyzer (حاسبة غازات الدم الحتمية) ==================== */
  const ABGAnalyzer = {
    async run() {
      const ph = parseFloat($("abg_ph")?.value);
      const paco2 = parseFloat($("abg_paco2")?.value);
      const hco3 = parseFloat($("abg_hco3")?.value);
      const elecRaw = ($("abg_elec")?.value || "").trim() || "140, 104";
      const extraRaw = ($("abg_extra")?.value || "").trim() || "4.0, acute";

      if (isNaN(ph) || isNaN(paco2) || isNaN(hco3)) {
        renderToolError("يرجى إدخال قيم رقمية صحيحة لـ pH و PaCO2 و HCO3.");
        return;
      }

      const [naStr, clStr] = elecRaw.split(",").map((s) => s.trim());
      const na = parseFloat(naStr) || 140;
      const cl = parseFloat(clStr) || 104;
      const [albStr, chronStr] = extraRaw.split(",").map((s) => s.trim().toLowerCase());
      const albumin = parseFloat(albStr) || 4.0;
      const isChronic = (chronStr || "").includes("chron") || (chronStr || "").includes("مزمن");

      let primary = "Normal Acid-Base Balance";
      let primaryAr = "توازن حامضي قاعدي طبيعي";
      const acidemia = ph < 7.35;
      const alkalemia = ph > 7.45;
      let isMetabolic = false;
      let isRespiratory = false;

      if (acidemia) {
        if (hco3 < 22 && paco2 <= 45) {
          primary = "Primary Metabolic Acidosis";
          primaryAr = "حماض استقلابي أولي (Metabolic Acidosis)";
          isMetabolic = true;
        } else if (paco2 > 45) {
          primary = isChronic ? "Chronic Respiratory Acidosis" : "Acute Respiratory Acidosis";
          primaryAr = (isChronic ? "حماض تنفسي مزمن" : "حماض تنفسي حاد") + " (Respiratory Acidosis)";
          isRespiratory = true;
        } else {
          primary = "Mixed Acidosis";
          primaryAr = "حماض مختلط (تنفسي + استقلابي)";
        }
      } else if (alkalemia) {
        if (hco3 > 26 && paco2 >= 35) {
          primary = "Primary Metabolic Alkalosis";
          primaryAr = "قلاء استقلابي أولي (Metabolic Alkalosis)";
          isMetabolic = true;
        } else if (paco2 < 35) {
          primary = isChronic ? "Chronic Respiratory Alkalosis" : "Acute Respiratory Alkalosis";
          primaryAr = (isChronic ? "قلاء تنفسي مزمن" : "قلاء تنفسي حاد") + " (Respiratory Alkalosis)";
          isRespiratory = true;
        } else {
          primary = "Mixed Alkalosis";
          primaryAr = "قلاء مختلط (تنفسي + استقلابي)";
        }
      } else if (hco3 < 22 || hco3 > 26 || paco2 < 35 || paco2 > 45) {
        primary = "Compensated or Mixed Disorder (Normal pH)";
        primaryAr = "اضطراب معاوض بالكامل أو مختلط (pH ضمن المجال الطبيعي 7.35–7.45)";
      }

      let expectedCompText = "";
      let mixedCheckText = "";

      if (isMetabolic && acidemia) {
        const expCo2 = 1.5 * hco3 + 8;
        expectedCompText = `Winter's Formula: PaCO2 المتوقع = ${expCo2.toFixed(1)} (±2) mmHg [${(expCo2 - 2).toFixed(1)} – ${(expCo2 + 2).toFixed(1)}]`;
        if (paco2 > expCo2 + 2) mixedCheckText = "⚠️ PaCO2 أعلى من المتوقع: يوجد **حماض تنفسي مرافق**.";
        else if (paco2 < expCo2 - 2) mixedCheckText = "⚠️ PaCO2 أقل من المتوقع: يوجد **قلاء تنفسي مرافق**.";
        else mixedCheckText = "✓ المعاوضة التنفسية مناسبة ومتوافقة مع معادلة Winter.";
      } else if (isMetabolic && alkalemia) {
        const expCo2 = 0.7 * (hco3 - 24) + 40;
        expectedCompText = `Expected PaCO2 = ${expCo2.toFixed(1)} (±5) mmHg`;
        if (paco2 > expCo2 + 5) mixedCheckText = "⚠️ يوجد حماض تنفسي مرافق.";
        else if (paco2 < expCo2 - 5) mixedCheckText = "⚠️ يوجد قلاء تنفسي مرافق.";
        else mixedCheckText = "✓ المعاوضة التنفسية مناسبة.";
      } else if (isRespiratory && acidemia) {
        const dCo2 = paco2 - 40;
        const expHco3 = isChronic ? 24 + 0.35 * dCo2 : 24 + 0.1 * dCo2;
        expectedCompText = `Expected HCO3- (${isChronic ? "Chronic" : "Acute"}) = ${expHco3.toFixed(1)} (±2) mEq/L`;
        if (hco3 < expHco3 - 2) mixedCheckText = "⚠️ يوجد **حماض استقلابي مرافق**.";
        else if (hco3 > expHco3 + 2) mixedCheckText = "⚠️ يوجد **قلاء استقلابي مرافق**.";
        else mixedCheckText = "✓ المعاوضة الكلوية مناسبة.";
      } else if (isRespiratory && alkalemia) {
        const dCo2 = 40 - paco2;
        const expHco3 = isChronic ? 24 - 0.5 * dCo2 : 24 - 0.2 * dCo2;
        expectedCompText = `Expected HCO3- (${isChronic ? "Chronic" : "Acute"}) = ${expHco3.toFixed(1)} (±2) mEq/L`;
        if (hco3 < expHco3 - 2) mixedCheckText = "⚠️ يوجد حماض استقلابي مرافق.";
        else if (hco3 > expHco3 + 2) mixedCheckText = "⚠️ يوجد قلاء استقلابي مرافق.";
        else mixedCheckText = "✓ المعاوضة الكلوية مناسبة.";
      }

      const rawAG = na - (cl + hco3);
      const correctedAG = rawAG + 2.5 * (4.0 - albumin);
      const agStatus = correctedAG > 12 ? "High Anion Gap (HAGMA — MUDPILES)" : "Normal Anion Gap (NAGMA)";

      let deltaRatioText = "غير مطبق";
      if (correctedAG > 12 && hco3 < 24) {
        const ratio = (correctedAG - 12) / Math.max(0.5, 24 - hco3);
        let interp = "Pure HAGMA";
        if (ratio < 1.0) interp = "HAGMA + Normal AG Metabolic Acidosis (Diarrhea / RTA)";
        else if (ratio > 2.0) interp = "HAGMA + Concurrent Metabolic Alkalosis (or Chronic Resp. Acidosis)";
        deltaRatioText = `${ratio.toFixed(2)} — ${interp}`;
      }

      const c = $("toolOutputContainer");
      if (!c) return;
      c.innerHTML = `
        <div class="ai-output-box">
          <h3 style="margin-top:0;"><i class="fa-solid fa-lungs-virus"></i> تحليل غازات الدم الشرياني (ABG Calculator)</h3>
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:10px;margin-bottom:14px;">
            <div style="background:var(--bg-surface);border:1px solid var(--border);border-radius:12px;padding:12px;text-align:center;">
              <div style="font-size:24px;font-weight:900;color:var(--brand);">${ph.toFixed(2)}</div>
              <small style="color:var(--text-muted);">pH (7.35–7.45)</small>
            </div>
            <div style="background:var(--bg-surface);border:1px solid var(--border);border-radius:12px;padding:12px;text-align:center;">
              <div style="font-size:24px;font-weight:900;color:var(--brand);">${paco2.toFixed(1)}</div>
              <small style="color:var(--text-muted);">PaCO2 (35–45)</small>
            </div>
            <div style="background:var(--bg-surface);border:1px solid var(--border);border-radius:12px;padding:12px;text-align:center;">
              <div style="font-size:24px;font-weight:900;color:var(--brand);">${hco3.toFixed(1)}</div>
              <small style="color:var(--text-muted);">HCO3- (22–26)</small>
            </div>
            <div style="background:var(--bg-surface);border:1px solid var(--border);border-radius:12px;padding:12px;text-align:center;">
              <div style="font-size:24px;font-weight:900;color:${correctedAG > 12 ? "var(--danger)" : "var(--success)"};">${correctedAG.toFixed(1)}</div>
              <small style="color:var(--text-muted);">Corrected AG</small>
            </div>
          </div>

          <div style="background:var(--brand-soft);border:1.5px solid var(--brand);border-radius:12px;padding:14px;margin-bottom:14px;">
            <div style="font-size:16px;font-weight:900;color:var(--brand);margin-bottom:4px;">${escapeHtml(primaryAr)}</div>
            <div style="font-size:13.5px;font-weight:700;margin-bottom:4px;">${escapeHtml(expectedCompText)}</div>
            <div style="font-size:13.5px;">${renderSafeMarkdown(mixedCheckText || primary)}</div>
          </div>

          <table>
            <thead><tr><th>المعيار الحسابي</th><th>القيمة</th><th>التفسير</th></tr></thead>
            <tbody>
              <tr><td><b>Raw Anion Gap</b></td><td>${rawAG.toFixed(1)} mEq/L</td><td>Na - (Cl + HCO3)</td></tr>
              <tr><td><b>Albumin-Corrected AG</b></td><td>${correctedAG.toFixed(1)} mEq/L</td><td>${escapeHtml(agStatus)}</td></tr>
              <tr><td><b>Delta Ratio</b></td><td colspan="2">${escapeHtml(deltaRatioText)}</td></tr>
            </tbody>
          </table>

          <div id="abgAiBox" style="margin-top:14px;"></div>
        </div>`;

      if (!window.APP_STATE.isRequestInFlight) {
        const aiBox = $("abgAiBox");
        if (aiBox) aiBox.innerHTML = `<small style="color:var(--brand);font-weight:700;">جارٍ ربط النتيجة بالأسباب السريرية المرجحة...</small>`;
        try {
          const md = await callGeminiAPI({
            systemInstruction:
              "أنت استشاري عناية مركزة. بناءً على نتائج ABG المحسوبة، قدّم الأسباب السريرية المرجحة وخطوات التدبير الأولية بإيجاز أكاديمي." +
              (window.SAFE_RULES || ""),
            contents: [
              {
                role: "user",
                parts: [{ text: `pH=${ph}, PaCO2=${paco2}, HCO3=${hco3}, Corrected AG=${correctedAG.toFixed(1)}, Diagnosis=${primary}` }]
              }
            ]
          });
          if (aiBox) {
            aiBox.innerHTML = `<div style="padding:14px;background:var(--bg-surface);border:1px solid var(--border);border-radius:12px;">${renderSafeMarkdown(md)}</div>`;
          }
        } catch (_) {
          if (aiBox) aiBox.innerHTML = "";
        }
      }
    }
  };

  registerMedTool({
    id: "abg_analyzer",
    category: "lab",
    name: "ABG Analyzer",
    icon: "fa-lungs-virus",
    badge: "محلل ABG",
    desc: "محلل غازات الدم الشرياني والشوارد بمعادلات حتمية دقيقة: الاضطراب الأولي، معادلة Winter، الفجوة الأنيونية المصححة، وDelta Ratio.",
    keywords: "abg analyzer blood gas anion gap winters formula delta ratio غازات الدم",
    btn: ["fa-calculator", "حساب وتحليل غازات الدم"],
    fields: [
      [
        { id: "abg_ph", type: "text", label: "قيمة pH (7.35 - 7.45):", ph: "مثال: 7.24" },
        { id: "abg_paco2", type: "text", label: "قيمة PaCO2 mmHg (35 - 45):", ph: "مثال: 28" },
        { id: "abg_hco3", type: "text", label: "قيمة HCO3- mEq/L (22 - 26):", ph: "مثال: 12" }
      ],
      [
        { id: "abg_elec", type: "text", label: "الصوديوم والكلور (Na, Cl):", ph: "مثال: 138, 102" },
        { id: "abg_extra", type: "text", label: "الألبومين (g/dL) والحالة (acute / chronic):", ph: "مثال: 4.0, acute" }
      ]
    ],
    run: () => ABGAnalyzer.run()
  });

  /* ==================== 2. ECG Tutor & Simulator ==================== */
  const ECGTutor = {
    PATTERNS: {
      normal_sinus: { name: "Normal Sinus Rhythm (نظم جيبي طبيعي)", rate: 75, pr: "160 ms", qrs: "88 ms", stShift: 0, irregular: false, sawtooth: false, wideQrs: false },
      stemi_ant:    { name: "Anterior STEMI (احتشاء أمامي حاد)", rate: 98, pr: "160 ms", qrs: "96 ms", stShift: -18, irregular: false, sawtooth: false, wideQrs: false },
      afib:         { name: "Atrial Fibrillation (رجفان أذيني)", rate: 118, pr: "Absent (No P)", qrs: "84 ms", stShift: 0, irregular: true, sawtooth: false, wideQrs: false },
      aflutter:     { name: "Atrial Flutter (رفرفة أذينية)", rate: 100, pr: "Sawtooth F-waves", qrs: "88 ms", stShift: 0, irregular: false, sawtooth: true, wideQrs: false },
      vtach:        { name: "Ventricular Tachycardia (تسرع بطيني)", rate: 170, pr: "AV Dissociation", qrs: "165 ms (Wide)", stShift: 0, irregular: false, sawtooth: false, wideQrs: true },
      chb:          { name: "Complete Heart Block 3° (إحصار تام)", rate: 36, pr: "Independent P & QRS", qrs: "130 ms", stShift: 0, irregular: false, sawtooth: false, wideQrs: false }
    },

    async run() {
      const patternKey = $("ecg_pattern")?.value || "normal_sinus";
      const rateRaw = ($("ecg_rate")?.value || "").trim();
      const axisRaw = ($("ecg_axis")?.value || "").trim() || "+6, +5";
      const qtRaw = parseFloat($("ecg_qt")?.value) || 380;
      const caseCtx = ($("ecg_ctx")?.value || "").trim();

      const pat = this.PATTERNS[patternKey] || this.PATTERNS.normal_sinus;
      let hr = pat.rate;
      if (rateRaw) {
        const val = parseFloat(rateRaw);
        if (!isNaN(val) && val > 0) {
          hr = rateRaw.toLowerCase().includes("box") || val < 30 ? Math.round(1500 / val) : Math.round(val);
        }
      }

      const [l1Str, avfStr] = axisRaw.split(",").map((s) => s.trim());
      const axisDeg = Math.round((Math.atan2(parseFloat(avfStr) || 4, parseFloat(l1Str) || 5) * 180) / Math.PI);
      let axisInterp = "Normal Axis (-30° to +90°)";
      if (axisDeg < -30 && axisDeg >= -90) axisInterp = "Left Axis Deviation (LAD)";
      else if (axisDeg > 90 && axisDeg <= 180) axisInterp = "Right Axis Deviation (RAD)";
      else if (axisDeg < -90 || axisDeg > 180) axisInterp = "Extreme Axis";

      const qtc = Math.round(qtRaw / Math.sqrt(60 / Math.max(25, hr)));
      const qtcAlert = qtc > 470 ? "⚠️ Prolonged QTc" : "✓ Normal QTc";

      const c = $("toolOutputContainer");
      if (!c) return;
      c.innerHTML = `
        <div class="ai-output-box">
          <h3 style="margin-top:0;"><i class="fa-solid fa-heart-pulse"></i> محاكي ومدرب تخطيط القلب (ECG Tutor)</h3>
          <canvas id="ecgLiveCanvas" width="900" height="200" style="width:100%;height:200px;background-color:#fff5f5;background-image:linear-gradient(rgba(220,38,38,0.16) 1px,transparent 1px),linear-gradient(90deg,rgba(220,38,38,0.16) 1px,transparent 1px);background-size:16px 16px;border:1.5px solid #dc2626;border-radius:12px;display:block;margin-bottom:14px;"></canvas>
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin-bottom:14px;">
            <div style="background:var(--bg-surface);border:1px solid var(--border);border-radius:12px;padding:12px;text-align:center;">
              <div style="font-size:22px;font-weight:900;color:var(--brand);">${hr} bpm</div>
              <small style="color:var(--text-muted);">Heart Rate</small>
            </div>
            <div style="background:var(--bg-surface);border:1px solid var(--border);border-radius:12px;padding:12px;text-align:center;">
              <div style="font-size:22px;font-weight:900;color:var(--brand);">${axisDeg}°</div>
              <small style="color:var(--text-muted);">${escapeHtml(axisInterp)}</small>
            </div>
            <div style="background:var(--bg-surface);border:1px solid var(--border);border-radius:12px;padding:12px;text-align:center;">
              <div style="font-size:22px;font-weight:900;color:${qtc > 470 ? "var(--danger)" : "var(--success)"};">${qtc} ms</div>
              <small style="color:var(--text-muted);">Bazett QTc (${qtcAlert})</small>
            </div>
            <div style="background:var(--bg-surface);border:1px solid var(--border);border-radius:12px;padding:12px;text-align:center;">
              <div style="font-size:15px;font-weight:900;color:var(--brand);">${escapeHtml(pat.pr)}</div>
              <small style="color:var(--text-muted);">QRS: ${escapeHtml(pat.qrs)}</small>
            </div>
          </div>
          <div id="ecgAiBox"></div>
        </div>`;

      this.drawWaveform("ecgLiveCanvas", pat, hr);

      if (!window.APP_STATE.isRequestInFlight) {
        const box = $("ecgAiBox");
        if (box) box.innerHTML = `<small style="color:var(--brand);font-weight:700;">جارٍ إعداد التفسير السريري للنمط (${pat.name})...</small>`;
        try {
          const md = await callGeminiAPI({
            systemInstruction:
              "أنت أستاذ أمراض القلب. اشرح قراءة التخطيط المحددة وفق الخطوات المنهجية السبع (Rate, Rhythm, Axis, Intervals, Hypertrophy, Ischemia/ST-T) ثم اطرح حالة سريرية تدريبية قصيرة." +
              (window.SAFE_RULES || ""),
            contents: [{ role: "user", parts: [{ text: `Pattern: ${pat.name}, HR=${hr} bpm, Axis=${axisDeg}°, QTc=${qtc} ms. Context: ${caseCtx || "Training"}` }] }]
          });
          if (box) {
            box.innerHTML = `<div style="padding:14px;background:var(--bg-surface);border:1px solid var(--border);border-radius:12px;">${renderSafeMarkdown(md)}</div>`;
            addExportBar(box.firstElementChild, md, "mednerd-ecg-lesson");
          }
        } catch (_) {
          if (box) box.innerHTML = "";
        }
      }
    },

    drawWaveform(canvasId, pat, hr) {
      const cv = $(canvasId);
      if (!cv) return;
      const ctx = cv.getContext("2d");
      const w = cv.width, h = cv.height, base = h * 0.58;
      ctx.clearRect(0, 0, w, h);
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(0, base);

      const cycleW = Math.max(70, Math.min(240, Math.round(13000 / Math.max(30, hr))));
      let x = 10;
      while (x < w - 20) {
        const sw = pat.irregular ? cycleW * (0.72 + Math.random() * 0.55) : cycleW;
        if (pat.wideQrs) {
          ctx.lineTo(x + sw * 0.2, base - 62);
          ctx.lineTo(x + sw * 0.5, base + 52);
          ctx.lineTo(x + sw * 0.85, base);
        } else {
          if (pat.sawtooth) {
            ctx.lineTo(x + sw * 0.12, base - 15);
            ctx.lineTo(x + sw * 0.22, base + 6);
            ctx.lineTo(x + sw * 0.34, base - 15);
          } else if (!pat.irregular) {
            ctx.lineTo(x + sw * 0.14, base);
            ctx.quadraticCurveTo(x + sw * 0.2, base - 14, x + sw * 0.26, base);
          }
          ctx.lineTo(x + sw * 0.36, base);
          ctx.lineTo(x + sw * 0.39, base + 12);
          ctx.lineTo(x + sw * 0.44, base - 68);
          ctx.lineTo(x + sw * 0.49, base + 20);
          ctx.lineTo(x + sw * 0.53, base + pat.stShift);
          ctx.quadraticCurveTo(x + sw * 0.68, base - 24 + pat.stShift, x + sw * 0.82, base);
        }
        x += sw;
      }
      ctx.stroke();
    }
  };

  registerMedTool({
    id: "ecg_tutor",
    category: "lab",
    name: "ECG Tutor & Simulator",
    icon: "fa-heart-pulse",
    badge: "مدرب ECG",
    desc: "مدرب تفسير تخطيط القلب مع راسم موجات تفاعلي وحاسبات السرعة والمحور الكهربائي (Axis) وQTc (Bazett).",
    keywords: "ecg ekg tutor waveform axis qtc stemi afib vtach تخطيط قلب",
    btn: ["fa-wave-square", "رسم التخطيط وحساب المعالم"],
    fields: [
      [
        {
          id: "ecg_pattern",
          type: "select",
          label: "اختر نمط التخطيط:",
          opts: [
            ["normal_sinus", "Normal Sinus Rhythm (نظم جيبي طبيعي)"],
            ["stemi_ant", "Anterior STEMI (احتشاء أمامي حاد)"],
            ["afib", "Atrial Fibrillation (رجفان أذيني)"],
            ["aflutter", "Atrial Flutter (رفرفة أذينية)"],
            ["vtach", "Ventricular Tachycardia (تسرع بطيني)"],
            ["chb", "Complete Heart Block 3° (إحصار تام)"]
          ]
        },
        { id: "ecg_rate", type: "text", label: "السرعة (bpm) أو مربعات RR:", ph: "مثال: 88" }
      ],
      [
        { id: "ecg_axis", type: "text", label: "صافي QRS في Lead I و aVF:", ph: "مثال: +6, +4" },
        { id: "ecg_qt", type: "text", label: "مسافة QT (ms) لحساب QTc:", ph: "مثال: 380" },
        { id: "ecg_ctx", type: "text", label: "السياق السريري (اختياري):", ph: "مثال: مريض بألم صدري..." }
      ]
    ],
    run: () => ECGTutor.run()
  });

  /* ==================== 3. Lab Panel Interpreter ==================== */
  registerMedTool({
    id: "lab_interpreter",
    category: "lab",
    name: "Lab Panel Interpreter",
    icon: "fa-vial-circle-check",
    badge: "تحاليل مخبرية",
    desc: "مفسر التحاليل المخبرية (CBC, LFT, RFT, Electrolytes, Thyroid, Coagulation) مع المجالات المرجعية وتنبيهات القيم الحرجة.",
    keywords: "lab interpreter cbc lft rft electrolytes thyroid coagulation تحاليل مخبرية",
    btn: ["fa-flask-vial", "تفسير لوحة التحاليل"],
    loading: "جارٍ مطابقة التحاليل مع المجالات المرجعية...",
    fields: [
      [
        {
          id: "lab_panel",
          type: "select",
          label: "لوحة التحاليل:",
          opts: [
            ["CBC (تعداد الدم الكامل)", "CBC — تعداد الدم الكامل"],
            ["LFT (وظائف الكبد)", "LFT — وظائف الكبد"],
            ["RFT (وظائف الكلية)", "RFT — وظائف الكلية"],
            ["Electrolytes (الشوارد)", "Electrolytes — الشوارد"],
            ["Thyroid Function (الدرق)", "Thyroid — وظائف الدرق"],
            ["Coagulation Profile (التخثر)", "Coagulation — تخثر الدم"]
          ]
        },
        { id: "lab_ctx", type: "text", label: "العمر / الجنس / السياق السريري:", ph: "مثال: أنثى 32 سنة تعاني من وهن وشحوب" }
      ],
      { id: "lab_values", type: "textarea", rows: 4, label: "أدخل قيم التحاليل المخبرية مع وحداتها:", ph: "مثال: Hb 8.2 g/dL, MCV 68 fL, WBC 7.4, PLT 460..." }
    ],
    validate: (v) => (!v.lab_values ? "يرجى إدخال قيم التحاليل المخبرية أولاً." : null),
    async prep(v) {
      const system = `أنت أخصائي طب مخبري وسريري. فسر لوحة التحاليل (${v.lab_panel}) للمريض (${v.lab_ctx || "بالغ"}).
اعرض جدولاً يضم: التحليل | قيمة المريض | المجال المرجعي القياسي | الحالة (طبيعي/مرتفع/منخفض/قيمة حرجة ⚠️) | الدلالة السريرية.
ثم اذكر تنبيهات القيم الحرجة إن وجدت، والتشخيص التفريقي المرجح، والفحوصات التأكيدية التالية.`;
      return { system, parts: [{ text: v.lab_values }] };
    }
  });

  /* ==================== 4. Drug Interaction Checker (قواعد حرجة + OpenFDA) ==================== */
  const DrugChecker = {
    CRITICAL_RULES: [
      { pair: ["warfarin", "aspirin"], sev: "MAJOR", mech: "زيادة خطيرة في خطر النزف الهضمي والدماغي." },
      { pair: ["warfarin", "amiodarone"], sev: "MAJOR", mech: "تثبيط CYP2C9/CYP3A4 يؤدي لارتفاع حاد في INR وخطر النزف." },
      { pair: ["warfarin", "metronidazole"], sev: "MAJOR", mech: "تثبيط استقلاب الوارفارين وارتفاع سريع في INR." },
      { pair: ["sildenafil", "nitroglycerin"], sev: "CONTRAINDICATED", mech: "هبوط ضغط دموي شديد ومهدد للحياة (تآزر cGMP)." },
      { pair: ["spironolactone", "lisinopril"], sev: "MAJOR", mech: "خطر مرتفع لفرط بوتاسيوم الدم المهدد للحياة." },
      { pair: ["clarithromycin", "simvastatin"], sev: "CONTRAINDICATED", mech: "تثبيط CYP3A4 يرفع خطر انحلال الربيدات (Rhabdomyolysis)." },
      { pair: ["methotrexate", "ibuprofen"], sev: "MAJOR", mech: "نقص الإطراح الكلوي للميثوتريكسات وخطر السمية النقيية والكلوية." },
      { pair: ["digoxin", "amiodarone"], sev: "MAJOR", mech: "مضاعفة تركيز الديجوكسين في المصل؛ يجب خفض الجرعة." }
    ],

    async fetchOpenFda(drugName) {
      try {
        const url = `https://api.fda.gov/drug/label.json?search=openfda.generic_name:"${encodeURIComponent(drugName)}"+openfda.brand_name:"${encodeURIComponent(drugName)}"&limit=1`;
        const resp = await fetch(url);
        if (!resp.ok) return null;
        const data = await resp.json();
        const r = data?.results?.[0];
        if (!r) return null;
        return {
          name: drugName,
          interactions: Array.isArray(r.drug_interactions) ? r.drug_interactions[0].slice(0, 700) : "",
          boxedWarning: Array.isArray(r.boxed_warning) ? r.boxed_warning[0].slice(0, 350) : ""
        };
      } catch (_) {
        return null;
      }
    },

    async run() {
      if (window.APP_STATE.isRequestInFlight) return;
      const drugsRaw = ($("dc_drugs")?.value || "").trim();
      const status = ($("dc_status")?.value || "").trim() || "Standard Adult";
      const drugs = drugsRaw.split(/[,،\n]+/).map((s) => s.trim()).filter(Boolean);

      if (drugs.length < 2) {
        renderToolError("يرجى إدخال اسم دواءين على الأقل مفصولين بفاصلة.");
        return;
      }

      setToolLoadingState(true, "جارٍ فحص التداخلات والتحقق من OpenFDA...");
      $("toolOutputContainer").innerHTML = "";

      const lower = drugs.map((d) => d.toLowerCase());
      const matches = this.CRITICAL_RULES.filter(
        (rule) => lower.some((d) => d.includes(rule.pair[0])) && lower.some((d) => d.includes(rule.pair[1]))
      );

      const fdaList = (await Promise.all(drugs.slice(0, 4).map((d) => this.fetchOpenFda(d)))).filter(Boolean);
      const fdaCtx = fdaList.map((f) => `[OpenFDA: ${f.name}]\n${f.interactions}\nBoxed: ${f.boxedWarning}`).join("\n\n");
      const ruleCtx = matches.map((m) => `- ${m.pair.join(" + ")} [${m.sev}]: ${m.mech}`).join("\n");

      try {
        const md = await callGeminiAPI({
          systemInstruction:
            "أنت صيدلاني سريري متخصص في التداخلات الدوائية. صنّف كل تداخل حسب الخطورة (Contraindicated / Major / Moderate / Minor) مع شرح الآلية والبدائل الآمنة." +
            (window.SAFE_RULES || ""),
          contents: [
            {
              role: "user",
              parts: [{ text: `الأدوية: ${drugs.join(", ")}\nحالة المريض: ${status}\n\nإنذارات حرجة:\n${ruleCtx || "لا يوجد"}\n\nبيانات OpenFDA:\n${fdaCtx || "غير متوفرة"}` }]
            }
          ]
        });

        const c = $("toolOutputContainer");
        if (!c) return;
        const alertsHtml = matches
          .map(
            (m) =>
              `<div style="padding:12px;border-radius:10px;border-inline-start:4px solid var(--danger);background:var(--danger-soft);margin-bottom:10px;font-size:13.5px;"><b>🚨 ${escapeHtml(m.sev)}: ${escapeHtml(m.pair[0].toUpperCase())} + ${escapeHtml(m.pair[1].toUpperCase())}</b> — ${escapeHtml(m.mech)}</div>`
          )
          .join("");
        const fdaBadge = fdaList.length
          ? `<div style="margin-bottom:10px;font-size:12.5px;font-weight:800;color:var(--success);">✓ تم التحقق من نشرات OpenFDA الرسمية لـ: ${fdaList.map((x) => escapeHtml(x.name)).join("، ")}</div>`
          : "";

        c.innerHTML = `<div class="ai-output-box">${fdaBadge}${alertsHtml}<div>${renderSafeMarkdown(md)}</div></div>`;
        addExportBar(c.firstElementChild, md, "mednerd-drug-interactions");
      } catch (e) {
        renderToolError(e.message, () => this.run());
      } finally {
        setToolLoadingState(false);
      }
    }
  };

  registerMedTool({
    id: "drug_checker",
    category: "lab",
    name: "Drug Interaction Checker",
    icon: "fa-pills",
    badge: "تداخلات دوائية",
    desc: "فاحص التداخلات الدوائية الموثق: يجمع بين قواعد الإنذار الحرجة والربط الحي مع نشرات OpenFDA الرسمية.",
    keywords: "drug interaction checker openfda pharmacology contraindicated تداخلات دوائية",
    btn: ["fa-shield-halved", "فحص التداخلات الدوائية"],
    fields: [
      { id: "dc_drugs", type: "textarea", rows: 3, label: "أسماء الأدوية بالإنجليزية (مفصولة بفاصلة):", ph: "مثال: Warfarin, Amiodarone, Aspirin, Spironolactone" },
      { id: "dc_status", type: "text", label: "حالة المريض (الكلية / الكبد / الحمل - اختياري):", ph: "مثال: CKD Stage 3 (eGFR 42)" }
    ],
    run: () => DrugChecker.run()
  });
})();
