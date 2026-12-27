/* ============================================================
   CTECH CANTEEN — Live Supabase Auth & Profile Security
   - Real server-side authentication via Supabase Auth (JWT)
   - Customers sign in with Google; password login stays for staff & older accounts
   - Authorization strictly enforced by PostgreSQL RLS + private.canteen_current_role()
   - ZERO plaintext passwords or fake client-side hashing stored in browser
   - Gmail & 10-digit Vietnamese phone duplicate prevention via database unique index
   ============================================================ */

(() => {
  'use strict';

  const ROLE_META = {
    admin: { label: 'Admin', badgeClass: 'role-admin', desc: 'Quản trị toàn hệ thống' },
    staff: { label: 'Nhân viên nhận đơn', badgeClass: 'role-staff', desc: 'Nhận đơn & cập nhật bếp' },
    customer: { label: 'Khách hàng', badgeClass: 'role-customer', desc: 'Đặt món & theo dõi đơn' }
  };

  // Tab-scoped marker that survives the redirect to Google and back; holds the action to resume
  const GOOGLE_PENDING_KEY = 'ctech_google_pending';

  let currentUserCache = null;
  let allUsersCache = [];
  let passwordLogin = true;
  let googleResult = null;
  const authListeners = new Set();

  function normalizeEmail(email) {
    return String(email || '').trim().toLowerCase();
  }

  function normalizePhone(phone) {
    let digits = String(phone || '').replace(/\D/g, '');
    if (digits.startsWith('84') && digits.length >= 11) {
      digits = '0' + digits.slice(2);
    }
    return digits;
  }

  function isValidGmail(email) {
    return /^[a-z0-9._%+-]+@gmail\.com$/.test(normalizeEmail(email));
  }

  function isValidPhone(phone) {
    return /^0\d{9}$/.test(normalizePhone(phone));
  }

  function validatePasswordStrength(password) {
    const pw = String(password || '');
    if (pw.length < 8) return 'Mật khẩu phải có ít nhất 8 ký tự.';
    if (!/[A-Z]/.test(pw)) return 'Mật khẩu cần ít nhất 1 chữ IN HOA (A–Z).';
    if (!/[a-z]/.test(pw)) return 'Mật khẩu cần ít nhất 1 chữ thường (a–z).';
    if (!/\d/.test(pw)) return 'Mật khẩu cần ít nhất 1 chữ số (0–9).';
    return '';
  }

  function notifyListeners() {
    authListeners.forEach(fn => {
      try { fn(currentUserCache); } catch { /* ignore */ }
    });
  }

  function onAuthChange(fn) {
    if (typeof fn === 'function') authListeners.add(fn);
    return () => authListeners.delete(fn);
  }

  function getCurrentUser() {
    return currentUserCache;
  }

  function getWalletBalance(userId) {
    if (currentUserCache && (!userId || userId === currentUserCache.id)) {
      return Number(currentUserCache.walletBalance || 0);
    }
    const found = allUsersCache.find(u => u.id === userId);
    return found ? Number(found.walletBalance || 0) : 0;
  }

  function listSafeUsers() {
    return allUsersCache;
  }

  // auth-js keeps the stored session when its logout request fails, which would sign the user
  // back in on the next tab focus. On a shared computer the session must always go.
  async function endSession(sb) {
    const { error } = await sb.auth.signOut();
    if (error) localStorage.removeItem(sb.auth.storageKey);
  }

  async function refreshCurrentProfile(userId = null) {
    const sb = window.CanteenDB?.client;
    if (!sb) return null;
    let uid = userId;
    if (!uid) {
      const { data } = await sb.auth.getUser();
      uid = data?.user?.id || null;
    }
    if (!uid) {
      currentUserCache = null;
      return null;
    }
    const prof = await window.CanteenDB.fetchProfileById(uid);
    if (prof && !prof.active) {
      await endSession(sb);
      currentUserCache = null;
      return null;
    }
    // A failed fetch (weak mobile network) must not look like a sign-out
    if (!prof && currentUserCache?.id === uid) return currentUserCache;
    currentUserCache = prof || null;
    return prof;
  }

  function rememberLoginMethods(user) {
    const providers = user?.app_metadata?.providers;
    passwordLogin = !Array.isArray(providers) || providers.includes('email');
  }

  // Google-only accounts have no password to change
  function hasPasswordLogin() {
    return passwordLogin;
  }

  /* ---------- Google Sign-In ---------- */
  function takeGooglePending() {
    try {
      const action = sessionStorage.getItem(GOOGLE_PENDING_KEY);
      sessionStorage.removeItem(GOOGLE_PENDING_KEY);
      return action;
    } catch {
      return null;
    }
  }

  // Call after getSession(): supabase-js clears the hash on success, so leftovers mean failure.
  // The URL is attacker-controllable, so only fixed messages are ever shown from it.
  function readUrlAuthError() {
    const hash = new URLSearchParams(window.location.hash.slice(1));
    const query = new URLSearchParams(window.location.search);
    const get = key => hash.get(key) || query.get(key) || '';
    if (!get('error') && !get('error_code') && !hash.get('access_token')) return '';
    if (get('error_code') === 'otp_expired') return 'Link xác nhận Gmail đã hết hạn hoặc đã được dùng.';
    if (get('error') === 'access_denied') return 'Bạn đã hủy đăng nhập Google.';
    if (get('error_description').toLowerCase().includes('database error')) {
      return 'Máy chủ chưa tạo được hồ sơ cho tài khoản Google này. Vui lòng báo căng tin.';
    }
    return 'Đăng nhập chưa thành công. Vui lòng thử lại.';
  }

  async function signInWithGoogle(nextAction) {
    const sb = window.CanteenDB?.client;
    if (!sb) return { ok: false, message: 'Chưa kết nối được máy chủ Supabase.' };
    if (!(await window.CanteenDB.isGoogleEnabled())) {
      return { ok: false, message: 'Đăng nhập Google chưa được bật trên máy chủ. Vui lòng báo căng tin.' };
    }
    try { sessionStorage.setItem(GOOGLE_PENDING_KEY, nextAction || 'none'); } catch { /* ignore */ }
    const { error } = await sb.auth.signInWithOAuth({
      provider: 'google',
      options: {
        // Must match the allow-list in Supabase, which holds the folder URL only
        redirectTo: window.location.origin + window.location.pathname.replace(/index\.html$/, ''),
        queryParams: { prompt: 'select_account' }
      }
    });
    if (error) {
      takeGooglePending();
      return { ok: false, message: 'Đăng nhập Google chưa thành công. Vui lòng thử lại.' };
    }
    return { ok: true };
  }

  // Outcome of the redirect back from Google, handed to the UI once
  function takeGoogleResult() {
    const result = googleResult;
    googleResult = null;
    return result;
  }

  // Back button from Google's page restores this page without re-running initSession
  window.addEventListener('pageshow', e => { if (e.persisted) takeGooglePending(); });

  // Going Back after a Google login lands on the old URL that still carries the tokens.
  // Reloading it later would replay them, fail, and wipe the valid session.
  window.addEventListener('hashchange', () => {
    if (window.location.hash.includes('access_token=')) {
      window.history.replaceState(null, '', window.location.pathname);
    }
  });

  async function refreshAllUsers() {
    if (!currentUserCache || (currentUserCache.role !== 'admin' && currentUserCache.role !== 'staff')) {
      allUsersCache = currentUserCache ? [currentUserCache] : [];
      return allUsersCache;
    }
    const res = await window.CanteenDB.fetchAllProfiles();
    if (res.ok) {
      allUsersCache = res.users;
      const self = res.users.find(u => u.id === currentUserCache.id);
      if (self) currentUserCache = self;
    }
    return allUsersCache;
  }

  async function initSession() {
    const sb = window.CanteenDB?.client;
    if (!sb) return null;
    const pendingAction = takeGooglePending();
    try {
      const { data } = await sb.auth.getSession();
      const urlError = readUrlAuthError();
      const user = data?.session?.user || null;
      let profile = null;
      if (user) {
        rememberLoginMethods(user);
        if (pendingAction) await window.CanteenDB.ensureProfileCloud(user);
        profile = await refreshCurrentProfile(user.id);
        await refreshAllUsers();
      } else {
        currentUserCache = null;
        allUsersCache = [];
      }

      if (urlError) {
        window.history.replaceState(null, '', window.location.pathname);
        googleResult = { ok: false, message: urlError, action: pendingAction };
      } else if (pendingAction && currentUserCache) {
        googleResult = { ok: true, action: pendingAction };
      } else if (pendingAction && user && profile === undefined) {
        googleResult = { ok: false, message: 'Mạng yếu nên chưa tải được tài khoản. Vui lòng tải lại trang.', action: pendingAction };
      } else if (pendingAction && user) {
        await endSession(sb);
        googleResult = { ok: false, message: 'Tài khoản này chưa có hồ sơ hoặc đã bị Admin khóa.', action: pendingAction };
      }

      // supabase-js holds its auth lock while this callback runs (tab refocus, token refresh).
      // Querying from inside it waits on that same lock forever, so the work is deferred.
      sb.auth.onAuthStateChange((event, session) => {
        if (event === 'SIGNED_OUT' || !session?.user) {
          currentUserCache = null;
          allUsersCache = [];
          notifyListeners();
          return;
        }
        if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED' || event === 'USER_UPDATED') {
          setTimeout(async () => {
            rememberLoginMethods(session.user);
            await refreshCurrentProfile(session.user.id);
            await refreshAllUsers();
            notifyListeners();
          }, 0);
        }
      });
    } catch {
      currentUserCache = null;
    }
    return currentUserCache;
  }

  function translateAuthError(msg) {
    const m = String(msg || '').toLowerCase();
    if (m.includes('invalid login credentials')) return 'Gmail hoặc mật khẩu không chính xác.';
    if (m.includes('email not confirmed')) return 'Gmail chưa được xác nhận. Vui lòng mở hộp thư Gmail để bấm link xác nhận rồi đăng nhập.';
    if (m.includes('user already registered') || m.includes('already exists')) return 'Gmail này đã được đăng ký trước đó. Không thể tạo tài khoản lặp lại!';
    if (m.includes('rate limit')) return 'Bạn thao tác hơi nhanh, vui lòng thử lại sau ít phút.';
    return msg || 'Có lỗi xảy ra khi xác thực.';
  }

  // Used by Admin to create password accounts; customers sign in with Google instead
  async function registerUser({ name, email, phone, password, studentCode = '' }) {
    const signupClient = window.CanteenDB?.createEphemeralClient();
    if (!signupClient) return { ok: false, message: 'Chưa kết nối được máy chủ Supabase.' };

    const cleanName = String(name || '').trim().slice(0, 80);
    const cleanEmail = normalizeEmail(email);
    const cleanPhone = normalizePhone(phone);
    const cleanCode = String(studentCode || '').trim().slice(0, 30);

    if (cleanName.length < 2) return { ok: false, field: 'name', message: 'Vui lòng nhập họ và tên hợp lệ (tối thiểu 2 ký tự).' };
    if (!isValidGmail(cleanEmail)) return { ok: false, field: 'email', message: 'Vui lòng dùng địa chỉ Gmail hợp lệ (kết thúc bằng @gmail.com).' };
    if (!isValidPhone(cleanPhone)) return { ok: false, field: 'phone', message: 'Số điện thoại phải gồm đúng 10 chữ số và bắt đầu bằng số 0.' };
    const pwErr = validatePasswordStrength(password);
    if (pwErr) return { ok: false, field: 'password', message: pwErr };

    // Cloud duplicate check
    const dup = await window.CanteenDB.checkDuplicateCloud(cleanEmail, cleanPhone);
    if (dup) {
      if (dup.emailTaken && dup.phoneTaken) {
        return { ok: false, field: 'both', message: 'Gmail và số điện thoại này đều đã được đăng ký!' };
      }
      if (dup.emailTaken) {
        return { ok: false, field: 'email', message: `Gmail "${cleanEmail}" đã tồn tại. Không thể tạo tài khoản lặp lại!` };
      }
      if (dup.phoneTaken) {
        return { ok: false, field: 'phone', message: `Số điện thoại "${cleanPhone}" đã được đăng ký!` };
      }
    }

    const { data, error } = await signupClient.auth.signUp({
      email: cleanEmail,
      password,
      options: {
        data: {
          full_name: cleanName,
          phone: cleanPhone,
          student_code: cleanCode
        }
      }
    });

    if (error) {
      return { ok: false, message: translateAuthError(error.message) };
    }

    const createdUser = data?.user;
    if (!createdUser) {
      return { ok: false, message: 'Không tạo được tài khoản. Vui lòng thử lại.' };
    }

    await refreshAllUsers();
    return {
      ok: true,
      user: { id: createdUser.id, name: cleanName, email: cleanEmail, phone: cleanPhone, role: 'customer' },
      needsEmailConfirm: !data.session
    };
  }

  async function loginUser({ identifier, password }) {
    const sb = window.CanteenDB?.client;
    if (!sb) return { ok: false, message: 'Chưa kết nối được máy chủ Supabase.' };

    const rawId = String(identifier || '').trim();
    const pw = String(password || '');
    if (!rawId || !pw) return { ok: false, message: 'Vui lòng nhập đầy đủ Gmail / SĐT và mật khẩu.' };

    let emailToUse = normalizeEmail(rawId);
    if (!emailToUse.includes('@')) {
      const cleanPhone = normalizePhone(rawId);
      if (!isValidPhone(cleanPhone)) {
        return { ok: false, message: 'Vui lòng nhập Gmail hợp lệ hoặc số điện thoại đúng 10 số (bắt đầu bằng 0).' };
      }
      const resolved = await window.CanteenDB.resolveLoginEmail(cleanPhone);
      if (!resolved) {
        return { ok: false, message: 'Gmail / SĐT hoặc mật khẩu không chính xác.' };
      }
      emailToUse = resolved;
    }

    const { data, error } = await sb.auth.signInWithPassword({
      email: emailToUse,
      password: pw
    });

    if (error) {
      return { ok: false, message: translateAuthError(error.message) };
    }

    rememberLoginMethods(data.user);
    const prof = await refreshCurrentProfile(data.user.id);
    if (!prof) {
      await endSession(sb);
      return { ok: false, message: 'Tài khoản này chưa có hồ sơ hoặc đã bị Admin khóa.' };
    }
    await refreshAllUsers();
    return { ok: true, user: prof };
  }

  async function logoutUser() {
    const sb = window.CanteenDB?.client;
    if (sb) {
      try { await endSession(sb); } catch { /* ignore */ }
    }
    currentUserCache = null;
    allUsersCache = [];
  }

  async function changePassword(userId, oldPassword, newPassword, confirmPassword) {
    const sb = window.CanteenDB?.client;
    if (!sb || !currentUserCache) return { ok: false, message: 'Vui lòng đăng nhập trước.' };
    const pwErr = validatePasswordStrength(newPassword);
    if (pwErr) return { ok: false, message: pwErr };
    if (newPassword !== confirmPassword) return { ok: false, message: 'Mật khẩu mới nhập lại không khớp.' };

    // Verify old password by re-authenticating
    const { error: checkErr } = await sb.auth.signInWithPassword({
      email: currentUserCache.email,
      password: oldPassword
    });
    if (checkErr) return { ok: false, message: 'Mật khẩu hiện tại không đúng.' };

    const { error } = await sb.auth.updateUser({ password: newPassword });
    if (error) return { ok: false, message: translateAuthError(error.message) };
    return { ok: true };
  }

  async function updatePhone(phone) {
    if (!currentUserCache) return { ok: false, message: 'Vui lòng đăng nhập trước.' };
    const cleanPhone = normalizePhone(phone);
    if (!isValidPhone(cleanPhone)) {
      return { ok: false, message: 'Số điện thoại phải gồm đúng 10 chữ số và bắt đầu bằng số 0.' };
    }
    const res = await window.CanteenDB.updateMyPhoneCloud(cleanPhone);
    if (!res.ok) return res;
    currentUserCache = res.user;
    await refreshAllUsers();
    return { ok: true, user: currentUserCache };
  }

  async function updateUserRole(targetUserId, newRole, actorId) {
    if (targetUserId === actorId) return { ok: false, message: 'Không thể tự đổi vai trò của chính mình.' };
    const res = await window.CanteenDB.updateProfileRoleCloud(targetUserId, newRole);
    if (!res.ok) return { ok: false, message: res.message };
    await refreshAllUsers();
    return { ok: true, user: res.user };
  }

  async function toggleUserActive(targetUserId, actorId) {
    if (targetUserId === actorId) return { ok: false, message: 'Không thể tự khóa tài khoản của chính mình.' };
    const target = allUsersCache.find(u => u.id === targetUserId);
    if (!target) return { ok: false, message: 'Không tìm thấy tài khoản.' };
    const res = await window.CanteenDB.toggleProfileActiveCloud(targetUserId, !target.active);
    if (!res.ok) return { ok: false, message: res.message };
    await refreshAllUsers();
    return { ok: true, user: res.user };
  }

  async function adjustWalletBalance(targetUserId, delta) {
    const res = await window.CanteenDB.adminAdjustWalletCloud(targetUserId, delta);
    if (!res.ok) return { ok: false, message: res.message };
    await refreshAllUsers();
    return { ok: true, balance: res.newBalance };
  }

  window.CanteenAuth = {
    ROLE_META,
    isValidGmail,
    isValidPhone,
    normalizeEmail,
    normalizePhone,
    validatePasswordStrength,
    getCurrentUser,
    getWalletBalance,
    listSafeUsers,
    initSession,
    onAuthChange,
    refreshCurrentProfile,
    refreshAllUsers,
    registerUser,
    loginUser,
    signInWithGoogle,
    takeGoogleResult,
    hasPasswordLogin,
    updatePhone,
    logoutUser,
    changePassword,
    updateUserRole,
    toggleUserActive,
    adjustWalletBalance
  };
})();
