/* ==========================================================================
   MEDNERD AI v2 — حارس الدخول وإدارة جلسة المستخدم
   ========================================================================== */
(function () {
  "use strict";

  const CFG = window.MEDNERD_CONFIG || {};
  const STORAGE = CFG.STORAGE || { AUTH_USER: "mednerd_auth_user" };

  function getAuthUser() {
    try {
      const auth = JSON.parse(localStorage.getItem(STORAGE.AUTH_USER) || "null");
      if (auth && auth.loggedIn && auth.guest !== true && auth.email) {
        return auth;
      }
    } catch (_) {}
    return null;
  }

  function logout() {
    try {
      localStorage.removeItem(STORAGE.AUTH_USER);
    } catch (_) {}
    window.location.replace("login.html");
  }

  // حفظ رابط غرفة الدراسة في حال وجوده قبل التحويل لصفحة الدخول
  try {
    const urlParams = new URLSearchParams(window.location.search);
    const invitedRoom = urlParams.get("room");
    if (invitedRoom) {
      sessionStorage.setItem("mednerd_pending_room", invitedRoom.toUpperCase());
    }
  } catch (_) {}

  const currentUser = getAuthUser();
  if (!currentUser) {
    window.location.replace("login.html");
    return;
  }

  window.MEDNERD_AUTH = {
    user: currentUser,
    getUser: getAuthUser,
    logout
  };

  // تعبئة بيانات المستخدم في الشريط الجانبي عند تحميل الصفحة
  window.addEventListener("DOMContentLoaded", () => {
    const nameEl = document.getElementById("sidebarUserName");
    const emailEl = document.getElementById("sidebarUserEmail");
    if (nameEl) nameEl.textContent = currentUser.name || "طالب MEDNERD";
    if (emailEl) emailEl.textContent = currentUser.email || "";
  });
})();
