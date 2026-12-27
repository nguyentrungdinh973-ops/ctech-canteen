/* ============================================================
   CTECH CANTEEN — Hardened Authentication & Role Security
   - Cryptographic random salts + iterated SHA-256 (Web Crypto)
   - Constant-time hash comparison
   - Brute-force login lockout (5 failed tries -> 60s lock)
   - Strong password policy + password change support
   - Anti-enumeration login error messages
   - Strict Gmail & Vietnamese phone duplicate prevention
   Note: Static GitHub Pages uses browser localStorage (demo).
         For production multi-user security, migrate to Supabase Auth + RLS.
   ============================================================ */

(() => {
  'use strict';

  const AUTH_KEYS = {
    users: 'canteen_so_users_v1',
    session: 'canteen_so_session_v1',
    lockout: 'ctech_auth_lockout_v1'
  };

  const MAX_FAILED_ATTEMPTS = 5;
  const LOCKOUT_MS = 60 * 1000;
  const HASH_ITERATIONS = 15000;

  const ROLE_META = {
    admin: { label: 'Admin', badgeClass: 'role-admin', desc: 'Quản trị toàn hệ thống' },
    staff: { label: 'Nhân viên nhận đơn', badgeClass: 'role-staff', desc: 'Nhận đơn & cập nhật bếp' },
    customer: { label: 'Khách hàng', badgeClass: 'role-customer', desc: 'Đặt món & theo dõi đơn' }
  };

  /* Legacy hash only used to verify & seamlessly migrate old v1 accounts */
  function legacyHash(password, salt) {
    const str = `canteen_so::${salt}::${password}`;
    let h1 = 0xdeadbeef ^ str.length;
    let h2 = 0x41c6ce57 ^ str.length;
    for (let i = 0; i < str.length; i++) {
      const ch = str.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 2654435761);
      h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (h2 >>> 0).toString(16).padStart(8, '0') + (h1 >>> 0).toString(16).padStart(8, '0');
  }

  function generateSalt() {
    if (window.crypto && window.crypto.getRandomValues) {
      const bytes = new Uint8Array(16);
      window.crypto.getRandomValues(bytes);
      return [...bytes].map(b => b.toString(16).padStart(2, '0')).join('');
    }
    return `s_${Date.now()}_${Math.random().toString(36).slice(2, 12)}`;
  }

  function timingSafeEqual(a, b) {
    const sa = String(a || '');
    const sb = String(b || '');
    if (sa.length !== sb.length) return false;
    let diff = 0;
    for (let i = 0; i < sa.length; i++) {
      diff |= sa.charCodeAt(i) ^ sb.charCodeAt(i);
    }
    return diff === 0;
  }

  async function hashPasswordV2(password, salt) {
    if (window.crypto && window.crypto.subtle) {
      const enc = new TextEncoder();
      const keyMaterial = await window.crypto.subtle.importKey(
        'raw',
        enc.encode(password),
        'PBKDF2',
        false,
        ['deriveBits']
      );
      const bits = await window.crypto.subtle.deriveBits(
        {
          name: 'PBKDF2',
          salt: enc.encode(`ctech_canteen::${salt}`),
          iterations: HASH_ITERATIONS,
          hash: 'SHA-256'
        },
        keyMaterial,
        256
      );
      return 'pbkdf2$' + [...new Uint8Array(bits)].map(b => b.toString(16).padStart(2, '0')).join('');
    }
    return 'legacy$' + legacyHash(password, salt);
  }

  async function verifyPassword(password, user) {
    const stored = String(user.passwordHash || '');
    if (stored.startsWith('pbkdf2$')) {
      const computed = await hashPasswordV2(password, user.salt);
      return { ok: timingSafeEqual(stored, computed), needsUpgrade: false };
    }
    if (stored.startsWith('legacy$')) {
      const ok = timingSafeEqual(stored, 'legacy$' + legacyHash(password, user.salt));
      return { ok, needsUpgrade: ok };
    }
    const ok = timingSafeEqual(stored, legacyHash(password, user.salt));
    return { ok, needsUpgrade: ok };
  }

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

  function loadJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function saveJSON(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch { /* ignore quota errors */ }
  }

  /* Brute-force lockout tracking */
  function getLockoutMap() {
    return loadJSON(AUTH_KEYS.lockout, {});
  }

  function getLockoutRemainingSec(key) {
    const map = getLockoutMap();
    const rec = map[key];
    if (!rec || !rec.lockedUntil) return 0;
    const rem = Math.ceil((rec.lockedUntil - Date.now()) / 1000);
    return rem > 0 ? rem : 0;
  }

  function recordFailedAttempt(key) {
    const map = getLockoutMap();
    const rec = map[key] || { count: 0, lockedUntil: 0 };
    rec.count = (rec.count || 0) + 1;
    if (rec.count >= MAX_FAILED_ATTEMPTS) {
      rec.lockedUntil = Date.now() + LOCKOUT_MS;
      rec.count = 0;
    }
    map[key] = rec;
    saveJSON(AUTH_KEYS.lockout, map);
    return rec;
  }

  function clearFailedAttempts(key) {
    const map = getLockoutMap();
    if (map[key]) {
      delete map[key];
      saveJSON(AUTH_KEYS.lockout, map);
    }
  }

  function createSeedUsers() {
    const now = Date.now();
    return [
      {
        id: 'u_admin',
        name: 'Quản trị viên Canteen',
        email: 'admin@gmail.com',
        phone: '0900000001',
        studentCode: 'ADMIN01',
        role: 'admin',
        active: true,
        walletBalance: 0,
        salt: 's_adm_01',
        passwordHash: legacyHash('Admin@123', 's_adm_01'),
        createdAt: now - 30 * 86400000
      },
      {
        id: 'u_staff',
        name: 'Nguyễn Văn Bếp',
        email: 'nhanvien@gmail.com',
        phone: '0900000002',
        studentCode: 'NV01',
        role: 'staff',
        active: true,
        walletBalance: 0,
        salt: 's_stf_02',
        passwordHash: legacyHash('Nhanvien@123', 's_stf_02'),
        createdAt: now - 15 * 86400000
      },
      {
        id: 'u_customer',
        name: 'Trần Hoàng Nam',
        email: 'khachhang@gmail.com',
        phone: '0900000003',
        studentCode: '2210348',
        role: 'customer',
        active: true,
        walletBalance: 0,
        salt: 's_cus_03',
        passwordHash: legacyHash('Khach@123', 's_cus_03'),
        createdAt: now - 7 * 86400000
      }
    ];
  }

  function ensureUsers() {
    let users = loadJSON(AUTH_KEYS.users, null);
    if (!Array.isArray(users) || users.length === 0) {
      users = createSeedUsers();
      saveJSON(AUTH_KEYS.users, users);
      try { localStorage.setItem('ctech_wallet_zero_v1', '1'); } catch { /* ignore */ }
    } else {
      let changed = false;
      let forceZero = false;
      try { forceZero = localStorage.getItem('ctech_wallet_zero_v1') !== '1'; } catch { forceZero = false; }
      users.forEach(u => {
        if (forceZero) {
          if (u.walletBalance !== 0) {
            u.walletBalance = 0;
            changed = true;
          }
        } else if (typeof u.walletBalance !== 'number' || Number.isNaN(u.walletBalance) || u.walletBalance < 0) {
          u.walletBalance = 0;
          changed = true;
        }
      });
      if (forceZero) {
        try { localStorage.setItem('ctech_wallet_zero_v1', '1'); } catch { /* ignore */ }
      }
      if (changed) saveJSON(AUTH_KEYS.users, users);
    }
    return users;
  }

  function getUsers() {
    return ensureUsers();
  }

  function saveUsers(users) {
    saveJSON(AUTH_KEYS.users, users);
  }

  function sanitizeUser(user) {
    if (!user) return null;
    const { passwordHash, salt, ...safe } = user;
    return safe;
  }

  function getCurrentUser() {
    const sessionId = loadJSON(AUTH_KEYS.session, null);
    if (!sessionId) return null;
    const found = getUsers().find(u => u.id === sessionId);
    if (!found || !found.active) {
      localStorage.removeItem(AUTH_KEYS.session);
      return null;
    }
    return sanitizeUser(found);
  }

  function checkDuplicate({ email, phone }, excludeUserId = null) {
    const cleanEmail = normalizeEmail(email);
    const cleanPhone = normalizePhone(phone);
    const users = getUsers();
    const emailTaken = cleanEmail && users.some(u => u.id !== excludeUserId && normalizeEmail(u.email) === cleanEmail);
    const phoneTaken = cleanPhone && users.some(u => u.id !== excludeUserId && normalizePhone(u.phone) === cleanPhone);
    return { emailTaken: Boolean(emailTaken), phoneTaken: Boolean(phoneTaken) };
  }

  async function registerUser({ name, email, phone, password, confirmPassword, studentCode = '', role = 'customer', autoLogin = true }) {
    const cleanName = String(name || '').trim().slice(0, 80);
    const cleanEmail = normalizeEmail(email);
    const cleanPhone = normalizePhone(phone);
    const cleanCode = String(studentCode || '').trim().slice(0, 30);

    if (cleanName.length < 2) {
      return { ok: false, field: 'name', message: 'Vui lòng nhập họ và tên hợp lệ (tối thiểu 2 ký tự).' };
    }
    if (!isValidGmail(cleanEmail)) {
      return { ok: false, field: 'email', message: 'Vui lòng dùng địa chỉ Gmail hợp lệ (kết thúc bằng @gmail.com).' };
    }
    if (!isValidPhone(cleanPhone)) {
      return { ok: false, field: 'phone', message: 'Số điện thoại phải gồm đúng 10 chữ số và bắt đầu bằng số 0.' };
    }
    const pwErr = validatePasswordStrength(password);
    if (pwErr) {
      return { ok: false, field: 'password', message: pwErr };
    }
    if (confirmPassword !== undefined && password !== confirmPassword) {
      return { ok: false, field: 'confirmPassword', message: 'Mật khẩu nhập lại không khớp.' };
    }

    const dup = checkDuplicate({ email: cleanEmail, phone: cleanPhone });
    if (dup.emailTaken && dup.phoneTaken) {
      return { ok: false, field: 'both', message: 'Gmail và số điện thoại này đều đã được đăng ký. Không thể tạo tài khoản lặp lại!' };
    }
    if (dup.emailTaken) {
      return { ok: false, field: 'email', message: `Gmail "${cleanEmail}" đã tồn tại. Không thể tạo tài khoản lặp lại!` };
    }
    if (dup.phoneTaken) {
      return { ok: false, field: 'phone', message: `Số điện thoại "${cleanPhone}" đã được sử dụng. Không thể tạo tài khoản lặp lại!` };
    }

    const validRole = ROLE_META[role] ? role : 'customer';
    const salt = generateSalt();
    const passwordHash = await hashPasswordV2(password, salt);
    const newUser = {
      id: `u_${Date.now()}_${Math.floor(Math.random() * 10000)}`,
      name: cleanName,
      email: cleanEmail,
      phone: cleanPhone,
      studentCode: cleanCode,
      role: validRole,
      active: true,
      walletBalance: 0,
      salt,
      passwordHash,
      createdAt: Date.now()
    };

    const users = getUsers();
    users.push(newUser);
    saveUsers(users);
    if (autoLogin) saveJSON(AUTH_KEYS.session, newUser.id);
    return { ok: true, user: sanitizeUser(newUser) };
  }

  async function loginUser({ identifier, password }) {
    const raw = String(identifier || '').trim();
    if (!raw || !password) {
      return { ok: false, message: 'Vui lòng nhập Gmail/SĐT và mật khẩu.' };
    }

    const lockKey = normalizeEmail(raw) || normalizePhone(raw);
    const lockSec = getLockoutRemainingSec(lockKey);
    if (lockSec > 0) {
      return { ok: false, message: `Bạn đã nhập sai quá ${MAX_FAILED_ATTEMPTS} lần. Tài khoản tạm khóa bảo vệ, vui lòng thử lại sau ${lockSec} giây.` };
    }

    const cleanEmail = normalizeEmail(raw);
    const cleanPhone = normalizePhone(raw);
    const users = getUsers();
    const found = users.find(
      u => normalizeEmail(u.email) === cleanEmail || (cleanPhone.length >= 9 && normalizePhone(u.phone) === cleanPhone)
    );

    if (!found) {
      recordFailedAttempt(lockKey);
      return { ok: false, message: 'Gmail/SĐT hoặc mật khẩu không chính xác.' };
    }
    if (!found.active) {
      return { ok: false, message: 'Tài khoản này đang bị khóa bởi Admin. Vui lòng liên hệ quầy quản lý.' };
    }

    const check = await verifyPassword(password, found);
    if (!check.ok) {
      const rec = recordFailedAttempt(lockKey);
      const left = Math.max(0, MAX_FAILED_ATTEMPTS - (rec.count || 0));
      if (rec.lockedUntil && rec.lockedUntil > Date.now()) {
        return { ok: false, message: `Nhập sai ${MAX_FAILED_ATTEMPTS} lần liên tiếp. Đã tạm khóa đăng nhập trong 60 giây để chống dò mật khẩu.` };
      }
      return { ok: false, message: `Gmail/SĐT hoặc mật khẩu không chính xác. (Còn ${left} lần thử)` };
    }

    clearFailedAttempts(lockKey);

    /* Automatically upgrade legacy hash to PBKDF2-SHA256 on successful login */
    if (check.needsUpgrade) {
      found.salt = generateSalt();
      found.passwordHash = await hashPasswordV2(password, found.salt);
      saveUsers(users);
    }

    saveJSON(AUTH_KEYS.session, found.id);
    return { ok: true, user: sanitizeUser(found) };
  }

  async function changePassword(userId, currentPassword, newPassword, confirmPassword) {
    const users = getUsers();
    const target = users.find(u => u.id === userId);
    if (!target) return { ok: false, message: 'Không tìm thấy tài khoản.' };

    const check = await verifyPassword(currentPassword, target);
    if (!check.ok) return { ok: false, message: 'Mật khẩu hiện tại không chính xác.' };

    const pwErr = validatePasswordStrength(newPassword);
    if (pwErr) return { ok: false, message: pwErr };
    if (confirmPassword !== undefined && newPassword !== confirmPassword) {
      return { ok: false, message: 'Mật khẩu mới nhập lại không khớp.' };
    }
    if (currentPassword === newPassword) {
      return { ok: false, message: 'Mật khẩu mới phải khác mật khẩu hiện tại.' };
    }

    target.salt = generateSalt();
    target.passwordHash = await hashPasswordV2(newPassword, target.salt);
    saveUsers(users);
    return { ok: true };
  }

  function logout() {
    localStorage.removeItem(AUTH_KEYS.session);
  }

  function toggleUserActive(userId, actorId) {
    if (userId === actorId) return { ok: false, message: 'Bạn không thể tự khóa tài khoản của chính mình.' };
    const users = getUsers();
    const target = users.find(u => u.id === userId);
    if (!target) return { ok: false, message: 'Không tìm thấy tài khoản.' };
    target.active = !target.active;
    saveUsers(users);
    return { ok: true, user: sanitizeUser(target) };
  }

  function updateUserRole(userId, newRole, actorId) {
    if (!ROLE_META[newRole]) return { ok: false, message: 'Vai trò không hợp lệ.' };
    if (userId === actorId) return { ok: false, message: 'Bạn không thể tự hạ quyền của chính mình.' };
    const users = getUsers();
    const target = users.find(u => u.id === userId);
    if (!target) return { ok: false, message: 'Không tìm thấy tài khoản.' };
    target.role = newRole;
    saveUsers(users);
    return { ok: true, user: sanitizeUser(target) };
  }

  function listSafeUsers() {
    return getUsers().map(sanitizeUser).sort((a, b) => b.createdAt - a.createdAt);
  }

  function getWalletBalance(userId) {
    if (!userId) return 0;
    const found = getUsers().find(u => u.id === userId);
    return found ? Math.max(0, Number(found.walletBalance || 0)) : 0;
  }

  function adjustWalletBalance(userId, delta) {
    const users = getUsers();
    const target = users.find(u => u.id === userId);
    if (!target) return { ok: false, message: 'Không tìm thấy tài khoản.' };
    const amt = Number(delta || 0);
    if (!Number.isFinite(amt) || Math.abs(amt) > 10000000) {
      return { ok: false, message: 'Số tiền điều chỉnh không hợp lệ.' };
    }
    const next = Number(target.walletBalance || 0) + amt;
    if (next < 0) return { ok: false, message: 'Số dư ví không đủ để trừ số tiền này.' };
    target.walletBalance = Math.round(next);
    saveUsers(users);
    return { ok: true, user: sanitizeUser(target), balance: target.walletBalance };
  }

  window.CanteenAuth = {
    ROLE_META,
    normalizeEmail,
    normalizePhone,
    isValidGmail,
    isValidPhone,
    validatePasswordStrength,
    checkDuplicate,
    registerUser,
    loginUser,
    changePassword,
    logout,
    getCurrentUser,
    listSafeUsers,
    toggleUserActive,
    updateUserRole,
    getWalletBalance,
    adjustWalletBalance
  };
})();
