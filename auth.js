/* ============================================================
   CTECH CANTEEN — Live Supabase Auth & Profile Security
   - Real server-side authentication via Supabase Auth (JWT)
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

  let currentUserCache = null;
  let allUsersCache = [];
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

  function checkDuplicate({ email, phone }) {
    const cleanEmail = normalizeEmail(email);
    const cleanPhone = normalizePhone(phone);
    const emailTaken = Boolean(cleanEmail && allUsersCache.some(u => normalizeEmail(u.email) === cleanEmail));
    const phoneTaken = Boolean(cleanPhone && allUsersCache.some(u => normalizePhone(u.phone) === cleanPhone));
    return { emailTaken, phoneTaken };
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
      await sb.auth.signOut();
      currentUserCache = null;
      return null;
    }
    currentUserCache = prof;
    return prof;
  }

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
    try {
      const { data } = await sb.auth.getSession();
      const user = data?.session?.user || null;
      if (user) {
        await refreshCurrentProfile(user.id);
        await refreshAllUsers();
      } else {
        currentUserCache = null;
        allUsersCache = [];
      }

      sb.auth.onAuthStateChange(async (event, session) => {
        if (event === 'SIGNED_OUT' || !session?.user) {
          currentUserCache = null;
          allUsersCache = [];
          notifyListeners();
          return;
        }
        if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED' || event === 'USER_UPDATED') {
          await refreshCurrentProfile(session.user.id);
          await refreshAllUsers();
          notifyListeners();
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

  async function registerUser({ name, email, phone, password, confirmPassword, studentCode = '', autoLogin = true }) {
    const sb = window.CanteenDB?.client;
    if (!sb) return { ok: false, message: 'Chưa kết nối được máy chủ Supabase.' };

    const cleanName = String(name || '').trim().slice(0, 80);
    const cleanEmail = normalizeEmail(email);
    const cleanPhone = normalizePhone(phone);
    const cleanCode = String(studentCode || '').trim().slice(0, 30);

    if (cleanName.length < 2) return { ok: false, field: 'name', message: 'Vui lòng nhập họ và tên hợp lệ (tối thiểu 2 ký tự).' };
    if (!isValidGmail(cleanEmail)) return { ok: false, field: 'email', message: 'Vui lòng dùng địa chỉ Gmail hợp lệ (kết thúc bằng @gmail.com).' };
    if (!isValidPhone(cleanPhone)) return { ok: false, field: 'phone', message: 'Số điện thoại phải gồm đúng 10 chữ số và bắt đầu bằng số 0.' };
    const pwErr = validatePasswordStrength(password);
    if (pwErr) return { ok: false, field: 'password', message: pwErr };
    if (confirmPassword !== undefined && password !== confirmPassword) {
      return { ok: false, field: 'confirmPassword', message: 'Mật khẩu nhập lại không khớp.' };
    }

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

    const clientToUse = autoLogin ? sb : (window.CanteenDB.createEphemeralClient() || sb);
    const { data, error } = await clientToUse.auth.signUp({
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

    // If email confirmation is ON and session is null
    if (autoLogin && !data.session) {
      return {
        ok: true,
        needsEmailConfirm: true,
        user: null,
        message: 'Đã tạo tài khoản! Vui lòng mở Gmail bấm link xác nhận để hoàn tất đăng nhập.'
      };
    }

    if (autoLogin && data.session) {
      // Ensure profile row exists (trigger already creates it, fallback safe insert)
      let prof = await window.CanteenDB.fetchProfileById(createdUser.id);
      if (!prof) {
        await sb.from('canteen_profiles').insert({
          id: createdUser.id,
          full_name: cleanName,
          email: cleanEmail,
          phone: cleanPhone,
          student_code: cleanCode,
          role: 'customer',
          wallet_balance: 0,
          is_active: true
        });
        prof = await window.CanteenDB.fetchProfileById(createdUser.id);
      }
      currentUserCache = prof;
      await refreshAllUsers();
      return { ok: true, user: prof };
    }

    // Admin created a user via ephemeral client — refresh list and try returning the created profile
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

    const prof = await refreshCurrentProfile(data.user.id);
    if (!prof) {
      await sb.auth.signOut();
      return { ok: false, message: 'Tài khoản này chưa có hồ sơ hoặc đã bị Admin khóa.' };
    }
    await refreshAllUsers();
    return { ok: true, user: prof };
  }

  async function logoutUser() {
    const sb = window.CanteenDB?.client;
    if (sb) {
      try { await sb.auth.signOut(); } catch { /* ignore */ }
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
    checkDuplicate,
    getCurrentUser,
    getWalletBalance,
    listSafeUsers,
    initSession,
    onAuthChange,
    refreshCurrentProfile,
    refreshAllUsers,
    registerUser,
    loginUser,
    logoutUser,
    changePassword,
    updateUserRole,
    toggleUserActive,
    adjustWalletBalance
  };
})();
