/* === MEDNERD Mandatory Auth Guard, Room Invite Preservation & Logout Bar === */
(function () {
  try {
    var urlParams = new URLSearchParams(window.location.search);
    var invitedRoom = urlParams.get("room");
    if (invitedRoom) {
      sessionStorage.setItem("mednerd_pending_room", invitedRoom.toUpperCase());
    }
    var auth = JSON.parse(localStorage.getItem("mednerd_auth_user") || "null");
    if (!auth || !auth.loggedIn || auth.guest === true || !auth.email) {
      window.location.replace("login.html");
      return;
    }
    window.addEventListener("DOMContentLoaded", function () {
      if (document.getElementById("mednerdAuthFloatingBar")) return;
      var bar = document.createElement("div");
      bar.id = "mednerdAuthFloatingBar";
      bar.style.cssText =
        "position:fixed;bottom:14px;left:14px;z-index:9999;display:flex;align-items:center;gap:8px;background:var(--white, #ffffff);color:var(--dark-text, #0f172a);padding:6px 12px;border-radius:12px;font-size:12px;font-family:Cairo,Inter,sans-serif;border:1px solid var(--border-color, #e2e8f0);box-shadow:0 8px 24px rgba(15,23,42,0.14);";
      var safeName = String(auth.name || auth.email || "").replace(/[<>]/g, "");
      bar.innerHTML =
        '<span style="font-weight:800;color:var(--petrol, #0f4c81);"><i class="fa-solid fa-user-doctor" style="margin-inline-end:5px;"></i>' +
        safeName +
        "</span>" +
        '<button type="button" onclick="localStorage.removeItem(\'mednerd_auth_user\');location.replace(\'login.html\');" style="background:var(--danger, #be123c);color:#fff;border:none;border-radius:8px;padding:4px 10px;cursor:pointer;font-weight:700;font-size:11px;font-family:inherit;">خروج</button>';
      document.body.appendChild(bar);
    });
  } catch (e) {
    window.location.replace("login.html");
  }
})();

/* ============================================================================
   MEDNERD — ADVANCED MEDICAL SUITE v4.0 (18 PRO TOOLS)
   100% Compatible with index.html & callGeminiAPI
   ============================================================================ */
(function () {
  'use strict';
  if (window.MEDNERD_EXT_LOADED) return;
  window.MEDNERD_EXT_LOADED = true;

  const PRO_RULE = `
معيار الجودة الأكاديمية (إلزامي):
- قدّم محتوى طبياً بمستوى المراجع العالمية (USMLE / AMBOSS / Harrison's / UpToDate) يغني الطالب عن البحث المتفرق.
- استخدم هيكلة احترافية: عناوين واضحة، جداول مقارنة (Markdown Tables)، قوائم مرقمة، ولآلئ امتحانية (High-Yield Pearls).
- اكتب بلغة عربية طبية رصينة مع إبقاء المصطلحات الطبية بالإنجليزية بين قوسين.
- ادخل في صلب العلم مباشرة دون أي مقدمات إنشائية أو تنبيهات.`;

  /* ============ 1. التنسيقات الموحدة (CSS) ============ */
  const style = document.createElement('style');
  style.id = 'mednerd-ext-styles';
  style.textContent = `
    .ext-box{background:var(--white);border:1px solid var(--border-color);border-radius:14px;padding:18px;margin-top:14px}
    .ext-grid-2{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:14px}
    .ext-kpi-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(135px,1fr));gap:10px;margin:14px 0}
    .ext-kpi{background:var(--bg-main);border:1px solid var(--border-color);border-radius:12px;padding:12px;text-align:center}
    .ext-kpi-val{font-size:22px;font-weight:800;color:var(--petrol)}
    .ext-kpi-lbl{font-size:12px;color:var(--muted-text);font-weight:700}
    .ext-pill-bar{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:14px}
    .ext-chip{padding:7px 13px;border-radius:9px;border:1px solid var(--border-color);background:var(--white);color:var(--dark-text);font-size:13px;font-weight:700;cursor:pointer;transition:all .15s}
    .ext-chip:hover,.ext-chip.active{background:var(--petrol);color:#fff;border-color:var(--petrol)}
    [data-theme="dark"] .ext-chip.active{color:#0b1120}

    /* MedTutor Whiteboard */
    .mt-stage{background:#0f172a;color:#f8fafc;border-radius:14px;border:1.5px solid var(--petrol);overflow:hidden;margin-top:16px}
    .mt-board{padding:24px;min-height:310px;display:flex;flex-direction:column;justify-content:space-between;background:linear-gradient(180deg,#0f172a,#111c33)}
    .mt-title{font-size:19px;font-weight:800;color:#38bdf8;margin-bottom:10px}
    .mt-text{font-size:15.5px;line-height:1.9;color:#f1f5f9;white-space:pre-line;min-height:130px}
    .mt-pearl{margin-top:14px;padding:10px 14px;border-radius:10px;background:rgba(45,212,191,.12);border-inline-start:3px solid #2dd4bf;color:#ccfbf1;font-size:13.5px;font-weight:600}
    .mt-bar{background:#1e293b;padding:10px 16px;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;border-top:1px solid #334155}

    /* MindMap Studio */
    .mm-wrap{position:relative;width:100%;height:500px;background:radial-gradient(circle,var(--border-color) 1px,transparent 1px);background-size:20px 20px;background-color:var(--bg-main);border:1px solid var(--border-color);border-radius:14px;overflow:hidden;margin-top:14px;cursor:grab}
    .mm-wrap:active{cursor:grabbing}
    .mm-ctrls{position:absolute;top:10px;inset-inline-end:10px;z-index:10;display:flex;gap:6px;background:var(--white);padding:6px;border-radius:10px;border:1px solid var(--border-color);box-shadow:var(--shadow-sm)}

    /* MedFlash 3D */
    .mf-stage{perspective:1000px;width:100%;max-width:600px;height:250px;margin:16px auto;cursor:pointer}
    .mf-inner{position:relative;width:100%;height:100%;transition:transform .5s;transform-style:preserve-3d;border-radius:16px;box-shadow:var(--shadow-md);border:1.5px solid var(--petrol);background:var(--white)}
    .mf-inner.flipped{transform:rotateY(180deg)}
    .mf-face{position:absolute;inset:0;backface-visibility:hidden;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:24px;text-align:center;overflow-y:auto}
    .mf-back{transform:rotateY(180deg);background:var(--petrol-soft)}

    /* Exam Options */
    .ex-opt{display:flex;align-items:flex-start;gap:10px;width:100%;padding:12px 15px;border:1.5px solid var(--border-color);border-radius:10px;background:var(--white);color:var(--dark-text);cursor:pointer;margin-bottom:8px;text-align:start;font-size:14.5px;transition:all .15s}
    .ex-opt:hover{border-color:var(--petrol);background:var(--petrol-soft)}
    .ex-opt.selected{border-color:var(--petrol);background:var(--petrol-soft);font-weight:700}
    .ex-opt.correct{border-color:#0f766e;background:rgba(15,118,110,.12)}
    .ex-opt.wrong{border-color:var(--danger);background:var(--danger-soft)}

    /* Audio & Voice */
    .rec-btn{width:68px;height:68px;border-radius:50%;border:none;background:var(--petrol);color:#fff;font-size:24px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;box-shadow:0 8px 20px rgba(15,76,129,.25);transition:all .2s}
    .rec-btn.live{background:var(--danger);animation:extPulse 1.1s infinite}
    @keyframes extPulse{0%{box-shadow:0 0 0 0 rgba(190,18,60,.45)}70%{box-shadow:0 0 0 16px rgba(190,18,60,0)}100%{box-shadow:0 0 0 0 rgba(190,18,60,0)}}

    /* ECG Canvas & 3D Stage */
    .ecg-cv{width:100%;height:200px;background-color:#fff5f5;background-image:linear-gradient(rgba(220,38,38,.16) 1px,transparent 1px),linear-gradient(90deg,rgba(220,38,38,.16) 1px,transparent 1px);background-size:16px 16px;border:1.5px solid #dc2626;border-radius:12px;display:block;margin:12px 0}
    .a3d-frame{width:100%;height:440px;border:1px solid var(--border-color);border-radius:14px;background:#0b1120;overflow:hidden;margin-bottom:14px}
    .a3d-frame iframe{width:100%;height:100%;border:none}
  `;
  document.head.appendChild(style);

  /* ============ 2. أدوات مساعدة ============ */
  const esc = s => (typeof window.escapeHtml === 'function' ? window.escapeHtml(s) : String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])));
  const md = t => (typeof window.renderSafeMarkdown === 'function' ? window.renderSafeMarkdown(t) : '<p>' + esc(t).replace(/\n/g, '<br>') + '</p>');
  const askAI = (sys, userParts, cfg = {}) => window.callGeminiAPI({ systemInstruction: sys + PRO_RULE, contents: [{ role: 'user', parts: Array.isArray(userParts) ? userParts : [{ text: userParts }] }], generationConfig: cfg });
  const parseJSON = raw => {
    const s = String(raw || '').replace(/```json|```/gi, '').trim();
    const a = s.indexOf('{'), b = s.lastIndexOf('}');
    const a2 = s.indexOf('['), b2 = s.lastIndexOf(']');
    if (a !== -1 && b > a && (a2 === -1 || a < a2)) return JSON.parse(s.slice(a, b + 1));
    if (a2 !== -1 && b2 > a2) return JSON.parse(s.slice(a2, b2 + 1));
    throw new Error('تعذر قراءة البيانات المنظمة من الاستجابة. أعد المحاولة.');
  };
  const saveStat = (key, delta = 1) => {
    try {
      const st = JSON.parse(localStorage.getItem('mednerd_ext_stats') || '{}');
      st[key] = (st[key] || 0) + delta;
      st.lastActive = new Date().toLocaleDateString('ar');
      localStorage.setItem('mednerd_ext_stats', JSON.stringify(st));
    } catch (_) {}
  };
  const renderMDOut = (host, text, name) => {
    host.innerHTML = `<div class="ai-output-box"><div data-notr="1">${md(text)}</div></div>`;
    if (typeof window.addExportBar === 'function') window.addExportBar(host.firstElementChild, text, name || 'mednerd-ext');
  };

  /* ============ 3. تعريف الأدوات الـ 18 المتقدمة ============ */
  const EXT_TOOLS = [
    /* 1. MedTutor — المدرس التفاعلي بالسبورة والصوت */
    {
      id: 'ext_medtutor', category: 'study', name: 'MedTutor Whiteboard', icon: 'fa-chalkboard-user', badge: 'مدرس تفاعلي',
      desc: 'مدرس طبي تفاعلي يشرح الدرس على سبورة ذكية خطوة بخطوة بالكتابة المتدرجة والنطق الصوتي.',
      keywords: 'tutor whiteboard teacher مدرس سبورة شرح تفاعلي درس صوت',
      customRender(root) {
        let slides = [], idx = 0, typeTimer = null;
        root.innerHTML = `
          <div class="form-row">
            <div><label class="form-label">موضوع الدرس الطبي:</label><input id="mtTopic" class="form-input" placeholder="مثال: آلية عمل مدرّات العروة (Loop Diuretics) أو دورة كريبس"></div>
            <div><label class="form-label">عدد الشرائح:</label><select id="mtCount" class="form-select"><option value="5">5 شرائح مركزة</option><option value="7">7 شرائح شاملة</option><option value="10">10 شرائح معمّقة</option></select></div>
          </div>
          <div class="toolbar-actions">
            <button id="mtStartBtn" class="btn-primary"><i class="fa-solid fa-play"></i> ابدأ الدرس على السبورة</button>
          </div>
          <div id="mtArea"></div>`;

        const speak = txt => {
          try {
            window.speechSynthesis.cancel();
            const u = new SpeechSynthesisUtterance(txt);
            u.lang = /[\u0600-\u06FF]/.test(txt) ? 'ar-SA' : 'en-US';
            u.rate = 1.0;
            window.speechSynthesis.speak(u);
          } catch (_) {}
        };

        const showSlide = i => {
          clearInterval(typeTimer);
          try { window.speechSynthesis.cancel(); } catch (_) {}
          idx = Math.max(0, Math.min(i, slides.length - 1));
          const s = slides[idx];
          const area = root.querySelector('#mtArea');
          area.innerHTML = `
            <div class="mt-stage">
              <div class="mt-board">
                <div>
                  <div style="font-size:12px;color:#94a3b8;margin-bottom:4px;">الشريحة ${idx + 1} من ${slides.length}</div>
                  <div class="mt-title">${esc(s.title)}</div>
                  <div id="mtTyped" class="mt-text"></div>
                </div>
                ${s.pearl ? `<div class="mt-pearl"><i class="fa-solid fa-star"></i> لؤلؤة امتحانية: ${esc(s.pearl)}</div>` : ''}
              </div>
              <div class="mt-bar">
                <div style="display:flex;gap:8px;">
                  <button id="mtPrev" class="btn-secondary" ${idx === 0 ? 'disabled' : ''}>السابق</button>
                  <button id="mtNext" class="btn-primary" ${idx === slides.length - 1 ? 'disabled' : ''}>التالي</button>
                </div>
                <button id="mtSpeak" class="btn-secondary"><i class="fa-solid fa-volume-high"></i> استمع للشرح</button>
              </div>
            </div>`;
          const el = area.querySelector('#mtTyped');
          const full = String(s.content || '');
          let pos = 0;
          typeTimer = setInterval(() => {
            pos += 3;
            el.textContent = full.slice(0, pos);
            if (pos >= full.length) clearInterval(typeTimer);
          }, 18);
          area.querySelector('#mtPrev').onclick = () => showSlide(idx - 1);
          area.querySelector('#mtNext').onclick = () => showSlide(idx + 1);
          area.querySelector('#mtSpeak').onclick = () => speak(s.title + '. ' + full);
        };

        root.querySelector('#mtStartBtn').onclick = async () => {
          const topic = root.querySelector('#mtTopic').value.trim();
          const count = root.querySelector('#mtCount').value;
          if (!topic) return;
          const btn = root.querySelector('#mtStartBtn');
          btn.disabled = true; btn.innerHTML = '<span class="loading-spinner"></span> جارٍ تحضير السبورة...';
          try {
            const raw = await askAI(
              `أنت أستاذ طب تشرح على سبورة تفاعلية. قسّم الموضوع إلى ${count} شرائح متدرجة ومنطقية. أخرج JSON فقط بهذا الشكل دون أي نص إضافي: {"slides":[{"title":"عنوان الشريحة","content":"شرح واضح ومنظم في نقاط (4-6 أسطر)","pearl":"لؤلؤة امتحانية مختصرة"}]}`,
              `الموضوع: ${topic}`
            );
            const data = parseJSON(raw);
            slides = Array.isArray(data.slides) ? data.slides : [];
            if (!slides.length) throw new Error('لم يتم توليد شرائح صالحة.');
            saveStat('tutorLessons');
            showSlide(0);
          } catch (e) {
            root.querySelector('#mtArea').innerHTML = `<div class="error-alert">${esc(e.message)}</div>`;
          } finally {
            btn.disabled = false; btn.innerHTML = '<i class="fa-solid fa-play"></i> ابدأ الدرس على السبورة';
          }
        };
      }
    },

    /* 2. Medical Audio Transcriber — التفريغ الصوتي الطبي */
    {
      id: 'ext_transcriber', category: 'study', name: 'Medical Audio Transcriber', icon: 'fa-microphone-lines', badge: 'تفريغ صوتي',
      desc: 'تسجيل المحاضرات الطبية أو رفع ملف صوتي وتفريغه وتنظيمه في ملخص أكاديمي أو ملاحظات SOAP.',
      keywords: 'audio transcribe voice lecture recording تفريغ صوتي تسجيل محاضرة صوت',
      customRender(root) {
        let rec = null, liveText = '';
        root.innerHTML = `
          <div class="ext-box" style="text-align:center;">
            <button id="atMicBtn" class="rec-btn" title="ابدأ التسجيل المباشر"><i class="fa-solid fa-microphone"></i></button>
            <div id="atStatus" style="margin-top:10px;font-weight:700;color:var(--muted-text);font-size:13.5px;">اضغط على الميكروفون للتسجيل والتفريغ المباشر</div>
          </div>
          <div class="form-row" style="margin-top:14px;">
            <div><label class="form-label">أو ارفع ملفاً صوتياً (MP3 / WAV / M4A / OGG):</label><input type="file" id="atFile" class="form-input" accept="audio/*"></div>
            <div><label class="form-label">صيغة التنظيم المطلوبة:</label><select id="atMode" class="form-select"><option value="ملخص محاضرة طبي منظم مع أهم النقاط والأسئلة">ملخص محاضرة طبي شامل</option><option value="تفريغ نصي مصحح طبياً بدقة مع المصطلحات الإنجليزية">تفريغ نصي مصحح طبياً</option><option value="ملاحظات سريرية بصيغة SOAP Note">ملاحظات سريرية (SOAP Note)</option></select></div>
          </div>
          <div class="form-group"><label class="form-label">النص المفرّغ (يمكنك التعديل عليه):</label><textarea id="atText" class="form-textarea" rows="5" placeholder="سيظهر التفريغ المباشر هنا، أو يمكنك لصق نص غير منسق..."></textarea></div>
          <div class="toolbar-actions"><button id="atProcessBtn" class="btn-primary"><i class="fa-solid fa-wand-magic-sparkles"></i> تفريغ وتنظيم طبي احترافي</button></div>
          <div id="atOut"></div>`;

        const micBtn = root.querySelector('#atMicBtn');
        const statusEl = root.querySelector('#atStatus');
        const ta = root.querySelector('#atText');

        micBtn.onclick = () => {
          const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
          if (!SR) { statusEl.textContent = 'المتصفح لا يدعم التفريغ المباشر؛ يمكنك رفع ملف صوتي بالأسفل.'; return; }
          if (rec) { rec.stop(); rec = null; micBtn.classList.remove('live'); statusEl.textContent = 'تم إيقاف التسجيل.'; return; }
          rec = new SR();
          rec.lang = 'ar-SA'; rec.continuous = true; rec.interimResults = true;
          liveText = ta.value ? ta.value + ' ' : '';
          rec.onresult = e => {
            let interim = '';
            for (let i = e.resultIndex; i < e.results.length; i++) {
              if (e.results[i].isFinal) liveText += e.results[i][0].transcript + ' ';
              else interim += e.results[i][0].transcript;
            }
            ta.value = liveText + interim;
          };
          rec.onerror = () => { micBtn.classList.remove('live'); rec = null; };
          rec.start();
          micBtn.classList.add('live');
          statusEl.textContent = 'جارٍ الاستماع والتفريغ المباشر... اضغط مجدداً للإيقاف.';
        };

        root.querySelector('#atProcessBtn').onclick = async () => {
          const fileInput = root.querySelector('#atFile');
          const mode = root.querySelector('#atMode').value;
          const textVal = ta.value.trim();
          const btn = root.querySelector('#atProcessBtn');
          const out = root.querySelector('#atOut');
          if (!textVal && !(fileInput.files && fileInput.files.length)) {
            out.innerHTML = '<div class="error-alert">سجّل صوتاً أو ارفع ملفاً صوتياً أو أدخل نصاً أولاً.</div>';
            return;
          }
          btn.disabled = true; btn.innerHTML = '<span class="loading-spinner"></span> جارٍ التفريغ والتنظيم...';
          try {
            const parts = [{ text: `المطلوب: ${mode}.\n${textVal ? 'النص:\n' + textVal : 'فرّغ الملف الصوتي المرفق بدقة طبية عالية ونظّمه.'}` }];
            if (fileInput.files && fileInput.files.length) {
              const f = fileInput.files[0];
              if (f.size > 15 * 1024 * 1024) throw new Error('حجم الملف الصوتي يتجاوز 15 ميجابايت.');
              const b64 = await new Promise((res, rej) => {
                const r = new FileReader();
                r.onload = () => res(String(r.result).split(',')[1]);
                r.onerror = () => rej(new Error('تعذر قراءة الملف الصوتي.'));
                r.readAsDataURL(f);
              });
              parts.push({ inlineData: { mimeType: f.type || 'audio/mp3', data: b64 } });
            }
            const res = await askAI('أنت مختص تفريغ وتحرير محاضرات طبية. صحّح المصطلحات الطبية الإنجليزية ونظّم المحتوى بأعلى دقة أكاديمية.', parts);
            saveStat('transcriptions');
            renderMDOut(out, res, 'mednerd-transcript');
          } catch (e) {
            out.innerHTML = `<div class="error-alert">${esc(e.message)}</div>`;
          } finally {
            btn.disabled = false; btn.innerHTML = '<i class="fa-solid fa-wand-magic-sparkles"></i> تفريغ وتنظيم طبي احترافي';
          }
        };
      }
    },

    /* 3. MindMap Studio — الخرائط الذهنية التفاعلية */
    {
      id: 'ext_mindmap', category: 'memory', name: 'MindMap Studio', icon: 'fa-sitemap', badge: 'خرائط ذهنية',
      desc: 'توليد خرائط ذهنية طبية تفاعلية قابلة للتكبير والتحريك والتصدير كصورة SVG عالية الدقة.',
      keywords: 'mindmap diagram tree خريطة ذهنية تشعب مخطط ذاكرة',
      customRender(root) {
        let scale = 1, panX = 0, panY = 0, dragging = false, sx = 0, sy = 0;
        root.innerHTML = `
          <div class="form-group"><label class="form-label">الموضوع الطبي أو نص المحاضرة:</label><textarea id="mmInput" class="form-textarea" rows="3" placeholder="مثال: تصنيف أدوية ارتفاع ضغط الدم (Antihypertensives) أو فقر الدم (Anemia)"></textarea></div>
          <div class="toolbar-actions"><button id="mmGenBtn" class="btn-primary"><i class="fa-solid fa-diagram-project"></i> بناء الخريطة الذهنية</button></div>
          <div id="mmHost"></div>`;

        const renderSVG = tree => {
          const colors = ['#0f4c81', '#0f766e', '#b45309', '#be123c', '#4338ca', '#0369a1'];
          const branches = Array.isArray(tree.children) ? tree.children.slice(0, 6) : [];
          const W = 1100, H = 680, cx = W / 2, cy = H / 2;
          let paths = '', nodes = '';

          branches.forEach((b, i) => {
            const ang = (i / Math.max(branches.length, 1)) * Math.PI * 2 - Math.PI / 2;
            const bx = cx + Math.cos(ang) * 230;
            const by = cy + Math.sin(ang) * 195;
            const col = colors[i % colors.length];
            paths += `<path d="M ${cx} ${cy} Q ${(cx + bx) / 2} ${cy} ${bx} ${by}" fill="none" stroke="${col}" stroke-width="3" opacity="0.85"/>`;
            nodes += `<g transform="translate(${bx},${by})"><rect x="-95" y="-22" width="190" height="44" rx="12" fill="${col}"/><text x="0" y="5" text-anchor="middle" fill="#fff" font-size="13" font-weight="700" font-family="Cairo,Inter,sans-serif">${esc(String(b.title || '').slice(0, 26))}</text></g>`;

            const subs = Array.isArray(b.children) ? b.children.slice(0, 4) : [];
            subs.forEach((sub, j) => {
              const spread = (j - (subs.length - 1) / 2) * 0.34;
              const sa = ang + spread;
              const sx2 = bx + Math.cos(sa) * 170;
              const sy2 = by + Math.sin(sa) * 125;
              paths += `<line x1="${bx}" y1="${by}" x2="${sx2}" y2="${sy2}" stroke="${col}" stroke-width="1.8" stroke-dasharray="4 3" opacity="0.7"/>`;
              nodes += `<g transform="translate(${sx2},${sy2})"><rect x="-78" y="-17" width="156" height="34" rx="9" fill="#ffffff" stroke="${col}" stroke-width="1.8"/><text x="0" y="5" text-anchor="middle" fill="#0f172a" font-size="11.5" font-weight="700" font-family="Cairo,Inter,sans-serif">${esc(String(sub.title || sub).slice(0, 24))}</text></g>`;
            });
          });

          nodes += `<g transform="translate(${cx},${cy})"><rect x="-110" y="-28" width="220" height="56" rx="16" fill="#0f172a" stroke="#0f4c81" stroke-width="3"/><text x="0" y="6" text-anchor="middle" fill="#ffffff" font-size="15" font-weight="800" font-family="Cairo,Inter,sans-serif">${esc(String(tree.title || 'MindMap').slice(0, 26))}</text></g>`;

          const svgHTML = `<svg id="mmSvg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="100%" height="100%"><g id="mmG">${paths}${nodes}</g></svg>`;
          const host = root.querySelector('#mmHost');
          host.innerHTML = `
            <div class="mm-wrap" id="mmViewport">
              <div class="mm-ctrls">
                <button class="btn-secondary" style="padding:5px 10px;" id="mmZIn"><i class="fa-solid fa-plus"></i></button>
                <button class="btn-secondary" style="padding:5px 10px;" id="mmZOut"><i class="fa-solid fa-minus"></i></button>
                <button class="btn-secondary" style="padding:5px 10px;" id="mmReset"><i class="fa-solid fa-expand"></i></button>
                <button class="btn-primary" style="padding:5px 12px;font-size:12px;" id="mmDl"><i class="fa-solid fa-download"></i> SVG</button>
              </div>
              ${svgHTML}
            </div>`;

          const g = host.querySelector('#mmG'), vp = host.querySelector('#mmViewport');
          const apply = () => g.setAttribute('transform', `translate(${panX},${panY}) scale(${scale})`);
          scale = 1; panX = 0; panY = 0;
          host.querySelector('#mmZIn').onclick = () => { scale = Math.min(2.2, scale + 0.15); apply(); };
          host.querySelector('#mmZOut').onclick = () => { scale = Math.max(0.5, scale - 0.15); apply(); };
          host.querySelector('#mmReset').onclick = () => { scale = 1; panX = 0; panY = 0; apply(); };
          host.querySelector('#mmDl').onclick = () => {
            const blob = new Blob([host.querySelector('#mmSvg').outerHTML], { type: 'image/svg+xml;charset=utf-8' });
            const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'mednerd-mindmap.svg'; a.click();
          };
          vp.onmousedown = e => { dragging = true; sx = e.clientX - panX; sy = e.clientY - panY; };
          window.addEventListener('mouseup', () => dragging = false);
          vp.onmousemove = e => { if (!dragging) return; panX = e.clientX - sx; panY = e.clientY - sy; apply(); };
        };

        root.querySelector('#mmGenBtn').onclick = async () => {
          const val = root.querySelector('#mmInput').value.trim();
          if (!val) return;
          const btn = root.querySelector('#mmGenBtn');
          btn.disabled = true; btn.innerHTML = '<span class="loading-spinner"></span> جارٍ رسم الخريطة...';
          try {
            const raw = await askAI(
              'أنت مصمم خرائط ذهنية طبية. حوّل الموضوع إلى شجرة معرفية موجزة (4-6 فروع رئيسية، وكل فرع له 2-4 عناصر فرعية قصيرة). أخرج JSON فقط: {"title":"العنوان الرئيسي","children":[{"title":"فرع 1","children":["نقطة 1","نقطة 2"]}]}',
              val
            );
            renderSVG(parseJSON(raw));
            saveStat('mindmaps');
          } catch (e) {
            root.querySelector('#mmHost').innerHTML = `<div class="error-alert">${esc(e.message)}</div>`;
          } finally {
            btn.disabled = false; btn.innerHTML = '<i class="fa-solid fa-diagram-project"></i> بناء الخريطة الذهنية';
          }
        };
      }
    },

    /* 4. MedFlash 3D — بطاقات الاستذكار ثلاثية الأبعاد */
    {
      id: 'ext_medflash', category: 'memory', name: 'MedFlash 3D', icon: 'fa-clone', badge: 'بطاقات 3D',
      desc: 'بطاقات استذكار تفاعلية ثلاثية الأبعاد (Flip Cards) لتثبيت المعلومات الطبية بالتكرار المتباعد.',
      keywords: 'flashcards 3d anki flip بطاقات استذكار تكرار متباعد',
      customRender(root) {
        let cards = [], cur = 0, known = 0;
        root.innerHTML = `
          <div class="form-row">
            <div><label class="form-label">الموضوع أو نص المحاضرة:</label><input id="mfTopic" class="form-input" placeholder="مثال: الأعصاب القحفية أو أدوية السكري"></div>
            <div><label class="form-label">عدد البطاقات:</label><select id="mfNum" class="form-select"><option value="6">6 بطاقات</option><option value="10">10 بطاقات</option><option value="15">15 بطاقة</option></select></div>
          </div>
          <div class="toolbar-actions"><button id="mfGen" class="btn-primary"><i class="fa-solid fa-bolt"></i> توليد البطاقات</button></div>
          <div id="mfHost"></div>`;

        const draw = () => {
          const host = root.querySelector('#mfHost');
          if (!cards.length) return;
          const c = cards[cur];
          host.innerHTML = `
            <div style="text-align:center;margin-top:14px;font-size:13.5px;font-weight:700;color:var(--muted-text);">البطاقة ${cur + 1} من ${cards.length} · أتقنت: ${known}</div>
            <div class="mf-stage" id="mfCard">
              <div class="mf-inner" id="mfInner">
                <div class="mf-face"><div style="font-size:12px;color:var(--petrol);font-weight:800;margin-bottom:8px;">السؤال (اضغط للقلب)</div><div style="font-size:18px;font-weight:800;">${esc(c.q)}</div></div>
                <div class="mf-face mf-back"><div style="font-size:12px;color:var(--dark-green);font-weight:800;margin-bottom:8px;">الإجابة</div><div style="font-size:16px;font-weight:700;">${esc(c.a)}</div></div>
              </div>
            </div>
            <div class="toolbar-actions" style="justify-content:center;">
              <button id="mfAgain" class="btn-secondary">أعد المراجعة</button>
              <button id="mfGood" class="btn-primary" style="background:var(--dark-green);"><i class="fa-solid fa-check"></i> أتقنتها</button>
            </div>`;
          host.querySelector('#mfCard').onclick = () => host.querySelector('#mfInner').classList.toggle('flipped');
          host.querySelector('#mfAgain').onclick = () => { cur = (cur + 1) % cards.length; draw(); };
          host.querySelector('#mfGood').onclick = () => { known++; saveStat('flashcards'); cur = (cur + 1) % cards.length; draw(); };
        };

        root.querySelector('#mfGen').onclick = async () => {
          const topic = root.querySelector('#mfTopic').value.trim(), num = root.querySelector('#mfNum').value;
          if (!topic) return;
          const btn = root.querySelector('#mfGen');
          btn.disabled = true; btn.innerHTML = '<span class="loading-spinner"></span> جارٍ التوليد...';
          try {
            const raw = await askAI(`أنشئ ${num} بطاقة استذكار طبية عالية العائد. أخرج JSON فقط: {"cards":[{"q":"السؤال","a":"الإجابة الدقيقة مع المصطلح الإنجليزي"}]}`, topic);
            cards = parseJSON(raw).cards || []; cur = 0; known = 0;
            if (!cards.length) throw new Error('تعذر توليد البطاقات.');
            draw();
          } catch (e) { root.querySelector('#mfHost').innerHTML = `<div class="error-alert">${esc(e.message)}</div>`; }
          finally { btn.disabled = false; btn.innerHTML = '<i class="fa-solid fa-bolt"></i> توليد البطاقات'; }
        };
      }
    },

    /* 5. MedExam Pro & Timed Clinical Arena — ساحة الامتحان التفاعلي الموقوت */
    {
      id: 'ext_timed_arena', category: 'exam', name: 'Timed Clinical Arena', icon: 'fa-stopwatch-20', badge: 'امتحان موقوت',
      desc: 'ساحة اختبار سريري موقوتة بنمط USMLE مع خيارات تفاعلية وتصحيح فوري وتحليل للأداء.',
      keywords: 'timed exam usmle arena mcq اختبار موقوت ساحة امتحان',
      customRender(root) {
        let qs = [], ans = {}, timer = null, sec = 0;
        root.innerHTML = `
          <div class="form-row">
            <div><label class="form-label">التخصص أو الموضوع:</label><input id="taTopic" class="form-input" placeholder="مثال: أمراض القلب أو الجراحة العامة"></div>
            <div><label class="form-label">عدد الأسئلة:</label><select id="taCount" class="form-select"><option value="5">5 أسئلة (7 دقائق)</option><option value="10">10 أسئلة (15 دقيقة)</option></select></div>
          </div>
          <div class="toolbar-actions"><button id="taStart" class="btn-primary"><i class="fa-solid fa-play"></i> ابدأ الامتحان الموقوت</button></div>
          <div id="taHost"></div>`;

        const renderExam = (submitted = false) => {
          const host = root.querySelector('#taHost');
          let score = 0;
          if (submitted) qs.forEach((q, i) => { if (ans[i] === q.correct) score++; });
          host.innerHTML = `
            <div class="ext-box" style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
              <strong><i class="fa-solid fa-clock"></i> الوقت المتبقي: <span id="taClock" dir="ltr">${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}</span></strong>
              ${submitted ? `<strong style="color:var(--dark-green);">النتيجة: ${score} / ${qs.length} (${Math.round(score / qs.length * 100)}%)</strong>` : `<button id="taSubmit" class="btn-primary" style="background:var(--dark-green);">تسليم وتصحيح الامتحان</button>`}
            </div>
            ${qs.map((q, i) => `
              <div class="ext-box">
                <div style="font-weight:800;margin-bottom:10px;">${i + 1}. ${esc(q.q)}</div>
                ${q.options.map((opt, j) => {
                  let cls = 'ex-opt';
                  if (submitted) {
                    if (j === q.correct) cls += ' correct';
                    else if (ans[i] === j) cls += ' wrong';
                  } else if (ans[i] === j) cls += ' selected';
                  return `<button type="button" class="${cls}" data-q="${i}" data-o="${j}">${esc(opt)}</button>`;
                }).join('')}
                ${submitted ? `<div style="margin-top:8px;padding:10px;border-radius:8px;background:var(--bg-elevated);font-size:13.5px;"><b>التفسير:</b> ${esc(q.exp)}</div>` : ''}
              </div>`).join('')}`;

          if (!submitted) {
            host.querySelectorAll('.ex-opt').forEach(b => {
              b.onclick = () => { ans[+b.dataset.q] = +b.dataset.o; renderExam(false); };
            });
            host.querySelector('#taSubmit').onclick = () => { clearInterval(timer); saveStat('exams'); renderExam(true); };
          }
        };

        root.querySelector('#taStart').onclick = async () => {
          const topic = root.querySelector('#taTopic').value.trim(), count = +root.querySelector('#taCount').value;
          if (!topic) return;
          const btn = root.querySelector('#taStart');
          btn.disabled = true; btn.innerHTML = '<span class="loading-spinner"></span> جارٍ إعداد الأسئلة...';
          clearInterval(timer);
          try {
            const raw = await askAI(`أنشئ ${count} أسئلة سريرية بنمط USMLE (4 خيارات لكل سؤال). أخرج JSON فقط: {"questions":[{"q":"نص الحالة والسؤال","options":["A ...","B ...","C ...","D ..."],"correct":0,"exp":"التفسير العلمي"}]}`, topic);
            qs = parseJSON(raw).questions || []; ans = {}; sec = count === 5 ? 420 : 900;
            if (!qs.length) throw new Error('تعذر توليد الأسئلة.');
            renderExam(false);
            timer = setInterval(() => {
              sec--;
              const c = root.querySelector('#taClock');
              if (c) c.textContent = `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;
              if (sec <= 0) { clearInterval(timer); renderExam(true); }
            }, 1000);
          } catch (e) { root.querySelector('#taHost').innerHTML = `<div class="error-alert">${esc(e.message)}</div>`; }
          finally { btn.disabled = false; btn.innerHTML = '<i class="fa-solid fa-play"></i> ابدأ الامتحان الموقوت'; }
        };
      }
    },

    /* 6. 3D Anatomy Atlas — أطلس التشريح ثلاثي الأبعاد */
    {
      id: 'ext_anatomy3d', category: 'science', name: '3D Anatomy Atlas', icon: 'fa-cube', badge: 'تشريح 3D',
      desc: 'أطلس تشريحي ثلاثي الأبعاد تفاعلي (قلب، دماغ، رئتين، هيكل عظمي، كلية) مع شرح تشريحي فوري.',
      keywords: '3d anatomy atlas model heart brain skeleton تشريح ثلاثي الابعاد اطلس مجسم',
      customRender(root) {
        const ORGANS = [
          { name: 'القلب (Heart)', en: 'Human Heart Anatomy', id: 'a70c0c478ed14b19b6c7a7c18c34c543' },
          { name: 'الدماغ (Brain)', en: 'Human Brain Anatomy', id: '36870e0970f044a8957b0af3a18030eb' },
          { name: 'الرئتان (Lungs)', en: 'Human Lungs Anatomy', id: 'ce09f4099a68467880f46e61eb9a3531' },
          { name: 'الجمجمة (Skull)', en: 'Human Skull Anatomy', id: '1a9db900738d44298b0bc59f68123393' },
          { name: 'الكلية (Kidney)', en: 'Human Kidney Anatomy', id: '0e1d1a38c6e04252a743b2a5473802f7' }
        ];
        let active = ORGANS[0];
        root.innerHTML = `
          <div class="ext-pill-bar" id="a3dChips"></div>
          <div class="a3d-frame"><iframe id="a3dIframe" allow="autoplay; fullscreen; xr-spatial-tracking" allowfullscreen></iframe></div>
          <div class="toolbar-actions"><button id="a3dExplain" class="btn-primary"><i class="fa-solid fa-book-medical"></i> شرح تشريحي وسريري لهذا العضو</button></div>
          <div id="a3dOut"></div>`;

        const loadOrgan = o => {
          active = o;
          root.querySelector('#a3dIframe').src = `https://sketchfab.com/models/${o.id}/embed?autostart=1&ui_theme=dark`;
          root.querySelectorAll('#a3dChips .ext-chip').forEach(c => c.classList.toggle('active', c.dataset.id === o.id));
        };
        const chips = root.querySelector('#a3dChips');
        ORGANS.forEach(o => {
          const b = document.createElement('button');
          b.className = 'ext-chip'; b.dataset.id = o.id; b.textContent = o.name;
          b.onclick = () => loadOrgan(o);
          chips.appendChild(b);
        });
        loadOrgan(ORGANS[0]);

        root.querySelector('#a3dExplain').onclick = async () => {
          const btn = root.querySelector('#a3dExplain'), out = root.querySelector('#a3dOut');
          btn.disabled = true; btn.innerHTML = '<span class="loading-spinner"></span> جارٍ إعداد الشرح...';
          try {
            const res = await askAI('أنت أستاذ تشريح سريري. اشرح العضو: البنية، العلاقات المجاورة، التروية والتعصيب، وأهم الإصابات السريرية في جدول منظم.', active.en);
            renderMDOut(out, res, 'mednerd-anatomy3d');
          } catch (e) { out.innerHTML = `<div class="error-alert">${esc(e.message)}</div>`; }
          finally { btn.disabled = false; btn.innerHTML = '<i class="fa-solid fa-book-medical"></i> شرح تشريحي وسريري لهذا العضو'; }
        };
      }
    },

    /* 7. ABG Analyzer — محلل غازات الدم الشرياني */
    {
      id: 'ext_abg', category: 'clinical', name: 'ABG Analyzer', icon: 'fa-lungs', badge: 'سريري',
      desc: 'تحليل فوري لغازات الدم الشرياني مع حساب فجوة الأنيونات (Anion Gap) ومعادلة وينتر والتشخيص التفريقي.',
      keywords: 'abg acid base ph paco2 hco3 anion gap غازات الدم حماض قلاء',
      customRender(root) {
        root.innerHTML = `
          <div class="form-row">
            <div><label class="form-label">pH (7.35 - 7.45):</label><input id="abgPh" type="number" step="0.01" class="form-input" placeholder="7.28"></div>
            <div><label class="form-label">PaCO2 (35 - 45 mmHg):</label><input id="abgCo2" type="number" class="form-input" placeholder="28"></div>
            <div><label class="form-label">HCO3 (22 - 26 mEq/L):</label><input id="abgHco3" type="number" class="form-input" placeholder="13"></div>
          </div>
          <div class="form-row">
            <div><label class="form-label">Na+ (اختياري):</label><input id="abgNa" type="number" class="form-input" placeholder="140"></div>
            <div><label class="form-label">Cl- (اختياري):</label><input id="abgCl" type="number" class="form-input" placeholder="102"></div>
            <div><label class="form-label">السياق السريري (اختياري):</label><input id="abgCtx" class="form-input" placeholder="مثال: مريض سكري مع إقياء"></div>
          </div>
          <div class="toolbar-actions"><button id="abgRun" class="btn-primary"><i class="fa-solid fa-calculator"></i> تحليل ABG بالكامل</button></div>
          <div id="abgQuick"></div><div id="abgOut"></div>`;

        root.querySelector('#abgRun').onclick = async () => {
          const ph = parseFloat(root.querySelector('#abgPh').value);
          const co2 = parseFloat(root.querySelector('#abgCo2').value);
          const hco3 = parseFloat(root.querySelector('#abgHco3').value);
          const na = parseFloat(root.querySelector('#abgNa').value);
          const cl = parseFloat(root.querySelector('#abgCl').value);
          const ctx = root.querySelector('#abgCtx').value.trim();
          if (isNaN(ph) || isNaN(co2) || isNaN(hco3)) {
            root.querySelector('#abgOut').innerHTML = '<div class="error-alert">أدخل قيم pH و PaCO2 و HCO3 أولاً.</div>'; return;
          }
          const ag = (!isNaN(na) && !isNaN(cl)) ? (na - (cl + hco3)).toFixed(1) : 'غير محسوب';
          const winter = (1.5 * hco3 + 8).toFixed(1);
          root.querySelector('#abgQuick').innerHTML = `
            <div class="ext-kpi-grid">
              <div class="ext-kpi"><div class="ext-kpi-val">${ph}</div><div class="ext-kpi-lbl">pH</div></div>
              <div class="ext-kpi"><div class="ext-kpi-val">${ag}</div><div class="ext-kpi-lbl">Anion Gap</div></div>
              <div class="ext-kpi"><div class="ext-kpi-val">${winter} ± 2</div><div class="ext-kpi-lbl">Winter's PaCO2</div></div>
            </div>`;
          const btn = root.querySelector('#abgRun');
          btn.disabled = true; btn.innerHTML = '<span class="loading-spinner"></span> جارٍ التحليل...';
          try {
            const res = await askAI('أنت أستاذ عناية مركزة. حلل غازات الدم الشرياني خطوة بخطوة: الاضطراب الأولي، المعاوضة (معادلة وينتر)، فجوة الأنيونات (MUDPILES / HARDUP)، والاضطراب المختلط إن وُجد، والتشخيص التفريقي والتدبير.', `pH=${ph}, PaCO2=${co2}, HCO3=${hco3}, Na=${na || 'N/A'}, Cl=${cl || 'N/A'}, Context=${ctx}`);
            renderMDOut(root.querySelector('#abgOut'), res, 'mednerd-abg');
          } catch (e) { root.querySelector('#abgOut').innerHTML = `<div class="error-alert">${esc(e.message)}</div>`; }
          finally { btn.disabled = false; btn.innerHTML = '<i class="fa-solid fa-calculator"></i> تحليل ABG بالكامل'; }
        };
      }
    },

    /* 8. ECG Tutor — مدرس تخطيط القلب بالرسم الحي */
    {
      id: 'ext_ecg_tutor', category: 'science', name: 'ECG Live Tutor', icon: 'fa-wave-square', badge: 'تخطيط حي',
      desc: 'رسم حي لنظم القلب المرضية (Sinus, AFib, VTach, STEMI) مع شرح الآلية ومعايير التشخيص.',
      keywords: 'ecg rhythm tutor live afib vtach stemi تخطيط قلب حي نظم',
      customRender(root) {
        const RHYTHMS = ['Normal Sinus Rhythm', 'Atrial Fibrillation (AFib)', 'Ventricular Tachycardia (VTach)', 'Anterior STEMI (ST Elevation)'];
        let current = RHYTHMS[0];
        root.innerHTML = `
          <div class="ext-pill-bar" id="ecgChips"></div>
          <canvas id="ecgCv" class="ecg-cv" width="820" height="200"></canvas>
          <div class="toolbar-actions"><button id="ecgExplain" class="btn-primary"><i class="fa-solid fa-heart-pulse"></i> شرح معايير هذا النظم وتدبيره</button></div>
          <div id="ecgOut"></div>`;

        const drawWave = type => {
          current = type;
          root.querySelectorAll('#ecgChips .ext-chip').forEach(c => c.classList.toggle('active', c.dataset.r === type));
          const cv = root.querySelector('#ecgCv'), ctx = cv.getContext('2d');
          ctx.clearRect(0, 0, cv.width, cv.height);
          ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 2.4; ctx.beginPath();
          const mid = 115;
          for (let x = 0; x < cv.width; x++) {
            let y = mid;
            if (type.includes('VTach')) {
              y = mid - Math.sin(x * 0.14) * 58;
            } else if (type.includes('AFib')) {
              const p = x % 115;
              y = mid + Math.sin(x * 0.7) * 4;
              if (p > 40 && p < 46) y = mid - 65;
              else if (p >= 46 && p < 52) y = mid + 18;
            } else if (type.includes('STEMI')) {
              const p = x % 140;
              if (p > 20 && p < 34) y = mid - Math.sin((p - 20) / 14 * Math.PI) * 12;
              else if (p >= 45 && p < 50) y = mid + 10;
              else if (p >= 50 && p < 56) y = mid - 68;
              else if (p >= 56 && p < 88) y = mid - 26; // ST elevation tombstone
              else if (p >= 88 && p < 105) y = mid - Math.cos((p - 88) / 17 * Math.PI / 2) * 26;
            } else {
              const p = x % 140;
              if (p > 20 && p < 34) y = mid - Math.sin((p - 20) / 14 * Math.PI) * 12;
              else if (p >= 45 && p < 49) y = mid + 10;
              else if (p >= 49 && p < 55) y = mid - 68;
              else if (p >= 55 && p < 60) y = mid + 18;
              else if (p >= 78 && p < 102) y = mid - Math.sin((p - 78) / 24 * Math.PI) * 20;
            }
            if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
          }
          ctx.stroke();
        };

        const chips = root.querySelector('#ecgChips');
        RHYTHMS.forEach(r => {
          const b = document.createElement('button');
          b.className = 'ext-chip'; b.dataset.r = r; b.textContent = r;
          b.onclick = () => drawWave(r);
          chips.appendChild(b);
        });
        drawWave(RHYTHMS[0]);

        root.querySelector('#ecgExplain').onclick = async () => {
          const btn = root.querySelector('#ecgExplain'), out = root.querySelector('#ecgOut');
          btn.disabled = true; btn.innerHTML = '<span class="loading-spinner"></span> جارٍ التحليل...';
          try {
            const res = await askAI('أنت أستاذ قلبية. اشرح النظم: معايير التشخيص على التخطيط، الأسباب، الأعراض، خطة التدبير الإسعافي (ACLS)، واللآلئ الامتحانية.', current);
            renderMDOut(out, res, 'mednerd-ecg-tutor');
          } catch (e) { out.innerHTML = `<div class="error-alert">${esc(e.message)}</div>`; }
          finally { btn.disabled = false; btn.innerHTML = '<i class="fa-solid fa-heart-pulse"></i> شرح معايير هذا النظم وتدبيره'; }
        };
      }
    },

    /* 9. MedPlanner — مخطط الدراسة الذكي */
    {
      id: 'ext_planner', category: 'study', name: 'MedPlanner', icon: 'fa-calendar-check', badge: 'تخطيط',
      desc: 'بناء جدول دراسي يومي مخصص لامتحاناتك الطبية مع حفظ المهام وتتبع الإنجاز.',
      keywords: 'planner schedule study plan جدول دراسي خطة تنظيم وقت',
      customRender(root) {
        const KEY = 'mednerd_planner_tasks';
        let tasks = [];
        try { tasks = JSON.parse(localStorage.getItem(KEY) || '[]'); } catch (_) {}
        const save = () => { try { localStorage.setItem(KEY, JSON.stringify(tasks)); } catch (_) {} };

        root.innerHTML = `
          <div class="form-row">
            <div><label class="form-label">المواد أو المواضيع:</label><input id="mpSubs" class="form-input" placeholder="مثال: تشريح، فيزيولوجيا، كيمياء حيوية"></div>
            <div><label class="form-label">عدد الأيام:</label><input id="mpDays" type="number" class="form-input" value="7" min="1" max="30"></div>
          </div>
          <div class="toolbar-actions">
            <button id="mpGen" class="btn-primary"><i class="fa-solid fa-wand-magic-sparkles"></i> إنشاء خطة دراسية</button>
            <button id="mpClear" class="btn-secondary">مسح الجدول</button>
          </div>
          <div id="mpList" style="margin-top:14px;"></div>`;

        const draw = () => {
          const host = root.querySelector('#mpList');
          if (!tasks.length) { host.innerHTML = '<div style="color:var(--muted-text);font-size:13.5px;">لا توجد مهام مجدولة حالياً.</div>'; return; }
          host.innerHTML = tasks.map((t, i) => `
            <div class="ext-box" style="padding:12px 16px;margin-top:8px;display:flex;align-items:center;justify-content:space-between;gap:10px;${t.done ? 'opacity:.6;text-decoration:line-through;' : ''}">
              <label style="display:flex;align-items:center;gap:10px;cursor:pointer;font-weight:700;font-size:14px;">
                <input type="checkbox" data-i="${i}" ${t.done ? 'checked' : ''} style="width:17px;height:17px;accent-color:var(--petrol);">
                <span><b>${esc(t.day)}:</b> ${esc(t.task)}</span>
              </label>
            </div>`).join('');
          host.querySelectorAll('input[type=checkbox]').forEach(cb => {
            cb.onchange = () => { tasks[+cb.dataset.i].done = cb.checked; save(); if (cb.checked) saveStat('tasksDone'); draw(); };
          });
        };
        draw();

        root.querySelector('#mpClear').onclick = () => { tasks = []; save(); draw(); };
        root.querySelector('#mpGen').onclick = async () => {
          const subs = root.querySelector('#mpSubs').value.trim(), days = root.querySelector('#mpDays').value;
          if (!subs) return;
          const btn = root.querySelector('#mpGen');
          btn.disabled = true; btn.innerHTML = '<span class="loading-spinner"></span> جارٍ بناء الجدول...';
          try {
            const raw = await askAI(`صمّم خطة دراسية عملية لمدة ${days} أيام للمواد التالية. أخرج JSON فقط: {"tasks":[{"day":"اليوم 1","task":"المهمة الدراسية المركزة"}]}`, subs);
            tasks = (parseJSON(raw).tasks || []).map(x => ({ ...x, done: false }));
            save(); draw();
          } catch (e) { root.querySelector('#mpList').innerHTML = `<div class="error-alert">${esc(e.message)}</div>`; }
          finally { btn.disabled = false; btn.innerHTML = '<i class="fa-solid fa-wand-magic-sparkles"></i> إنشاء خطة دراسية'; }
        };
      }
    },

    /* 10. MedProgress — لوحة الأداء الأكاديمي */
    {
      id: 'ext_progress', category: 'study', name: 'MedProgress', icon: 'fa-chart-line', badge: 'إحصائيات',
      desc: 'لوحة متابعة إنجازاتك في المنصة (الامتحانات، البطاقات، الدروس، الخرائط) مع توصيات ذكية.',
      keywords: 'progress stats analytics dashboard تقدم اداء احصائيات',
      customRender(root) {
        let st = {};
        try { st = JSON.parse(localStorage.getItem('mednerd_ext_stats') || '{}'); } catch (_) {}
        root.innerHTML = `
          <div class="ext-kpi-grid">
            <div class="ext-kpi"><div class="ext-kpi-val">${st.exams || 0}</div><div class="ext-kpi-lbl">امتحانات مكتملة</div></div>
            <div class="ext-kpi"><div class="ext-kpi-val">${st.flashcards || 0}</div><div class="ext-kpi-lbl">بطاقات مُتقنة</div></div>
            <div class="ext-kpi"><div class="ext-kpi-val">${st.tutorLessons || 0}</div><div class="ext-kpi-lbl">دروس سبورة</div></div>
            <div class="ext-kpi"><div class="ext-kpi-val">${st.mindmaps || 0}</div><div class="ext-kpi-lbl">خرائط ذهنية</div></div>
            <div class="ext-kpi"><div class="ext-kpi-val">${st.tasksDone || 0}</div><div class="ext-kpi-lbl">مهام منجزة</div></div>
          </div>
          <div class="toolbar-actions"><button id="prReset" class="btn-secondary">تصفير الإحصائيات</button></div>`;
        root.querySelector('#prReset').onclick = () => { localStorage.removeItem('mednerd_ext_stats'); this.customRender(root); };
      }
    },

    /* 11. Study Room — غرفة الدراسة ومؤقت بومودورو */
    {
      id: 'ext_studyroom', category: 'study', name: 'Focus Study Room', icon: 'fa-users-rectangle', badge: 'غرفة دراسة',
      desc: 'غرفة تركيز بمؤقت بومودورو (25/50 دقيقة) مع قائمة أهداف الجلسة ورابط دعوة للزملاء.',
      keywords: 'study room pomodoro timer focus غرفة دراسة بومودورو تركيز',
      customRender(root) {
        let tId = null, sec = 25 * 60;
        const code = sessionStorage.getItem('mednerd_pending_room') || ('MN-' + Math.random().toString(36).slice(2, 6).toUpperCase());
        root.innerHTML = `
          <div class="ext-box" style="text-align:center;">
            <div style="font-size:13px;font-weight:700;color:var(--muted-text);margin-bottom:6px;">رمز الغرفة: <b style="color:var(--petrol);" dir="ltr">${code}</b></div>
            <div id="srClock" style="font-size:52px;font-weight:800;font-family:Inter,monospace;color:var(--petrol);margin:10px 0;" dir="ltr">25:00</div>
            <div class="toolbar-actions" style="justify-content:center;">
              <button id="srStart" class="btn-primary"><i class="fa-solid fa-play"></i> ابدأ التركيز</button>
              <button id="srStop" class="btn-secondary">إيقاف</button>
              <button id="sr25" class="btn-secondary">25 د</button>
              <button id="sr50" class="btn-secondary">50 د</button>
            </div>
          </div>`;
        const upd = () => { const el = root.querySelector('#srClock'); if (el) el.textContent = `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`; };
        root.querySelector('#sr25').onclick = () => { clearInterval(tId); sec = 25 * 60; upd(); };
        root.querySelector('#sr50').onclick = () => { clearInterval(tId); sec = 50 * 60; upd(); };
        root.querySelector('#srStop').onclick = () => clearInterval(tId);
        root.querySelector('#srStart').onclick = () => { clearInterval(tId); tId = setInterval(() => { if (sec > 0) { sec--; upd(); } else clearInterval(tId); }, 1000); };
      }
    },

    /* 12. Voice Clinical Patient — المريض السريري الصوتي */
    {
      id: 'ext_voice_patient', category: 'clinical', name: 'Voice Clinical Patient', icon: 'fa-headset', badge: 'مريض صوتي',
      desc: 'مقابلة مريض افتراضي بالتحدث المباشر عبر الميكروفون والاستماع لإجاباته الصوتية.',
      keywords: 'voice patient speak interview مريض صوتي محادثة صوتية سريري',
      customRender(root) {
        let hist = [], rec = null;
        root.innerHTML = `
          <div class="form-group"><label class="form-label">الشكوى الرئيسية:</label><input id="vpComp" class="form-input" value="ضيق نفس حاد وألم صدري جنبي"></div>
          <div class="ext-box" style="text-align:center;">
            <button id="vpMic" class="rec-btn"><i class="fa-solid fa-microphone"></i></button>
            <div id="vpSt" style="margin-top:8px;font-size:13px;font-weight:700;color:var(--muted-text);">اضغط وتحدث بسؤالك للمريض</div>
          </div>
          <div id="vpLog" class="chat-container" style="margin-top:12px;"></div>`;

        const addMsg = (role, txt) => {
          const d = document.createElement('div');
          d.className = 'chat-bubble ' + (role === 'user' ? 'user' : 'patient');
          d.textContent = txt;
          const log = root.querySelector('#vpLog');
          log.appendChild(d); log.scrollTop = log.scrollHeight;
        };
        const speak = txt => { try { window.speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(txt); u.lang = 'ar-SA'; window.speechSynthesis.speak(u); } catch (_) {} };

        root.querySelector('#vpMic').onclick = () => {
          const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
          if (!SR) { root.querySelector('#vpSt').textContent = 'المتصفح لا يدعم التحدث الصوتي.'; return; }
          if (rec) { rec.stop(); rec = null; root.querySelector('#vpMic').classList.remove('live'); return; }
          rec = new SR(); rec.lang = 'ar-SA';
          rec.onresult = async e => {
            const q = e.results[0][0].transcript;
            root.querySelector('#vpMic').classList.remove('live'); rec = null;
            addMsg('user', q);
            if (!hist.length) hist.push({ role: 'user', parts: [{ text: `أنت مريض تشكو من: ${root.querySelector('#vpComp').value}. أجب باختصار بلسان المريض فقط.` }] });
            hist.push({ role: 'user', parts: [{ text: q }] });
            try {
              const rep = await window.callGeminiAPI({ systemInstruction: 'تقمص دور مريض واقعي وأجب بجملتين طبيعيتين فقط.', contents: hist });
              hist.push({ role: 'model', parts: [{ text: rep }] });
              addMsg('patient', rep); speak(rep);
            } catch (err) { addMsg('patient', err.message); }
          };
          rec.start(); root.querySelector('#vpMic').classList.add('live');
          root.querySelector('#vpSt').textContent = 'استمع إليك...';
        };
      }
    },

    /* الأدوات 13 - 18 (نماذج أكاديمية فائقة القوة عبر محرك index.html) */
    {
      id: 'ext_feynman_eng', category: 'study', name: 'FeynmanMed Evaluator', icon: 'fa-award', badge: 'تقييم فهم',
      desc: 'اشرح المفهوم الطبي بأسلوبك الخاص واحصل على تقييم دقيق من 100 وتصحيح للفجوات العلمية.',
      keywords: 'feynman evaluator score understanding تقييم شرحي فهم',
      btn: ['fa-check-double', 'قيّم شرحي العلمي'], loading: 'جارٍ تقييم الفهم...',
      fields: [
        { id: 'fe_topic', type: 'text', label: 'المفهوم الطبي:', ph: 'مثال: Frank-Starling Mechanism' },
        { id: 'fe_exp', type: 'textarea', rows: 5, label: 'اكتب شرحك الخاص هنا:', ph: 'اشرحه كما لو كنت تشرحه لزميلك...' }
      ],
      validate: v => (!v.fe_topic || !v.fe_exp) && 'أدخل المفهوم وشرحك أولاً.',
      async prep(v) { return { system: 'أنت ممتحن أكاديمي. قيّم شرح الطالب بجدول درجات من 100 (الدقة العلمية، البساطة والوضوح، اكتمال الآلية، الربط السريري)، ثم حدّد الفجوات العلمية وصحّحها.' + PRO_RULE, parts: [{ text: `المفهوم: ${v.fe_topic}\nشرح الطالب:\n${v.fe_exp}` }] }; }
    },
    {
      id: 'ext_ddx', category: 'clinical', name: 'DDx Matrix Trainer', icon: 'fa-stethoscope', badge: 'تشخيص تفريقي',
      desc: 'بناء مصفوفة التشخيص التفريقي (الأكثر احتمالاً، الأخطر، الفحوص الحاسمة، والخطوة التالية).',
      keywords: 'ddx differential diagnosis matrix تشخيص تفريقي مصفوفة',
      btn: ['fa-magnifying-glass-plus', 'بناء مصفوفة التشخيص'], loading: 'جارٍ بناء المصفوفة...',
      fields: [{ id: 'ddx_in', type: 'textarea', rows: 5, label: 'القصة السريرية والأعراض:', ph: 'أدخل العمر، الجنس، الشكوى، العلامات الحيوية...' }],
      validate: v => !v.ddx_in && 'أدخل معطيات الحالة أولاً.',
      async prep(v) { return { system: 'أنت أستاذ طب باطني. أنشئ مصفوفة تشخيص تفريقي في جدول: (التشخيص | الفئة: الأكثر احتمالاً / يجب عدم تفويته Must-Not-Miss | العلامات المميّزة | الفحص الذهبي المؤكّد | الخطوة الإسعافية الأولى).' + PRO_RULE, parts: [{ text: v.ddx_in }] }; }
    },
    {
      id: 'ext_labpanel', category: 'science', name: 'Lab Panel Interpreter', icon: 'fa-vials', badge: 'لوحات مخبرية',
      desc: 'تفسير متكامل للوحات التحاليل الكاملة (CBC, CMP, LFTs, Coags) واكتشاف الأنماط المرضية.',
      keywords: 'lab panel cbc lft cmp تحاليل شاملة لوحة مخبرية',
      btn: ['fa-flask', 'تفسير اللوحة المخبرية'], loading: 'جارٍ تفسير النتائج...',
      fields: [{ id: 'lp_in', type: 'textarea', rows: 6, label: 'ألصق نتائج التحاليل المخبرية:', ph: 'مثال: Hb 9.2, MCV 70, WBC 14000, Plt 450000, Ferritin 8...' }],
      validate: v => !v.lp_in && 'أدخل نتائج التحاليل أولاً.',
      async prep(v) { return { system: 'أنت أستاذ طب مخبري وباطني. فسّر اللوحة المخبرية كاملة: 1) جدول القيم الشاذة ودلالتها 2) النمط المرضي الجامع (Pattern Recognition) 3) التشخيص التفريقي المرتب 4) الفحوص التأكيدية التالية.' + PRO_RULE, parts: [{ text: v.lp_in }] }; }
    },
    {
      id: 'ext_drugs', category: 'clinical', name: 'Drug Interaction Checker', icon: 'fa-pills', badge: 'دوائيات',
      desc: 'فحص التداخلات الدوائية (الحركية والديناميكية) مع تصنيف الخطورة واقتراح البدائل الآمنة.',
      keywords: 'drug interaction pharmacology ادوية تداخلات دوائية صيدلة',
      btn: ['fa-shield-virus', 'فحص التداخلات الدوائية'], loading: 'جارٍ فحص التداخلات...',
      fields: [{ id: 'dr_in', type: 'textarea', rows: 4, label: 'قائمة الأدوية (دواء في كل سطر أو مفصولة بفاصلة):', ph: 'مثال: Warfarin, Amiodarone, Aspirin, Omeprazole' }],
      validate: v => !v.dr_in && 'أدخل دواءين على الأقل.',
      async prep(v) { return { system: 'أنت أستاذ علم الأدوية السريري. افحص جميع التداخلات بين الأدوية المذكورة في جدول: (الدواءان | درجة الخطورة: Major/Moderate/Minor | الآلية الدوائية PK/PD | التأثير السريري | البديل الآمن أو التدبير).' + PRO_RULE, parts: [{ text: v.dr_in }] }; }
    },
    {
      id: 'ext_research', category: 'science', name: 'Research Lab & PubMed', icon: 'fa-microscope', badge: 'بحث علمي',
      desc: 'صياغة سؤال البحث بنمط PICO وبناء استعلامات PubMed MeSH وتصميم المنهجية البحثية.',
      keywords: 'research pubmed pico mesh بحث علمي منهجية مقالة',
      btn: ['fa-book-open-reader', 'بناء خطة البحث و PubMed'], loading: 'جارٍ إعداد الخطة البحثية...',
      fields: [{ id: 'rs_in', type: 'textarea', rows: 4, label: 'فكرة البحث الطبي أو السؤال السريري:', ph: 'مثال: فعالية SGLT2 inhibitors في فشل القلب غير السكري' }],
      validate: v => !v.rs_in && 'أدخل فكرة البحث أولاً.',
      async prep(v) { return { system: 'أنت أستاذ منهجية بحث طبي (Evidence-Based Medicine). قدّم: 1) صياغة سؤال البحث بصيغة PICO 2) استعلام بحث احترافي جاهز لـ PubMed باستخدام MeSH Terms 3) أفضل تصميم دراسي مقترح ومعايير الإدخال والاستبعاد.' + PRO_RULE, parts: [{ text: v.rs_in }] }; }
    },
    {
      id: 'ext_medexam_sys', category: 'exam', name: 'OSCE & Oral Viva Coach', icon: 'fa-user-tie', badge: 'شفوي وعملي',
      desc: 'محاكاة امتحان شفوي (Oral Viva) مع ممتحن جامعي يطرح أسئلة متدرجة ويقيّم إجاباتك.',
      keywords: 'viva oral exam امتحان شفوي مقابلة ممتحن',
      btn: ['fa-comments', 'ابدأ الامتحان الشفوي'], loading: 'جارٍ تجهيز الممتحن...',
      fields: [{ id: 'vv_in', type: 'text', label: 'المادة أو الموضوع للامتحان الشفوي:', ph: 'مثال: الجراحة البطنية — التهاب المرارة الحاد' }],
      validate: v => !v.vv_in && 'أدخل موضوع الامتحان الشفوي.',
      async prep(v) { return { system: 'أنت رئيس لجنة امتحان شفوي طبي (Oral Viva). ضع 6 أسئلة شفوية متدرجة من الأساسي إلى المتقدم حول الموضوع، متبوعة بالإجابة النموذجية المختصرة التي تضمن العلامة الكاملة أمام اللجنة.' + PRO_RULE, parts: [{ text: v.vv_in }] }; }
    }
  ];

  /* ============ 4. ربط الأدوات مع نواة index.html ============ */
  function registerExtensions() {
    if (!Array.isArray(window.TOOLS)) return;

    // إضافة الأدوات الـ 18 دون تكرار
    EXT_TOOLS.forEach(t => {
      if (!window.TOOLS.some(x => x.id === t.id)) window.TOOLS.push(t);
    });

    // توسيع دالة فتح مساحة العمل لدعم الأدوات التفاعلية المخصصة
    if (typeof window.openToolWorkspace === 'function' && !window._mednerdOrigOpen) {
      window._mednerdOrigOpen = window.openToolWorkspace;
      window.openToolWorkspace = function (toolId) {
        const tool = window.TOOLS.find(t => t.id === toolId);
        if (tool && typeof tool.customRender === 'function') {
          if (typeof window.stopOsceTimer === 'function') window.stopOsceTimer();
          if (window.APP_STATE) window.APP_STATE.activeToolId = toolId;
          const titleEl = document.getElementById('modalToolTitle');
          const subEl = document.getElementById('modalToolSubtitle');
          const bodyEl = document.getElementById('workspaceBodyContent');
          const modalEl = document.getElementById('workspaceModal');
          if (titleEl) titleEl.textContent = tool.name;
          if (subEl) subEl.textContent = tool.desc;
          if (bodyEl) { bodyEl.innerHTML = ''; tool.customRender(bodyEl); }
          if (modalEl) modalEl.style.display = 'flex';
          if (typeof window.updateBodyScrollLock === 'function') window.updateBodyScrollLock();
          return;
        }
        return window._mednerdOrigOpen(toolId);
      };
    }

    // تحديث عداد الأدوات وإعادة رسم الشبكة فوراً
    const allPill = document.getElementById('allPill');
    if (allPill) {
      const isEn = document.documentElement.lang === 'en';
      allPill.textContent = (isEn ? 'All tools (' : 'جميع الأدوات (') + window.TOOLS.length + ')';
    }
    if (typeof window.filterTools === 'function') window.filterTools();
    else if (typeof window.renderTools === 'function') window.renderTools(window.TOOLS);
  }

  if (document.readyState === 'loading') {
    window.addEventListener('DOMContentLoaded', registerExtensions);
  } else {
    registerExtensions();
  }
})();
