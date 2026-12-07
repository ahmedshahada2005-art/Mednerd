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
        "position:fixed;bottom:14px;left:14px;z-index:9999;display:flex;align-items:center;gap:8px;background:var(--white,#ffffff);color:var(--dark-text,#0f172a);padding:6px 12px;border-radius:12px;font-size:12px;font-family:Cairo,Inter,sans-serif;border:1px solid var(--border-color,#e2e8f0);box-shadow:0 8px 24px rgba(15,23,42,0.14);";
      var safeName = String(auth.name || auth.email || "").replace(/[<>]/g, "");
      bar.innerHTML =
        '<span style="font-weight:800;color:var(--petrol,#0f4c81);"><i class="fa-solid fa-user-doctor" style="margin-inline-end:5px;"></i>' +
        safeName +
        "</span>" +
        '<button type="button" onclick="localStorage.removeItem(\'mednerd_auth_user\');location.replace(\'login.html\');" style="background:var(--danger,#be123c);color:#fff;border:none;border-radius:8px;padding:4px 10px;cursor:pointer;font-weight:700;font-size:11px;font-family:inherit;">خروج</button>';
      document.body.appendChild(bar);
    });
  } catch (e) {
    window.location.replace("login.html");
  }
})();

/* ============================================================================
   MEDNERD — ADVANCED MEDICAL SUITE v5.0 (PRO COMPLETE EDITION — 18 TOOLS)
   ============================================================================ */
(function () {
  'use strict';
  if (window.MEDNERD_EXT_LOADED) return;
  window.MEDNERD_EXT_LOADED = true;

  const PRO_RULE = `
معيار الجودة الأكاديمية (إلزامي):
- قدّم محتوى طبياً بمستوى المراجع العالمية (USMLE / AMBOSS / Harrison's / UpToDate) يغني الطالب عن البحث المتفرق.
- استخدم هيكلة واضحة: عناوين، جداول مقارنة (Markdown Tables)، قوائم مرقمة، ولآلئ امتحانية (High-Yield Pearls).
- اكتب بلغة عربية طبية رصينة مع إبقاء المصطلحات الطبية الأساسية بالإنجليزية بين قوسين.
- ادخل في صلب العلم مباشرة دون أي مقدمات إنشائية أو تحذيرات.`;

  /* ============ 1. نظام التنظيف التلقائي للمؤقتات والصوت والرسوم ============ */
  const cleanups = new Set();
  const addCleanup = fn => { if (typeof fn === 'function') cleanups.add(fn); };
  const runCleanups = () => {
    cleanups.forEach(fn => { try { fn(); } catch (_) {} });
    cleanups.clear();
    try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (_) {}
  };

  /* ============ 2. التنسيقات الموحدة بالهوية العالمية ============ */
  const style = document.createElement('style');
  style.id = 'mednerd-ext-styles';
  style.textContent = `
    .ext-box{background:var(--white);border:1px solid var(--border-color);border-radius:14px;padding:18px;margin-top:14px}
    .ext-kpi-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(125px,1fr));gap:10px;margin:12px 0}
    .ext-kpi{background:var(--bg-main);border:1px solid var(--border-color);border-radius:12px;padding:12px;text-align:center}
    .ext-kpi-val{font-size:21px;font-weight:800;color:var(--petrol)}
    .ext-kpi-lbl{font-size:11.5px;color:var(--muted-text);font-weight:700;margin-top:2px}
    .ext-pill-bar{display:flex;gap:7px;flex-wrap:wrap;margin-bottom:12px}
    .ext-chip{padding:6px 12px;border-radius:9px;border:1px solid var(--border-color);background:var(--white);color:var(--dark-text);font-size:12.5px;font-weight:700;cursor:pointer;transition:all .15s;display:inline-flex;align-items:center;gap:6px}
    .ext-chip:hover,.ext-chip.active{background:var(--petrol);color:#fff;border-color:var(--petrol)}
    [data-theme="dark"] .ext-chip.active{color:#0b1120}

    /* MedTutor Pro Whiteboard */
    .mt-stage{background:#0b1222;color:#f8fafc;border-radius:16px;border:1.5px solid var(--petrol);overflow:hidden;margin-top:16px;box-shadow:var(--shadow-md)}
    .mt-head{background:#111c33;padding:10px 18px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;border-bottom:1px solid #1e293b;font-size:12.5px;color:#94a3b8}
    .mt-board{padding:24px;min-height:310px;display:flex;flex-direction:column;justify-content:space-between}
    .mt-title{font-size:20px;font-weight:800;color:#38bdf8;margin-bottom:12px}
    .mt-text{font-size:15.5px;line-height:1.95;color:#f1f5f9;white-space:pre-line;min-height:130px}
    .mt-cursor{display:inline-block;width:8px;height:16px;background:#38bdf8;margin-inline-start:4px;vertical-align:middle;animation:mtB .8s infinite}
    @keyframes mtB{0%,49%{opacity:1}50%,100%{opacity:0}}
    .mt-pearl{margin-top:14px;padding:11px 14px;border-radius:10px;background:rgba(45,212,191,.12);border-inline-start:3.5px solid #2dd4bf;color:#ccfbf1;font-size:13.5px;font-weight:600}
    .mt-bar{background:#111c33;padding:10px 16px;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;border-top:1px solid #1e293b}
    .mt-dots{display:flex;gap:6px;align-items:center;flex-wrap:wrap}
    .mt-dot{width:9px;height:9px;border-radius:50%;background:#334155;cursor:pointer;transition:all .2s;border:none}
    .mt-dot.active{width:24px;border-radius:8px;background:#38bdf8}
    .mt-qa-box{background:var(--bg-elevated);border:1px solid var(--border-color);border-radius:12px;padding:14px;margin-top:12px}

    /* MindMap Pro */
    .mm-wrap{position:relative;width:100%;height:520px;background:radial-gradient(circle,var(--border-color) 1px,transparent 1px);background-size:22px 22px;background-color:var(--bg-main);border:1px solid var(--border-color);border-radius:14px;overflow:hidden;margin-top:14px;cursor:grab;touch-action:none}
    .mm-wrap:active{cursor:grabbing}
    .mm-ctrls{position:absolute;top:10px;inset-inline-end:10px;z-index:10;display:flex;gap:6px;flex-wrap:wrap;background:var(--white);padding:6px;border-radius:10px;border:1px solid var(--border-color);box-shadow:var(--shadow-sm)}
    .mm-node-click{cursor:pointer;transition:opacity .15s}
    .mm-node-click:hover{opacity:.85}

    /* Voice Patient Monitor */
    .vp-monitor{background:#0b1120;color:#e2e8f0;border-radius:12px;padding:12px 16px;display:grid;grid-template-columns:repeat(auto-fit,minmax(105px,1fr));gap:8px;margin-bottom:12px;border:1px solid #1e293b;font-family:'Inter',monospace}
    .vp-vital{background:#111827;padding:8px 10px;border-radius:9px;text-align:center;border:1px solid #1e293b}
    .vp-vital-v{font-size:17px;font-weight:800}
    .vp-vital-l{font-size:10.5px;color:#94a3b8;text-transform:uppercase}
    .vp-actions-grid{display:flex;gap:7px;flex-wrap:wrap;margin:10px 0}

    /* MedFlash 3D */
    .mf-stage{perspective:1000px;width:100%;max-width:620px;height:260px;margin:14px auto;cursor:pointer}
    .mf-inner{position:relative;width:100%;height:100%;transition:transform .48s;transform-style:preserve-3d;border-radius:16px;box-shadow:var(--shadow-md);border:1.5px solid var(--petrol);background:var(--white)}
    .mf-inner.flipped{transform:rotateY(180deg)}
    .mf-face{position:absolute;inset:0;backface-visibility:hidden;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:24px;text-align:center;overflow-y:auto}
    .mf-back{transform:rotateY(180deg);background:var(--petrol-soft)}
    .mf-prog{width:100%;height:7px;background:var(--bg-elevated);border-radius:8px;overflow:hidden;margin:10px 0}
    .mf-prog-fill{height:100%;background:var(--petrol);transition:width .3s}

    /* Exam Options & Palette */
    .ex-palette{display:flex;gap:6px;flex-wrap:wrap;margin:10px 0}
    .ex-qnum{width:34px;height:34px;border-radius:8px;border:1px solid var(--border-color);background:var(--white);color:var(--dark-text);font-weight:700;font-size:13px;cursor:pointer;position:relative}
    .ex-qnum.active{border-color:var(--petrol);box-shadow:0 0 0 2px var(--petrol-soft)}
    .ex-qnum.answered{background:var(--petrol);color:#fff;border-color:var(--petrol)}
    .ex-qnum.flagged::after{content:'';position:absolute;top:2px;right:2px;width:7px;height:7px;border-radius:50%;background:#f59e0b}
    .ex-opt{display:flex;align-items:center;justify-content:space-between;gap:10px;width:100%;padding:12px 15px;border:1.5px solid var(--border-color);border-radius:10px;background:var(--white);color:var(--dark-text);cursor:pointer;margin-bottom:8px;text-align:start;font-size:14.5px;transition:all .15s}
    .ex-opt:hover{border-color:var(--petrol);background:var(--petrol-soft)}
    .ex-opt.selected{border-color:var(--petrol);background:var(--petrol-soft);font-weight:700}
    .ex-opt.struck{opacity:.48;text-decoration:line-through}
    .ex-opt.correct{border-color:#0f766e;background:rgba(15,118,110,.14);font-weight:700}
    .ex-opt.wrong{border-color:var(--danger);background:var(--danger-soft)}

    /* Audio & ECG & 3D */
    .rec-btn{width:68px;height:68px;border-radius:50%;border:none;background:var(--petrol);color:#fff;font-size:24px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;box-shadow:0 8px 20px rgba(15,76,129,.25);transition:all .2s}
    .rec-btn.live{background:var(--danger);animation:extP 1.1s infinite}
    @keyframes extP{0%{box-shadow:0 0 0 0 rgba(190,18,60,.45)}70%{box-shadow:0 0 0 16px rgba(190,18,60,0)}100%{box-shadow:0 0 0 0 rgba(190,18,60,0)}}
    .ecg-cv{width:100%;height:215px;background-color:#0b1120;background-image:linear-gradient(rgba(16,185,129,.12) 1px,transparent 1px),linear-gradient(90deg,rgba(16,185,129,.12) 1px,transparent 1px);background-size:18px 18px;border:1.5px solid #1e293b;border-radius:12px;display:block;margin:12px 0}
    .a3d-frame{width:100%;height:440px;border:1px solid var(--border-color);border-radius:14px;background:#0b1120;overflow:hidden;margin-bottom:12px}
    .a3d-frame iframe{width:100%;height:100%;border:none}
    .a3d-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:10px;margin:12px 0;max-height:240px;overflow-y:auto}
    .a3d-card{background:var(--white);border:1px solid var(--border-color);border-radius:10px;overflow:hidden;cursor:pointer;font-size:12px;font-weight:700}
    .a3d-card:hover{border-color:var(--petrol)}
    .a3d-card img{width:100%;height:95px;object-fit:cover;display:block;background:#1e293b}
  `;
  document.head.appendChild(style);

  /* ============ 3. أدوات مساعدة مشتركة ============ */
  const esc = s => (typeof window.escapeHtml === 'function' ? window.escapeHtml(s) : String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])));
  const md = t => (typeof window.renderSafeMarkdown === 'function' ? window.renderSafeMarkdown(t) : '<p>' + esc(t).replace(/\n/g, '<br>') + '</p>');
  const askAI = (sys, userParts, cfg = {}) => window.callGeminiAPI({
    systemInstruction: sys + PRO_RULE,
    contents: [{ role: 'user', parts: Array.isArray(userParts) ? userParts : [{ text: userParts }] }],
    generationConfig: cfg
  });
  const parseJSON = raw => {
    const s = String(raw || '').replace(/```json|```/gi, '').trim();
    const a = s.indexOf('{'), b = s.lastIndexOf('}');
    const a2 = s.indexOf('['), b2 = s.lastIndexOf(']');
    if (a !== -1 && b > a && (a2 === -1 || a < a2)) return JSON.parse(s.slice(a, b + 1));
    if (a2 !== -1 && b2 > a2) return JSON.parse(s.slice(a2, b2 + 1));
    throw new Error('تعذر قراءة البيانات المنظمة. أعد المحاولة.');
  };
  const saveStat = (key, delta = 1) => {
    try {
      const st = JSON.parse(localStorage.getItem('mednerd_ext_stats') || '{}');
      st[key] = (st[key] || 0) + delta;
      const today = new Date().toISOString().slice(0, 10);
      if (st.lastDate !== today) {
        st.streak = (st.streak || 0) + 1;
        st.lastDate = today;
      }
      localStorage.setItem('mednerd_ext_stats', JSON.stringify(st));
    } catch (_) {}
  };
  const renderMDOut = (host, text, name) => {
    host.innerHTML = `<div class="ai-output-box"><div data-notr="1">${md(text)}</div></div>`;
    if (typeof window.addExportBar === 'function') window.addExportBar(host.firstElementChild, text, name || 'mednerd-report');
  };
  const beep = () => {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine'; o.frequency.value = 880; g.gain.value = 0.12;
      o.connect(g); g.connect(ctx.destination); o.start();
      setTimeout(() => { o.stop(); ctx.close(); }, 320);
    } catch (_) {}
  };

  /* ============ 4. الأدوات الـ 18 الاحترافية الكاملة ============ */
  const EXT_TOOLS = [

 /* 1. MedTutor Pro Whiteboard v2 — سبورة رسم وكتابة حية + اختيار الصوت + أقلام تفاعلية */
    {
      id: 'ext_medtutor', category: 'study', name: 'MedTutor Whiteboard', icon: 'fa-chalkboard-user', badge: 'مدرس وسبورة حية',
      desc: 'مدرس طبي يرسم المخططات ويكتب الشرح حيّاً على السبورة مع اختيار الصوت، أقلام رسم يدوية، وأسئلة مباشرة.',
      keywords: 'tutor whiteboard teacher draw voice مدرس سبورة رسم شرح تفاعلي صوت',
      customRender(root) {
        let slides = [], idx = 0, typeTimer = null, drawTimer = null, autoPlay = false, rate = 1.0, topicName = '';
        let voices = [], selectedVoiceURI = '';
        addCleanup(() => { clearInterval(typeTimer); clearInterval(drawTimer); autoPlay = false; });

        root.innerHTML = `
          <div class="form-row">
            <div><label class="form-label">موضوع الدرس الطبي:</label><input id="mtTopic" class="form-input" placeholder="مثال: آلية عمل مدرّات العروة (Loop Diuretics) أو دورة كريبس"></div>
            <div><label class="form-label">عدد الشرائح:</label><select id="mtCount" class="form-select"><option value="5">5 شرائح مركزة</option><option value="7">7 شرائح شاملة</option><option value="10">10 شرائح معمّقة</option></select></div>
            <div><label class="form-label">مستوى الشرح:</label><select id="mtLvl" class="form-select"><option value="طلاب طب — شامل ومتوازن">أكاديمي شامل</option><option value="مبسط جداً مع تشبيهات بصرية">مبسط للمبتدئين</option><option value="متقدم بمستوى USMLE والآليات الجزيئية">متقدم USMLE</option></select></div>
          </div>
          <div class="toolbar-actions">
            <button id="mtStartBtn" class="btn-primary"><i class="fa-solid fa-chalkboard"></i> ابدأ الدرس والرسم على السبورة</button>
          </div>
          <div id="mtArea"></div>`;

        const loadVoices = () => {
          try {
            const all = window.speechSynthesis ? window.speechSynthesis.getVoices() : [];
            voices = all.filter(v => /^(ar|en)/i.test(v.lang)).sort((a, b) => (a.lang.startsWith('ar') ? -1 : 1));
            if (!voices.length) voices = all;
            const sel = root.querySelector('#mtVoiceSel');
            if (sel && voices.length) {
              sel.innerHTML = voices.map(v => `<option value="${esc(v.voiceURI)}" ${v.voiceURI === selectedVoiceURI ? 'selected' : ''}>${esc(v.name)} (${v.lang})</option>`).join('');
              if (!selectedVoiceURI && voices[0]) selectedVoiceURI = voices[0].voiceURI;
            }
          } catch (_) {}
        };
        loadVoices();
        if (window.speechSynthesis) window.speechSynthesis.onvoiceschanged = loadVoices;

        const speak = (txt, onDone) => {
          try {
            window.speechSynthesis.cancel();
            const u = new SpeechSynthesisUtterance(txt);
            const chosen = voices.find(v => v.voiceURI === selectedVoiceURI);
            if (chosen) { u.voice = chosen; u.lang = chosen.lang; }
            else u.lang = /[\u0600-\u06FF]/.test(txt) ? 'ar-SA' : 'en-US';
            u.rate = rate;
            u.onend = () => { if (typeof onDone === 'function') onDone(); };
            window.speechSynthesis.speak(u);
          } catch (_) { if (typeof onDone === 'function') onDone(); }
        };

        // دالة الرسم التلقائي الحيّ على لوح Canvas
        const animateDiagram = (canvas, diagram) => {
          clearInterval(drawTimer);
          const ctx = canvas.getContext('2d');
          const W = canvas.width, H = canvas.height;
          ctx.clearRect(0, 0, W, H);
          ctx.fillStyle = '#0b1222';
          ctx.fillRect(0, 0, W, H);
          // شبكة سبورة خفيفة
          ctx.strokeStyle = 'rgba(148,163,184,0.08)';
          ctx.lineWidth = 1;
          for (let x = 0; x < W; x += 28) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
          for (let y = 0; y < H; y += 28) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }

          const steps = (diagram && Array.isArray(diagram.nodes) && diagram.nodes.length) ? diagram.nodes.slice(0, 5) : [];
          if (!steps.length) return;

          const palette = ['#38bdf8', '#2dd4bf', '#fbbf24', '#f472b6', '#a78bfa'];
          const boxW = Math.min(160, Math.floor((W - 60) / steps.length) - 22);
          const gap = 22;
          const totalW = steps.length * boxW + (steps.length - 1) * gap;
          const startX = (W - totalW) / 2;
          const cy = H / 2;
          let stepIdx = 0;

          const drawNode = i => {
            const item = steps[i];
            const label = typeof item === 'string' ? item : (item.label || '');
            const sub = typeof item === 'object' ? (item.sub || '') : '';
            const col = palette[i % palette.length];
            const x = startX + i * (boxW + gap);
            const y = cy - 42;

            // رسم السهم من العقدة السابقة
            if (i > 0) {
              const prevX = x - gap;
              ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 2.5;
              ctx.beginPath(); ctx.moveTo(prevX + 2, cy); ctx.lineTo(x - 6, cy); ctx.stroke();
              ctx.fillStyle = '#94a3b8';
              ctx.beginPath(); ctx.moveTo(x - 2, cy); ctx.lineTo(x - 10, cy - 6); ctx.lineTo(x - 10, cy + 6); ctx.closePath(); ctx.fill();
            }

            // رسم الصندوق بتأثير الطباشير المضيء
            ctx.save();
            ctx.strokeStyle = col; ctx.fillStyle = 'rgba(15,23,42,0.85)'; ctx.lineWidth = 2.5;
            ctx.beginPath(); ctx.roundRect(x, y, boxW, 84, 12); ctx.fill(); ctx.stroke();

            // رقم الخطوة
            ctx.fillStyle = col;
            ctx.beginPath(); ctx.arc(x + boxW / 2, y, 11, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#0b1222'; ctx.font = 'bold 11px Inter, sans-serif'; ctx.textAlign = 'center';
            ctx.fillText(String(i + 1), x + boxW / 2, y + 4);

            // النص داخل الصندوق
            ctx.fillStyle = '#f8fafc'; ctx.font = 'bold 12.5px Cairo, Inter, sans-serif';
            ctx.fillText(label.slice(0, 20), x + boxW / 2, y + 38);
            if (sub) {
              ctx.fillStyle = '#94a3b8'; ctx.font = '11px Cairo, Inter, sans-serif';
              ctx.fillText(sub.slice(0, 22), x + boxW / 2, y + 60);
            }
            ctx.restore();
          };

          drawNode(0);
          stepIdx = 1;
          drawTimer = setInterval(() => {
            if (stepIdx >= steps.length) { clearInterval(drawTimer); return; }
            drawNode(stepIdx++);
          }, 550);
        };

        const showSlide = i => {
          clearInterval(typeTimer); clearInterval(drawTimer);
          try { window.speechSynthesis.cancel(); } catch (_) {}
          idx = Math.max(0, Math.min(i, slides.length - 1));
          const s = slides[idx];
          const area = root.querySelector('#mtArea');
          area.innerHTML = `
            <div class="mt-stage">
              <div class="mt-head">
                <span><i class="fa-solid fa-chalkboard-user" style="color:#38bdf8;"></i> الشريحة ${idx + 1} / ${slides.length}</span>
                <div class="mt-dots">${slides.map((_, k) => `<button class="mt-dot ${k === idx ? 'active' : ''}" data-k="${k}"></button>`).join('')}</div>
                <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
                  <select id="mtVoiceSel" style="max-width:170px;background:#0f172a;color:#e2e8f0;border:1px solid #334155;border-radius:6px;padding:3px 6px;font-size:11.5px;"></select>
                  <select id="mtRate" style="background:#0f172a;color:#e2e8f0;border:1px solid #334155;border-radius:6px;padding:3px 6px;font-size:11.5px;">
                    <option value="0.85" ${rate === 0.85 ? 'selected' : ''}>0.85x</option>
                    <option value="1" ${rate === 1 ? 'selected' : ''}>1.0x</option>
                    <option value="1.25" ${rate === 1.25 ? 'selected' : ''}>1.25x</option>
                    <option value="1.5" ${rate === 1.5 ? 'selected' : ''}>1.5x</option>
                  </select>
                  <button id="mtSavePng" class="btn-secondary" style="padding:4px 9px;font-size:11.5px;background:#1e293b;color:#f8fafc;border-color:#334155;"><i class="fa-solid fa-image"></i> PNG</button>
                </div>
              </div>
              <div class="mt-board">
                <div class="mt-title">${esc(s.title)}</div>
                <div style="position:relative;margin-bottom:12px;">
                  <canvas id="mtCanvas" width="820" height="210" style="width:100%;height:210px;border-radius:12px;border:1px solid #1e293b;cursor:crosshair;touch-action:none;display:block;"></canvas>
                  <div style="display:flex;gap:6px;align-items:center;margin-top:8px;flex-wrap:wrap;">
                    <span style="font-size:11.5px;color:#94a3b8;">قلم السبورة:</span>
                    <button class="mt-pen" data-c="#38bdf8" style="width:20px;height:20px;border-radius:50%;background:#38bdf8;border:2px solid #fff;cursor:pointer;"></button>
                    <button class="mt-pen" data-c="#fbbf24" style="width:20px;height:20px;border-radius:50%;background:#fbbf24;border:2px solid transparent;cursor:pointer;"></button>
                    <button class="mt-pen" data-c="#f43f5e" style="width:20px;height:20px;border-radius:50%;background:#f43f5e;border:2px solid transparent;cursor:pointer;"></button>
                    <button class="mt-pen" data-c="#ffffff" style="width:20px;height:20px;border-radius:50%;background:#ffffff;border:2px solid transparent;cursor:pointer;"></button>
                    <button id="mtRedraw" class="btn-secondary" style="padding:3px 9px;font-size:11px;background:#1e293b;color:#e2e8f0;border-color:#334155;"><i class="fa-solid fa-rotate-right"></i> إعادة الرسم</button>
                  </div>
                </div>
                <div id="mtTyped" class="mt-text"></div>
                ${s.pearl ? `<div class="mt-pearl"><i class="fa-solid fa-star"></i> لؤلؤة امتحانية: ${esc(s.pearl)}</div>` : ''}
              </div>
              <div class="mt-bar">
                <div style="display:flex;gap:8px;flex-wrap:wrap;">
                  <button id="mtPrev" class="btn-secondary" style="padding:7px 14px;" ${idx === 0 ? 'disabled' : ''}>السابق</button>
                  <button id="mtNext" class="btn-primary" style="padding:7px 14px;" ${idx === slides.length - 1 ? 'disabled' : ''}>التالي</button>
                  <button id="mtAuto" class="btn-secondary" style="padding:7px 14px;"><i class="fa-solid ${autoPlay ? 'fa-pause' : 'fa-play'}"></i> ${autoPlay ? 'إيقاف التلقائي' : 'تشغيل تلقائي'}</button>
                </div>
                <div style="display:flex;gap:8px;">
                  <button id="mtSpeak" class="btn-secondary" style="padding:7px 14px;"><i class="fa-solid fa-volume-high"></i> استمع</button>
                  <button id="mtStopAudio" class="btn-secondary" style="padding:7px 12px;"><i class="fa-solid fa-volume-xmark"></i></button>
                </div>
              </div>
            </div>`;

          loadVoices();
          const vSel = area.querySelector('#mtVoiceSel');
          if (vSel) vSel.onchange = e => { selectedVoiceURI = e.target.value; };
          area.querySelector('#mtRate').onchange = e => { rate = parseFloat(e.target.value) || 1; };

          // تشغيل الرسم التلقائي + الرسم اليدوي بالماوس واللمس
          const cv = area.querySelector('#mtCanvas');
          const ctx = cv.getContext('2d');
          animateDiagram(cv, s.diagram);

          let penColor = '#38bdf8', drawing = false;
          area.querySelectorAll('.mt-pen').forEach(b => b.onclick = () => {
            penColor = b.dataset.c;
            area.querySelectorAll('.mt-pen').forEach(x => x.style.borderColor = 'transparent');
            b.style.borderColor = '#fff';
          });
          const getPos = e => {
            const r = cv.getBoundingClientRect();
            const pt = e.touches ? e.touches[0] : e;
            return { x: (pt.clientX - r.left) * (cv.width / r.width), y: (pt.clientY - r.top) * (cv.height / r.height) };
          };
          const startDraw = e => { drawing = true; const p = getPos(e); ctx.beginPath(); ctx.moveTo(p.x, p.y); };
          const moveDraw = e => { if (!drawing) return; const p = getPos(e); ctx.strokeStyle = penColor; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.lineTo(p.x, p.y); ctx.stroke(); };
          const endDraw = () => { drawing = false; };
          cv.addEventListener('mousedown', startDraw); cv.addEventListener('mousemove', moveDraw); window.addEventListener('mouseup', endDraw);
          cv.addEventListener('touchstart', startDraw, { passive: true }); cv.addEventListener('touchmove', moveDraw, { passive: true }); cv.addEventListener('touchend', endDraw);
          addCleanup(() => window.removeEventListener('mouseup', endDraw));

          area.querySelector('#mtRedraw').onclick = () => animateDiagram(cv, s.diagram);
          area.querySelector('#mtSavePng').onclick = () => {
            const a = document.createElement('a'); a.download = `medtutor-slide-${idx + 1}.png`; a.href = cv.toDataURL('image/png'); a.click();
          };

          // الكتابة التدريجية على السبورة
          const el = area.querySelector('#mtTyped');
          const full = String(s.content || '');
          let pos = 0;
          typeTimer = setInterval(() => {
            pos += 3;
            el.innerHTML = esc(full.slice(0, pos)) + (pos < full.length ? '<span class="mt-cursor"></span>' : '');
            if (pos >= full.length) {
              clearInterval(typeTimer);
              if (autoPlay) speak(s.title + '. ' + full, () => { if (autoPlay && idx < slides.length - 1) showSlide(idx + 1); else autoPlay = false; });
            }
          }, 18);

          area.querySelectorAll('.mt-dot').forEach(d => d.onclick = () => { autoPlay = false; showSlide(+d.dataset.k); });
          area.querySelector('#mtPrev').onclick = () => { autoPlay = false; showSlide(idx - 1); };
          area.querySelector('#mtNext').onclick = () => { autoPlay = false; showSlide(idx + 1); };
          area.querySelector('#mtSpeak').onclick = () => speak(s.title + '. ' + full);
          area.querySelector('#mtStopAudio').onclick = () => { autoPlay = false; try { window.speechSynthesis.cancel(); } catch (_) {} };
          area.querySelector('#mtAuto').onclick = () => { autoPlay = !autoPlay; showSlide(idx); };
        };

        root.querySelector('#mtStartBtn').onclick = async () => {
          topicName = root.querySelector('#mtTopic').value.trim();
          const count = root.querySelector('#mtCount').value, lvl = root.querySelector('#mtLvl').value;
          if (!topicName) return;
          const btn = root.querySelector('#mtStartBtn');
          btn.disabled = true; btn.innerHTML = '<span class="loading-spinner"></span> جارٍ تحضير السبورة والمخططات...';
          autoPlay = false;
          try {
            const raw = await askAI(
              `أنت أستاذ طب تشرح وترسم على سبورة تفاعلية (${lvl}). قسّم الدرس إلى ${count} شرائح، ولكل شريحة مخطط رسم من 3 إلى 5 خطوات متسلسلة. أخرج JSON فقط: {"slides":[{"title":"عنوان الشريحة","diagram":{"nodes":[{"label":"خطوة مختصرة","sub":"تفصيل قصير"}]},"content":"شرح منظم في نقاط واضحة (4-6 أسطر)","pearl":"لؤلؤة امتحانية"}]}`,
              `الموضوع: ${topicName}`
            );
            slides = parseJSON(raw).slides || [];
            if (!slides.length) throw new Error('لم يتم توليد شرائح صالحة.');
            saveStat('tutorLessons');
            showSlide(0);
          } catch (e) { root.querySelector('#mtArea').innerHTML = `<div class="error-alert">${esc(e.message)}</div>`; }
          finally { btn.disabled = false; btn.innerHTML = '<i class="fa-solid fa-chalkboard"></i> ابدأ الدرس والرسم على السبورة'; }
        };
      }
    },
    /* 2. MindMap Studio Pro — خرائط ذهنية + حفظ PNG عالي الدقة + لمس + شرح العقد */
    {
      id: 'ext_mindmap', category: 'memory', name: 'MindMap Studio', icon: 'fa-sitemap', badge: 'خرائط ذهنية',
      desc: 'خرائط ذهنية تفاعلية مع حفظ مباشر كصورة PNG عالية الدقة وSVG، دعم اللمس، وشرح فوري لأي فرع عند النقر عليه.',
      keywords: 'mindmap diagram tree png image خريطة ذهنية صورة تشعب مخطط',
      customRender(root) {
        let scale = 1, panX = 0, panY = 0, dragging = false, sx = 0, sy = 0, currentTree = null;

        root.innerHTML = `
          <div class="form-row">
            <div style="grid-column:1/-1;"><label class="form-label">الموضوع الطبي أو نص المحاضرة:</label><textarea id="mmInput" class="form-textarea" rows="3" placeholder="مثال: تصنيف أدوية ارتفاع ضغط الدم (Antihypertensives) أو فقر الدم (Anemia)"></textarea></div>
          </div>
          <div class="toolbar-actions">
            <button id="mmGenBtn" class="btn-primary"><i class="fa-solid fa-diagram-project"></i> بناء الخريطة الذهنية</button>
          </div>
          <div id="mmHost"></div>
          <div id="mmNodeExplain"></div>`;

        const wrapText = (str, maxChars) => {
          const words = String(str || '').trim().split(/\s+/);
          const lines = []; let cur = '';
          words.forEach(w => {
            if ((cur + ' ' + w).trim().length > maxChars && cur) { lines.push(cur); cur = w; }
            else cur = (cur + ' ' + w).trim();
          });
          if (cur) lines.push(cur);
          return lines.slice(0, 2);
        };

        const renderSVG = tree => {
          currentTree = tree;
          const colors = ['#0f4c81', '#0f766e', '#b45309', '#be123c', '#4338ca', '#0369a1'];
          const branches = Array.isArray(tree.children) ? tree.children.slice(0, 6) : [];
          const W = 1280, H = 780, cx = W / 2, cy = H / 2;
          let paths = '', nodes = '';

          branches.forEach((b, i) => {
            const ang = (i / Math.max(branches.length, 1)) * Math.PI * 2 - Math.PI / 2;
            const bx = cx + Math.cos(ang) * 265;
            const by = cy + Math.sin(ang) * 210;
            const col = colors[i % colors.length];
            const bLines = wrapText(b.title, 20);
            paths += `<path d="M ${cx} ${cy} Q ${(cx + bx) / 2} ${cy} ${bx} ${by}" fill="none" stroke="${col}" stroke-width="3.2" opacity="0.88"/>`;
            nodes += `<g class="mm-node-click" data-topic="${esc(b.title)}" transform="translate(${bx},${by})">
              <rect x="-102" y="-26" width="204" height="52" rx="13" fill="${col}"/>
              ${bLines.map((ln, li) => `<text x="0" y="${bLines.length === 1 ? 5 : (li === 0 ? -4 : 14)}" text-anchor="middle" fill="#ffffff" font-size="13" font-weight="700" font-family="Cairo,Inter,sans-serif">${esc(ln)}</text>`).join('')}
            </g>`;

            const subs = Array.isArray(b.children) ? b.children.slice(0, 4) : [];
            subs.forEach((sub, j) => {
              const txt = typeof sub === 'string' ? sub : (sub.title || '');
              const spread = (j - (subs.length - 1) / 2) * 0.36;
              const sa = ang + spread;
              const sx2 = bx + Math.cos(sa) * 205;
              const sy2 = by + Math.sin(sa) * 140;
              const sLines = wrapText(txt, 20);
              paths += `<line x1="${bx}" y1="${by}" x2="${sx2}" y2="${sy2}" stroke="${col}" stroke-width="1.8" stroke-dasharray="5 3" opacity="0.72"/>`;
              nodes += `<g class="mm-node-click" data-topic="${esc(b.title + ' - ' + txt)}" transform="translate(${sx2},${sy2})">
                <rect x="-86" y="-21" width="172" height="42" rx="10" fill="#ffffff" stroke="${col}" stroke-width="2"/>
                ${sLines.map((ln, li) => `<text x="0" y="${sLines.length === 1 ? 4 : (li === 0 ? -3 : 12)}" text-anchor="middle" fill="#0f172a" font-size="11.5" font-weight="700" font-family="Cairo,Inter,sans-serif">${esc(ln)}</text>`).join('')}
              </g>`;
            });
          });

          const cLines = wrapText(tree.title || 'MindMap', 22);
          nodes += `<g class="mm-node-click" data-topic="${esc(tree.title)}" transform="translate(${cx},${cy})">
            <rect x="-120" y="-34" width="240" height="68" rx="18" fill="#0f172a" stroke="#0f4c81" stroke-width="3.5"/>
            ${cLines.map((ln, li) => `<text x="0" y="${cLines.length === 1 ? 6 : (li === 0 ? -4 : 16)}" text-anchor="middle" fill="#ffffff" font-size="15.5" font-weight="800" font-family="Cairo,Inter,sans-serif">${esc(ln)}</text>`).join('')}
          </g>`;

          const svgHTML = `<svg id="mmSvg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" style="width:100%;height:100%;">
            <rect width="${W}" height="${H}" fill="#f8fafc"/>
            <g id="mmG">${paths}${nodes}</g>
          </svg>`;

          const host = root.querySelector('#mmHost');
          host.innerHTML = `
            <div style="font-size:12.5px;color:var(--muted-text);margin-top:8px;font-weight:600;"><i class="fa-solid fa-hand-pointer"></i> اسحب للتحريك · اضغط على أي فرع في الخريطة لشرحه طبياً فوراً</div>
            <div class="mm-wrap" id="mmViewport">
              <div class="mm-ctrls">
                <button class="btn-secondary" style="padding:5px 9px;" id="mmZIn" title="تكبير"><i class="fa-solid fa-plus"></i></button>
                <button class="btn-secondary" style="padding:5px 9px;" id="mmZOut" title="تصغير"><i class="fa-solid fa-minus"></i></button>
                <button class="btn-secondary" style="padding:5px 9px;" id="mmReset" title="إعادة التمركز"><i class="fa-solid fa-expand"></i></button>
                <button class="btn-primary" style="padding:5px 11px;font-size:12px;" id="mmPng"><i class="fa-solid fa-image"></i> حفظ PNG</button>
                <button class="btn-secondary" style="padding:5px 10px;font-size:12px;" id="mmSvgBtn"><i class="fa-solid fa-download"></i> SVG</button>
              </div>
              ${svgHTML}
            </div>`;

          const g = host.querySelector('#mmG'), vp = host.querySelector('#mmViewport'), svgEl = host.querySelector('#mmSvg');
          const apply = () => g.setAttribute('transform', `translate(${panX},${panY}) scale(${scale})`);
          scale = 1; panX = 0; panY = 0;

          host.querySelector('#mmZIn').onclick = () => { scale = Math.min(2.4, scale + 0.18); apply(); };
          host.querySelector('#mmZOut').onclick = () => { scale = Math.max(0.45, scale - 0.18); apply(); };
          host.querySelector('#mmReset').onclick = () => { scale = 1; panX = 0; panY = 0; apply(); };

          // حفظ كصورة PNG عالية الدقة (2x Retina)
          host.querySelector('#mmPng').onclick = () => {
            const clone = svgEl.cloneNode(true);
            clone.querySelector('#mmG').removeAttribute('transform');
            const xml = new XMLSerializer().serializeToString(clone);
            const blob = new Blob([xml], { type: 'image/svg+xml;charset=utf-8' });
            const url = URL.createObjectURL(blob);
            const img = new Image();
            img.onload = () => {
              const cv = document.createElement('canvas');
              cv.width = W * 2; cv.height = H * 2;
              const ctx = cv.getContext('2d');
              ctx.fillStyle = '#f8fafc';
              ctx.fillRect(0, 0, cv.width, cv.height);
              ctx.scale(2, 2);
              ctx.drawImage(img, 0, 0, W, H);
              URL.revokeObjectURL(url);
              const a = document.createElement('a');
              a.download = 'mednerd-mindmap.png';
              a.href = cv.toDataURL('image/png', 1.0);
              document.body.appendChild(a); a.click(); a.remove();
            };
            img.src = url;
          };

          // حفظ SVG
          host.querySelector('#mmSvgBtn').onclick = () => {
            const xml = new XMLSerializer().serializeToString(svgEl);
            const blob = new Blob([xml], { type: 'image/svg+xml;charset=utf-8' });
            const a = document.createElement('a');
            a.href = URL.createObjectURL(blob); a.download = 'mednerd-mindmap.svg'; a.click();
          };

          // تحريك بالماوس + عجلة التكبير + لمس الآيباد والموبايل
          vp.onwheel = e => { e.preventDefault(); scale = Math.max(0.45, Math.min(2.4, scale + (e.deltaY < 0 ? 0.1 : -0.1))); apply(); };
          vp.onmousedown = e => { if (e.target.closest('.mm-ctrls')) return; dragging = true; sx = e.clientX - panX; sy = e.clientY - panY; };
          const onUp = () => { dragging = false; };
          const onMove = e => { if (!dragging) return; panX = e.clientX - sx; panY = e.clientY - sy; apply(); };
          window.addEventListener('mouseup', onUp);
          window.addEventListener('mousemove', onMove);
          addCleanup(() => { window.removeEventListener('mouseup', onUp); window.removeEventListener('mousemove', onMove); });

          vp.addEventListener('touchstart', e => {
            if (e.target.closest('.mm-ctrls') || e.touches.length !== 1) return;
            dragging = true; sx = e.touches[0].clientX - panX; sy = e.touches[0].clientY - panY;
          }, { passive: true });
          vp.addEventListener('touchmove', e => {
            if (!dragging || e.touches.length !== 1) return;
            panX = e.touches[0].clientX - sx; panY = e.touches[0].clientY - sy; apply();
          }, { passive: true });
          vp.addEventListener('touchend', () => { dragging = false; });

          // النقر على أي عقدة لشرحها
          host.querySelectorAll('.mm-node-click').forEach(node => {
            node.onclick = async e => {
              e.stopPropagation();
              const topic = node.getAttribute('data-topic');
              const expBox = root.querySelector('#mmNodeExplain');
              expBox.innerHTML = `<div class="ext-box" style="color:var(--petrol);font-weight:700;">جارٍ شرح الفرع: ${esc(topic)}...</div>`;
              try {
                const res = await askAI('اشرح هذا الفرع الطبي بدقة وإيجاز عالي العائد مع الآلية والأهمية السريرية.', `الخريطة: ${currentTree.title}\nالفرع المطلوب: ${topic}`);
                renderMDOut(expBox, res, 'mindmap-branch');
              } catch (err) { expBox.innerHTML = `<div class="error-alert">${esc(err.message)}</div>`; }
            };
          });
        };

        root.querySelector('#mmGenBtn').onclick = async () => {
          const val = root.querySelector('#mmInput').value.trim();
          if (!val) return;
          const btn = root.querySelector('#mmGenBtn');
          btn.disabled = true; btn.innerHTML = '<span class="loading-spinner"></span> جارٍ رسم الخريطة...';
          try {
            const raw = await askAI(
              'أنت مصمم خرائط ذهنية طبية. حوّل الموضوع إلى شجرة معرفية واضحة (4-6 فروع رئيسية، لكل فرع 2-4 فروع ثانوية مختصرة ودقيقة). أخرج JSON فقط: {"title":"العنوان الرئيسي","children":[{"title":"فرع رئيسي","children":["عنصر 1","عنصر 2"]}]}',
              val
            );
            renderSVG(parseJSON(raw));
            saveStat('mindmaps');
          } catch (e) { root.querySelector('#mmHost').innerHTML = `<div class="error-alert">${esc(e.message)}</div>`; }
          finally { btn.disabled = false; btn.innerHTML = '<i class="fa-solid fa-diagram-project"></i> بناء الخريطة الذهنية'; }
        };
      }
    },

    /* 3. Voice Clinical Patient Pro — محاكي المريض الصوتي والسريري الشامل */
    {
      id: 'ext_voice_patient', category: 'clinical', name: 'Voice Clinical Patient', icon: 'fa-headset', badge: 'محاكي سريري',
      desc: 'مقابلة مريض صوتية ونصية مع شاشة علامات حيوية، فحص سريري حسب الجهاز، طلب تحاليل وأشعة، وتقييم OSCE شامل.',
      keywords: 'voice patient clinical vitals exam labs مريض صوتي فحص سريري تحاليل',
      customRender(root) {
        let hist = [], rec = null, caseData = null, autoSpeak = true;
        addCleanup(() => { try { if (rec) rec.stop(); } catch (_) {} });

        root.innerHTML = `
          <div class="form-row">
            <div><label class="form-label">الشكوى أو التخصص:</label><input id="vpComp" class="form-input" value="ألم صدري ضاغط مع ضيق نفس"></div>
            <div><label class="form-label">الصعوبة:</label><select id="vpDiff" class="form-select"><option value="كلاسيكي واضح">كلاسيكي</option><option value="متوسط يتطلب تشخيصاً تفريقياً">متوسط</option><option value="معقد مع أعراض غير نمطية">معقد</option></select></div>
            <div><label class="form-label">لغة المريض:</label><select id="vpLang" class="form-select"><option value="ar-SA">العربية</option><option value="en-US">English</option></select></div>
          </div>
          <div class="toolbar-actions">
            <button id="vpStart" class="btn-primary"><i class="fa-solid fa-hospital-user"></i> ابدأ الحالة السريرية</button>
            <label class="checkbox-label"><input type="checkbox" id="vpAutoSpk" checked><span>نطق إجابات المريض صوتياً</span></label>
          </div>
          <div id="vpStage"></div>`;

        const speak = txt => {
          if (!autoSpeak) return;
          try {
            window.speechSynthesis.cancel();
            const u = new SpeechSynthesisUtterance(txt);
            u.lang = root.querySelector('#vpLang').value || 'ar-SA';
            window.speechSynthesis.speak(u);
          } catch (_) {}
        };

        const addMsg = (role, label, txt) => {
          const log = root.querySelector('#vpLog');
          if (!log) return;
          const b = document.createElement('div');
          b.className = 'chat-bubble ' + (role === 'user' ? 'user' : 'patient');
          b.innerHTML = `<div style="font-size:11.5px;font-weight:800;margin-bottom:4px;opacity:.85;">${esc(label)}</div><div data-notr="1">${role === 'user' ? esc(txt) : md(txt)}</div>`;
          log.appendChild(b); log.scrollTop = log.scrollHeight;
        };

        const sendTurn = async (promptText, userLabel, displayMsg, isPatientVoice = true) => {
          if (displayMsg) addMsg('user', userLabel, displayMsg);
          hist.push({ role: 'user', parts: [{ text: promptText }] });
          const st = root.querySelector('#vpStatus');
          if (st) st.textContent = 'جارٍ الاستجابة...';
          try {
            const rep = await window.callGeminiAPI({
              systemInstruction: `أنت نظام محاكاة سريرية لطلاب الطب لحالة: ${JSON.stringify(caseData)}.
- عند أسئلة التاريخ المرضي: أجب بلسان المريض فقط بجملتين واقعيتين دون كشف التشخيص.
- عند طلب [فحص سريري] أو [تحاليل/أشعة]: أجب بدور النظام السريري بنتائج موضوعية دقيقة متوافقة مع الحالة دون كشف اسم التشخيص.`,
              contents: hist
            });
            hist.push({ role: 'model', parts: [{ text: rep }] });
            addMsg('patient', isPatientVoice ? 'المريض:' : 'نتيجة الفحص / المختبر:', rep);
            if (isPatientVoice) speak(rep);
            if (st) st.textContent = 'جاهز للتحدث أو الطلب';
          } catch (e) {
            hist.pop();
            if (st) st.textContent = e.message;
          }
        };

        root.querySelector('#vpAutoSpk').onchange = e => { autoSpeak = e.target.checked; if (!autoSpeak) try { window.speechSynthesis.cancel(); } catch (_) {} };

        root.querySelector('#vpStart').onclick = async () => {
          const comp = root.querySelector('#vpComp').value.trim() || 'ألم صدري حاد';
          const diff = root.querySelector('#vpDiff').value;
          const btn = root.querySelector('#vpStart');
          btn.disabled = true; btn.innerHTML = '<span class="loading-spinner"></span> جارٍ تجهيز المريض والعلامات الحيوية...';
          try {
            const raw = await askAI(
              `أنشئ حالة مريض افتراضي (${diff}) حول الشكوى المطلوبة دون إظهار التشخيص للطالب. أخرج JSON فقط: {"patientIntro":"تقديم المريض لنفسه بجملتين","ageSex":"مثال: رجل 56 سنة","vitals":{"bp":"145/90","hr":"104","rr":"22","spo2":"94%","temp":"37.1°C"},"hiddenDx":"التشخيص المخفي للنظام"}`,
              comp
            );
            caseData = parseJSON(raw);
            hist = [{ role: 'user', parts: [{ text: 'ابدأ الحالة' }] }, { role: 'model', parts: [{ text: caseData.patientIntro }] }];
            const v = caseData.vitals || {};
            const stage = root.querySelector('#vpStage');
            stage.innerHTML = `
              <div class="vp-monitor" style="margin-top:14px;">
                <div class="vp-vital"><div class="vp-vital-v" style="color:#38bdf8;">${esc(v.bp || '120/80')}</div><div class="vp-vital-l">BP mmHg</div></div>
                <div class="vp-vital"><div class="vp-vital-v" style="color:#4ade80;">${esc(v.hr || '84')}</div><div class="vp-vital-l">HR bpm</div></div>
                <div class="vp-vital"><div class="vp-vital-v" style="color:#fbbf24;">${esc(v.rr || '18')}</div><div class="vp-vital-l">RR /min</div></div>
                <div class="vp-vital"><div class="vp-vital-v" style="color:#2dd4bf;">${esc(v.spo2 || '98%')}</div><div class="vp-vital-l">SpO2</div></div>
                <div class="vp-vital"><div class="vp-vital-v" style="color:#f87171;">${esc(v.temp || '37.0°C')}</div><div class="vp-vital-l">Temp</div></div>
              </div>
              <div class="ext-box" style="padding:12px;">
                <div style="font-size:12.5px;font-weight:800;color:var(--petrol);margin-bottom:6px;"><i class="fa-solid fa-stethoscope"></i> الفحص السريري السريع:</div>
                <div class="vp-actions-grid" id="vpExamBtns">
                  <button class="ext-chip" data-ex="الفحص العام والعلامات الجلدية">الفحص العام</button>
                  <button class="ext-chip" data-ex="فحص القلب والأوعية (CVS Exam)">فحص القلب</button>
                  <button class="ext-chip" data-ex="فحص الجهاز التنفسي (Resp Exam)">فحص الصدر</button>
                  <button class="ext-chip" data-ex="فحص البطن (Abdominal Exam)">فحص البطن</button>
                  <button class="ext-chip" data-ex="الفحص العصبي (Neuro Exam)">الفحص العصبي</button>
                </div>
                <div style="font-size:12.5px;font-weight:800;color:var(--dark-green);margin:10px 0 6px;"><i class="fa-solid fa-vials"></i> طلب فحوص مخبرية وشعاعية:</div>
                <div class="vp-actions-grid" id="vpLabBtns">
                  <button class="ext-chip" data-lb="CBC & CRP">CBC / CRP</button>
                  <button class="ext-chip" data-lb="BMP / Renal & Electrolytes">شوارد وكلية</button>
                  <button class="ext-chip" data-lb="Troponin & D-dimer">Troponin / D-dimer</button>
                  <button class="ext-chip" data-lb="12-Lead ECG">تخطيط ECG</button>
                  <button class="ext-chip" data-lb="Chest X-Ray (CXR)">أشعة صدر CXR</button>
                  <button class="ext-chip" data-lb="ABG">غازات دم ABG</button>
                  <button class="ext-chip" data-lb="CT / Ultrasound">CT / إيكو</button>
                </div>
              </div>
              <div id="vpLog" class="chat-container" style="margin-top:12px;"></div>
              <div class="ext-box" style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;">
                <button id="vpMic" class="rec-btn" style="width:52px;height:52px;font-size:20px;" title="تحدث بالميكروفون"><i class="fa-solid fa-microphone"></i></button>
                <input id="vpTextIn" class="form-input" style="flex:1;min-width:190px;" placeholder="تحدث عبر الميكروفون أو اكتب سؤالك للمريض هنا...">
                <button id="vpSendTxt" class="btn-primary" style="padding:10px 18px;"><i class="fa-solid fa-paper-plane"></i> إرسال</button>
              </div>
              <div id="vpStatus" style="font-size:12.5px;color:var(--muted-text);margin-top:6px;font-weight:700;">جاهز للتحدث أو الفحص</div>
              <div class="ext-box" style="background:var(--petrol-soft);">
                <label class="form-label">إنهاء الحالة: اكتب تشخيصك المرجّح وخطة التدبير للحصول على تقييم OSCE شامل:</label>
                <div style="display:flex;gap:8px;flex-wrap:wrap;">
                  <input id="vpDxIn" class="form-input" style="flex:1;min-width:200px;" placeholder="مثال: التشخيص المرجح NSTEMI، التدبير: أسبرين + هيبارين + قسطرة...">
                  <button id="vpEvalBtn" class="btn-primary" style="background:var(--dark-green);"><i class="fa-solid fa-clipboard-check"></i> تسليم وتقييم أدائي</button>
                </div>
                <div id="vpEvalOut" style="margin-top:12px;"></div>
              </div>`;

            addMsg('patient', `المريض (${caseData.ageSex || ''}):`, caseData.patientIntro);
            speak(caseData.patientIntro);

            stage.querySelectorAll('#vpExamBtns button').forEach(b => {
              b.onclick = () => sendTurn(`[فحص سريري مطلوب]: أعطني نتائج ${b.dataset.ex} لهذه الحالة بدقة.`, 'أنت (فحص):', `إجراء ${b.dataset.ex}`, false);
            });
            stage.querySelectorAll('#vpLabBtns button').forEach(b => {
              b.onclick = () => sendTurn(`[فحص مخبري/شعاعي مطلوب]: أعطني نتيجة ${b.dataset.lb} لهذه الحالة بالأرقام والوصف.`, 'أنت (مختبر/أشعة):', `طلب ${b.dataset.lb}`, false);
            });

            const sendTyped = () => {
              const inp = stage.querySelector('#vpTextIn'), q = inp.value.trim();
              if (!q) return; inp.value = '';
              sendTurn(q, 'أنت (سؤال):', q, true);
            };
            stage.querySelector('#vpSendTxt').onclick = sendTyped;
            stage.querySelector('#vpTextIn').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); sendTyped(); } };

            stage.querySelector('#vpMic').onclick = () => {
              const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
              if (!SR) { stage.querySelector('#vpStatus').textContent = 'المتصفح لا يدعم الإملاء الصوتي؛ استخدم حقل الكتابة بجانبه.'; return; }
              if (rec) { rec.stop(); rec = null; stage.querySelector('#vpMic').classList.remove('live'); return; }
              rec = new SR(); rec.lang = root.querySelector('#vpLang').value || 'ar-SA';
              rec.onresult = ev => {
                const q = ev.results[0][0].transcript;
                stage.querySelector('#vpMic').classList.remove('live'); rec = null;
                sendTurn(q, 'أنت (صوت):', q, true);
              };
              rec.onerror = () => { stage.querySelector('#vpMic').classList.remove('live'); rec = null; };
              rec.start(); stage.querySelector('#vpMic').classList.add('live');
              stage.querySelector('#vpStatus').textContent = 'استمع إليك الآن...';
            };

            stage.querySelector('#vpEvalBtn').onclick = async () => {
              const dx = stage.querySelector('#vpDxIn').value.trim() || 'لم يُكتب تشخيص';
              const eb = stage.querySelector('#vpEvalBtn'), eo = stage.querySelector('#vpEvalOut');
              eb.disabled = true; eb.innerHTML = '<span class="loading-spinner"></span> جارٍ التقييم السريري...';
              try {
                const rep = await window.callGeminiAPI({
                  systemInstruction: `أنت ممتحن OSCE. التشخيص المخفي للحالة كان: ${caseData.hiddenDx}. قيّم أداء الطالب في جدول درجات من 100 (أخذ القصة SOCRATES، اختيار الفحص السريري، دقة التحاليل، التشخيص وخطة التدبير، والعلامات المنذرة).` + PRO_RULE,
                  contents: [...hist, { role: 'user', parts: [{ text: `تشخيص الطالب وخطته:\n${dx}\n\nقدّم التقييم الشامل الآن.` }] }]
                });
                saveStat('clinicalCases');
                renderMDOut(eo, rep, 'mednerd-voice-patient-eval');
              } catch (e) { eo.innerHTML = `<div class="error-alert">${esc(e.message)}</div>`; }
              finally { eb.disabled = false; eb.innerHTML = '<i class="fa-solid fa-clipboard-check"></i> تسليم وتقييم أدائي'; }
            };
          } catch (e) { root.querySelector('#vpStage').innerHTML = `<div class="error-alert">${esc(e.message)}</div>`; }
          finally { btn.disabled = false; btn.innerHTML = '<i class="fa-solid fa-hospital-user"></i> ابدأ الحالة السريرية'; }
        };
      }
    },

    /* 4. Medical Audio Transcriber Pro — تفريغ مباشر + تسجيل فعلي MediaRecorder للآيباد + ملفات */
    {
      id: 'ext_transcriber', category: 'study', name: 'Medical Audio Transcriber', icon: 'fa-microphone-lines', badge: 'تفريغ صوتي',
      desc: 'تسجيل صوتي مباشر (يدعم الآيباد والكمبيوتر) أو رفع محاضرات صوتية وتفريغها وتحويلها لملخص أو SOAP Note.',
      keywords: 'audio transcribe voice lecture recording تفريغ صوتي تسجيل محاضرة صوت',
      customRender(root) {
        let rec = null, mediaRec = null, audioChunks = [], recordedBlob = null, sec = 0, tId = null, liveText = '';
        addCleanup(() => { clearInterval(tId); try { if (rec) rec.stop(); if (mediaRec && mediaRec.state !== 'inactive') mediaRec.stop(); } catch (_) {} });

        root.innerHTML = `
          <div class="ext-box" style="text-align:center;">
            <div style="display:flex;justify-content:center;gap:14px;align-items:center;flex-wrap:wrap;">
              <button id="atLiveBtn" class="rec-btn" title="إملاء نصي مباشر"><i class="fa-solid fa-microphone"></i></button>
              <button id="atRecAudioBtn" class="btn-secondary"><i class="fa-solid fa-record-vinyl" style="color:var(--danger);"></i> تسجيل ملف صوتي (للمحاضرات والآيباد)</button>
            </div>
            <div id="atTimer" style="font-family:Inter,monospace;font-weight:800;font-size:18px;color:var(--petrol);margin-top:8px;">00:00</div>
            <div id="atStatus" style="font-size:13px;color:var(--muted-text);font-weight:600;">اختر التفريغ الفوري أو تسجيل مقطع صوتي مباشر</div>
            <audio id="atPreview" controls style="display:none;width:100%;margin-top:10px;"></audio>
          </div>
          <div class="form-row" style="margin-top:14px;">
            <div><label class="form-label">لغة التفريغ المباشر:</label><select id="atLang" class="form-select"><option value="ar-SA">العربية</option><option value="en-US">English</option></select></div>
            <div><label class="form-label">أو ارفع ملفاً صوتياً:</label><input type="file" id="atFile" class="form-input" accept="audio/*"></div>
            <div><label class="form-label">المخرج المطلوب:</label><select id="atMode" class="form-select"><option value="ملخص محاضرة طبي شامل مع جداول وأهم الأسئلة الامتحانية">ملخص محاضرة طبي شامل</option><option value="تفريغ نصي كامل مصحح طبياً مع ضبط المصطلحات الإنجليزية">تفريغ نصي مصحح طبياً</option><option value="ملاحظات سريرية احترافية بصيغة SOAP Note">ملاحظات سريرية (SOAP Note)</option><option value="10 بطاقات استذكار و5 أسئلة MCQs من المحاضرة">بطاقات + أسئلة MCQs</option></select></div>
          </div>
          <div class="form-group"><label class="form-label">النص المفرّغ:</label><textarea id="atText" class="form-textarea" rows="5" placeholder="يظهر النص هنا أثناء التحدث، أو يمكنك لصق تفريغ غير منسق..."></textarea></div>
          <div class="toolbar-actions"><button id="atRun" class="btn-primary"><i class="fa-solid fa-wand-magic-sparkles"></i> معالجة وتنظيم المحتوى الطبي</button></div>
          <div id="atOut"></div>`;

        const tickTimer = () => {
          sec++;
          root.querySelector('#atTimer').textContent = `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;
        };

        // 1) التفريغ النصي المباشر
        root.querySelector('#atLiveBtn').onclick = () => {
          const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
          const st = root.querySelector('#atStatus'), btn = root.querySelector('#atLiveBtn'), ta = root.querySelector('#atText');
          if (!SR) { st.textContent = 'استخدم زر "تسجيل ملف صوتي" بجانبه — يعمل على جميع الأجهزة بما فيها الآيباد.'; return; }
          if (rec) { rec.stop(); rec = null; clearInterval(tId); btn.classList.remove('live'); st.textContent = 'تم إيقاف التفريغ المباشر.'; return; }
          rec = new SR(); rec.lang = root.querySelector('#atLang').value; rec.continuous = true; rec.interimResults = true;
          liveText = ta.value ? ta.value + ' ' : ''; sec = 0; tId = setInterval(tickTimer, 1000);
          rec.onresult = e => {
            let interim = '';
            for (let i = e.resultIndex; i < e.results.length; i++) {
              if (e.results[i].isFinal) liveText += e.results[i][0].transcript + ' ';
              else interim += e.results[i][0].transcript;
            }
            ta.value = liveText + interim;
          };
          rec.onerror = () => { btn.classList.remove('live'); clearInterval(tId); rec = null; };
          rec.start(); btn.classList.add('live'); st.textContent = 'جارٍ التفريغ المباشر...';
        };

        // 2) تسجيل ملف صوتي فعلي (MediaRecorder)
        root.querySelector('#atRecAudioBtn').onclick = async () => {
          const btn = root.querySelector('#atRecAudioBtn'), st = root.querySelector('#atStatus');
          if (mediaRec && mediaRec.state === 'recording') {
            mediaRec.stop(); clearInterval(tId);
            btn.innerHTML = '<i class="fa-solid fa-record-vinyl" style="color:var(--danger);"></i> تسجيل ملف صوتي (للمحاضرات والآيباد)';
            return;
          }
          try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            audioChunks = []; recordedBlob = null; sec = 0; tId = setInterval(tickTimer, 1000);
            mediaRec = new MediaRecorder(stream);
            mediaRec.ondataavailable = e => { if (e.data.size) audioChunks.push(e.data); };
            mediaRec.onstop = () => {
              stream.getTracks().forEach(t => t.stop());
              recordedBlob = new Blob(audioChunks, { type: mediaRec.mimeType || 'audio/webm' });
              const prev = root.querySelector('#atPreview');
              prev.src = URL.createObjectURL(recordedBlob); prev.style.display = 'block';
              st.textContent = 'تم حفظ التسجيل الصوتي بنجاح — اضغط "معالجة وتنظيم المحتوى الطبي" لتفريغه.';
            };
            mediaRec.start();
            btn.innerHTML = '<i class="fa-solid fa-stop"></i> إيقاف التسجيل وحفظ الصوت';
            st.textContent = 'جارٍ تسجيل المحاضرة الصوتية...';
          } catch (_) { st.textContent = 'تعذر الوصول إلى الميكروفون. تأكد من منح الإذن في المتصفح.'; }
        };

        root.querySelector('#atRun').onclick = async () => {
          const fileIn = root.querySelector('#atFile'), mode = root.querySelector('#atMode').value;
          const textVal = root.querySelector('#atText').value.trim(), out = root.querySelector('#atOut');
          const audioSource = (fileIn.files && fileIn.files[0]) || recordedBlob;
          if (!textVal && !audioSource) { out.innerHTML = '<div class="error-alert">سجّل صوتاً أو ارفع ملفاً صوتياً أو أدخل نصاً أولاً.</div>'; return; }
          const btn = root.querySelector('#atRun');
          btn.disabled = true; btn.innerHTML = '<span class="loading-spinner"></span> جارٍ التفريغ والتنظيم الطبي...';
          try {
            const parts = [{ text: `المطلوب: ${mode}.\n${textVal ? 'النص:\n' + textVal : 'فرّغ التسجيل الصوتي المرفق بدقة طبية عالية ونظّمه.'}` }];
            if (audioSource) {
              if (audioSource.size > 15 * 1024 * 1024) throw new Error('حجم الصوت يتجاوز 15 ميجابايت.');
              const b64 = await new Promise((res, rej) => {
                const r = new FileReader();
                r.onload = () => res(String(r.result).split(',')[1]);
                r.onerror = () => rej(new Error('تعذر قراءة الصوت.'));
                r.readAsDataURL(audioSource);
              });
              parts.push({ inlineData: { mimeType: audioSource.type || 'audio/webm', data: b64 } });
            }
            const res = await askAI('أنت مختص تفريغ وتحرير محاضرات طبية. صحّح المصطلحات الإنجليزية بدقة ونظّم المخرجات بأعلى جودة أكاديمية.', parts);
            saveStat('transcriptions');
            renderMDOut(out, res, 'mednerd-audio-transcript');
          } catch (e) { out.innerHTML = `<div class="error-alert">${esc(e.message)}</div>`; }
          finally { btn.disabled = false; btn.innerHTML = '<i class="fa-solid fa-wand-magic-sparkles"></i> معالجة وتنظيم المحتوى الطبي'; }
        };
      }
    },

    /* 5. MedFlash 3D Pro — بطاقات ثلاثية الأبعاد + حفظ الرزم + تصدير Anki CSV */
    {
      id: 'ext_medflash', category: 'memory', name: 'MedFlash 3D', icon: 'fa-clone', badge: 'بطاقات 3D',
      desc: 'بطاقات استذكار 3D بالتكرار المتباعد، حفظ الرزم محلياً، وتصدير ملف CSV متوافق مع برنامج Anki.',
      keywords: 'flashcards 3d anki csv flip بطاقات استذكار تكرار متباعد',
      customRender(root) {
        const KEY = 'mednerd_flash_deck';
        let cards = [], cur = 0, mastered = 0;
        try { cards = JSON.parse(localStorage.getItem(KEY) || '[]'); } catch (_) {}
        const saveDeck = () => { try { localStorage.setItem(KEY, JSON.stringify(cards)); } catch (_) {} };

        root.innerHTML = `
          <div class="form-row">
            <div style="grid-column:1/-1;"><label class="form-label">الموضوع الطبي أو ألصق نص المحاضرة:</label><textarea id="mfIn" class="form-textarea" rows="3" placeholder="مثال: الأعصاب القحفية الاثنا عشر أو أدوية الصرع..."></textarea></div>
            <div><label class="form-label">عدد البطاقات:</label><select id="mfNum" class="form-select"><option value="8">8 بطاقات</option><option value="12">12 بطاقة</option><option value="18">18 بطاقة</option></select></div>
          </div>
          <div class="toolbar-actions">
            <button id="mfGen" class="btn-primary"><i class="fa-solid fa-bolt"></i> توليد رزمة بطاقات</button>
            <button id="mfAnki" class="btn-secondary"><i class="fa-solid fa-file-csv"></i> تصدير Anki CSV</button>
          </div>
          <div id="mfHost"></div>`;

        const draw = () => {
          const host = root.querySelector('#mfHost');
          if (!cards.length) { host.innerHTML = '<div style="margin-top:14px;color:var(--muted-text);font-size:13.5px;">لا توجد بطاقات محفوظة بعد.</div>'; return; }
          const c = cards[cur];
          const pct = Math.round(((cur + 1) / cards.length) * 100);
          host.innerHTML = `
            <div style="display:flex;justify-content:space-between;font-size:13px;font-weight:700;color:var(--muted-text);margin-top:14px;">
              <span>البطاقة ${cur + 1} من ${cards.length}</span>
              <span>متقن: ${mastered}</span>
            </div>
            <div class="mf-prog"><div class="mf-prog-fill" style="width:${pct}%"></div></div>
            <div class="mf-stage" id="mfCard">
              <div class="mf-inner" id="mfInner">
                <div class="mf-face"><div style="font-size:11.5px;color:var(--petrol);font-weight:800;margin-bottom:8px;">السؤال (اضغط للقلب)</div><div style="font-size:18px;font-weight:800;">${esc(c.q)}</div></div>
                <div class="mf-face mf-back"><div style="font-size:11.5px;color:var(--dark-green);font-weight:800;margin-bottom:8px;">الإجابة</div><div style="font-size:16px;font-weight:700;">${esc(c.a)}</div>${c.pearl ? `<div style="margin-top:10px;font-size:12.5px;color:var(--petrol);font-weight:700;">${esc(c.pearl)}</div>` : ''}</div>
              </div>
            </div>
            <div class="toolbar-actions" style="justify-content:center;">
              <button id="mfHard" class="btn-secondary" style="border-color:var(--danger);color:var(--danger);">صعب (أعدها قريباً)</button>
              <button id="mfMed" class="btn-secondary">جيد</button>
              <button id="mfEasy" class="btn-primary" style="background:var(--dark-green);"><i class="fa-solid fa-check"></i> سهل (أتقنتها)</button>
            </div>`;
          host.querySelector('#mfCard').onclick = () => host.querySelector('#mfInner').classList.toggle('flipped');
          host.querySelector('#mfHard').onclick = () => { cards.push(c); cur = (cur + 1) % cards.length; draw(); };
          host.querySelector('#mfMed').onclick = () => { cur = (cur + 1) % cards.length; draw(); };
          host.querySelector('#mfEasy').onclick = () => { mastered++; saveStat('flashcards'); cur = (cur + 1) % cards.length; draw(); };
        };
        draw();

        root.querySelector('#mfAnki').onclick = () => {
          if (!cards.length) return;
          const csv = '\uFEFF' + cards.map(c => `"${String(c.q).replace(/"/g, '""')}","${String(c.a).replace(/"/g, '""')}"`).join('\n');
          const a = document.createElement('a');
          a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
          a.download = 'mednerd-anki-cards.csv'; a.click();
        };

        root.querySelector('#mfGen').onclick = async () => {
          const val = root.querySelector('#mfIn').value.trim(), num = root.querySelector('#mfNum').value;
          if (!val) return;
          const btn = root.querySelector('#mfGen');
          btn.disabled = true; btn.innerHTML = '<span class="loading-spinner"></span> جارٍ التوليد...';
          try {
            const raw = await askAI(`أنشئ ${num} بطاقة استذكار طبية عالية العائد. أخرج JSON فقط: {"cards":[{"q":"سؤال مركز","a":"إجابة دقيقة مع المصطلح الإنجليزي","pearl":"رابط سريري مختصر"}]}`, val);
            cards = parseJSON(raw).cards || []; cur = 0; mastered = 0;
            saveDeck(); draw();
          } catch (e) { root.querySelector('#mfHost').innerHTML = `<div class="error-alert">${esc(e.message)}</div>`; }
          finally { btn.disabled = false; btn.innerHTML = '<i class="fa-solid fa-bolt"></i> توليد رزمة بطاقات'; }
        };
      }
    },

    /* 6. Timed Clinical Arena Pro — امتحان UWorld/USMLE مع لوحة الأسئلة وFlag وشطب الخيارات وPDF */
    {
      id: 'ext_timed_arena', category: 'exam', name: 'Timed Clinical Arena', icon: 'fa-stopwatch-20', badge: 'امتحان USMLE',
      desc: 'ساحة امتحان سريري بنمط UWorld: مؤقت، لوحة تنقل، تعليم الأسئلة (Flag)، شطب الخيارات، وتقرير PDF.',
      keywords: 'timed exam usmle uworld arena mcq اختبار موقوت ساحة امتحان',
      customRender(root) {
        let qs = [], ans = {}, flagged = {}, struck = {}, idx = 0, timer = null, sec = 0, submitted = false;
        addCleanup(() => clearInterval(timer));

        root.innerHTML = `
          <div class="form-row">
            <div><label class="form-label">التخصص أو الموضوع:</label><input id="taTopic" class="form-input" placeholder="مثال: أمراض القلب أو الباطنة الهضمية"></div>
            <div><label class="form-label">عدد الأسئلة:</label><select id="taCount" class="form-select"><option value="5">5 أسئلة (7 دقائق)</option><option value="10">10 أسئلة (15 دقيقة)</option><option value="15">15 سؤالاً (22 دقيقة)</option></select></div>
          </div>
          <div class="toolbar-actions"><button id="taStart" class="btn-primary"><i class="fa-solid fa-play"></i> ابدأ الاختبار الموقوت</button></div>
          <div id="taHost"></div>`;

        const renderExam = () => {
          const host = root.querySelector('#taHost');
          const q = qs[idx];
          const score = submitted ? qs.reduce((acc, it, k) => acc + (ans[k] === it.correct ? 1 : 0), 0) : 0;

          host.innerHTML = `
            <div class="ext-box" style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
              <strong><i class="fa-solid fa-clock"></i> الوقت: <span id="taClock" dir="ltr">${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}</span></strong>
              ${submitted
                ? `<div style="display:flex;gap:10px;align-items:center;"><strong style="color:var(--dark-green);">النتيجة: ${score}/${qs.length} (${Math.round(score / qs.length * 100)}%)</strong><button id="taPrint" class="btn-secondary" style="padding:6px 12px;"><i class="fa-solid fa-print"></i> PDF</button></div>`
                : `<div style="display:flex;gap:8px;"><button id="taFlag" class="btn-secondary" style="padding:6px 12px;${flagged[idx] ? 'border-color:#f59e0b;color:#b45309;' : ''}"><i class="fa-solid fa-flag"></i> ${flagged[idx] ? 'إلغاء التعليم' : 'علّم للمراجعة'}</button><button id="taSubmit" class="btn-primary" style="padding:7px 14px;background:var(--dark-green);">تسليم الامتحان</button></div>`}
            </div>
            <div class="ex-palette">${qs.map((_, k) => `<button class="ex-qnum ${k === idx ? 'active' : ''} ${ans[k] !== undefined ? 'answered' : ''} ${flagged[k] ? 'flagged' : ''}" data-k="${k}">${k + 1}</button>`).join('')}</div>
            <div class="ext-box">
              <div style="font-weight:800;font-size:15.5px;margin-bottom:14px;line-height:1.75;">${idx + 1}. ${esc(q.q)}</div>
              ${q.options.map((opt, j) => {
                const stKey = `${idx}_${j}`;
                let cls = 'ex-opt';
                if (submitted) { if (j === q.correct) cls += ' correct'; else if (ans[idx] === j) cls += ' wrong'; }
                else { if (ans[idx] === j) cls += ' selected'; if (struck[stKey]) cls += ' struck'; }
                return `<div class="${cls}" data-o="${j}"><span>${esc(opt)}</span>${!submitted ? `<button type="button" class="btn-secondary" data-strike="${stKey}" style="padding:3px 8px;font-size:11px;" title="شطب الخيار"><i class="fa-solid fa-strikethrough"></i></button>` : ''}</div>`;
              }).join('')}
              ${submitted ? `<div style="margin-top:12px;padding:14px;border-radius:10px;background:var(--bg-elevated);font-size:14px;line-height:1.75;"><b>التفسير العلمي:</b> ${esc(q.exp)}</div>` : ''}
              <div style="display:flex;justify-content:space-between;margin-top:14px;">
                <button id="taPrev" class="btn-secondary" ${idx === 0 ? 'disabled' : ''}>السابق</button>
                <button id="taNext" class="btn-primary" ${idx === qs.length - 1 ? 'disabled' : ''}>التالي</button>
              </div>
            </div>`;

          host.querySelectorAll('.ex-qnum').forEach(b => b.onclick = () => { idx = +b.dataset.k; renderExam(); });
          host.querySelector('#taPrev').onclick = () => { idx--; renderExam(); };
          host.querySelector('#taNext').onclick = () => { idx++; renderExam(); };

          if (!submitted) {
            host.querySelector('#taFlag').onclick = () => { flagged[idx] = !flagged[idx]; renderExam(); };
            host.querySelector('#taSubmit').onclick = () => { clearInterval(timer); submitted = true; saveStat('exams'); renderExam(); };
            host.querySelectorAll('.ex-opt').forEach(row => {
              row.onclick = e => {
                const sb = e.target.closest('[data-strike]');
                if (sb) { e.stopPropagation(); struck[sb.dataset.strike] = !struck[sb.dataset.strike]; renderExam(); return; }
                ans[idx] = +row.dataset.o; renderExam();
              };
            });
          } else {
            host.querySelector('#taPrint').onclick = () => {
              const repMd = `# تقرير الامتحان الموقوت (${score}/${qs.length})\n\n` + qs.map((it, k) =>
                `### ${k + 1}. ${it.q}\n- **إجابتك:** ${ans[k] !== undefined ? it.options[ans[k]] : 'لم تُجب'}\n- **الإجابة الصحيحة:** ${it.options[it.correct]}\n- **التفسير:** ${it.exp}\n`
              ).join('\n');
              if (typeof window.printMarkdownReport === 'function') window.printMarkdownReport('Timed Clinical Exam', md(repMd));
            };
          }
        };

        root.querySelector('#taStart').onclick = async () => {
          const topic = root.querySelector('#taTopic').value.trim(), count = +root.querySelector('#taCount').value;
          if (!topic) return;
          const btn = root.querySelector('#taStart');
          btn.disabled = true; btn.innerHTML = '<span class="loading-spinner"></span> جارٍ إعداد الأسئلة...';
          clearInterval(timer);
          try {
            const raw = await askAI(`أنشئ ${count} أسئلة سريرية بنمط USMLE (4 خيارات). أخرج JSON فقط: {"questions":[{"q":"السيناريو السريري والسؤال","options":["A ...","B ...","C ...","D ..."],"correct":0,"exp":"التفسير العلمي الكامل مع سبب استبعاد الباقي"}]}`, topic);
            qs = parseJSON(raw).questions || []; ans = {}; flagged = {}; struck = {}; idx = 0; submitted = false;
            sec = count * 90;
            if (!qs.length) throw new Error('تعذر توليد الأسئلة.');
            renderExam();
            timer = setInterval(() => {
              sec--;
              const c = root.querySelector('#taClock');
              if (c) c.textContent = `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;
              if (sec <= 0) { clearInterval(timer); submitted = true; beep(); renderExam(); }
            }, 1000);
          } catch (e) { root.querySelector('#taHost').innerHTML = `<div class="error-alert">${esc(e.message)}</div>`; }
          finally { btn.disabled = false; btn.innerHTML = '<i class="fa-solid fa-play"></i> ابدأ الاختبار الموقوت'; }
        };
      }
    },

    /* 7. 3D Anatomy Atlas Pro — 8 مجسمات + بحث مباشر في Sketchfab 3D */
    {
      id: 'ext_anatomy3d', category: 'science', name: '3D Anatomy Atlas', icon: 'fa-cube', badge: 'تشريح 3D',
      desc: 'أطلس تشريحي ثلاثي الأبعاد مع بحث مباشر في آلاف المجسمات الطبية وشرح تشريحي وسريري فوري.',
      keywords: '3d anatomy atlas model heart brain skeleton liver spine تشريح ثلاثي الابعاد',
      customRender(root) {
        const ORGANS = [
          { name: 'القلب', en: 'Human Heart Anatomy', id: 'a70c0c478ed14b19b6c7a7c18c34c543' },
          { name: 'الدماغ', en: 'Human Brain Anatomy', id: '36870e0970f044a8957b0af3a18030eb' },
          { name: 'الرئتان', en: 'Human Lungs Anatomy', id: 'ce09f4099a68467880f46e61eb9a3531' },
          { name: 'الجمجمة', en: 'Human Skull Anatomy', id: '1a9db900738d44298b0bc59f68123393' },
          { name: 'الكلية', en: 'Human Kidney Anatomy', id: '0e1d1a38c6e04252a743b2a5473802f7' },
          { name: 'الكبد', en: 'Human Liver Anatomy', id: '18f54251637e4797a5a19833d29c820a' },
          { name: 'العمود الفقري', en: 'Human Spine Vertebrae', id: 'd9b0047a744140d08a49c0032b4f13a6' },
          { name: 'العين', en: 'Human Eye Anatomy', id: '904d6c453453478b8e2f63d841450207' }
        ];
        let active = ORGANS[0];
        root.innerHTML = `
          <div class="ext-pill-bar" id="a3dChips"></div>
          <div style="display:flex;gap:8px;margin-bottom:12px;">
            <input id="a3dSearch" class="form-input" placeholder="ابحث عن أي مجسم تشريحي 3D بالإنجليزية (مثال: Brachial Plexus, Pelvis, Femur)...">
            <button id="a3dSearchBtn" class="btn-secondary"><i class="fa-solid fa-magnifying-glass"></i> بحث 3D</button>
          </div>
          <div id="a3dResults"></div>
          <div class="a3d-frame"><iframe id="a3dIframe" allow="autoplay; fullscreen; xr-spatial-tracking" allowfullscreen></iframe></div>
          <div class="toolbar-actions">
            <button id="a3dExplain" class="btn-primary"><i class="fa-solid fa-book-medical"></i> شرح تشريحي وسريري لهذا العضو</button>
            <button id="a3dQuiz" class="btn-secondary"><i class="fa-solid fa-circle-question"></i> اختبرني تشريحياً</button>
          </div>
          <div id="a3dOut"></div>`;

        const loadModel = (id, label) => {
          active = { id, en: label, name: label };
          root.querySelector('#a3dIframe').src = `https://sketchfab.com/models/${id}/embed?autostart=1&ui_theme=dark`;
          root.querySelectorAll('#a3dChips .ext-chip').forEach(c => c.classList.toggle('active', c.dataset.id === id));
        };
        const chips = root.querySelector('#a3dChips');
        ORGANS.forEach(o => {
          const b = document.createElement('button');
          b.className = 'ext-chip'; b.dataset.id = o.id; b.textContent = o.name;
          b.onclick = () => loadModel(o.id, o.en);
          chips.appendChild(b);
        });
        loadModel(ORGANS[0].id, ORGANS[0].en);

        root.querySelector('#a3dSearchBtn').onclick = async () => {
          const q = root.querySelector('#a3dSearch').value.trim();
          if (!q) return;
          const resBox = root.querySelector('#a3dResults');
          resBox.innerHTML = '<div style="font-size:13px;color:var(--petrol);margin-bottom:8px;">جارٍ البحث في مكتبة المجسمات 3D...</div>';
          try {
            const r = await fetch(`https://api.sketchfab.com/v3/search?type=models&q=${encodeURIComponent(q + ' anatomy')}&count=6`);
            const j = await r.json();
            const list = j.results || [];
            if (!list.length) { resBox.innerHTML = '<div style="font-size:13px;color:var(--muted-text);margin-bottom:8px;">لم يتم العثور على مجسمات مطابقة.</div>'; return; }
            resBox.innerHTML = `<div class="a3d-grid">${list.map(m => {
              const thumb = (m.thumbnails && m.thumbnails.images && m.thumbnails.images[0] && m.thumbnails.images[0].url) || '';
              return `<div class="a3d-card" data-uid="${esc(m.uid)}" data-name="${esc(m.name)}"><img src="${esc(thumb)}" alt=""> <div style="padding:6px 8px;">${esc(m.name)}</div></div>`;
            }).join('')}</div>`;
            resBox.querySelectorAll('.a3d-card').forEach(c => c.onclick = () => loadModel(c.dataset.uid, c.dataset.name));
          } catch (_) { resBox.innerHTML = '<div class="error-alert">تعذر الاتصال بمكتبة البحث ثلاثي الأبعاد.</div>'; }
        };

        const runInfo = async prompt => {
          const out = root.querySelector('#a3dOut');
          out.innerHTML = '<div class="ext-box" style="color:var(--petrol);font-weight:700;">جارٍ التجهيز...</div>';
          try {
            const res = await askAI(prompt, active.en);
            renderMDOut(out, res, 'mednerd-anatomy3d');
          } catch (e) { out.innerHTML = `<div class="error-alert">${esc(e.message)}</div>`; }
        };
        root.querySelector('#a3dExplain').onclick = () => runInfo('أنت أستاذ تشريح سريري. اشرح هذا التركيب: الحدود، جدول العلاقات المجاورة، التروية والتعصيب، وأهم الإصابات السريرية والجراحية.');
        root.querySelector('#a3dQuiz').onclick = () => runInfo('أنت أستاذ تشريح. ضع 5 أسئلة تشريحية سريرية (MCQs) حول هذا التركيب مع الإجابة والتفسير.');
      }
    },

    /* 8. ECG Live Monitor & Quiz — شاشة تخطيط قلب متحركة حية + وضع الاختبار */
    {
      id: 'ext_ecg_tutor', category: 'science', name: 'ECG Live Monitor', icon: 'fa-wave-square', badge: 'تخطيط حي',
      desc: 'شاشة مراقبة تخطيط قلب متحركة حية لـ 7 نظم مرضية مع عداد نبض ووضع اختبار تشخيصي تفاعلي.',
      keywords: 'ecg rhythm monitor live afib vtach stemi flutter block تخطيط قلب حي',
      customRender(root) {
        const RHYTHMS = [
          { name: 'Normal Sinus Rhythm', bpm: 74, key: 'nsr' },
          { name: 'Atrial Fibrillation (AFib)', bpm: 128, key: 'afib' },
          { name: 'Atrial Flutter (Sawtooth)', bpm: 150, key: 'flutter' },
          { name: 'SVT (Narrow Complex)', bpm: 185, key: 'svt' },
          { name: 'Ventricular Tachycardia', bpm: 170, key: 'vtach' },
          { name: 'Anterior STEMI', bpm: 92, key: 'stemi' },
          { name: '3rd Degree Heart Block', bpm: 36, key: 'chb' }
        ];
        let active = RHYTHMS[0], offset = 0, running = true, raf = null, quizMode = false;
        addCleanup(() => { running = false; cancelAnimationFrame(raf); });

        root.innerHTML = `
          <div class="ext-pill-bar" id="ecgChips"></div>
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
            <span id="ecgBpmBadge" style="font-family:Inter,monospace;font-weight:800;color:#0f766e;font-size:15px;">HR: 74 BPM</span>
            <div style="display:flex;gap:8px;">
              <button id="ecgPause" class="btn-secondary" style="padding:5px 12px;"><i class="fa-solid fa-pause"></i> إيقاف / تشغيل</button>
              <button id="ecgQuizBtn" class="btn-secondary" style="padding:5px 12px;"><i class="fa-solid fa-shuffle"></i> اختبرني بنظم عشوائي</button>
            </div>
          </div>
          <canvas id="ecgCv" class="ecg-cv" width="820" height="215"></canvas>
          <div id="ecgQuizArea"></div>
          <div class="toolbar-actions"><button id="ecgExplain" class="btn-primary"><i class="fa-solid fa-heart-pulse"></i> شرح معايير هذا النظم وخطة ACLS</button></div>
          <div id="ecgOut"></div>`;

        const sampleY = (x, key) => {
          const mid = 120;
          if (key === 'vtach') return mid - Math.sin(x * 0.14) * 58;
          if (key === 'flutter') {
            const p = x % 110;
            if (p > 48 && p < 54) return mid - 64;
            return mid - ((x % 28) / 28) * 18 + 9;
          }
          if (key === 'svt') {
            const p = x % 70;
            if (p > 26 && p < 31) return mid - 65;
            if (p >= 31 && p < 35) return mid + 18;
            if (p >= 44 && p < 56) return mid - Math.sin((p - 44) / 12 * Math.PI) * 16;
            return mid;
          }
          if (key === 'afib') {
            const p = (x + Math.floor(x / 105) * 19) % 105;
            if (p > 40 && p < 46) return mid - 66;
            if (p >= 46 && p < 51) return mid + 16;
            return mid + Math.sin(x * 0.85) * 4.5;
          }
          if (key === 'stemi') {
            const p = x % 140;
            if (p > 20 && p < 34) return mid - Math.sin((p - 20) / 14 * Math.PI) * 12;
            if (p >= 45 && p < 50) return mid + 10;
            if (p >= 50 && p < 56) return mid - 68;
            if (p >= 56 && p < 88) return mid - 28;
            if (p >= 88 && p < 106) return mid - Math.cos((p - 88) / 18 * Math.PI / 2) * 28;
            return mid;
          }
          if (key === 'chb') {
            const q = x % 240, pWave = x % 95;
            let y = mid;
            if (pWave > 10 && pWave < 24) y -= Math.sin((pWave - 10) / 14 * Math.PI) * 12;
            if (q > 100 && q < 114) y = mid - 54;
            else if (q >= 114 && q < 124) y = mid + 24;
            return y;
          }
          const p = x % 140;
          if (p > 20 && p < 34) return mid - Math.sin((p - 20) / 14 * Math.PI) * 12;
          if (p >= 45 && p < 49) return mid + 10;
          if (p >= 49 && p < 55) return mid - 68;
          if (p >= 55 && p < 60) return mid + 18;
          if (p >= 78 && p < 102) return mid - Math.sin((p - 78) / 24 * Math.PI) * 20;
          return mid;
        };

        const cv = root.querySelector('#ecgCv'), ctx = cv.getContext('2d');
        const loop = () => {
          if (running) offset += 2.2;
          ctx.clearRect(0, 0, cv.width, cv.height);
          ctx.strokeStyle = '#10b981'; ctx.lineWidth = 2.4; ctx.beginPath();
          for (let x = 0; x < cv.width; x++) {
            const y = sampleY(x + offset, active.key);
            if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
          }
          ctx.stroke();
          raf = requestAnimationFrame(loop);
        };
        raf = requestAnimationFrame(loop);

        const setRhythm = r => {
          active = r; quizMode = false;
          root.querySelector('#ecgQuizArea').innerHTML = '';
          root.querySelector('#ecgBpmBadge').textContent = `HR: ${r.bpm} BPM — ${r.name}`;
          root.querySelectorAll('#ecgChips .ext-chip').forEach(c => c.classList.toggle('active', c.dataset.k === r.key));
        };

        const chips = root.querySelector('#ecgChips');
        RHYTHMS.forEach(r => {
          const b = document.createElement('button');
          b.className = 'ext-chip'; b.dataset.k = r.key; b.textContent = r.name;
          b.onclick = () => setRhythm(r);
          chips.appendChild(b);
        });
        setRhythm(RHYTHMS[0]);

        root.querySelector('#ecgPause').onclick = () => { running = !running; };
        root.querySelector('#ecgQuizBtn').onclick = () => {
          active = RHYTHMS[Math.floor(Math.random() * RHYTHMS.length)];
          quizMode = true;
          root.querySelector('#ecgBpmBadge').textContent = `HR: ${active.bpm} BPM — [وضع الاختبار: ما هو النظم؟]`;
          root.querySelectorAll('#ecgChips .ext-chip').forEach(c => c.classList.remove('active'));
          const qa = root.querySelector('#ecgQuizArea');
          qa.innerHTML = `<div class="ext-box"><div style="font-weight:800;margin-bottom:8px;">اختر التشخيص الصحيح للنظم المعروض:</div><div class="ext-pill-bar">${RHYTHMS.map(r => `<button class="ext-chip" data-ans="${r.key}">${r.name}</button>`).join('')}</div><div id="ecgQRes" style="font-weight:800;margin-top:6px;"></div></div>`;
          qa.querySelectorAll('button').forEach(b => {
            b.onclick = () => {
              const ok = b.dataset.ans === active.key;
              qa.querySelector('#ecgQRes').innerHTML = ok
                ? `<span style="color:var(--dark-green);">✓ إجابة صحيحة! (${active.name})</span>`
                : `<span style="color:var(--danger);">✗ غير دقيق — النظم الصحيح هو: ${active.name}</span>`;
            };
          });
        };

        root.querySelector('#ecgExplain').onclick = async () => {
          const btn = root.querySelector('#ecgExplain'), out = root.querySelector('#ecgOut');
          btn.disabled = true; btn.innerHTML = '<span class="loading-spinner"></span> جارٍ التحليل...';
          try {
            const res = await askAI('أنت أستاذ قلبية. اشرح هذا النظم: معايير التشخيص على التخطيط، الأسباب، خطة التدبير الإسعافي (ACLS)، واللآلئ الامتحانية.', active.name);
            renderMDOut(out, res, 'mednerd-ecg');
          } catch (e) { out.innerHTML = `<div class="error-alert">${esc(e.message)}</div>`; }
          finally { btn.disabled = false; btn.innerHTML = '<i class="fa-solid fa-heart-pulse"></i> شرح معايير هذا النظم وخطة ACLS'; }
        };
      }
    },

    /* 9. ABG Analyzer Pro — حاسبة كاملة (AG المصححة + Delta-Delta + Winter + P/F) */
    {
      id: 'ext_abg', category: 'clinical', name: 'ABG Pro Analyzer', icon: 'fa-lungs', badge: 'حاسبة ABG',
      desc: 'تحليل غازات الدم الشرياني مع حساب فجوة الأنيونات المصححة بالألبومين، نسبة Delta-Delta، وينتر، وP/F Ratio.',
      keywords: 'abg acid base ph paco2 hco3 anion gap delta winter غازات الدم حماض قلاء',
      customRender(root) {
        root.innerHTML = `
          <div class="form-row">
            <div><label class="form-label">pH (7.35-7.45):</label><input id="abgPh" type="number" step="0.01" class="form-input" placeholder="7.26"></div>
            <div><label class="form-label">PaCO2 (35-45):</label><input id="abgCo2" type="number" class="form-input" placeholder="26"></div>
            <div><label class="form-label">HCO3 (22-26):</label><input id="abgHco3" type="number" class="form-input" placeholder="12"></div>
          </div>
          <div class="form-row">
            <div><label class="form-label">Na+ (135-145):</label><input id="abgNa" type="number" class="form-input" placeholder="140"></div>
            <div><label class="form-label">Cl- (98-106):</label><input id="abgCl" type="number" class="form-input" placeholder="100"></div>
            <div><label class="form-label">Albumin g/dL (اختياري):</label><input id="abgAlb" type="number" step="0.1" class="form-input" placeholder="4.0"></div>
          </div>
          <div class="form-row">
            <div><label class="form-label">PaO2 / FiO2 (اختياري مثل 80/0.4):</label><input id="abgPf" class="form-input" placeholder="80/0.4"></div>
            <div><label class="form-label">السياق السريري:</label><input id="abgCtx" class="form-input" placeholder="مثال: مريض سكري مع إقياء"></div>
          </div>
          <div class="toolbar-actions"><button id="abgRun" class="btn-primary"><i class="fa-solid fa-calculator"></i> تحليل وحساب ABG بالكامل</button></div>
          <div id="abgQuick"></div><div id="abgOut"></div>`;

        root.querySelector('#abgRun').onclick = async () => {
          const ph = parseFloat(root.querySelector('#abgPh').value), co2 = parseFloat(root.querySelector('#abgCo2').value), hco3 = parseFloat(root.querySelector('#abgHco3').value);
          const na = parseFloat(root.querySelector('#abgNa').value), cl = parseFloat(root.querySelector('#abgCl').value), alb = parseFloat(root.querySelector('#abgAlb').value);
          const pfRaw = root.querySelector('#abgPf').value.trim(), ctx = root.querySelector('#abgCtx').value.trim();
          if (isNaN(ph) || isNaN(co2) || isNaN(hco3)) { root.querySelector('#abgOut').innerHTML = '<div class="error-alert">أدخل قيم pH و PaCO2 و HCO3.</div>'; return; }

          const agNum = (!isNaN(na) && !isNaN(cl)) ? (na - (cl + hco3)) : null;
          const corrAg = (agNum !== null && !isNaN(alb)) ? (agNum + 2.5 * (4.0 - alb)) : agNum;
          const deltaRatio = (corrAg !== null && (24 - hco3) !== 0) ? ((corrAg - 12) / (24 - hco3)).toFixed(2) : '—';
          const winter = (1.5 * hco3 + 8).toFixed(1);
          let pfVal = '—';
          if (pfRaw.includes('/')) { const [po2, fio2] = pfRaw.split('/').map(Number); if (po2 && fio2) pfVal = Math.round(po2 / fio2); }

          root.querySelector('#abgQuick').innerHTML = `
            <div class="ext-kpi-grid">
              <div class="ext-kpi"><div class="ext-kpi-val">${ph}</div><div class="ext-kpi-lbl">pH</div></div>
              <div class="ext-kpi"><div class="ext-kpi-val">${corrAg !== null ? corrAg.toFixed(1) : '—'}</div><div class="ext-kpi-lbl">Corrected AG</div></div>
              <div class="ext-kpi"><div class="ext-kpi-val">${deltaRatio}</div><div class="ext-kpi-lbl">Delta / Delta</div></div>
              <div class="ext-kpi"><div class="ext-kpi-val">${winter} ± 2</div><div class="ext-kpi-lbl">Winter's PaCO2</div></div>
              <div class="ext-kpi"><div class="ext-kpi-val">${pfVal}</div><div class="ext-kpi-lbl">P/F Ratio</div></div>
            </div>`;

          const btn = root.querySelector('#abgRun');
          btn.disabled = true; btn.innerHTML = '<span class="loading-spinner"></span> جارٍ التحليل...';
          try {
            const res = await askAI('أنت أستاذ عناية مركزة. فسّر غازات الدم الشرياني بدقة في جدول وخطوات: الاضطراب الأولي، تقييم المعاوضة (وينتر)، فجوة الأنيونات المصححة وDelta-Delta لكشف الاضطرابات المختلطة، الأسباب (MUDPILES/HARDUP)، والتدبير.', `pH=${ph}, PaCO2=${co2}, HCO3=${hco3}, CorrectedAG=${corrAg}, DeltaRatio=${deltaRatio}, P/F=${pfVal}, Context=${ctx}`);
            renderMDOut(root.querySelector('#abgOut'), res, 'mednerd-abg');
          } catch (e) { root.querySelector('#abgOut').innerHTML = `<div class="error-alert">${esc(e.message)}</div>`; }
          finally { btn.disabled = false; btn.innerHTML = '<i class="fa-solid fa-calculator"></i> تحليل وحساب ABG بالكامل'; }
        };
      }
    },

    /* 10. MedPlanner Pro — جدول دراسي + مهام يدوية + شريط إنجاز + طباعة PDF */
    {
      id: 'ext_planner', category: 'study', name: 'MedPlanner', icon: 'fa-calendar-check', badge: 'تخطيط',
      desc: 'توليد جدول دراسي مخصص مع إضافة مهام يدوية، تتبع نسبة الإنجاز، وطباعة الجدول كـ PDF.',
      keywords: 'planner schedule study plan جدول دراسي خطة تنظيم وقت',
      customRender(root) {
        const KEY = 'mednerd_planner_tasks';
        let tasks = [];
        try { tasks = JSON.parse(localStorage.getItem(KEY) || '[]'); } catch (_) {}
        const save = () => { try { localStorage.setItem(KEY, JSON.stringify(tasks)); } catch (_) {} };

        root.innerHTML = `
          <div class="form-row">
            <div><label class="form-label">المواد أو المواضيع:</label><input id="mpSubs" class="form-input" placeholder="مثال: تشريح، فيزيولوجيا، أدوية"></div>
            <div><label class="form-label">عدد الأيام:</label><input id="mpDays" type="number" class="form-input" value="7" min="1" max="30"></div>
            <div><label class="form-label">ساعات الدراسة يومياً:</label><input id="mpHrs" type="number" class="form-input" value="5" min="1" max="16"></div>
          </div>
          <div class="toolbar-actions">
            <button id="mpGen" class="btn-primary"><i class="fa-solid fa-wand-magic-sparkles"></i> إنشاء خطة دراسية</button>
            <button id="mpPrint" class="btn-secondary"><i class="fa-solid fa-print"></i> طباعة الجدول</button>
            <button id="mpClear" class="btn-secondary" style="border-color:var(--danger);color:var(--danger);">مسح الكل</button>
          </div>
          <div style="display:flex;gap:8px;margin-top:12px;">
            <input id="mpManual" class="form-input" placeholder="أضف مهمة يدوياً...">
            <button id="mpAdd" class="btn-secondary">+ إضافة</button>
          </div>
          <div id="mpList" style="margin-top:14px;"></div>`;

        const draw = () => {
          const host = root.querySelector('#mpList');
          if (!tasks.length) { host.innerHTML = '<div style="color:var(--muted-text);font-size:13.5px;">لا توجد مهام مجدولة حالياً.</div>'; return; }
          const doneCount = tasks.filter(x => x.done).length;
          const pct = Math.round((doneCount / tasks.length) * 100);
          host.innerHTML = `
            <div style="font-size:13px;font-weight:800;color:var(--petrol);">نسبة الإنجاز: ${doneCount} / ${tasks.length} (${pct}%)</div>
            <div class="mf-prog"><div class="mf-prog-fill" style="width:${pct}%"></div></div>
            ${tasks.map((t, i) => `
              <div class="ext-box" style="padding:11px 14px;margin-top:8px;display:flex;align-items:center;justify-content:space-between;gap:10px;${t.done ? 'opacity:.6;text-decoration:line-through;' : ''}">
                <label style="display:flex;align-items:center;gap:10px;cursor:pointer;font-weight:700;font-size:14px;">
                  <input type="checkbox" data-i="${i}" ${t.done ? 'checked' : ''} style="width:17px;height:17px;accent-color:var(--petrol);">
                  <span><b>${esc(t.day)}:</b> ${esc(t.task)}</span>
                </label>
                <button class="btn-secondary" data-del="${i}" style="padding:3px 8px;font-size:12px;border-color:var(--danger);color:var(--danger);"><i class="fa-solid fa-xmark"></i></button>
              </div>`).join('')}`;
          host.querySelectorAll('input[type=checkbox]').forEach(cb => cb.onchange = () => { tasks[+cb.dataset.i].done = cb.checked; save(); if (cb.checked) saveStat('tasksDone'); draw(); });
          host.querySelectorAll('[data-del]').forEach(b => b.onclick = () => { tasks.splice(+b.dataset.del, 1); save(); draw(); });
        };
        draw();

        root.querySelector('#mpAdd').onclick = () => { const v = root.querySelector('#mpManual').value.trim(); if (!v) return; tasks.push({ day: 'مهمة', task: v, done: false }); root.querySelector('#mpManual').value = ''; save(); draw(); };
        root.querySelector('#mpClear').onclick = () => { tasks = []; save(); draw(); };
        root.querySelector('#mpPrint').onclick = () => {
          if (!tasks.length) return;
          const tbl = `| اليوم | المهمة الدراسية | الحالة |\n|---|---|---|\n` + tasks.map(t => `| ${t.day} | ${t.task} | ${t.done ? 'مكتمل' : 'قيد الإنجاز'} |`).join('\n');
          if (typeof window.printMarkdownReport === 'function') window.printMarkdownReport('MedPlanner Schedule', md(tbl));
        };
        root.querySelector('#mpGen').onclick = async () => {
          const subs = root.querySelector('#mpSubs').value.trim(), days = root.querySelector('#mpDays').value, hrs = root.querySelector('#mpHrs').value;
          if (!subs) return;
          const btn = root.querySelector('#mpGen');
          btn.disabled = true; btn.innerHTML = '<span class="loading-spinner"></span> جارٍ بناء الجدول...';
          try {
            const raw = await askAI(`صمّم خطة دراسية عملية لمدة ${days} أيام بمعدل ${hrs} ساعات يومياً مع تخصيص مراجعة وتكرار متباعد. أخرج JSON فقط: {"tasks":[{"day":"اليوم 1","task":"المهمة المركزة"}]}`, subs);
            tasks = (parseJSON(raw).tasks || []).map(x => ({ ...x, done: false }));
            save(); draw();
          } catch (e) { root.querySelector('#mpList').innerHTML = `<div class="error-alert">${esc(e.message)}</div>`; }
          finally { btn.disabled = false; btn.innerHTML = '<i class="fa-solid fa-wand-magic-sparkles"></i> إنشاء خطة دراسية'; }
        };
      }
    },

    /* 11. Focus Study Room Pro — بومودورو + تنبيه صوتي + قائمة أهداف + رابط دعوة */
    {
      id: 'ext_studyroom', category: 'study', name: 'Focus Study Room', icon: 'fa-users-rectangle', badge: 'غرفة دراسة',
      desc: 'غرفة تركيز بمؤقت بومودورو مع تنبيه صوتي عند انتهاء الجلسة، قائمة أهداف، ونسخ رابط دعوة للزملاء.',
      keywords: 'study room pomodoro timer focus غرفة دراسة بومودورو تركيز',
      customRender(root) {
        let tId = null, sec = 25 * 60, goals = [];
        addCleanup(() => clearInterval(tId));
        const code = sessionStorage.getItem('mednerd_pending_room') || ('MN-' + Math.random().toString(36).slice(2, 6).toUpperCase());

        root.innerHTML = `
          <div class="ext-box" style="text-align:center;">
            <div style="display:flex;justify-content:center;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:8px;">
              <span style="font-size:13px;font-weight:700;color:var(--muted-text);">رمز الغرفة: <b style="color:var(--petrol);" dir="ltr">${code}</b></span>
              <button id="srCopyLink" class="btn-secondary" style="padding:4px 10px;font-size:12px;"><i class="fa-solid fa-link"></i> نسخ رابط الدعوة</button>
            </div>
            <div id="srClock" style="font-size:54px;font-weight:800;font-family:Inter,monospace;color:var(--petrol);margin:8px 0;" dir="ltr">25:00</div>
            <div class="toolbar-actions" style="justify-content:center;">
              <button id="srStart" class="btn-primary"><i class="fa-solid fa-play"></i> ابدأ</button>
              <button id="srStop" class="btn-secondary">إيقاف</button>
              <button class="btn-secondary" data-m="25">25 د</button>
              <button class="btn-secondary" data-m="50">50 د</button>
              <button class="btn-secondary" data-m="5">استراحة 5 د</button>
            </div>
          </div>
          <div class="ext-box">
            <label class="form-label">أهداف جلسة التركيز الحالية:</label>
            <div style="display:flex;gap:8px;"><input id="srGoalIn" class="form-input" placeholder="مثال: إنهاء محاضرة الجهاز العصبي"><button id="srGoalAdd" class="btn-primary" style="padding:8px 16px;">+</button></div>
            <div id="srGoals" style="margin-top:10px;"></div>
          </div>`;

        const upd = () => { const el = root.querySelector('#srClock'); if (el) el.textContent = `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`; };
        const drawGoals = () => {
          root.querySelector('#srGoals').innerHTML = goals.map((g, i) => `
            <label style="display:flex;align-items:center;gap:8px;padding:7px 0;font-weight:700;font-size:13.5px;${g.d ? 'text-decoration:line-through;opacity:.6;' : ''}">
              <input type="checkbox" data-i="${i}" ${g.d ? 'checked' : ''} style="width:16px;height:16px;accent-color:var(--petrol);"><span>${esc(g.t)}</span>
            </label>`).join('');
          root.querySelectorAll('#srGoals input').forEach(cb => cb.onchange = () => { goals[+cb.dataset.i].d = cb.checked; drawGoals(); });
        };

        root.querySelector('#srCopyLink').onclick = () => {
          const url = location.origin + location.pathname + '?room=' + code;
          if (typeof window.copyTextSafe === 'function') window.copyTextSafe(url);
          root.querySelector('#srCopyLink').innerHTML = '<i class="fa-solid fa-check"></i> تم النسخ';
        };
        root.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { clearInterval(tId); sec = +b.dataset.m * 60; upd(); });
        root.querySelector('#srStop').onclick = () => clearInterval(tId);
        root.querySelector('#srStart').onclick = () => {
          clearInterval(tId);
          tId = setInterval(() => { if (sec > 0) { sec--; upd(); } else { clearInterval(tId); beep(); saveStat('focusSessions'); } }, 1000);
        };
        root.querySelector('#srGoalAdd').onclick = () => { const v = root.querySelector('#srGoalIn').value.trim(); if (!v) return; goals.push({ t: v, d: false }); root.querySelector('#srGoalIn').value = ''; drawGoals(); };
      }
    },

    /* 12. MedProgress Pro — لوحة الأداء + سلسلة الالتزام + توصية أكاديمية مخصصة */
    {
      id: 'ext_progress', category: 'study', name: 'MedProgress', icon: 'fa-chart-line', badge: 'إحصائيات',
      desc: 'لوحة متابعة إنجازاتك وسلسلة الالتزام اليومي مع تحليل نقاط القوة وتوصية دراسية مخصصة.',
      keywords: 'progress stats analytics dashboard تقدم اداء احصائيات',
      customRender(root) {
        let st = {};
        try { st = JSON.parse(localStorage.getItem('mednerd_ext_stats') || '{}'); } catch (_) {}
        root.innerHTML = `
          <div class="ext-kpi-grid">
            <div class="ext-kpi"><div class="ext-kpi-val">${st.streak || 1}</div><div class="ext-kpi-lbl">أيام الالتزام</div></div>
            <div class="ext-kpi"><div class="ext-kpi-val">${st.exams || 0}</div><div class="ext-kpi-lbl">امتحانات مكتملة</div></div>
            <div class="ext-kpi"><div class="ext-kpi-val">${st.clinicalCases || 0}</div><div class="ext-kpi-lbl">حالات سريرية</div></div>
            <div class="ext-kpi"><div class="ext-kpi-val">${st.flashcards || 0}</div><div class="ext-kpi-lbl">بطاقات مُتقنة</div></div>
            <div class="ext-kpi"><div class="ext-kpi-val">${st.tutorLessons || 0}</div><div class="ext-kpi-lbl">دروس سبورة</div></div>
            <div class="ext-kpi"><div class="ext-kpi-val">${st.mindmaps || 0}</div><div class="ext-kpi-lbl">خرائط ذهنية</div></div>
          </div>
          <div class="toolbar-actions">
            <button id="prAdv" class="btn-primary"><i class="fa-solid fa-compass"></i> خطة تحسين مخصصة بناءً على أدائي</button>
            <button id="prReset" class="btn-secondary">تصفير الإحصائيات</button>
          </div>
          <div id="prOut"></div>`;
        root.querySelector('#prReset').onclick = () => { localStorage.removeItem('mednerd_ext_stats'); this.customRender(root); };
        root.querySelector('#prAdv').onclick = async () => {
          const out = root.querySelector('#prOut');
          out.innerHTML = '<div class="ext-box" style="color:var(--petrol);font-weight:700;">جارٍ تحليل أدائك...</div>';
          try {
            const res = await askAI('أنت مرشد أكاديمي طبي. حلّل إحصائيات الطالب وأعطه خطة عملية من 4 نقاط لموازنة الحفظ والفهم والتدريب السريري والامتحاني.', JSON.stringify(st));
            renderMDOut(out, res, 'mednerd-progress-plan');
          } catch (e) { out.innerHTML = `<div class="error-alert">${esc(e.message)}</div>`; }
        };
      }
    },

    /* 13. OSCE & Oral Viva Interactive Examiner — امتحان شفوي تفاعلي متعدد الجولات */
    {
      id: 'ext_medexam_sys', category: 'exam', name: 'Oral Viva Examiner', icon: 'fa-user-tie', badge: 'امتحان شفوي',
      desc: 'لجنة امتحان شفوي تفاعلية تطرح عليك سؤالاً تلو الآخر وتناقش إجاباتك ثم تمنحك الدرجة والتقرير النهائي.',
      keywords: 'viva oral exam examiner امتحان شفوي مقابلة ممتحن',
      customRender(root) {
        let hist = [];
        root.innerHTML = `
          <div class="form-row">
            <div><label class="form-label">المادة أو الموضوع:</label><input id="vvTopic" class="form-input" placeholder="مثال: الجراحة العامة — التهاب المرارة الحاد"></div>
            <div><label class="form-label">صرامة الممتحن:</label><select id="vvMode" class="form-select"><option value="متوازن ومشجع">أكاديمي متوازن</option><option value="صارم يطرح أسئلة فخّية متعمقة (Viva Board)">ممتحن بورد صارم</option></select></div>
          </div>
          <div class="toolbar-actions"><button id="vvStart" class="btn-primary"><i class="fa-solid fa-comments"></i> ابدأ الامتحان الشفوي</button></div>
          <div id="vvStage"></div>`;

        const addB = (role, txt) => {
          const log = root.querySelector('#vvLog'); if (!log) return;
          const b = document.createElement('div');
          b.className = 'chat-bubble ' + (role === 'user' ? 'user' : 'patient');
          b.innerHTML = `<div style="font-size:11.5px;font-weight:800;margin-bottom:4px;">${role === 'user' ? 'إجابتك:' : 'الممتحن:'}</div><div data-notr="1">${role === 'user' ? esc(txt) : md(txt)}</div>`;
          log.appendChild(b); log.scrollTop = log.scrollHeight;
        };

        root.querySelector('#vvStart').onclick = async () => {
          const topic = root.querySelector('#vvTopic').value.trim(), mode = root.querySelector('#vvMode').value;
          if (!topic) return;
          const btn = root.querySelector('#vvStart');
          btn.disabled = true; btn.innerHTML = '<span class="loading-spinner"></span> جارٍ بدء اللجنة...';
          const sys = `أنت رئيس لجنة امتحان شفوي طبي (${mode}) في موضوع: ${topic}. اطرح سؤالاً واحداً فقط في كل رد، قيّم إجابة الطالب بجملة ثم انتقل لسؤال أعمق متفرع منها. عند طلب التقييم النهائي اعرض الدرجة من 100 وتقريراً شاملاً.` + PRO_RULE;
          hist = [{ role: 'user', parts: [{ text: 'أنا جاهز للامتحان الشفوي. اطرح السؤال الأول.' }] }];
          try {
            const q1 = await window.callGeminiAPI({ systemInstruction: sys, contents: hist });
            hist.push({ role: 'model', parts: [{ text: q1 }] });
            const st = root.querySelector('#vvStage');
            st.innerHTML = `
              <div id="vvLog" class="chat-container" style="margin-top:14px;"></div>
              <div class="form-group"><textarea id="vvAns" class="form-textarea" rows="3" placeholder="اكتب إجابتك للممتحن..."></textarea></div>
              <div class="toolbar-actions">
                <button id="vvSend" class="btn-primary">إرسال الإجابة</button>
                <button id="vvEnd" class="btn-secondary" style="border-color:var(--dark-green);color:var(--dark-green);">إنهاء الامتحان والدرجة النهائية</button>
              </div>
              <div id="vvEval"></div>`;
            addB('model', q1);

            st.querySelector('#vvSend').onclick = async () => {
              const ta = st.querySelector('#vvAns'), val = ta.value.trim(); if (!val) return;
              ta.value = ''; addB('user', val); hist.push({ role: 'user', parts: [{ text: val }] });
              const sb = st.querySelector('#vvSend'); sb.disabled = true;
              try {
                const rep = await window.callGeminiAPI({ systemInstruction: sys, contents: hist });
                hist.push({ role: 'model', parts: [{ text: rep }] }); addB('model', rep);
              } catch (e) { hist.pop(); addB('model', e.message); }
              finally { sb.disabled = false; }
            };
            st.querySelector('#vvEnd').onclick = async () => {
              const eb = st.querySelector('#vvEnd'); eb.disabled = true;
              try {
                const rep = await window.callGeminiAPI({ systemInstruction: sys, contents: [...hist, { role: 'user', parts: [{ text: 'انتهى الامتحان الشفوي. قيّم أدائي بالدرجة من 100 ونقاط القوة والضعف.' }] }] });
                saveStat('exams'); renderMDOut(st.querySelector('#vvEval'), rep, 'mednerd-viva-eval');
              } catch (e) { st.querySelector('#vvEval').innerHTML = `<div class="error-alert">${esc(e.message)}</div>`; }
              finally { eb.disabled = false; }
            };
          } catch (e) { root.querySelector('#vvStage').innerHTML = `<div class="error-alert">${esc(e.message)}</div>`; }
          finally { btn.disabled = false; btn.innerHTML = '<i class="fa-solid fa-comments"></i> ابدأ الامتحان الشفوي'; }
        };
      }
    },

    /* 14–18. أدوات أكاديمية وسريرية فائقة العائد */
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
      async prep(v) { return { system: 'أنت ممتحن أكاديمي. قيّم شرح الطالب بجدول درجات من 100 (الدقة، البساطة، اكتمال الآلية، الربط السريري)، وحدّد الفجوات العلمية وصحّحها بدقة.' + PRO_RULE, parts: [{ text: `المفهوم: ${v.fe_topic}\nشرح الطالب:\n${v.fe_exp}` }] }; }
    },
    {
      id: 'ext_ddx', category: 'clinical', name: 'DDx Matrix Trainer', icon: 'fa-stethoscope', badge: 'تشخيص تفريقي',
      desc: 'بناء مصفوفة التشخيص التفريقي (الأكثر احتمالاً، Must-Not-Miss، الفحوص الحاسمة، والخطوة الأولى).',
      keywords: 'ddx differential diagnosis matrix تشخيص تفريقي مصفوفة',
      btn: ['fa-magnifying-glass-plus', 'بناء مصفوفة التشخيص'], loading: 'جارٍ بناء المصفوفة...',
      fields: [{ id: 'ddx_in', type: 'textarea', rows: 5, label: 'القصة السريرية والأعراض:', ph: 'أدخل العمر، الجنس، الشكوى، العلامات الحيوية...' }],
      validate: v => !v.ddx_in && 'أدخل معطيات الحالة أولاً.',
      async prep(v) { return { system: 'أنت أستاذ طب باطني. أنشئ مصفوفة تشخيص تفريقي في جدول: (التشخيص | الفئة: الأكثر احتمالاً / Must-Not-Miss | العلامات المميّزة | الفحص الذهبي | الخطوة الإسعافية الأولى).' + PRO_RULE, parts: [{ text: v.ddx_in }] }; }
    },
    {
      id: 'ext_labpanel', category: 'science', name: 'Lab Panel Interpreter', icon: 'fa-vials', badge: 'لوحات مخبرية',
      desc: 'تفسير متكامل للوحات التحاليل الكاملة (CBC, CMP, LFTs, Coags) واكتشاف الأنماط المرضية.',
      keywords: 'lab panel cbc lft cmp تحاليل شاملة لوحة مخبرية',
      btn: ['fa-flask', 'تفسير اللوحة المخبرية'], loading: 'جارٍ تفسير النتائج...',
      fields: [
        { id: 'lp_in', type: 'textarea', rows: 6, label: 'نتائج التحاليل المخبرية:', ph: 'مثال: Hb 9.2, MCV 70, WBC 14000, Plt 450000, Ferritin 8...' },
        { id: 'lp_ctx', type: 'text', label: 'العمر / الجنس / السياق (اختياري):', ph: 'مثال: امرأة 32 سنة تعاني من إرهاق' }
      ],
      validate: v => !v.lp_in && 'أدخل نتائج التحاليل أولاً.',
      async prep(v) { return { system: 'أنت أستاذ طب مخبري وباطني. فسّر اللوحة كاملة: 1) جدول القيم الشاذة ودلالتها 2) النمط المرضي الجامع (Pattern Recognition) 3) التشخيص التفريقي المرتب 4) الفحوص التأكيدية التالية.' + PRO_RULE, parts: [{ text: v.lp_in + (v.lp_ctx ? `\nالسياق: ${v.lp_ctx}` : '') }] }; }
    },
    {
      id: 'ext_drugs', category: 'clinical', name: 'Drug Interaction Checker', icon: 'fa-pills', badge: 'دوائيات',
      desc: 'فحص التداخلات الدوائية (الحركية والديناميكية) مع تصنيف الخطورة واقتراح البدائل الآمنة.',
      keywords: 'drug interaction pharmacology ادوية تداخلات دوائية صيدلة',
      btn: ['fa-shield-virus', 'فحص التداخلات الدوائية'], loading: 'جارٍ فحص التداخلات...',
      fields: [{ id: 'dr_in', type: 'textarea', rows: 4, label: 'قائمة الأدوية:', ph: 'مثال: Warfarin, Amiodarone, Aspirin, Omeprazole' }],
      validate: v => !v.dr_in && 'أدخل دواءين على الأقل.',
      async prep(v) { return { system: 'أنت أستاذ علم الأدوية السريري. افحص جميع التداخلات في جدول: (الدواءان | درجة الخطورة Major/Moderate/Minor | الآلية PK/PD | التأثير السريري | البديل الآمن أو التدبير).' + PRO_RULE, parts: [{ text: v.dr_in }] }; }
    },
    {
      id: 'ext_research', category: 'science', name: 'Research Lab & PubMed', icon: 'fa-microscope', badge: 'بحث علمي',
      desc: 'صياغة سؤال البحث بنمط PICO وبناء استعلام PubMed MeSH مع رابط فتح مباشر في PubMed.',
      keywords: 'research pubmed pico mesh بحث علمي منهجية مقالة',
      customRender(root) {
        root.innerHTML = `
          <div class="form-group"><label class="form-label">فكرة البحث الطبي أو السؤال السريري:</label><textarea id="rsIn" class="form-textarea" rows="4" placeholder="مثال: فعالية SGLT2 inhibitors في فشل القلب غير السكري"></textarea></div>
          <div class="toolbar-actions"><button id="rsRun" class="btn-primary"><i class="fa-solid fa-book-open-reader"></i> بناء خطة PICO واستعلام PubMed</button></div>
          <div id="rsLink"></div><div id="rsOut"></div>`;
        root.querySelector('#rsRun').onclick = async () => {
          const val = root.querySelector('#rsIn').value.trim(); if (!val) return;
          const btn = root.querySelector('#rsRun');
          btn.disabled = true; btn.innerHTML = '<span class="loading-spinner"></span> جارٍ بناء الخطة...';
          try {
            const raw = await askAI('أنت أستاذ منهجية بحث طبي (EBM). أخرج JSON فقط: {"pubmedQuery":"استعلام PubMed جاهز باستخدام MeSH و AND/OR","reportMarkdown":"تقرير ماركداون شامل يحتوي: 1) جدول PICO 2) تصميم الدراسة المقترح ومعايير الإدخال والاستبعاد 3) التحليل الإحصائي المقترح"}', val);
            const j = parseJSON(raw);
            if (j.pubmedQuery) {
              root.querySelector('#rsLink').innerHTML = `<div class="ext-box" style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;"><code dir="ltr" style="font-size:12.5px;color:var(--petrol);word-break:break-all;">${esc(j.pubmedQuery)}</code><a href="https://pubmed.ncbi.nlm.nih.gov/?term=${encodeURIComponent(j.pubmedQuery)}" target="_blank" rel="noopener noreferrer" class="btn-primary" style="padding:7px 14px;font-size:13px;"><i class="fa-solid fa-arrow-up-right-from-square"></i> فتح في PubMed</a></div>`;
            }
            renderMDOut(root.querySelector('#rsOut'), j.reportMarkdown || raw, 'mednerd-research-pico');
          } catch (e) { root.querySelector('#rsOut').innerHTML = `<div class="error-alert">${esc(e.message)}</div>`; }
          finally { btn.disabled = false; btn.innerHTML = '<i class="fa-solid fa-book-open-reader"></i> بناء خطة PICO واستعلام PubMed'; }
        };
      }
    }
  ];

  /* ============ 5. الربط الآمن مع نواة index.html ============ */
  function registerExtensions() {
    if (!Array.isArray(window.TOOLS)) return;

    EXT_TOOLS.forEach(t => {
      if (!window.TOOLS.some(x => x.id === t.id)) window.TOOLS.push(t);
    });

    if (typeof window.openToolWorkspace === 'function' && !window._mednerdOrigOpen) {
      window._mednerdOrigOpen = window.openToolWorkspace;
      window.openToolWorkspace = function (toolId) {
        runCleanups();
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

    if (typeof window.doCloseWorkspace === 'function' && !window._mednerdOrigClose) {
      window._mednerdOrigClose = window.doCloseWorkspace;
      window.doCloseWorkspace = function () {
        runCleanups();
        return window._mednerdOrigClose();
      };
    }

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
