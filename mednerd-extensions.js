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
   MEDNERD — ADVANCED MEDICAL SUITE v4.0 (WORLD-CLASS EDITION)
   100% Compatible with index.html & callGeminiAPI integration
   ============================================================================ */
(function () {
  'use strict';
  if (window.MEDNERD_EXT_LOADED) return;
  window.MEDNERD_EXT_LOADED = true;

  const EXT_PRO_RULE = `
معيار الجودة الأكاديمية (إلزامي):
- قدّم محتوى طبياً بمستوى المراجع العالمية (USMLE / AMBOSS / Harrison's / UpToDate) يغني الطالب عن البحث المتفرق.
- استخدم هيكلة احترافية: عناوين واضحة، جداول مقارنة (Markdown Tables)، قوائم مرقمة، ولآلئ امتحانية (High-Yield Pearls).
- اكتب بلغة عربية طبية رصينة مع إبقاء المصطلحات الطبية بالإنجليزية بين قوسين.
- ادخل في صلب العلم مباشرة دون أي مقدمات إنشائية أو تنبيهات متكررة.`;

  /* ==========================================================================
     0. حقن التنسيقات الموحدة (CSS) بالهوية الطبية العالمية
     ========================================================================== */
  const styleEl = document.createElement('style');
  styleEl.id = 'mednerd-extension-styles';
  styleEl.textContent = `
    .mn-ext-badge-bar { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; margin-bottom: 16px; padding: 10px 14px; background: var(--bg-elevated); border: 1px solid var(--border-color); border-radius: 12px; font-size: 13px; }
    .mn-ext-pill { padding: 4px 10px; border-radius: 8px; font-weight: 700; font-size: 12px; background: var(--petrol-soft); color: var(--petrol); border: 1px solid var(--border-color); display: inline-flex; align-items: center; gap: 5px; }
    .mn-ext-pill.green { background: var(--dark-green-soft); color: var(--dark-green); }
    .mn-ext-pill.mustard { background: var(--mustard-soft); color: var(--mustard); }
    .mn-ext-pill.danger { background: var(--danger-soft); color: var(--danger); }

    /* شريط الأقسام الأكاديمية */
    .mn-dept-filter-bar { display: flex; gap: 6px; flex-wrap: wrap; margin: 0 0 20px; padding: 10px 12px; background: var(--white); border: 1px solid var(--border-color); border-radius: 12px; align-items: center; box-shadow: var(--shadow-sm); }
    .mn-dept-chip { padding: 6px 12px; border-radius: 8px; font-size: 12px; font-weight: 700; border: 1px solid var(--border-color); background: var(--bg-main); color: var(--muted-text); cursor: pointer; transition: all .18s ease; }
    .mn-dept-chip:hover { border-color: var(--petrol); color: var(--petrol); }
    .mn-dept-chip.active { background: var(--petrol); color: #fff; border-color: var(--petrol); }
    [data-theme="dark"] .mn-dept-chip.active { color: #0b1120; }

    /* 1. MindMap Studio */
    .mm-viewport { position: relative; width: 100%; height: 540px; background: radial-gradient(circle, var(--border-color) 1px, transparent 1px); background-size: 22px 22px; background-color: var(--bg-main); border: 1px solid var(--border-color); border-radius: 14px; overflow: hidden; cursor: grab; user-select: none; margin-top: 16px; touch-action: none; }
    .mm-viewport:active { cursor: grabbing; }
    .mm-floating-Controls { position: absolute; top: 12px; inset-inline-end: 12px; z-index: 10; display: flex; gap: 6px; flex-wrap: wrap; background: var(--white); padding: 6px; border-radius: 10px; border: 1px solid var(--border-color); box-shadow: var(--shadow-sm); }
    .mm-legend { position: absolute; bottom: 12px; inset-inline-start: 12px; z-index: 10; display: flex; gap: 8px; flex-wrap: wrap; background: var(--white); padding: 6px 12px; border-radius: 10px; border: 1px solid var(--border-color); font-size: 12px; font-weight: 700; }
    .mm-legend-item { display: inline-flex; align-items: center; gap: 5px; }
    .mm-legend-dot { width: 10px; height: 10px; border-radius: 50%; display: inline-block; }

    /* 2. Collaborative Study Room */
    .csr-grid { display: grid; grid-template-columns: 1fr 1.25fr; gap: 18px; margin-top: 14px; }
    @media (max-width: 768px) { .csr-grid { grid-template-columns: 1fr; } }
    .csr-panel { background: var(--white); border: 1px solid var(--border-color); border-radius: 14px; padding: 18px; display: flex; flex-direction: column; gap: 12px; }
    .csr-timer-display { font-size: 48px; font-weight: 800; font-family: 'Inter', monospace; color: var(--petrol); text-align: center; letter-spacing: 2px; padding: 14px 0; background: var(--bg-main); border-radius: 12px; border: 1px solid var(--border-color); }
    .csr-dropzone { border: 2px dashed var(--petrol); background: var(--petrol-soft); border-radius: 12px; padding: 18px; text-align: center; cursor: pointer; transition: all .2s; font-size: 13.5px; font-weight: 700; color: var(--petrol); }
    .csr-dropzone.dragover { background: var(--dark-green-soft); border-color: var(--dark-green); color: var(--dark-green); }
    .csr-dropzone.disabled { opacity: 0.45; cursor: not-allowed; border-color: var(--muted-text); color: var(--muted-text); }
    .csr-file-item { display: flex; align-items: center; justify-content: space-between; padding: 8px 12px; background: var(--bg-main); border: 1px solid var(--border-color); border-radius: 10px; font-size: 13px; }
    .csr-peer-list { display: flex; gap: 6px; flex-wrap: wrap; padding: 8px 10px; background: var(--white); border: 1px solid var(--border-color); border-radius: 10px; font-size: 12px; }
    .csr-peer-dot { width: 8px; height: 8px; border-radius: 50%; background: #10b981; display: inline-block; }

    /* 3. Voice & Clinical Patient Simulation */
    .vp-orb-wrap { display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 20px; background: var(--bg-elevated); border-radius: 14px; border: 1px solid var(--border-color); margin-bottom: 14px; }
    .vp-mic-btn { width: 78px; height: 78px; border-radius: 50%; border: none; background: var(--petrol); color: #fff; font-size: 28px; cursor: pointer; display: flex; align-items: center; justify-content: center; box-shadow: 0 8px 20px rgba(15,76,129,.28); transition: all .2s; }
    .vp-mic-btn.listening { background: var(--danger); animation: vpPulse 1.2s infinite; }
    .vp-mic-btn.speaking { background: var(--dark-green); animation: vpPulse 1.5s infinite; }
    .vp-mic-btn.processing { background: var(--mustard); animation: vpPulse 1s infinite; }
    @keyframes vpPulse { 0% { box-shadow: 0 0 0 0 rgba(15,76,129,.45); transform: scale(1); } 70% { box-shadow: 0 0 0 18px rgba(15,76,129,0); transform: scale(1.05); } 100% { box-shadow: 0 0 0 0 rgba(15,76,129,0); transform: scale(1); } }
    .mn-voice-bar { display: flex; gap: 10px; flex-wrap: wrap; align-items: center; justify-content: space-between; padding: 10px 14px; background: var(--white); border: 1px solid var(--border-color); border-radius: 12px; margin-bottom: 12px; font-size: 12.5px; }

    /* 4. Audio Transcriber */
    .at-recorder-box { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 12px; padding: 16px; background: var(--bg-elevated); border: 1px solid var(--border-color); border-radius: 12px; margin-bottom: 16px; }
    .at-rec-dot { width: 11px; height: 11px; border-radius: 50%; background: var(--muted-text); display: inline-block; }
    .at-rec-dot.active { background: var(--danger); animation: vpPulse 1s infinite; }

    /* 5. Timed Clinical Exam Arena & MedExam */
    .tea-topbar { position: sticky; top: 0; z-index: 20; background: var(--white); border: 1px solid var(--border-color); border-radius: 12px; padding: 12px 18px; display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 12px; margin-bottom: 16px; box-shadow: var(--shadow-sm); }
    .tea-option { display: flex; align-items: flex-start; gap: 12px; padding: 13px 16px; border: 1.5px solid var(--border-color); border-radius: 11px; background: var(--white); cursor: pointer; transition: all .15s; margin-bottom: 10px; text-align: start; width: 100%; font-size: 14.5px; color: var(--dark-text); }
    .tea-option:hover { border-color: var(--petrol); background: var(--petrol-soft); }
    .tea-option.selected { border-color: var(--petrol); background: var(--petrol-soft); font-weight: 700; }
    .tea-option.correct { border-color: var(--dark-green); background: var(--dark-green-soft); }
    .tea-option.wrong { border-color: var(--danger); background: var(--danger-soft); }
    .tea-kpi-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(145px, 1fr)); gap: 12px; margin: 16px 0; }
    .tea-kpi-card { background: var(--white); border: 1px solid var(--border-color); border-radius: 12px; padding: 14px; text-align: center; }
    .tea-kpi-val { font-size: 24px; font-weight: 800; color: var(--petrol); }
    .tea-bar-track { width: 100%; height: 8px; background: var(--bg-elevated); border-radius: 8px; overflow: hidden; margin-top: 6px; }
    .tea-bar-fill { height: 100%; background: var(--petrol); border-radius: 8px; transition: width .4s; }

    /* 6. FeynmanMed Engine */
    .fme-rubric-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); gap: 12px; margin-bottom: 18px; }
    .fme-score-card { background: var(--white); border: 1px solid var(--border-color); border-radius: 12px; padding: 16px; text-align: center; }
    .fme-ring { font-size: 28px; font-weight: 800; color: var(--petrol); margin: 6px 0; }

    /* 7. 3D Anatomy Atlas & Studio */
    .a3d-tabs { display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 14px; }
    .a3d-tab { padding: 8px 15px; border-radius: 10px; border: 1px solid var(--border-color); background: var(--white); color: var(--dark-text); font-weight: 700; font-size: 13px; cursor: pointer; display: inline-flex; align-items: center; gap: 8px; transition: all .18s; }
    .a3d-tab.active, .a3d-tab:hover { background: var(--petrol); color: #fff; border-color: var(--petrol); }
    [data-theme="dark"] .a3d-tab.active { color: #0b1120; }
    .a3d-organ-chips { display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 14px; }
    .a3d-chip { padding: 6px 12px; border-radius: 9px; border: 1px solid var(--border-color); background: var(--white); color: var(--dark-text); font-size: 12.5px; font-weight: 700; cursor: pointer; transition: all .15s; display: inline-flex; align-items: center; gap: 6px; }
    .a3d-chip.active, .a3d-chip:hover { border-color: var(--petrol); background: var(--petrol-soft); color: var(--petrol); }
    .a3d-stage { position: relative; width: 100%; height: 500px; background: #0b1120; border-radius: 14px; border: 1px solid var(--border-color); overflow: hidden; box-shadow: var(--shadow-md); }
    .a3d-stage iframe, .a3d-stage canvas, .a3d-stage model-viewer { width: 100%; height: 100%; border: none; display: block; }
    .a3d-results-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(185px, 1fr)); gap: 12px; margin-top: 14px; max-height: 290px; overflow-y: auto; padding: 4px; }
    .a3d-model-card { background: var(--white); border: 1px solid var(--border-color); border-radius: 12px; overflow: hidden; cursor: pointer; transition: all .2s; display: flex; flex-direction: column; }
    .a3d-model-card:hover { border-color: var(--petrol); transform: translateY(-2px); box-shadow: var(--shadow-sm); }
    .a3d-model-thumb { width: 100%; height: 110px; object-fit: cover; background: #1e293b; }
    .a3d-model-info { padding: 8px 10px; font-size: 12.5px; font-weight: 700; color: var(--dark-text); line-height: 1.4; }
    .a3d-overlay-controls { position: absolute; bottom: 12px; inset-inline-start: 12px; inset-inline-end: 12px; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px; pointer-events: none; }
    .a3d-overlay-controls > * { pointer-events: auto; }

    /* 8. MedPlanner & MedProgress */
    .mp-cal-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(230px, 1fr)); gap: 12px; margin-top: 14px; }
    .mp-day-card { background: var(--white); border: 1px solid var(--border-color); border-radius: 12px; padding: 14px; display: flex; flex-direction: column; gap: 8px; }
    .mp-day-card.today { border: 2px solid var(--petrol); box-shadow: var(--shadow-md); }
    .mp-task-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 8px 10px; border-radius: 9px; background: var(--bg-elevated); border: 1px solid var(--border-color); font-size: 13px; }
    .mp-task-row.done { opacity: 0.65; text-decoration: line-through; background: var(--dark-green-soft); }
    .mp-rec-card { padding: 12px 16px; border-radius: 10px; border-inline-start: 3.5px solid var(--petrol); background: var(--petrol-soft); margin-bottom: 10px; font-size: 13.5px; display: flex; justify-content: space-between; align-items: center; gap: 10px; flex-wrap: wrap; }

    /* 9. MedTutor Interactive Writing Whiteboard */
    .mt-video-stage { background: #0f172a; color: #f8fafc; border-radius: 14px; border: 1.5px solid var(--petrol); overflow: hidden; margin-bottom: 18px; box-shadow: 0 16px 36px rgba(15,23,42,0.22); }
    .mt-canvas-wrap { position: relative; width: 100%; min-height: 360px; padding: 24px; display: flex; flex-direction: column; justify-content: space-between; background: linear-gradient(180deg, #0f172a 0%, #111c33 100%); }
    .mt-board-notes { background: rgba(255,255,255,0.04); border: 1px solid rgba(148,163,184,0.2); border-radius: 12px; padding: 16px; margin: 12px 0; font-size: 15px; line-height: 1.85; color: #f1f5f9; min-height: 92px; }
    .mt-cursor { display: inline-block; width: 8px; height: 16px; background: #38bdf8; margin-inline-start: 4px; vertical-align: middle; animation: mtBlink .8s infinite; }
    @keyframes mtBlink { 0%, 49% { opacity: 1; } 50%, 100% { opacity: 0; } }
    .mt-controls-bar { background: #1e293b; padding: 10px 16px; display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; border-top: 1px solid #334155; }
    .mt-step-dot { width: 10px; height: 10px; border-radius: 50%; background: #475569; cursor: pointer; transition: all .2s; }
    .mt-step-dot.active { width: 26px; border-radius: 10px; background: #38bdf8; }

    /* 10. MedFlash 3D Cards */
    .mf-card-stage { perspective: 1000px; width: 100%; max-width: 620px; height: 270px; margin: 18px auto; cursor: pointer; }
    .mf-card-inner { position: relative; width: 100%; height: 100%; text-align: center; transition: transform 0.5s; transform-style: preserve-3d; border-radius: 16px; box-shadow: var(--shadow-md); border: 1.5px solid var(--petrol); background: var(--white); }
    .mf-card-inner.flipped { transform: rotateY(180deg); }
    .mf-card-face { position: absolute; inset: 0; backface-visibility: hidden; display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 24px; border-radius: 16px; overflow-y: auto; }
    .mf-card-back { transform: rotateY(180deg); background: var(--petrol-soft); }

    /* 11. ECG Canvas */
    .ecg-paper-canvas { width: 100%; height: 210px; background-color: #fff5f5; background-image: linear-gradient(rgba(220,38,38,0.18) 1px, transparent 1px), linear-gradient(90deg, rgba(220,38,38,0.18) 1px, transparent 1px); background-size: 16px 16px; border: 1.5px solid #dc2626; border-radius: 12px; display: block; margin-bottom: 14px; }
  `;
  document.head.appendChild(styleEl);

  /* ==========================================================================
     1. محمّل الاعتماديات والمكتبات الموحد (MedDependencyLoader)
     ========================================================================== */
  const MedDependencyLoader = {
    _cache: {},
    loadScript(key, urls, globalCheckFn, isModule = false) {
      if (typeof globalCheckFn === 'function' && globalCheckFn()) return Promise.resolve(true);
      if (this._cache[key]) return this._cache[key];

      const urlList = Array.isArray(urls) ? urls : [urls];
      this._cache[key] = new Promise((resolve, reject) => {
        let idx = 0;
        const tryNext = () => {
          if (typeof globalCheckFn === 'function' && globalCheckFn()) { resolve(true); return; }
          if (idx >= urlList.length) {
            delete this._cache[key];
            reject(new Error(LANG === 'en' ? `Failed to load library: ${key}` : `تعذر تحميل المكتبة (${key}). تحقق من الاتصال.`));
            return;
          }
          const currentUrl = urlList[idx++];
          const existing = document.querySelector(`script[data-med-dep="${key}"][src="${currentUrl}"]`);
          if (existing) {
            setTimeout(() => {
              if (typeof globalCheckFn === 'function' && globalCheckFn()) resolve(true);
              else tryNext();
            }, 400);
            return;
          }
          const sc = document.createElement('script');
          sc.setAttribute('data-med-dep', key);
          if (isModule) sc.type = 'module';
          sc.src = currentUrl;
          let settled = false;
          const timer = setTimeout(() => { if (!settled) { settled = true; sc.remove(); tryNext(); } }, 12000);
          sc.onload = () => { if (!settled) { settled = true; clearTimeout(timer); resolve(true); } };
          sc.onerror = () => { if (!settled) { settled = true; clearTimeout(timer); sc.remove(); tryNext(); } };
          document.head.appendChild(sc);
        };
        tryNext();
      });
      return this._cache[key];
    },

    ensurePeerJS() {
      return this.loadScript('peerjs', ['https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js', 'https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js'], () => !!window.Peer);
    },

    ensureThreeJS() {
      return this.loadScript('threejs', ['
