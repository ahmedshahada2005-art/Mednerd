/* ==========================================================================
   MEDNERD AI v2 — الإعدادات المركزية للمنصة (ملف واحد يربط كل الصفحات)
   ========================================================================== */
window.MEDNERD_CONFIG = {
  // 1. رابط Google Apps Script (Web App) بعد نشر Code.gs الجديد
  CLOUD_SHEET_API: "https://script.google.com/macros/s/AKfycbzOqH0GBrayXZr6VssaGA3KSLCw_bZrZAyCINCDNBu5aYuUWAdo0gB3r3aRpxzRNHRftg/exec",

  // 2. معرّف Google OAuth Client ID (من Google Cloud Console)
 GOOGLE_CLIENT_ID: "766784921516-d3kph7bnu6gt6igibl8d7hjr83drlm75.apps.googleusercontent.com",
  // 3. إعدادات نماذج Gemini API (النماذج المعتمدة والصحيحة فقط)
  GEMINI: {
    model: "gemini-2.5-flash",
    fallbackModels: ["gemini-2.5-flash", "gemini-2.0-flash", "gemini-2.5-pro"],
    apiBase: "https://generativelanguage.googleapis.com/v1beta",
    testTimeoutMs: 25000,
    timeoutMs: 120000,
    maxOutputTokens: 8192,
    maxPdfPages: 25,
    maxFileSizeBytes: 12 * 1024 * 1024
  },

  // 4. مفاتيح التخزين المحلي
  STORAGE: {
    AUTH_USER: "mednerd_auth_user",
    DEVICE_ID: "mednerd_device_id",
    THEME: "mednerd_theme",
    LANG: "mednerd_lang",
    API_KEY: "mednerd_gemini_key",
    MODEL: "mednerd_model",
    PROFILE: "mednerd_profile"
  },

  // 5. روابط الدعم الرسمية
  TELEGRAM_CHANNEL: "https://t.me/mednerd_M",
  TELEGRAM_SUPPORT: "https://t.me/drshhada"
};
