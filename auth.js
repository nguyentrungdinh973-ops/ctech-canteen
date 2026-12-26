/* ============================================================
   CANTEEN SỐ — Authentication, Roles & Duplicate Prevention
   Roles: 'admin' | 'staff' (Nhân viên nhận đơn) | 'customer'
   Stored locally in browser localStorage (demo mode).
   ============================================================ */

(() => {
  'use strict';

  const AUTH_KEYS = {
    users: 'canteen_so_users_v1',
    session: 'canteen_so_session_v1'
  };

  const ROLE_META = {
    admin: { label: 'Admin', badgeClass: 'role-admin', desc: 'Quản trị toàn hệ thống' },
    staff: { label: 'Nhân viên nhận đơn', badgeClass: 'role-staff', desc: 'Nhận đơn & cập nhật bếp' },
    customer: { label: 'Khách hàng', badgeClass: 'role-customer', desc: 'Đặt món & theo dõi đơn' }
  };

  /* Deterministic salted hash (works on both http:// and file:// without WebCrypto restrictions) */
  function hashPassword(password, salt) {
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
    const clean = normalizeEmail(email);
    return /^[a-z0-9._%+-]+@gmail\.com$/.test(clean);
  }

  function isValidPhone(phone) {
    const clean = normalizePhone(phone);
    return /^0\d{9}$/.test(clean);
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
    } catch {
      /* ignore quota errors */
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
        passwordHash: hashPassword('Admin@123', 's_adm_01'),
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
        passwordHash: hashPassword('Nhanvien@123', 's_stf_02'),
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
        passwordHash: hashPassword('Khach@123', 's_cus_03'),
        createdAt: now - 7 * 86400000
      }
    ];
  }

  function ensureUsers() {
    let users = loadJSON(AUTH_KEYS.users, null);
    if (!Array.isArray(users) || users.length === 0) {
      users = createSeedUsers();
      saveJSON(AUTH_KEYS.users, users);
    } else {
      let changed = false;
      users.forEach(u => {
        if (typeof u.walletBalance !== 'number' || Number.isNaN(u.walletBalance)) {
          u.walletBalance = 0;
          changed = true;
        }
      });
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

    const emailTaken = users.find(
      u => u.id !== excludeUserId && normalizeEmail(u.email) === cleanEmail
    );
    const phoneTaken = users.find(
      u => u.id !== excludeUserId && normalizePhone(u.phone) === cleanPhone
    );

    return {
      emailTaken: Boolean(emailTaken),
      phoneTaken: Boolean(phoneTaken)
    };
  }

  function registerUser({ name, email, phone, password, confirmPassword, studentCode = '', role = 'customer', autoLogin = true }) {
    const cleanName = String(name || '').trim();
    const cleanEmail = normalizeEmail(email);
    const cleanPhone = normalizePhone(phone);
    const cleanCode = String(studentCode || '').trim();

    if (cleanName.length < 2) {
      return { ok: false, field: 'name', message: 'Vui lòng nhập họ và tên hợp lệ (tối thiểu 2 ký tự).' };
    }
    if (!isValidGmail(cleanEmail)) {
      return { ok: false, field: 'email', message: 'Vui lòng dùng địa chỉ Gmail hợp lệ (kết thúc bằng @gmail.com).' };
    }
    if (!isValidPhone(cleanPhone)) {
      return { ok: false, field: 'phone', message: 'Số điện thoại phải gồm đúng 10 chữ số và bắt đầu bằng số 0.' };
    }
    if (!password || String(password).length < 6) {
      return { ok: false, field: 'password', message: 'Mật khẩu phải có ít nhất 6 ký tự.' };
    }
    if (confirmPassword !== undefined && password !== confirmPassword) {
      return { ok: false, field: 'confirmPassword', message: 'Mật khẩu nhập lại không khớp.' };
    }

    const dup = checkDuplicate({ email: cleanEmail, phone: cleanPhone });
    if (dup.emailTaken && dup.phoneTaken) {
      return {
        ok: false,
        field: 'both',
        message: 'Gmail và số điện thoại này đều đã được đăng ký. Không thể tạo tài khoản lặp lại!'
      };
    }
    if (dup.emailTaken) {
      return {
        ok: false,
        field: 'email',
        message: `Gmail "${cleanEmail}" đã tồn tại. Không thể tạo tài khoản lặp lại!`
      };
    }
    if (dup.phoneTaken) {
      return {
        ok: false,
        field: 'phone',
        message: `Số điện thoại "${cleanPhone}" đã được sử dụng. Không thể tạo tài khoản lặp lại!`
      };
    }

    const validRole = ROLE_META[role] ? role : 'customer';
    const salt = `s_${Date.now()}_${Math.floor(Math.random() * 10000)}`;
    const newUser = {
      id: `u_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      name: cleanName,
      email: cleanEmail,
      phone: cleanPhone,
      studentCode: cleanCode,
      role: validRole,
      active: true,
      walletBalance: 0,
      salt,
      passwordHash: hashPassword(password, salt),
      createdAt: Date.now()
    };

    const users = getUsers();
    users.push(newUser);
    saveUsers(users);

    if (autoLogin) {
      saveJSON(AUTH_KEYS.session, newUser.id);
    }

    return { ok: true, user: sanitizeUser(newUser) };
  }

  function loginUser({ identifier, password }) {
    const raw = String(identifier || '').trim();
    if (!raw || !password) {
      return { ok: false, message: 'Vui lòng nhập Gmail/SĐT và mật khẩu.' };
    }

    const cleanEmail = normalizeEmail(raw);
    const cleanPhone = normalizePhone(raw);

    const found = getUsers().find(
      u => normalizeEmail(u.email) === cleanEmail || (cleanPhone.length >= 9 && normalizePhone(u.phone) === cleanPhone)
    );

    if (!found) {
      return { ok: false, message: 'Không tìm thấy tài khoản với Gmail hoặc số điện thoại này.' };
    }
    if (!found.active) {
      return { ok: false, message: 'Tài khoản này đang bị khóa bởi Admin. Vui lòng liên hệ quầy quản lý.' };
    }

    const expected = hashPassword(password, found.salt);
    if (found.passwordHash !== expected) {
      return { ok: false, message: 'Mật khẩu không chính xác. Vui lòng thử lại.' };
    }

    saveJSON(AUTH_KEYS.session, found.id);
    return { ok: true, user: sanitizeUser(found) };
  }

  function logout() {
    localStorage.removeItem(AUTH_KEYS.session);
  }

  function toggleUserActive(userId, actorId) {
    if (userId === actorId) {
      return { ok: false, message: 'Bạn không thể tự khóa tài khoản của chính mình.' };
    }
    const users = getUsers();
    const target = users.find(u => u.id === userId);
    if (!target) return { ok: false, message: 'Không tìm thấy tài khoản.' };
    target.active = !target.active;
    saveUsers(users);
    return { ok: true, user: sanitizeUser(target) };
  }

  function updateUserRole(userId, newRole, actorId) {
    if (!ROLE_META[newRole]) return { ok: false, message: 'Vai trò không hợp lệ.' };
    if (userId === actorId) {
      return { ok: false, message: 'Bạn không thể tự hạ quyền của chính mình.' };
    }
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
    return found ? Number(found.walletBalance || 0) : 0;
  }

  function adjustWalletBalance(userId, delta) {
    const users = getUsers();
    const target = users.find(u => u.id === userId);
    if (!target) return { ok: false, message: 'Không tìm thấy tài khoản.' };
    const next = Number(target.walletBalance || 0) + Number(delta || 0);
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
    checkDuplicate,
    registerUser,
    loginUser,
    logout,
    getCurrentUser,
    listSafeUsers,
    toggleUserActive,
    updateUserRole,
    getWalletBalance,
    adjustWalletBalance
  };
})();
