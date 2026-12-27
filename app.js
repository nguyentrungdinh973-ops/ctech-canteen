/* ============================================================
   CTECH CANTEEN — Application Logic, VR360 Delivery,
   Daily Menu Publishing, Customer Reviews & Revenue Analytics
   ============================================================ */

(() => {
  'use strict';

  const STORAGE_KEYS = {
    dishes: 'ctech_canteen_dishes_v2',
    cart: 'ctech_canteen_cart_v2',
    orders: 'ctech_canteen_orders_v4',
    reviews: 'ctech_canteen_reviews_v2',
    dailyNote: 'ctech_canteen_daily_note_v2',
    topupRequests: 'ctech_canteen_topup_v2',
    profile: 'ctech_canteen_profile_v2',
    trayStock: 'ctech_canteen_tray_stock_v1'
  };

  const STATUS_META = {
    pending: { label: 'Đã nhận đơn', className: 'status-pending', step: 1, next: 'preparing', nextLabel: 'Nhận & bắt đầu làm' },
    preparing: { label: 'Đang chế biến', className: 'status-preparing', step: 2, next: 'ready', nextLabel: 'Làm xong · Chuyển giao hàng' },
    ready: { label: 'Đang giao hàng', className: 'status-ready', step: 3, next: 'completed', nextLabel: 'Đã giao thành công' },
    completed: { label: 'Hoàn thành', className: 'status-completed', step: 4, next: null, nextLabel: '' }
  };

  const PAYMENT_LABELS = {
    vietqr: 'Chuyển khoản VietQR',
    cash: 'Tiền mặt',
    wallet: 'Ví sinh viên CTECH'
  };

  const STAR_LABELS = {
    1: '1 / 5 · Chưa hài lòng',
    2: '2 / 5 · Cần cải thiện',
    3: '3 / 5 · Tạm ổn',
    4: '4 / 5 · Ngon & nhanh',
    5: '5 / 5 · Rất hài lòng'
  };

  const DEFAULT_DAILY_NOTE = 'Hôm nay phục vụ đầy đủ Cơm tấm sườn bì chả, Cơm gà xối mỡ, Phở bò tái nạm & menu đồ uống Coffee Shop & Cake (Trà thái 11k, Trà chanh 11k, Cacao muối nóng 27k).';

  /* ---------- Helpers ---------- */
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

  function formatVND(amount) {
    return Number(amount || 0).toLocaleString('vi-VN') + 'đ';
  }

  function normalizeVN(str) {
    return (str || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .trim();
  }

  function escapeHTML(str) {
    return String(str || '').replace(/[&<>"']/g, (ch) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[ch]));
  }

  function isSafeImageUrl(url) {
    const s = String(url || '').trim();
    if (!s) return false;
    if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,[a-z0-9+/=\s]+$/i.test(s)) return true;
    if (/^assets\/[a-z0-9_./-]+$/i.test(s) && !s.includes('..')) return true;
    if (/^https:\/\/aqrqbdccaeynjovicjzi\.supabase\.co\/storage\/v1\/object\/public\/canteen-media\/[^\s"'<>]+$/i.test(s)) return true;
    return false;
  }

  function isSafeHttpsUrl(url) {
    const s = String(url || '').trim();
    return /^https:\/\/[^\s"'<>]+$/i.test(s);
  }

  function sanitizeCsvCell(val) {
    let s = String(val ?? '');
    if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
    return `"${s.replace(/"/g, '""')}"`;
  }

  function getTodayLabel() {
    const d = new Date();
    return d.toLocaleDateString('vi-VN', { weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric' });
  }

  function getLocalIsoDate(offsetDays = 0) {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() + offsetDays);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function getShortDate(offsetDays = 0) {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() + offsetDays);
    return d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' });
  }

  function isTomorrowItem(item) {
    if (!item) return false;
    if (item.forDateIso) return item.forDateIso === getLocalIsoDate(1);
    return item.forDate === 'tomorrow';
  }

  function isTomorrowOrder(order) {
    if (!order) return false;
    if (order.forDateIso) return order.forDateIso === getLocalIsoDate(1);
    if (order.forDate === 'tomorrow') return true;
    return (order.items || []).some(isTomorrowItem);
  }

  function getStallName(stallId, short = false) {
    const found = STALLS.find(s => s.id === stallId);
    return found ? (short ? (found.short || found.name) : found.name) : stallId;
  }

  function getCategoryName(catId) {
    const found = CATEGORIES.find(c => c.id === catId);
    return found ? found.name : catId;
  }

  function formatTimeAgo(ts) {
    const diffMin = Math.max(0, Math.floor((Date.now() - ts) / 60000));
    if (diffMin < 1) return 'Vừa xong';
    if (diffMin < 60) return `${diffMin} phút trước`;
    const d = new Date(ts);
    return d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' }) + ' ' +
           d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
  }

  function generateOrderCode() {
    return `CT-${Math.floor(1000 + Math.random() * 9000)}`;
  }

  function loadStorage(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function saveStorage(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch { /* ignore quota */ }
  }

  function renderDishVisual(dishOrArt) {
    if (dishOrArt && typeof dishOrArt === 'object') {
      if (dishOrArt.customImage && isSafeImageUrl(dishOrArt.customImage)) {
        return `<img src="${escapeHTML(dishOrArt.customImage)}" alt="${escapeHTML(dishOrArt.name || '')}">`;
      }
      return renderDishArt(dishOrArt.art || 'com-tam');
    }
    return renderDishArt(dishOrArt || 'com-tam');
  }

  function formatOrderLocation(order) {
    if (order.deliveryMode === 'pickup') {
      return 'Nhận tại quầy Canteen (Tầng 1 N05)';
    }
    if (order.deliveryMode === 'outside') {
      return `Ngoài trường: ${order.outsideAddress || 'Chưa ghi địa chỉ'}${order.shipTierLabel ? ` (${order.shipTierLabel})` : ''}`;
    }
    const bName = CTECH_BUILDINGS.find(b => b.id === order.building)?.short || order.building || 'CTECH';
    return `Trong trường: ${bName}${order.floor ? ` · ${order.floor}` : ''}${order.room ? ` · ${order.room}` : ''}`;
  }

  function formatOrderLocationShort(order) {
    if (order.deliveryMode === 'pickup') return 'Tại quầy N05';
    if (order.deliveryMode === 'outside') return `Ngoài trường (${order.outsideAddress || 'Ship'})`;
    return `${order.building || 'CTECH'} · ${order.floor || ''} · ${order.room || ''}`.replace(/\s*·\s*$/g, '');
  }

  function getDishRatingStats(dishId) {
    const revs = state.reviews.filter(r => r.dishId === dishId);
    if (!revs.length) {
      const dish = state.dishes.find(d => d.id === dishId);
      return { avg: dish ? dish.rating : 4.8, count: 0 };
    }
    const sum = revs.reduce((s, r) => s + Number(r.rating || 0), 0);
    return { avg: sum / revs.length, count: revs.length };
  }

  /* ---------- State ---------- */
  const state = {
    view: 'menu',
    kitchenTab: 'queue',
    orderFilter: 'all',
    group: 'all', // 'all' | 'food' | 'drink' | 'today'
    category: 'all',
    stall: 'all',
    invGroup: 'all',
    search: '',
    sort: 'popular',
    selectedSlotId: 'now',
    customSlotTime: '',
    openStatus: { mode: null, date: null },
    appliedPromo: null,
    dishes: loadStorage(STORAGE_KEYS.dishes, INITIAL_DISHES),
    cart: loadStorage(STORAGE_KEYS.cart, []),
    orders: loadStorage(STORAGE_KEYS.orders, createSeedOrders()),
    reviews: loadStorage(STORAGE_KEYS.reviews, createSeedReviews()),
    dailyNote: loadStorage(STORAGE_KEYS.dailyNote, DEFAULT_DAILY_NOTE),
    topupRequests: loadStorage(STORAGE_KEYS.topupRequests, []),
    profile: loadStorage(STORAGE_KEYS.profile, { name: '', phone: '', code: '', building: 'N01', floor: 'Tầng 1', room: '', outsideAddress: '', shipTier: 'd1' }),
    customerCoords: null,   // { lat, lng, distanceKm }
    outsideMap: null,
    outsideMarker: null,
    outsideLine: null,
    reviewFilter: 'all',
    pageReviewStar: 5,
    modalReviewStar: 5,
    reviewingOrderCode: null,
    revRange: '7d',
    userRoleFilter: 'all',
    userSearch: '',
    modalDish: null,
    modalQty: 1,
    pendingQROrder: null,
    pendingActionAfterLogin: null,
    phoneNextAction: null,
    typedPhone: '',
    currentUser: CanteenAuth.getCurrentUser(),
    uploadedDishDataUrl: '',
    trayTierId: 's324',
    trayForDate: 'today',
    trayMan: ['tm-suon-nuong', 'tm-ga-ran', 'tm-trung-cut'],
    trayRau: ['tr-rau-muong'],
    trayCanh: 'tc-canh-trung',
    trayQty: 1,
    prepDay: 'tomorrow',
    prepBufferPct: 10,
    trayStock: loadStorage(STORAGE_KEYS.trayStock, {}),
    trayStatsCloud: null,
    quickPhotoTarget: null
  };

  function getTrayStock(dishId) {
    const rec = state.trayStock[dishId];
    if (!rec) return { inStock: true, stockQty: 25, customImage: '' };
    return {
      inStock: rec.inStock !== false,
      stockQty: Math.max(0, Number(rec.stockQty ?? 25)),
      customImage: rec.customImage || ''
    };
  }

  function setTrayStock(dishId, patch) {
    const cur = getTrayStock(dishId);
    const next = { ...cur, ...patch };
    if (patch.inStock !== undefined) next.inStock = Boolean(patch.inStock);
    state.trayStock[dishId] = next;
    saveStorage(STORAGE_KEYS.trayStock, state.trayStock);
  }

  function getDishStockQty(d) {
    return typeof d.stockQty === 'number' && !Number.isNaN(d.stockQty) ? Math.max(0, d.stockQty) : 30;
  }

  function compressImageFile(file) {
    return new Promise((resolve, reject) => {
      if (!file || !file.type || !file.type.startsWith('image/')) {
        // Still allow phone HEIC/unknown image extension fallback
        if (!file || !/\.(jpe?g|png|webp|gif|heic|heif)$/i.test(file.name || '')) {
          reject(new Error('invalid_type'));
          return;
        }
      }
      if (file.size > 15 * 1024 * 1024) {
        reject(new Error('too_large'));
        return;
      }
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('read_error'));
      reader.onload = () => {
        const rawUrl = reader.result;
        const img = new Image();
        img.onerror = () => {
          if (isSafeImageUrl(rawUrl) && rawUrl.length < 1800000) resolve(rawUrl);
          else reject(new Error('decode_error'));
        };
        img.onload = () => {
          const maxSide = 900;
          const scale = Math.min(1, maxSide / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
          const w = Math.max(1, Math.round((img.naturalWidth || 1) * scale));
          const h = Math.max(1, Math.round((img.naturalHeight || 1) * scale));
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, w, h);
          ctx.drawImage(img, 0, 0, w, h);
          try {
            const out = canvas.toDataURL('image/jpeg', 0.82);
            resolve(isSafeImageUrl(out) ? out : rawUrl);
          } catch {
            reject(new Error('canvas_error'));
          }
        };
        img.src = rawUrl;
      };
      reader.readAsDataURL(file);
    });
  }

  function persistAll() {
    saveStorage(STORAGE_KEYS.dishes, state.dishes);
    saveStorage(STORAGE_KEYS.cart, state.cart);
    saveStorage(STORAGE_KEYS.orders, state.orders);
    saveStorage(STORAGE_KEYS.reviews, state.reviews);
    saveStorage(STORAGE_KEYS.dailyNote, state.dailyNote);
    saveStorage(STORAGE_KEYS.topupRequests, state.topupRequests);
    saveStorage(STORAGE_KEYS.profile, state.profile);
    saveStorage(STORAGE_KEYS.trayStock, state.trayStock);
  }

  function getActiveWalletBalance() {
    if (!state.currentUser) return 0;
    return CanteenAuth.getWalletBalance(state.currentUser.id);
  }

  /* ---------- Haversine Real Distance Calculation ---------- */
  function haversineKm(lat1, lon1, lat2, lon2) {
    const R = 6371;
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = Math.sin(dLat / 2) ** 2 +
              Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
              Math.sin(dLon / 2) ** 2;
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  function initOutsideMap() {
    if (typeof L === 'undefined') {
      const box = $('#outsideMap');
      if (box) box.innerHTML = '<div style="padding:20px;text-align:center;color:var(--text-muted);font-size:0.82rem;">Không tải được bản đồ online. Bạn vẫn có thể bấm <b>Định vị GPS</b> hoặc chọn khoảng cách ước tính bên dưới.</div>';
      return;
    }
    if (state.outsideMap) {
      setTimeout(() => state.outsideMap.invalidateSize(), 150);
      return;
    }
    const map = L.map('outsideMap', { zoomControl: true }).setView([CTECH_COORDS.lat, CTECH_COORDS.lng], 14);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap'
    }).addTo(map);

    const ctechIcon = L.divIcon({
      className: '',
      html: '<div style="width:28px;height:28px;border-radius:50%;background:#2F5D3A;border:3px solid #E8A817;color:#fff;font-size:12px;font-weight:800;display:flex;align-items:center;justify-content:center;box-shadow:0 3px 10px rgba(0,0,0,0.3);">C</div>',
      iconSize: [28, 28],
      iconAnchor: [14, 14]
    });
    L.marker([CTECH_COORDS.lat, CTECH_COORDS.lng], { icon: ctechIcon })
      .addTo(map)
      .bindPopup('<b>CTECH Canteen</b><br>Tầng 1 Tòa N05 · 60 QL1A');

    map.on('click', (e) => {
      setCustomerPin(e.latlng.lat, e.latlng.lng, true);
    });

    state.outsideMap = map;
    setTimeout(() => map.invalidateSize(), 200);
    if (state.customerCoords) {
      renderCustomerPinOnMap(state.customerCoords.lat, state.customerCoords.lng);
    }
  }

  function renderCustomerPinOnMap(lat, lng) {
    if (!state.outsideMap || typeof L === 'undefined') return;
    if (state.outsideMarker) {
      state.outsideMarker.setLatLng([lat, lng]);
    } else {
      const userIcon = L.divIcon({
        className: '',
        html: '<div style="width:26px;height:26px;border-radius:50%;background:#E85D2A;border:3px solid #fff;color:#fff;font-size:12px;font-weight:800;display:flex;align-items:center;justify-content:center;box-shadow:0 3px 10px rgba(0,0,0,0.35);">●</div>',
        iconSize: [26, 26],
        iconAnchor: [13, 13]
      });
      state.outsideMarker = L.marker([lat, lng], { icon: userIcon, draggable: true })
        .addTo(state.outsideMap)
        .bindPopup('Vị trí giao hàng của bạn');
      state.outsideMarker.on('dragend', () => {
        const pos = state.outsideMarker.getLatLng();
        setCustomerPin(pos.lat, pos.lng, true);
      });
    }
    if (state.outsideLine) {
      state.outsideLine.setLatLngs([[CTECH_COORDS.lat, CTECH_COORDS.lng], [lat, lng]]);
    } else {
      state.outsideLine = L.polyline([[CTECH_COORDS.lat, CTECH_COORDS.lng], [lat, lng]], {
        color: '#2F5D3A', weight: 3, dashArray: '6 6'
      }).addTo(state.outsideMap);
    }
    const bounds = L.latLngBounds([[CTECH_COORDS.lat, CTECH_COORDS.lng], [lat, lng]]);
    state.outsideMap.fitBounds(bounds, { padding: [36, 36], maxZoom: 16 });
  }

  async function reverseGeocode(lat, lng) {
    try {
      const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&accept-language=vi`);
      if (!res.ok) return;
      const data = await res.json();
      if (data && data.display_name) {
        $('#outsideAddressInput').value = data.display_name;
      }
    } catch { /* ignore if offline */ }
  }

  function setCustomerPin(lat, lng, doReverse = false) {
    const rawKm = haversineKm(CTECH_COORDS.lat, CTECH_COORDS.lng, lat, lng);
    const roadKm = Math.max(0.1, Number((rawKm * OUTSIDE_SHIP_CONFIG.roadFactor).toFixed(1)));
    state.customerCoords = { lat, lng, distanceKm: roadKm };

    const fee = calcOutsideShipFee(roadKm);
    const mins = Math.max(10, Math.round(10 + roadKm * 4));
    const mapsUrl = `https://www.google.com/maps/dir/?api=1&origin=${CTECH_COORDS.lat},${CTECH_COORDS.lng}&destination=${lat},${lng}&travelmode=driving`;

    $('#distanceResultBox').hidden = false;
    $('#calcDistanceText').textContent = `~${roadKm.toFixed(1)} km`;
    $('#calcFeeText').textContent = formatVND(fee);
    $('#calcFormulaText').textContent = `Cứ 1 km thêm ${formatVND(OUTSIDE_SHIP_CONFIG.perKmFee)} (${Math.ceil(roadKm)} km × 1.000đ) · ~${mins} phút`;
    $('#calcMapsLink').href = mapsUrl;

    const status = $('#gpsStatusText');
    status.textContent = `✓ Đã ghim (~${roadKm.toFixed(1)} km)`;
    status.className = 'gps-status ok';

    renderCustomerPinOnMap(lat, lng);
    if (doReverse) reverseGeocode(lat, lng);
    updateCartUI();
  }

  function handleGetGPS() {
    const status = $('#gpsStatusText');
    if (!navigator.geolocation) {
      status.textContent = 'Trình duyệt không hỗ trợ GPS';
      status.className = 'gps-status err';
      showToast('Trình duyệt không hỗ trợ định vị GPS, hãy bấm chọn trên bản đồ', 'error');
      return;
    }
    status.textContent = 'Đang lấy vị trí...';
    status.className = 'gps-status';
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCustomerPin(pos.coords.latitude, pos.coords.longitude, true);
        showToast('Đã định vị GPS và tự tính phí ship chính xác!', 'success');
      },
      () => {
        status.textContent = 'Chưa cấp quyền vị trí';
        status.className = 'gps-status err';
        showToast('Không lấy được GPS. Hãy bấm trực tiếp lên bản đồ hoặc gõ địa chỉ rồi nhấn Tìm!', 'error');
      },
      { enableHighAccuracy: true, timeout: 9000, maximumAge: 30000 }
    );
  }

  async function handleSearchAddress() {
    const q = $('#outsideAddressInput').value.trim();
    if (q.length < 3) { showToast('Vui lòng nhập tên đường/phường để tìm trên bản đồ', 'error'); return; }
    const status = $('#gpsStatusText');
    status.textContent = 'Đang tìm địa chỉ...';
    try {
      const fullQuery = /hà nội|ha noi|thường tín|thuong tin/i.test(q) ? q : `${q}, Thường Tín, Hà Nội, Vietnam`;
      const res = await fetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&q=${encodeURIComponent(fullQuery)}&limit=1&accept-language=vi`);
      const list = await res.json();
      if (!list || !list.length) {
        status.textContent = 'Không tìm thấy';
        status.className = 'gps-status err';
        showToast('Không tìm thấy địa chỉ này. Hãy bấm trực tiếp lên bản đồ để ghim vị trí!', 'error');
        return;
      }
      const hit = list[0];
      setCustomerPin(Number(hit.lat), Number(hit.lon), false);
      showToast('Đã ghim địa chỉ lên bản đồ và tính phí ship!', 'success');
    } catch {
      status.textContent = 'Lỗi kết nối bản đồ';
      status.className = 'gps-status err';
      showToast('Không kết nối được dịch vụ tìm địa chỉ, hãy chọn khoảng cách ước tính bên dưới', 'error');
    }
  }

  /* ---------- Auth & RBAC ---------- */
  function canAccessKitchen() {
    return state.currentUser && (state.currentUser.role === 'admin' || state.currentUser.role === 'staff');
  }

  function isAdmin() {
    return Boolean(state.currentUser && state.currentUser.role === 'admin');
  }

  function getVisibleOrders() {
    if (!state.currentUser) return [];
    if (canAccessKitchen()) return state.orders;
    const email = CanteenAuth.normalizeEmail(state.currentUser.email);
    const phone = CanteenAuth.normalizePhone(state.currentUser.phone);
    return state.orders.filter(o =>
      o.userId === state.currentUser.id ||
      (o.customerEmail && CanteenAuth.normalizeEmail(o.customerEmail) === email) ||
      (o.customerPhone && CanteenAuth.normalizePhone(o.customerPhone) === phone)
    );
  }

  function updateAuthUI() {
    const user = state.currentUser;
    const openAuthBtn = $('#openAuthBtn');
    const accountWrap = $('#accountMenuWrap');
    const kitchenNav = $('#navKitchenTab');
    const kitchenLabel = $('#navKitchenLabel');
    const revTab = $('#kitchenRevenueTab');
    const usersTab = $('#kitchenUsersTab');

    if (!user) {
      openAuthBtn.hidden = false;
      accountWrap.hidden = true;
      $('#accountDropdown').hidden = true;
      kitchenNav.hidden = true;
      revTab.hidden = true;
      usersTab.hidden = true;
      $('#checkoutAuthBanner').hidden = false;
      $('#checkoutPhoneBanner').hidden = true;
      $('#reviewAuthBanner').hidden = false;
      $('#navHomeTab').hidden = false;
      if (state.view === 'kitchen') switchView('home');
      return;
    }

    // The intro page is only for visitors; signed-in people always land on the food
    $('#navHomeTab').hidden = true;
    if (state.view === 'home') switchView('menu');
    openAuthBtn.hidden = true;
    accountWrap.hidden = false;
    $('#checkoutAuthBanner').hidden = true;
    $('#checkoutPhoneBanner').hidden = Boolean(user.phone);
    $('#reviewAuthBanner').hidden = true;

    const meta = CanteenAuth.ROLE_META[user.role] || CanteenAuth.ROLE_META.customer;
    const initial = (user.name || 'U').trim().split(/\s+/).pop().charAt(0).toUpperCase();
    $('#accountAvatar').textContent = initial;
    $('#accountNameShort').textContent = user.name;
    $('#accountRoleShort').textContent = meta.label;
    $('#ddUserName').textContent = user.name;
    const ddRole = $('#ddUserRole');
    ddRole.textContent = meta.label;
    ddRole.className = `role-badge ${meta.badgeClass}`;
    $('#ddUserEmail').textContent = user.email;
    $('#ddUserPhone').textContent = user.phone ? `SĐT: ${user.phone}` : 'Chưa có số điện thoại';
    $('#ddChangePwBtn').hidden = !CanteenAuth.hasPasswordLogin();
    const bal = getActiveWalletBalance();
    $('#ddWalletBalance').textContent = formatVND(bal);

    const staffOrAdmin = canAccessKitchen();
    kitchenNav.hidden = !staffOrAdmin;
    kitchenLabel.textContent = isAdmin() ? 'Quản trị' : 'Quầy bếp';
    $('#kitchenViewTitle').textContent = isAdmin() ? 'Quản trị CTECH Canteen' : 'Quầy bếp & Thực đơn hôm nay';
    $('#kitchenViewSub').textContent = isAdmin()
      ? 'Theo dõi doanh thu, nhận đơn, đăng thực đơn hàng ngày và quản lý tài khoản'
      : 'Nhận đơn, cập nhật giao hàng, đăng thực đơn món & đồ uống hàng ngày';

    $('#ddGoKitchenBtn').hidden = !staffOrAdmin;
    $('#ddGoRevenueBtn').hidden = !isAdmin();
    $('#ddGoUsersBtn').hidden = !isAdmin();
    revTab.hidden = !isAdmin();
    usersTab.hidden = !isAdmin();

    if (!isAdmin() && (state.kitchenTab === 'users' || state.kitchenTab === 'revenue')) {
      setKitchenSubtab('queue');
    }
  }

  function setKitchenSubtab(tab) {
    state.kitchenTab = tab;
    $$('[data-kitchen-tab]').forEach(b => b.classList.toggle('active', b.dataset.kitchenTab === tab));
    $$('.kitchen-panel').forEach(p => p.classList.toggle('active', p.id === `kitchen-${tab}`));
    if (tab === 'prep') renderPrepDashboard();
    if (tab === 'revenue' && isAdmin()) renderRevenueDashboard();
    if (tab === 'users' && isAdmin()) renderUsersTable();
  }

  function showToast(msg, type = 'default') {
    const container = $('#toastContainer');
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    el.textContent = msg;
    container.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transform = 'translateY(8px)';
      el.style.transition = 'all 0.2s ease';
      setTimeout(() => el.remove(), 220);
    }, 2700);
  }

  function switchView(viewName) {
    if (viewName === 'home' && state.currentUser) viewName = 'menu';
    if (viewName === 'orders' && !state.currentUser) {
      state.pendingActionAfterLogin = 'orders';
      openAuthModal('Đăng nhập để xem đơn của bạn');
      return;
    }
    if (viewName === 'kitchen' && !canAccessKitchen()) {
      showToast('Chỉ Nhân viên nhận đơn hoặc Admin mới vào được mục này', 'error');
      openAuthModal('Đăng nhập quyền Nhân viên / Admin');
      return;
    }
    state.view = viewName;
    $$('.view').forEach(v => v.classList.toggle('active', v.id === `view-${viewName}`));
    $$('.nav-tab').forEach(t => t.classList.toggle('active', t.dataset.view === viewName));
    if (viewName === 'reviews') renderReviewsPage();
    if (viewName === 'orders') renderOrders();
    if (viewName === 'kitchen') renderKitchen();
    updateCartUI();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  /* ---------- Campus & Delivery Location Controls ---------- */
  function initLocationSelectors() {
    const bSel = $('#campusBuildingSelect');
    bSel.innerHTML = CTECH_BUILDINGS.map(b =>
      `<option value="${b.id}">${escapeHTML(b.name)}</option>`
    ).join('');

    const sSel = $('#outsideShipSelect');
    sSel.innerHTML = OUTSIDE_SHIP_TIERS.map(t =>
      `<option value="${t.id}">${escapeHTML(t.label)} — ${formatVND(t.fee)}</option>`
    ).join('');

    bSel.value = state.profile.building || 'N01';
    updateBuildingFloorsAndHints(bSel.value);
    if (state.profile.floor) $('#campusFloorSelect').value = state.profile.floor;
    if (state.profile.room) $('#campusRoomInput').value = state.profile.room;
    if (state.profile.shipTier) sSel.value = state.profile.shipTier;
    if (state.profile.outsideAddress) $('#outsideAddressInput').value = state.profile.outsideAddress;

    bSel.addEventListener('change', () => {
      updateBuildingFloorsAndHints(bSel.value);
      $('#campusRoomInput').value = '';
    });

    sSel.addEventListener('change', () => {
      state.customerCoords = null;
      $('#distanceResultBox').hidden = true;
      $('#gpsStatusText').textContent = 'Đang dùng khoảng cách ước tính';
      $('#gpsStatusText').className = 'gps-status';
      updateCartUI();
    });

    $$('input[name="deliveryModeRadio"]').forEach(radio => {
      radio.addEventListener('change', () => {
        $('#deliveryMode').value = radio.value;
        syncDeliveryModeUI();
        updateCartUI();
      });
    });

    syncDeliveryModeUI();
  }

  function updateBuildingFloorsAndHints(buildingId) {
    const b = CTECH_BUILDINGS.find(x => x.id === buildingId) || CTECH_BUILDINGS[0];
    $('#campusFloorSelect').innerHTML = b.floors.map(f =>
      `<option value="${escapeHTML(f)}">${escapeHTML(f)}</option>`
    ).join('');

    $('#campusRoomDatalist').innerHTML = b.roomHints.map(r =>
      `<option value="${escapeHTML(r)}">`
    ).join('');

    const chips = $('#campusRoomChips');
    chips.innerHTML = b.roomHints.map(r =>
      `<button type="button" class="room-chip" data-pick-room="${escapeHTML(r)}">${escapeHTML(r)}</button>`
    ).join('');
    $$('[data-pick-room]', chips).forEach(btn => {
      btn.addEventListener('click', () => {
        $('#campusRoomInput').value = btn.dataset.pickRoom;
      });
    });
  }

  function syncDeliveryModeUI() {
    const mode = $('#deliveryMode').value;
    $('#campusLocationBox').hidden = mode !== 'campus';
    $('#outsideLocationBox').hidden = mode !== 'outside';
    $('#pickupLocationBox').hidden = mode !== 'pickup';
    $$('input[name="deliveryModeRadio"]').forEach(r => {
      r.checked = r.value === mode;
    });
    if (mode === 'outside') {
      initOutsideMap();
    }
  }

  function getDeliveryFee(mode) {
    if (state.cart.length === 0 || mode === 'pickup') return { fee: 0, label: 'Nhận tại quầy (Miễn phí)', tierLabel: '', distanceKm: null };
    if (mode === 'campus') return { fee: CAMPUS_DELIVERY_FEE, label: 'Phí giao tận phòng (trong trường)', tierLabel: '', distanceKm: null };
    if (state.customerCoords && state.customerCoords.distanceKm > 0) {
      const km = state.customerCoords.distanceKm;
      const fee = calcOutsideShipFee(km);
      return { fee, label: `Phí ship theo GPS (~${km.toFixed(1)} km)`, tierLabel: `~${km.toFixed(1)} km từ CTECH`, distanceKm: km };
    }
    const tierId = $('#outsideShipSelect').value;
    const tier = OUTSIDE_SHIP_TIERS.find(t => t.id === tierId) || OUTSIDE_SHIP_TIERS[0];
    return { fee: tier.fee, label: `Phí ship ước tính (${tier.label})`, tierLabel: tier.label, distanceKm: tier.km };
  }

  /* ---------- Slots, Daily Banner & Combos ---------- */
  // Staff can open or close the canteen for today only; any other day follows the schedule
  function getOpenOverride() {
    return state.openStatus.date === getLocalIsoDate(0) ? state.openStatus.mode : null;
  }

  function isOpenNow() {
    const override = getOpenOverride();
    if (override) return override === 'open';
    return isOpenDay(0) && getClock() >= OPENING_HOURS.open && getClock() < OPENING_HOURS.close;
  }

  function isOpenDay(offsetDays) {
    const d = new Date();
    d.setDate(d.getDate() + offsetDays);
    return OPENING_HOURS.days.includes(d.getDay());
  }

  function getClock() {
    const d = new Date();
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  }

  // Days until the canteen can next serve: 0 = later today, otherwise the next open day
  function getServiceOffset() {
    const override = getOpenOverride();
    if (override === 'open' || (!override && isOpenDay(0) && getClock() < OPENING_HOURS.close)) return 0;
    let offset = 1;
    while (!isOpenDay(offset)) offset++;
    return offset;
  }

  function getDayLabel(offset) {
    if (offset === 0) return 'Hôm nay';
    if (offset === 1) return `Ngày mai (${getShortDate(1)})`;
    const d = new Date();
    d.setDate(d.getDate() + offset);
    return `${d.toLocaleDateString('vi-VN', { weekday: 'long' })} (${getShortDate(offset)})`;
  }

  // The day this cart will be served: trays ordered for tomorrow keep their own day
  function getCartServiceOffset() {
    return state.cart.length && state.cart.every(isTomorrowItem) ? 1 : getServiceOffset();
  }

  // Returns why a slot cannot be used on that day, or '' when it is fine
  function getSlotIssue(slotId, offset) {
    const { open, close } = OPENING_HOURS;
    if (!slotId) return 'Vui lòng chọn giờ giao / nhận';
    if (slotId === 'now') {
      if (offset > 0) return `Đơn này giao ${getDayLabel(offset).toLowerCase()}, vui lòng chọn giờ giao / nhận`;
      return isOpenNow() ? '' : `Căng tin mở cửa lúc ${open}, vui lòng chọn giờ giao / nhận`;
    }
    const time = slotId === 'custom' ? state.customSlotTime : slotId;
    if (!time) return 'Vui lòng nhập giờ bạn muốn giao / nhận';
    if (time < open || time > close) return `Căng tin chỉ giao trong giờ mở cửa ${open} – ${close}`;
    if (offset === 0 && time <= getClock()) return `${time} hôm nay đã qua, vui lòng chọn giờ khác`;
    return '';
  }

  function getSlotLabel(slotId, offset) {
    const label = slotId === 'custom' ? `Giờ hẹn ${state.customSlotTime}` : PICKUP_SLOTS.find(s => s.id === slotId).label;
    return offset === 0 ? label : `${getDayLabel(offset)} · ${label}`;
  }

  function renderSlotControls() {
    const { open, close, daysLabel } = OPENING_HOURS;
    const offset = getCartServiceOffset();
    const isCustom = state.selectedSlotId === 'custom';
    const slots = PICKUP_SLOTS.map(s => ({ ...s, issue: getSlotIssue(s.id, offset) }));
    const selected = isCustom || slots.some(s => s.id === state.selectedSlotId && !s.issue) ? state.selectedSlotId : '';
    slots.push({ id: 'custom', label: 'Giờ khác (tự nhập)', issue: '' });

    $('#heroSlotPills').innerHTML = slots.map(slot => `
      <button type="button" class="slot-pill ${selected === slot.id ? 'active' : ''}" data-slot-id="${slot.id}" ${slot.issue ? 'disabled' : ''}>
        ${escapeHTML(slot.label)}
      </button>
    `).join('');

    $('#pickupSlotSelect').innerHTML = '<option value="">Chọn giờ giao / nhận</option>' + slots.map(slot =>
      `<option value="${slot.id}" ${slot.issue ? 'disabled' : ''}>${escapeHTML(slot.label)}</option>`
    ).join('');
    $('#pickupSlotSelect').value = selected;

    const issue = isCustom && state.customSlotTime ? getSlotIssue('custom', offset) : '';
    const closedToday = getOpenOverride() === 'closed' ? 'Hôm nay căng tin nghỉ. ' : '';
    const hint = issue || `${closedToday}Căng tin mở ${open} – ${close}, ${daysLabel}.${offset > 0 ? ` Đơn này sẽ giao ${getDayLabel(offset).toLowerCase()}.` : ''}`;
    ['#heroSlotHint', '#pickupSlotHint'].forEach(id => {
      $(id).textContent = hint;
      $(id).classList.toggle('error', Boolean(issue));
    });
    $('#heroSlotTimeWrap').hidden = !isCustom;
    $('#pickupTimeWrap').hidden = !isCustom;
    ['#heroSlotTime', '#pickupTimeInput'].forEach(id => {
      const input = $(id);
      input.min = open;
      input.max = close;
      // Leave the box being typed in alone: a half-entered time reads as empty
      if (document.activeElement !== input) input.value = state.customSlotTime;
    });

    $('#heroOpenStatus').textContent = `${isOpenNow() ? '● Đang mở cửa' : '○ Đang đóng cửa'} · ${open} – ${close} · ${daysLabel} · Tầng 1 Tòa N05`;

    $$('.slot-pill').forEach(btn => {
      btn.addEventListener('click', () => {
        selectSlot(btn.dataset.slotId);
        if (state.selectedSlotId === 'custom') $('#heroSlotTime').focus();
        else showToast(`Đã chọn: ${getSlotLabel(state.selectedSlotId, getCartServiceOffset())}`);
      });
    });
  }

  function renderOpenStatusCard() {
    const override = getOpenOverride();
    $('#openStatusTitle').textContent = isOpenNow() ? '● Căng tin đang mở cửa' : '○ Căng tin đang đóng cửa';
    $('#openStatusNote').textContent = override
      ? `Đã chỉnh tay cho hôm nay (${getShortDate(0)}). Ngày mai tự về theo lịch.`
      : `Theo lịch ${OPENING_HOURS.open} – ${OPENING_HOURS.close}, ${OPENING_HOURS.daysLabel}.`;
    $$('[data-open-mode]').forEach(b => {
      const active = b.dataset.openMode === (override || '');
      b.classList.toggle('active', active);
      b.setAttribute('aria-pressed', active);
    });
  }

  function applyOpenStatus(openStatus) {
    const before = getServiceOffset();
    state.openStatus = openStatus;
    // Opening or closing today moves which day trays can be ordered for
    if (getServiceOffset() !== before) {
      state.trayForDate = getServiceOffset() === 0 ? 'today' : 'tomorrow';
      renderTrayBuilder();
    }
    renderSlotControls();
    renderOpenStatusCard();
  }

  function selectSlot(slotId) {
    state.selectedSlotId = slotId;
    renderSlotControls();
  }

  // Trays are cooked for one fixed day, so that day has to be an open one
  function getTrayDayIssue(forTomorrow) {
    if (forTomorrow) return isOpenDay(1) ? '' : `Ngày mai (${getShortDate(1)}) căng tin nghỉ, chưa đặt trước khay cơm được`;
    if (getServiceOffset() === 0) return '';
    return `Hôm nay căng tin đã nghỉ${isOpenDay(1) ? ', hãy chọn "Đặt cơm cho ngày mai"' : ', chưa đặt khay cơm được'}`;
  }

  function renderDailyBanner() {
    const today = getTodayLabel();
    $('#dailyMenuDateLabel').textContent = today;
    $('#editorDateLabel').textContent = today;
    $('#dailyMenuNoteText').textContent = state.dailyNote || DEFAULT_DAILY_NOTE;
    $('#dailyNoteInput').value = state.dailyNote || '';
  }

  function renderShowcaseRating() {
    if (!state.reviews.length) return;
    const avg = (state.reviews.reduce((s, r) => s + Number(r.rating), 0) / state.reviews.length).toFixed(1);
    $('#showcaseRatingText').textContent = `★ ${avg}/5 (${state.reviews.length} đánh giá từ sinh viên) →`;
  }

  function renderCombos() {
    const grid = $('#combosGrid');
    grid.innerHTML = COMBOS.map(cb => {
      const save = cb.originalPrice - cb.price;
      return `
        <article class="combo-card">
          <div class="combo-art">${renderDishArt(cb.art)}</div>
          <div class="combo-info">
            <span class="combo-save">Tiết kiệm ${formatVND(save)}</span>
            <h3>${escapeHTML(cb.name)}</h3>
            <p>${escapeHTML(cb.desc)}</p>
            <div class="combo-bottom">
              <div class="combo-prices">
                <strong>${formatVND(cb.price)}</strong>
                <s>${formatVND(cb.originalPrice)}</s>
              </div>
              <button type="button" class="add-mini-btn" data-add-combo="${cb.id}">+ Thêm</button>
            </div>
          </div>
        </article>
      `;
    }).join('');

    $$('[data-add-combo]', grid).forEach(btn => {
      btn.addEventListener('click', () => {
        const cb = COMBOS.find(c => c.id === btn.dataset.addCombo);
        if (!cb) return;
        addToCart({
          key: `combo_${cb.id}`,
          dishId: cb.id,
          name: cb.name,
          group: 'food',
          unitPrice: cb.price,
          qty: 1,
          summary: cb.itemsLabel,
          art: cb.art
        });
      });
    });
  }

  /* ---------- Filters & Menu Grid ---------- */
  function renderFilterChips() {
    $$('[data-group]', $('#groupSwitcher')).forEach(btn => {
      btn.classList.toggle('active', btn.dataset.group === state.group);
    });

    const catWrap = $('#categoryChips');
    catWrap.innerHTML = CATEGORIES.map(cat => `
      <button type="button" role="tab" aria-selected="${state.category === cat.id}" class="chip ${state.category === cat.id ? 'active' : ''}" data-cat="${cat.id}">
        ${escapeHTML(cat.name)}
      </button>
    `).join('');

    $$('[data-cat]', catWrap).forEach(btn => {
      btn.addEventListener('click', () => {
        state.category = btn.dataset.cat;
        if (state.category === 'today') state.group = 'today';
        else if (state.category === 'do-uong') state.group = 'drink';
        else state.group = 'all';
        renderFilterChips();
        renderMenu();
      });
    });

    const stallWrap = $('#stallChips');
    stallWrap.innerHTML = STALLS.map(st => `
      <button type="button" class="stall-chip ${state.stall === st.id ? 'active' : ''}" data-stall="${st.id}">
        ${escapeHTML(st.name)}
      </button>
    `).join('');

    $$('[data-stall]', stallWrap).forEach(btn => {
      btn.addEventListener('click', () => {
        state.stall = btn.dataset.stall;
        renderFilterChips();
        renderMenu();
      });
    });
  }

  function getFilteredDishes() {
    const q = normalizeVN(state.search);
    const list = state.dishes.filter(d => {
      if (state.group === 'food' && d.group !== 'food') return false;
      if (state.group === 'drink' && d.group !== 'drink') return false;
      if (state.group === 'today' && !d.isDailySpecial) return false;
      if (state.category === 'today' && !d.isDailySpecial) return false;
      if (state.category !== 'all' && state.category !== 'today' && d.category !== state.category) return false;
      if (state.stall !== 'all' && d.stall !== state.stall) return false;
      if (q) {
        const hay = normalizeVN(`${d.name} ${d.desc} ${getCategoryName(d.category)} ${getStallName(d.stall)}`);
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    switch (state.sort) {
      case 'price-asc': list.sort((a, b) => a.price - b.price); break;
      case 'price-desc': list.sort((a, b) => b.price - a.price); break;
      case 'fast': list.sort((a, b) => a.prepTime - b.prepTime); break;
      case 'rating': list.sort((a, b) => getDishRatingStats(b.id).avg - getDishRatingStats(a.id).avg); break;
      default: list.sort((a, b) => (b.orders || 0) - (a.orders || 0)); break;
    }

    list.sort((a, b) => Number(b.inStock) - Number(a.inStock));
    return list;
  }

  function renderMenu() {
    renderFeatured();
    const list = getFilteredDishes();
    const grid = $('#menuGrid');
    const empty = $('#menuEmptyState');
    const meta = $('#menuResultMeta');

    const groupLabel = state.group === 'food' ? 'món ăn căng tin' : state.group === 'drink' ? 'đồ uống Coffee Shop & Cake' : state.group === 'today' ? 'món trong thực đơn hôm nay' : 'món ăn & đồ uống';
    meta.textContent = `Hiển thị ${list.length} ${groupLabel}${state.search ? ` cho "${state.search}"` : ''}`;

    if (!list.length) {
      grid.innerHTML = '';
      empty.hidden = false;
      return;
    }
    empty.hidden = true;

    renderDishCards(grid, list);
  }

  function renderFeatured() {
    const top = state.dishes.filter(d => d.inStock).sort((a, b) => (b.orders || 0) - (a.orders || 0));
    renderDishCards($('#featuredGrid'), top.slice(0, 4));
  }

  function dishCardHTML(d) {
    const rStats = getDishRatingStats(d.id);
    return `
      <article class="dish-card ${d.inStock ? '' : 'sold-out'}" data-dish-id="${d.id}">
        <div class="dish-media">
          ${renderDishVisual(d)}
          <div class="dish-badges">
            ${d.isDailySpecial ? '<span class="badge badge-hot">Hôm nay</span>' : ''}
            ${(d.badges || []).filter(b => b.text !== 'Hôm nay').slice(0, 1).map(b => `<span class="badge badge-${b.type}">${escapeHTML(b.text)}</span>`).join('')}
          </div>
          <span class="dish-rating"><span class="star">★</span> ${rStats.avg.toFixed(1)}</span>
          ${d.inStock ? '' : '<div class="soldout-overlay"><span>Hết hàng</span></div>'}
        </div>
        <div class="dish-body">
          <div class="dish-meta-row">
            <span>${escapeHTML(getStallName(d.stall, true))}</span>
            ${d.group === 'drink'
              ? `<span class="dish-stock-pill ${!d.inStock ? 'empty' : (getDishStockQty(d) <= 5 ? 'low' : '')}">${d.inStock ? `Còn ${getDishStockQty(d)} ly` : 'Hết hàng'}</span>`
              : `<span class="dish-stock-pill ${d.inStock ? '' : 'empty'}">${d.inStock ? 'Còn hàng' : 'Hết hàng'}</span>`}
          </div>
          <h3 class="dish-name">${escapeHTML(d.name)}</h3>
          <p class="dish-desc">${escapeHTML(d.desc)}</p>
          <div class="dish-footer">
            <span class="dish-price">${formatVND(d.price)}</span>
            <button type="button" class="dish-add-btn" ${d.inStock ? '' : 'disabled'}>
              ${d.inStock ? '+ Chọn món' : 'Hết hàng'}
            </button>
          </div>
        </div>
      </article>
    `;
  }

  function renderDishCards(grid, list) {
    grid.innerHTML = list.map(dishCardHTML).join('');

    $$('.dish-card', grid).forEach(card => {
      card.addEventListener('click', () => {
        const dish = state.dishes.find(x => x.id === card.dataset.dishId);
        if (!dish || !dish.inStock) {
          showToast('Món này tạm hết, bạn chọn món khác nhé!', 'error');
          return;
        }
        openItemModal(dish);
      });
    });
  }

  /* ---------- Item Customization Modal ---------- */
  function openItemModal(dish) {
    state.modalDish = dish;
    state.modalQty = 1;
    $('#itemModalImage').innerHTML = renderDishVisual(dish);
    $('#itemModalStall').textContent = getStallName(dish.stall);
    $('#itemModalPrep').textContent = `Chuẩn bị ~${dish.prepTime} phút`;
    $('#itemModalTitle').textContent = dish.name;
    $('#itemModalDesc').textContent = dish.desc;
    $('#itemModalBasePrice').textContent = formatVND(dish.price);
    $('#itemModalNote').value = '';
    $('#modalQtyValue').textContent = '1';

    const groups = OPTION_SETS[dish.optionSet] || (dish.group === 'drink' ? OPTION_SETS.drink : OPTION_SETS.rice);
    $('#itemModalOptions').innerHTML = groups.map(g => `
      <div class="opt-group">
        <div class="opt-group-head">
          <strong>${escapeHTML(g.title)}</strong>
          <small>${g.type === 'single' ? 'Chọn 1' : 'Chọn nhiều'}</small>
        </div>
        <div class="opt-list">
          ${g.choices.map(ch => `
            <label class="opt-row">
              <span class="opt-row-left">
                <input type="${g.type === 'single' ? 'radio' : 'checkbox'}" name="opt_${g.key}" data-label="${escapeHTML(ch.label)}" data-price="${ch.price}" ${ch.default ? 'checked' : ''}>
                <span>${escapeHTML(ch.label)}</span>
              </span>
              <span class="opt-price">${ch.price > 0 ? `+${formatVND(ch.price)}` : 'Miễn phí'}</span>
            </label>
          `).join('')}
        </div>
      </div>
    `).join('');

    $$('#itemModalOptions input').forEach(inp => inp.addEventListener('change', updateModalTotal));
    updateModalTotal();
    $('#itemModal').hidden = false;
    document.body.style.overflow = 'hidden';
  }

  function closeItemModal() {
    $('#itemModal').hidden = true;
    state.modalDish = null;
    if (!$('#cartDrawer').classList.contains('open')) document.body.style.overflow = '';
  }

  function getModalSelection() {
    const dish = state.modalDish;
    if (!dish) return null;
    const labels = [];
    let extra = 0;
    $$('#itemModalOptions input:checked').forEach(inp => {
      const price = Number(inp.dataset.price || 0);
      extra += price;
      labels.push(price > 0 ? `+${inp.dataset.label}` : inp.dataset.label);
    });
    const note = $('#itemModalNote').value.trim();
    if (note) labels.push(`Ghi chú: "${note}"`);
    const summary = labels.join(' · ');
    return {
      key: `${dish.id}__${summary}`,
      dishId: dish.id,
      name: dish.name,
      group: dish.group || 'food',
      unitPrice: dish.price + extra,
      qty: state.modalQty,
      summary,
      art: dish.art,
      customImage: dish.customImage || ''
    };
  }

  function updateModalTotal() {
    const sel = getModalSelection();
    if (sel) $('#modalTotalValue').textContent = formatVND(sel.unitPrice * sel.qty);
  }

  /* ---------- Cart ---------- */
  function addToCart(entry) {
    const existing = state.cart.find(item => item.key === entry.key);
    if (existing) existing.qty += entry.qty;
    else state.cart.push({ ...entry });
    persistAll();
    updateCartUI();

    const trigger = $('#openCartBtn');
    trigger.classList.remove('bump');
    void trigger.offsetWidth;
    trigger.classList.add('bump');
    showToast(`Đã thêm "${entry.name}" vào giỏ hàng`, 'success');
  }

  function getCartTotals() {
    const subtotal = state.cart.reduce((s, i) => s + i.unitPrice * i.qty, 0);
    let discount = 0;
    let promoCode = '';
    if (state.appliedPromo && PROMO_CODES[state.appliedPromo]) {
      const rule = PROMO_CODES[state.appliedPromo];
      if (rule.type === 'percent') {
        discount = Math.min(Math.round(subtotal * rule.value / 100), rule.max || Infinity);
        promoCode = state.appliedPromo;
      } else if (rule.type === 'fixed' && subtotal >= (rule.minOrder || 0)) {
        discount = rule.value;
        promoCode = state.appliedPromo;
      }
    }
    const deliveryMode = $('#deliveryMode').value;
    const ship = getDeliveryFee(deliveryMode);
    const total = Math.max(0, subtotal - discount + ship.fee);
    return { subtotal, discount, promoCode, deliveryFee: ship.fee, deliveryLabel: ship.label, shipTierLabel: ship.tierLabel, total, deliveryMode };
  }

  function updateCartUI() {
    renderSlotControls(); // the serving day depends on what is in the cart and on the clock
    const totalQty = state.cart.reduce((s, i) => s + i.qty, 0);
    const { subtotal, discount, promoCode, deliveryFee, deliveryLabel, total } = getCartTotals();

    $('#cartCount').textContent = totalQty;
    $('#mobileCartCount').textContent = totalQty;
    $('#mobileCartTotal').textContent = formatVND(total);
    $('#mobileCartBar').hidden = totalQty === 0 || state.view !== 'menu';
    const userWallet = getActiveWalletBalance();
    $('#walletBalanceLabel').textContent = formatVND(userWallet);
    if ($('#ddWalletBalance')) $('#ddWalletBalance').textContent = formatVND(userWallet);
    if ($('#walletNoteLabel')) {
      $('#walletNoteLabel').textContent = state.currentUser
        ? (userWallet === 0 ? '(cần nạp tiền trước khi dùng)' : '')
        : '(đăng nhập để xem số dư)';
    }

    const activeCount = getVisibleOrders().filter(o => o.status !== 'completed').length;
    const badge = $('#activeOrdersBadge');
    badge.textContent = activeCount;
    badge.hidden = activeCount === 0;

    if (!state.cart.length) {
      $('#cartEmptyState').hidden = false;
      $('#cartPopulated').hidden = true;
      $('#cartDrawerFooter').hidden = true;
      $('#cartSubtitle').textContent = 'Chưa có món nào';
      return;
    }

    $('#cartEmptyState').hidden = true;
    $('#cartPopulated').hidden = false;
    $('#cartDrawerFooter').hidden = false;
    $('#cartSubtitle').textContent = `${totalQty} phần trong giỏ hàng`;

    $('#cartItemsList').innerHTML = state.cart.map((item, idx) => `
      <div class="cart-item">
        <div class="cart-item-art">${renderDishVisual(item)}</div>
        <div class="cart-item-info">
          <div class="cart-item-top">
            <strong>${escapeHTML(item.name)}${isTomorrowItem(item) ? `<span class="for-date-badge">Ngày mai ${escapeHTML(item.forDateLabel || getShortDate(1))}</span>` : ''}</strong>
            <button type="button" class="cart-remove-btn" data-remove-idx="${idx}" aria-label="Xóa món">&times;</button>
          </div>
          ${item.summary ? `<div class="cart-item-options">${escapeHTML(item.summary)}</div>` : ''}
          <div class="cart-item-bottom">
            <span class="cart-item-price">${formatVND(item.unitPrice * item.qty)}</span>
            <div class="qty-stepper">
              <button type="button" data-dec-idx="${idx}">−</button>
              <span>${item.qty}</span>
              <button type="button" data-inc-idx="${idx}">+</button>
            </div>
          </div>
        </div>
      </div>
    `).join('');

    $$('[data-remove-idx]').forEach(b => b.addEventListener('click', () => {
      state.cart.splice(Number(b.dataset.removeIdx), 1); persistAll(); updateCartUI();
    }));
    $$('[data-dec-idx]').forEach(b => b.addEventListener('click', () => {
      const i = Number(b.dataset.decIdx);
      if (state.cart[i].qty > 1) state.cart[i].qty--; else state.cart.splice(i, 1);
      persistAll(); updateCartUI();
    }));
    $$('[data-inc-idx]').forEach(b => b.addEventListener('click', () => {
      state.cart[Number(b.dataset.incIdx)].qty++; persistAll(); updateCartUI();
    }));

    $('#subtotalValue').textContent = formatVND(subtotal);
    $('#discountLine').hidden = discount <= 0;
    $('#discountCodeLabel').textContent = promoCode;
    $('#discountValue').textContent = `-${formatVND(discount)}`;
    $('#deliveryFeeLabel').textContent = deliveryLabel;
    $('#deliveryFeeValue').textContent = deliveryFee > 0 ? formatVND(deliveryFee) : 'Miễn phí';
    $('#grandTotalValue').textContent = formatVND(total);
  }

  function openCart() {
    if (state.currentUser) {
      $('#customerName').value = state.currentUser.name || state.profile.name || '';
      // Never fall back to state.profile here: on a shared device it may hold someone else's number
      $('#customerPhone').value = state.currentUser.phone;
      $('#customerCode').value = state.currentUser.studentCode || state.profile.code || '';
    } else {
      if (state.profile.name) $('#customerName').value = state.profile.name;
      if (state.profile.phone) $('#customerPhone').value = state.profile.phone;
      if (state.profile.code) $('#customerCode').value = state.profile.code;
    }
    syncDeliveryModeUI();
    updateCartUI();
    // A phone left in a pocket may have missed the live update
    window.CanteenDB.fetchOpenStatus().then(status => { if (status) applyOpenStatus(status); });
    $('#cartBackdrop').hidden = false;
    $('#cartDrawer').classList.add('open');
    $('#cartDrawer').setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }

  function closeCart() {
    $('#cartBackdrop').hidden = true;
    $('#cartDrawer').classList.remove('open');
    $('#cartDrawer').setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }

  /* ---------- Promo ---------- */
  function applyPromo(rawCode) {
    const code = (rawCode || '').trim().toUpperCase();
    const fb = $('#promoFeedback');
    if (!code) { state.appliedPromo = null; fb.hidden = true; updateCartUI(); return; }
    const rule = PROMO_CODES[code];
    if (!rule) {
      fb.hidden = false; fb.className = 'promo-feedback err';
      fb.textContent = 'Mã giảm giá không hợp lệ. Thử CTECH10 hoặc CANTEEN5K.';
      state.appliedPromo = null; updateCartUI(); return;
    }
    const subtotal = state.cart.reduce((s, i) => s + i.unitPrice * i.qty, 0);
    if (rule.minOrder && subtotal < rule.minOrder) {
      fb.hidden = false; fb.className = 'promo-feedback err';
      fb.textContent = `Đơn tối thiểu ${formatVND(rule.minOrder)} để dùng mã ${code}.`;
      state.appliedPromo = null; updateCartUI(); return;
    }
    state.appliedPromo = code;
    $('#promoInput').value = code;
    fb.hidden = false; fb.className = 'promo-feedback ok';
    fb.textContent = `Đã áp dụng ${code}: ${rule.desc}`;
    updateCartUI();
    showToast(`Áp dụng mã ${code} thành công!`, 'success');
  }

  /* ---------- Checkout Draft (survives the full-page redirect to Google) ---------- */
  const CHECKOUT_DRAFT_KEY = 'ctech_checkout_draft';
  const CHECKOUT_DRAFT_FIELDS = ['deliveryMode', 'campusBuildingSelect', 'campusFloorSelect', 'campusRoomInput', 'outsideAddressInput', 'outsideShipSelect', 'orderNote'];

  function saveCheckoutDraft() {
    const phone = $('#customerPhone').value.trim();
    const draft = {
      fields: CHECKOUT_DRAFT_FIELDS.map(id => $(`#${id}`).value),
      slot: state.selectedSlotId,
      slotTime: state.customSlotTime,
      payment: $('input[name="paymentMethod"]:checked').value,
      promo: state.appliedPromo,
      coords: state.customerCoords,
      // Guests see the last number used on this device; carry over only one they typed themselves
      phone: phone === state.profile.phone ? '' : phone
    };
    try { sessionStorage.setItem(CHECKOUT_DRAFT_KEY, JSON.stringify(draft)); } catch { /* ignore */ }
  }

  function takeCheckoutDraft() {
    try {
      const draft = JSON.parse(sessionStorage.getItem(CHECKOUT_DRAFT_KEY));
      sessionStorage.removeItem(CHECKOUT_DRAFT_KEY);
      return draft;
    } catch {
      return null;
    }
  }

  function restoreCheckoutDraft() {
    const draft = takeCheckoutDraft();
    if (!draft) return;
    CHECKOUT_DRAFT_FIELDS.forEach((id, i) => {
      $(`#${id}`).value = draft.fields[i];
      if (id === 'campusBuildingSelect') updateBuildingFloorsAndHints(draft.fields[i]); // fills the floor list
    });
    state.selectedSlotId = draft.slot;
    state.customSlotTime = draft.slotTime;
    renderSlotControls();
    $(`input[name="paymentMethod"][value="${draft.payment}"]`).checked = true;
    state.appliedPromo = draft.promo;
    $('#promoInput').value = draft.promo || '';
    if (draft.coords) setCustomerPin(draft.coords.lat, draft.coords.lng);
    state.typedPhone = draft.phone;
  }

  /* ---------- Phone Number (required before ordering) ---------- */
  function openPhoneModal(nextAction = null, prefill = '') {
    state.phoneNextAction = nextAction;
    $('#phoneInput').value = prefill || state.currentUser.phone;
    $('#phoneError').hidden = true;
    $('#phoneModal').hidden = false;
    document.body.style.overflow = 'hidden';
    $('#phoneInput').focus();
  }

  function closePhoneModal() {
    state.phoneNextAction = null;
    $('#phoneModal').hidden = true;
    if (!$('#cartDrawer').classList.contains('open')) document.body.style.overflow = '';
  }

  async function savePhone(phone) {
    const res = await CanteenAuth.updatePhone(phone);
    if (!res.ok) return res;
    state.currentUser = res.user;
    $('#customerPhone').value = res.user.phone;
    updateAuthUI();
    return res;
  }

  // Saves the number already typed at checkout, or asks for one
  async function ensurePhoneBeforeOrder() {
    const typed = $('#customerPhone').value.trim();
    if (!CanteenAuth.isValidPhone(typed)) { openPhoneModal('placeOrder', typed); return false; }
    const btn = $('#placeOrderBtn');
    btn.disabled = true;
    const res = await savePhone(typed);
    btn.disabled = false;
    if (!res.ok) {
      openPhoneModal('placeOrder', typed);
      showAuthError(res.message, 'phoneError');
    }
    return res.ok;
  }

  function runPendingAction(action) {
    if (action === 'openCart') openCart();
    else if (action === 'placeOrder') handlePlaceOrder();
    else if (action === 'topup') openTopupModal();
    else if (action === 'orders') switchView('orders');
  }

  /* ---------- Place Order (Atomic via Supabase RPC) ---------- */
  async function handlePlaceOrder() {
    if (!state.cart.length) return;
    if (!state.currentUser) {
      closeCart();
      state.pendingActionAfterLogin = 'openCart';
      openAuthModal('Đăng nhập để đặt đơn');
      showToast('Vui lòng đăng nhập trước khi đặt đơn nhé!', 'error');
      return;
    }
    if (!state.currentUser.phone && !(await ensurePhoneBeforeOrder())) return;

    const customerName = $('#customerName').value.trim();
    const customerPhone = CanteenAuth.normalizePhone($('#customerPhone').value);
    const customerCode = $('#customerCode').value.trim();
    const deliveryMode = $('#deliveryMode').value;
    const building = $('#campusBuildingSelect').value;
    const floor = $('#campusFloorSelect').value;
    const room = $('#campusRoomInput').value.trim();
    const outsideAddress = $('#outsideAddressInput').value.trim();
    const shipTier = $('#outsideShipSelect').value;
    const paymentMethod = $('input[name="paymentMethod"]:checked').value;
    const note = $('#orderNote').value.trim();

    if (!customerName) { showToast('Vui lòng nhập họ và tên người đặt', 'error'); $('#customerName').focus(); return; }
    if (!CanteenAuth.isValidPhone(customerPhone)) { showToast('Số điện thoại phải gồm 10 số bắt đầu bằng 0', 'error'); $('#customerPhone').focus(); return; }
    if (deliveryMode === 'campus' && !room) {
      showToast('Vui lòng ghi rõ phòng / vị trí cụ thể trong trường CTECH', 'error');
      $('#campusRoomInput').focus();
      return;
    }
    if (deliveryMode === 'outside' && outsideAddress.length < 6) {
      showToast('Vui lòng nhập đầy đủ địa chỉ giao hàng ngoài trường', 'error');
      $('#outsideAddressInput').focus();
      return;
    }
    const trayIssue = state.cart.filter(i => i.isTray).map(i => getTrayDayIssue(isTomorrowItem(i))).find(Boolean);
    if (trayIssue) { showToast(trayIssue, 'error'); return; }
    const serviceOffset = getCartServiceOffset();
    const slotIssue = getSlotIssue(state.selectedSlotId, serviceOffset);
    if (slotIssue) {
      renderSlotControls();
      showToast(slotIssue, 'error');
      $(state.selectedSlotId === 'custom' ? '#pickupTimeInput' : '#pickupSlotSelect').focus();
      return;
    }

    const totals = getCartTotals();
    const currentBal = getActiveWalletBalance();
    if (paymentMethod === 'wallet' && currentBal < totals.total) {
      showToast(`Số dư ví hiện tại là ${formatVND(currentBal)}, chưa đủ để thanh toán. Vui lòng chọn VietQR / Tiền mặt hoặc bấm "+ Nạp tiền"!`, 'error');
      return;
    }

    state.profile = { name: customerName, phone: customerPhone, code: customerCode, building, floor, room, outsideAddress, shipTier };

    const mapsUrl = (deliveryMode === 'outside' && state.customerCoords)
      ? `https://www.google.com/maps/dir/?api=1&origin=${CTECH_COORDS.lat},${CTECH_COORDS.lng}&destination=${state.customerCoords.lat},${state.customerCoords.lng}&travelmode=driving`
      : '';

    const hasTomorrowItem = state.cart.some(isTomorrowItem);
    const tomorrowShort = getShortDate(1);

    const payload = {
      customer_name: customerName,
      customer_phone: customerPhone,
      customer_code: customerCode,
      delivery_mode: deliveryMode,
      building: deliveryMode === 'campus' ? building : (deliveryMode === 'pickup' ? 'N05' : ''),
      floor: deliveryMode === 'campus' ? floor : (deliveryMode === 'pickup' ? 'Tầng 1 (Căng tin)' : ''),
      room: deliveryMode === 'campus' ? room : (deliveryMode === 'pickup' ? 'Nhận tại quầy' : ''),
      outside_address: deliveryMode === 'outside' ? outsideAddress : '',
      ship_tier_label: deliveryMode === 'outside' ? totals.shipTierLabel : '',
      distance_km: deliveryMode === 'outside' ? totals.distanceKm : null,
      customer_lat: (deliveryMode === 'outside' && state.customerCoords) ? state.customerCoords.lat : null,
      customer_lng: (deliveryMode === 'outside' && state.customerCoords) ? state.customerCoords.lng : null,
      maps_url: mapsUrl,
      for_date: hasTomorrowItem ? 'tomorrow' : 'today',
      for_date_iso: hasTomorrowItem ? getLocalIsoDate(1) : getLocalIsoDate(0),
      for_date_label: hasTomorrowItem ? tomorrowShort : getShortDate(0),
      pickup_slot: getSlotLabel(state.selectedSlotId, serviceOffset),
      payment_method: paymentMethod,
      promo_code: totals.promoCode,
      note,
      items: state.cart.map(i => ({ ...i }))
    };

    if (paymentMethod === 'vietqr') {
      state.pendingQROrder = {
        ...payload,
        code: `TẠM-${Math.floor(1000 + Math.random() * 9000)}`,
        customerName,
        customerPhone,
        total: totals.total
      };
      closeCart();
      openQRModal(state.pendingQROrder);
      return;
    }

    await finalizeOrder(payload);
  }

  async function finalizeOrder(orderPayload) {
    if (!window.CanteenDB || !window.CanteenDB.isConnected) {
      showToast('Chưa kết nối được máy chủ Supabase.', 'error');
      return;
    }
    const placeBtn = $('#placeOrderBtn');
    if (placeBtn) placeBtn.disabled = true;
    const res = await window.CanteenDB.placeOrderCloud(orderPayload);
    if (placeBtn) placeBtn.disabled = false;
    if (!res.ok) {
      showToast(res.message || 'Không thể đặt đơn hàng. Vui lòng thử lại!', 'error');
      return;
    }
    const order = res.order;
    state.orders.unshift(order);
    state.cart = [];
    state.appliedPromo = null;
    $('#promoInput').value = '';
    $('#promoFeedback').hidden = true;
    $('#orderNote').value = '';
    await CanteenAuth.refreshCurrentProfile();
    state.currentUser = CanteenAuth.getCurrentUser();
    persistAll();
    await syncFromSupabase();
    updateCartUI();
    closeCart();
    openTicketModal(order);
    showToast(`Đặt đơn #${order.code} thành công!`, 'success');
  }

  /* ---------- VietQR & Ticket Modals ---------- */
  function openQRModal(order) {
    $('#qrOrderCode').textContent = order.code;
    $('#qrAmount').textContent = formatVND(order.total);
    $('#qrContent').textContent = `${order.code} ${order.customerPhone}`;
    $('#qrSvgContainer').innerHTML = renderDemoQR(`${order.code}-${order.total}`);
    $('#qrModal').hidden = false;
    document.body.style.overflow = 'hidden';
  }
  function closeQRModal() { $('#qrModal').hidden = true; document.body.style.overflow = ''; }

  function openTicketModal(order) {
    const meta = STATUS_META[order.status] || STATUS_META.pending;
    $('#ticketContent').innerHTML = `
      <div class="ticket-top">
        <div class="ticket-check">✓</div>
        <h2 id="ticketTitle" style="margin:0;font-size:1.25rem;">Đặt món thành công!</h2>
        <p style="margin:4px 0 0;font-size:0.84rem;color:var(--text-muted);">Mã nhận / theo dõi đơn hàng</p>
        <div class="ticket-code">${escapeHTML(order.code)}</div>
      </div>
      <div class="ticket-info">
        <div class="ticket-info-row"><span>Người đặt</span><strong>${escapeHTML(order.customerName)}</strong></div>
        <div class="ticket-info-row"><span>SĐT gọi khách</span><strong>${order.customerPhone ? `<a href="tel:${escapeHTML(String(order.customerPhone).replace(/\D/g, ''))}" class="ticket-phone-highlight">📞 ${escapeHTML(order.customerPhone)}</a>` : '—'}</strong></div>
        <div class="ticket-info-row"><span>Địa điểm giao</span><strong style="text-align:right;max-width:64%;">${escapeHTML(formatOrderLocation(order))}${isSafeHttpsUrl(order.mapsUrl) ? ` <a href="${escapeHTML(order.mapsUrl)}" target="_blank" rel="noopener noreferrer" class="link-btn" style="display:block;font-size:0.75rem;">Mở Google Maps →</a>` : ''}</strong></div>
        <div class="ticket-info-row"><span>Khung giờ</span><strong>${escapeHTML(order.pickupSlot)}</strong></div>
        <div class="ticket-info-row"><span>Thanh toán</span><strong>${escapeHTML(PAYMENT_LABELS[order.paymentMethod] || order.paymentMethod)}</strong></div>
        <div class="ticket-info-row"><span>Trạng thái</span><strong>${escapeHTML(meta.label)}</strong></div>
      </div>
      <div class="ticket-items">
        ${order.items.map(i => `
          <div class="order-item-row">
            <div><strong>${i.qty}× ${escapeHTML(i.name)}${isTomorrowItem(i) ? `<span class="for-date-badge">Ngày mai ${escapeHTML(i.forDateLabel || getShortDate(1))}</span>` : ''}</strong>${i.summary ? `<small>${escapeHTML(i.summary)}</small>` : ''}</div>
            <span>${formatVND(i.unitPrice * i.qty)}</span>
          </div>
        `).join('')}
        ${order.discount > 0 ? `<div class="order-item-row"><span>Giảm giá (${escapeHTML(order.promoCode)})</span><span class="text-green">-${formatVND(order.discount)}</span></div>` : ''}
        <div class="order-item-row"><span>Phí giao hàng</span><span>${order.deliveryFee > 0 ? formatVND(order.deliveryFee) : 'Miễn phí'}</span></div>
      </div>
      <div class="ticket-total"><span>Tổng cộng</span><strong>${formatVND(order.total)}</strong></div>
    `;
    $('#ticketModal').hidden = false;
    document.body.style.overflow = 'hidden';
  }
  function closeTicketModal() { $('#ticketModal').hidden = true; document.body.style.overflow = ''; }

  /* ---------- Reviews View & Order Review Modal ---------- */
  function renderReviewsPage() {
    const revs = state.reviews;
    const total = revs.length;
    const avg = total ? (revs.reduce((s, r) => s + Number(r.rating), 0) / total) : 5.0;

    const counts = [5, 4, 3, 2, 1].map(star => ({
      star,
      n: revs.filter(r => Math.round(r.rating) === star).length
    }));

    $('#reviewSummaryCard').innerHTML = `
      <div class="review-score-big">
        <strong>${avg.toFixed(1)}</strong>
        <div>
          <div class="review-stars-gold">${'★'.repeat(Math.round(avg))}${'☆'.repeat(5 - Math.round(avg))}</div>
          <small style="color:var(--text-muted);font-weight:600;">${total} lượt đánh giá từ khách hàng</small>
        </div>
      </div>
      ${counts.map(c => `
        <div class="rating-bar-row">
          <span>${c.star} sao</span>
          <div class="rating-bar-track"><div class="rating-bar-fill" style="width:${total ? (c.n / total * 100) : 0}%"></div></div>
          <span style="text-align:right;font-weight:700;">${c.n}</span>
        </div>
      `).join('')}
    `;

    $('#reviewDishSelect').innerHTML =
      `<option value="service">Dịch vụ &amp; giao hàng chung</option>` +
      state.dishes.map(d => `<option value="${d.id}">${escapeHTML(d.name)}</option>`).join('');

    const filtered = revs.filter(r => {
      if (state.reviewFilter === '5') return Number(r.rating) === 5;
      if (state.reviewFilter === '4') return Number(r.rating) === 4;
      if (state.reviewFilter === 'low') return Number(r.rating) <= 3;
      return true;
    });

    const listEl = $('#reviewsList');
    if (!filtered.length) {
      listEl.innerHTML = '<div class="empty-state"><div class="empty-icon">💬</div><h3>Chưa có đánh giá ở mức sao này</h3></div>';
      return;
    }

    listEl.innerHTML = filtered.map(r => {
      const initial = (r.userName || 'K').trim().split(/\s+/).pop().charAt(0).toUpperCase();
      return `
        <article class="review-item-card">
          <div class="review-item-head">
            <div class="review-user-row">
              <span class="review-avatar">${escapeHTML(initial)}</span>
              <div>
                <strong style="font-size:0.93rem;">${escapeHTML(r.userName)}</strong>
                <div style="font-size:0.75rem;color:var(--text-soft);">${formatTimeAgo(r.createdAt)}${r.orderCode ? ` · Đơn #${escapeHTML(r.orderCode)}` : ''}</div>
              </div>
            </div>
            <div style="display:flex;align-items:center;gap:10px;">
              <span class="review-stars-gold" style="font-size:0.98rem;">${'★'.repeat(r.rating)}${'☆'.repeat(5 - r.rating)}</span>
              ${isAdmin() ? `<button type="button" class="delete-link" data-delete-review="${r.id}">Xóa</button>` : ''}
            </div>
          </div>
          <span class="review-dish-pill">${escapeHTML(r.dishName || 'CTECH Canteen')}</span>
          <p class="review-comment">${escapeHTML(r.comment)}</p>
        </article>
      `;
    }).join('');

    $$('[data-delete-review]', listEl).forEach(btn => {
      btn.addEventListener('click', async () => {
        if (!isAdmin()) return;
        const res = await window.CanteenDB.deleteReviewCloud(btn.dataset.deleteReview);
        if (!res.ok) { showToast(res.message || 'Không xóa được đánh giá', 'error'); return; }
        state.reviews = state.reviews.filter(x => x.id !== btn.dataset.deleteReview);
        persistAll();
        renderReviewsPage();
        renderShowcaseRating();
        renderMenu();
        showToast('Đã xóa đánh giá');
      });
    });
  }

  function openOrderReviewModal(order) {
    state.reviewingOrderCode = order.code;
    state.modalReviewStar = 5;
    updateStarPickerUI('#modalStarPicker', 5, '#modalStarLabel', 'data-mstar');
    $('#orderReviewMeta').textContent = `Đơn #${order.code} · ${order.items.map(i => i.name).join(', ')}`;
    $('#modalReviewComment').value = '';
    $('#orderReviewModal').hidden = false;
    document.body.style.overflow = 'hidden';
  }

  function closeOrderReviewModal() {
    $('#orderReviewModal').hidden = true;
    state.reviewingOrderCode = null;
    document.body.style.overflow = '';
  }

  function updateStarPickerUI(containerSel, starVal, labelSel, attr) {
    $$(`${containerSel} .star-btn`).forEach(b => {
      b.classList.toggle('active', Number(b.getAttribute(attr)) <= starVal);
    });
    $(labelSel).textContent = STAR_LABELS[starVal] || `${starVal} / 5`;
  }

  // Customers confirm their own delivery; staff close any order through the staff status update
  function completeOrder(code) {
    return canAccessKitchen()
      ? window.CanteenDB.updateOrderStatusCloud(code, 'completed')
      : window.CanteenDB.confirmOrderReceivedCloud(code);
  }

  /* ---------- Orders View ---------- */
  function renderOrders() {
    const base = getVisibleOrders();
    const list = base.filter(o => {
      if (state.orderFilter === 'active') return o.status !== 'completed';
      if (state.orderFilter === 'completed') return o.status === 'completed';
      return true;
    });

    const wrap = $('#ordersList');
    const empty = $('#ordersEmptyState');
    if (!list.length) { wrap.innerHTML = ''; empty.hidden = false; return; }
    empty.hidden = true;

    const steps = ['Đã nhận', 'Đang làm', 'Đang giao', 'Hoàn thành'];
    wrap.innerHTML = list.map(o => {
      const meta = STATUS_META[o.status] || STATUS_META.pending;
      return `
        <article class="order-card">
          <div class="order-card-head">
            <div>
              <span class="order-code">#${escapeHTML(o.code)}${isTomorrowOrder(o) ? `<span class="for-date-badge">Đặt cơm ngày mai ${escapeHTML(o.forDateLabel || getShortDate(1))}</span>` : ''}</span>
              <span class="order-time">${formatTimeAgo(o.createdAt)} · ${escapeHTML(o.pickupSlot)}</span>
            </div>
            <span class="order-status-pill ${meta.className}">${escapeHTML(meta.label)}</span>
          </div>
          <div class="progress-steps">
            ${steps.map((lbl, idx) => {
              const n = idx + 1;
              const cls = n < meta.step ? 'done' : (n === meta.step ? 'current' : '');
              return `<div class="progress-step ${cls}"><div class="progress-dot">${n < meta.step ? '✓' : n}</div><span>${lbl}</span></div>`;
            }).join('')}
          </div>
          <div class="kitchen-location-badge ${o.deliveryMode === 'outside' ? 'outside' : ''}">
            ${escapeHTML(formatOrderLocation(o))}
          </div>
          <div class="order-meta-grid">
            <span><strong>Người đặt:</strong> ${escapeHTML(o.customerName)}</span>
            <span><strong>SĐT:</strong> ${o.customerPhone ? `<a href="tel:${escapeHTML(String(o.customerPhone).replace(/\D/g, ''))}" class="link-btn" style="font-weight:800;">📞 ${escapeHTML(o.customerPhone)}</a>` : '—'}</span>
            <span><strong>Thanh toán:</strong> ${escapeHTML(PAYMENT_LABELS[o.paymentMethod] || o.paymentMethod)}</span>
          </div>
          <div class="order-items-mini">
            ${o.items.map(i => `
              <div class="order-item-row">
                <div><strong>${i.qty}× ${escapeHTML(i.name)}</strong>${i.summary ? `<small>${escapeHTML(i.summary)}</small>` : ''}</div>
                <span>${formatVND(i.unitPrice * i.qty)}</span>
              </div>
            `).join('')}
          </div>
          <div class="order-card-foot">
            <div class="order-total">
              <small style="display:block;color:var(--text-soft);font-size:0.74rem;">Tổng đơn (gồm ship ${formatVND(o.deliveryFee)})</small>
              <strong>${formatVND(o.total)}</strong>
            </div>
            <div class="order-foot-actions">
              <button type="button" class="btn btn-outline btn-sm" data-open-ticket="${o.code}">Xem phiếu</button>
              ${canAccessKitchen() && o.status !== 'completed' ? `<button type="button" class="btn btn-complete-order btn-sm" data-complete-order="${o.code}">✓ Đã hoàn thành</button>` : ''}
              ${!canAccessKitchen() && o.status === 'ready' ? `<button type="button" class="btn btn-complete-order btn-sm" data-complete-order="${o.code}">✓ Đã nhận hàng</button>` : ''}
              ${o.status === 'completed' && !o.reviewed ? `<button type="button" class="btn btn-gold btn-sm" data-review-order="${o.code}">Đánh giá ★</button>` : ''}
              <button type="button" class="btn btn-primary btn-sm" data-reorder="${o.code}">Đặt lại</button>
            </div>
          </div>
        </article>
      `;
    }).join('');

    $$('[data-complete-order]', wrap).forEach(b => b.addEventListener('click', async () => {
      const code = b.dataset.completeOrder;
      const res = await completeOrder(code);
      if (!res.ok) { showToast(res.message || 'Không cập nhật được đơn hàng', 'error'); return; }
      const o = state.orders.find(x => x.code === code);
      if (o) o.status = 'completed';
      persistAll();
      updateCartUI();
      renderOrders();
      if (state.view === 'kitchen') renderKitchen();
      showToast(`Đơn #${code} đã hoàn thành!`, 'success');
    }));

    $$('[data-open-ticket]', wrap).forEach(b => b.addEventListener('click', () => {
      const o = state.orders.find(x => x.code === b.dataset.openTicket);
      if (o) openTicketModal(o);
    }));
    $$('[data-review-order]', wrap).forEach(b => b.addEventListener('click', () => {
      const o = state.orders.find(x => x.code === b.dataset.reviewOrder);
      if (o) openOrderReviewModal(o);
    }));
    $$('[data-reorder]', wrap).forEach(b => b.addEventListener('click', () => {
      const o = state.orders.find(x => x.code === b.dataset.reorder);
      if (!o) return;
      o.items.forEach(item => {
        const matched = state.dishes.find(d => d.id === item.dishId || d.name === item.name);
        const idPart = matched ? matched.id : (item.dishId || item.name);
        const key = `${idPart}__${item.summary || ''}`;
        const existing = state.cart.find(c => c.key === key);
        if (existing) existing.qty += item.qty;
        else state.cart.push({ ...item, key, dishId: idPart, group: item.group || (matched ? matched.group : 'food') });
      });
      persistAll(); updateCartUI(); openCart();
      showToast(`Đã thêm lại món từ đơn #${o.code}`, 'success');
    }));
  }

  /* ---------- Kitchen & Daily Menu Management ---------- */
  function renderKitchen() {
    renderOpenStatusCard();
    const revenue = state.orders.reduce((s, o) => s + o.total, 0);
    const pendingCount = state.orders.filter(o => o.status === 'pending').length;
    const preparingCount = state.orders.filter(o => o.status === 'preparing').length;
    const readyCount = state.orders.filter(o => o.status === 'ready').length;
    const doneCount = state.orders.filter(o => o.status === 'completed').length;

    $('#kitchenKpis').innerHTML = `
      <div class="kpi-card"><div class="kpi-label">Tổng doanh thu</div><div class="kpi-value accent">${formatVND(revenue)}</div></div>
      <div class="kpi-card"><div class="kpi-label">Đơn mới chờ nhận</div><div class="kpi-value amber">${pendingCount}</div></div>
      <div class="kpi-card"><div class="kpi-label">Đang chế biến</div><div class="kpi-value blue">${preparingCount}</div></div>
      <div class="kpi-card"><div class="kpi-label">Đang giao / Hoàn thành</div><div class="kpi-value green">${readyCount} / ${doneCount}</div></div>
    `;

    const columns = [
      { key: 'pending', title: 'Mới nhận · Chờ bếp' },
      { key: 'preparing', title: 'Đang chế biến' },
      { key: 'ready', title: 'Nhân viên giao hàng' }
    ];

    $('#kitchenBoard').innerHTML = columns.map(col => {
      const orders = state.orders.filter(o => o.status === col.key);
      return `
        <div class="queue-col">
          <div class="queue-col-head"><h3>${col.title}</h3><span class="queue-count">${orders.length}</span></div>
          ${orders.length ? orders.map(o => {
            const meta = STATUS_META[o.status];
            return `
              <div class="kitchen-order-card">
                <div class="kitchen-order-top">
                  <strong>#${escapeHTML(o.code)}${isTomorrowOrder(o) ? `<span class="for-date-badge">Ngày mai ${escapeHTML(o.forDateLabel || getShortDate(1))}</span>` : ''}</strong>
                  <span class="kitchen-slot">${escapeHTML(o.pickupSlot)}</span>
                </div>
                <div class="kitchen-location-badge ${o.deliveryMode === 'outside' ? 'outside' : ''}">
                  ${escapeHTML(formatOrderLocationShort(o))}
                  ${isSafeHttpsUrl(o.mapsUrl) ? `<a href="${escapeHTML(o.mapsUrl)}" target="_blank" rel="noopener noreferrer" class="link-btn" style="display:block;margin-top:3px;font-size:0.72rem;">Chỉ đường Google Maps${o.distanceKm ? ` (~${o.distanceKm.toFixed(1)} km)` : ''} →</a>` : ''}
                </div>
                <div class="kitchen-phone-bar">
                  <span class="cust-name-lbl">${escapeHTML(o.customerName)}</span>
                  ${o.customerPhone
                    ? `<a href="tel:${escapeHTML(String(o.customerPhone).replace(/\D/g, ''))}" class="call-customer-btn" title="Bấm để gọi điện cho khách hàng">📞 ${escapeHTML(o.customerPhone)}</a>`
                    : '<span class="stock-status-only">Chưa có SĐT</span>'}
                </div>
                <ul class="kitchen-items">
                  ${o.items.map(i => `<li><strong>${i.qty}×</strong> ${escapeHTML(i.name)}</li>`).join('')}
                </ul>
                ${o.note ? `<div class="kitchen-note">Ghi chú: ${escapeHTML(o.note)}</div>` : ''}
                ${meta.next ? `
                  <div class="kitchen-btn-pair">
                    ${o.status !== 'ready' ? `<button type="button" class="btn btn-primary btn-sm" data-advance-order="${o.code}">${meta.nextLabel} →</button>` : ''}
                    <button type="button" class="btn btn-complete-order btn-sm" data-complete-now="${o.code}">✓ Đã hoàn thành</button>
                  </div>` : ''}
              </div>
            `;
          }).join('') : '<div class="queue-empty">Chưa có đơn nào</div>'}
        </div>
      `;
    }).join('');

    $$('[data-advance-order]').forEach(btn => btn.addEventListener('click', async () => {
      const order = state.orders.find(o => o.code === btn.dataset.advanceOrder);
      if (!order) return;
      const next = STATUS_META[order.status].next;
      if (!next) return;
      const res = await window.CanteenDB.updateOrderStatusCloud(order.code, next);
      if (!res.ok) { showToast(res.message || 'Không cập nhật được trạng thái', 'error'); return; }
      order.status = next;
      persistAll(); updateCartUI(); renderKitchen();
      showToast(`Đơn #${order.code} → ${STATUS_META[next].label}`, 'success');
    }));

    $$('[data-complete-now]').forEach(btn => btn.addEventListener('click', async () => {
      const order = state.orders.find(o => o.code === btn.dataset.completeNow);
      if (!order) return;
      const res = await completeOrder(order.code);
      if (!res.ok) { showToast(res.message || 'Không hoàn thành được đơn', 'error'); return; }
      order.status = 'completed';
      persistAll(); updateCartUI(); renderKitchen();
      showToast(`Đã hoàn thành đơn #${order.code}!`, 'success');
    }));

    // Unified Daily Inventory Table: Tray dishes (20) + Food (Còn hàng/Hết hàng only) + Drinks (live qty stepper + toggle)
    const tbody = $('#inventoryTableBody');
    const isTrayFilter = state.invGroup === 'tray';
    const invRows = [];

    if (state.invGroup === 'all' || isTrayFilter) {
      TRAY_DISHES.forEach(td => {
        const st = getTrayStock(td.id);
        invRows.push({
          kind: 'tray',
          group: 'food',
          id: td.id,
          name: td.name,
          badge: td.type === 'man' ? 'Khay · Mặn' : (td.type === 'rau' ? 'Khay · Rau' : 'Khay · Canh'),
          badgeCls: td.type === 'man' ? 'role-admin' : (td.type === 'rau' ? 'role-customer' : 'role-staff'),
          priceText: 'Trong suất 32,4k/37,4k',
          stockQty: st.stockQty,
          inStock: st.inStock,
          isDaily: true,
          thumbHtml: `<img src="${escapeHTML(st.customImage && isSafeImageUrl(st.customImage) ? st.customImage : (td.thumb || td.img))}" alt="${escapeHTML(td.name)}" style="width:100%;height:100%;object-fit:contain;">`
        });
      });
    }

    if (!isTrayFilter) {
      state.dishes.filter(d => {
        if (state.invGroup === 'food') return d.group === 'food';
        if (state.invGroup === 'drink') return d.group === 'drink';
        if (state.invGroup === 'today') return d.isDailySpecial;
        return true;
      }).forEach(d => {
        invRows.push({
          kind: 'dish',
          group: d.group,
          id: d.id,
          name: d.name,
          badge: d.group === 'drink' ? 'Đồ uống' : 'Món ăn',
          badgeCls: d.group === 'drink' ? 'role-staff' : 'role-customer',
          priceText: formatVND(d.price),
          stockQty: getDishStockQty(d),
          inStock: d.inStock,
          isDaily: d.isDailySpecial,
          thumbHtml: renderDishVisual(d)
        });
      });
    }

    tbody.innerHTML = invRows.map(r => `
      <tr>
        <td>
          <div class="inv-dish-cell">
            <div class="inv-thumb">${r.thumbHtml}</div>
            <strong>${escapeHTML(r.name)}</strong>
          </div>
        </td>
        <td><span class="role-badge ${r.badgeCls}">${r.badge}</span></td>
        <td><strong>${r.priceText}</strong></td>
        <td>
          ${r.group === 'drink'
            ? `<div class="stock-qty-ctrl">
                <button type="button" data-qty-dec="${r.kind}:${r.id}" aria-label="Giảm số lượng">−</button>
                <input type="number" min="0" max="999" value="${r.stockQty}" data-qty-input="${r.kind}:${r.id}" aria-label="Số lượng còn lại">
                <button type="button" data-qty-inc="${r.kind}:${r.id}" aria-label="Tăng số lượng">+</button>
              </div>`
            : '<span class="stock-status-only">—</span>'}
        </td>
        <td>
          ${r.kind === 'dish'
            ? `<button type="button" class="stock-toggle ${r.isDaily ? 'in-stock' : 'out-stock'}" data-toggle-daily="${r.id}">${r.isDaily ? '★ Bán hôm nay' : '○ Tạm ẩn'}</button>`
            : '<span class="stock-toggle in-stock">★ Trong khay</span>'}
        </td>
        <td>
          <button type="button" class="stock-toggle ${r.inStock ? 'in-stock' : 'out-stock'}" data-toggle-stock="${r.kind}:${r.id}">
            ${r.inStock ? '● Còn hàng' : '● Hết hàng'}
          </button>
        </td>
        <td>
          <button type="button" class="link-btn" data-upload-photo="${r.kind}:${r.id}" style="font-size:0.78rem;margin-right:6px;">Đổi ảnh</button>
          ${r.kind === 'dish' && isAdmin() ? `<button type="button" class="delete-link" data-delete-dish="${r.id}">Xóa</button>` : ''}
        </td>
      </tr>
    `).join('');

    const applyQty = async (key, nextVal) => {
      const [kind, id] = key.split(':');
      const qty = Math.max(0, Math.min(999, Math.floor(Number(nextVal) || 0)));
      if (kind !== 'tray') {
        const d = state.dishes.find(x => x.id === id);
        if (d) {
          d.stockQty = qty;
          d.inStock = qty > 0;
          persistAll();
          renderMenu();
          const res = await window.CanteenDB.updateDishFields(id, { stockQty: qty, inStock: qty > 0 });
          if (!res.ok) showToast(res.message || 'Lỗi đồng bộ số lượng lên Supabase', 'error');
        }
      }
      renderKitchen();
    };

    $$('[data-qty-dec]', tbody).forEach(btn => btn.addEventListener('click', () => {
      const key = btn.dataset.qtyDec;
      const inp = $(`[data-qty-input="${key}"]`, tbody);
      applyQty(key, Number(inp.value || 0) - 1);
    }));
    $$('[data-qty-inc]', tbody).forEach(btn => btn.addEventListener('click', () => {
      const key = btn.dataset.qtyInc;
      const inp = $(`[data-qty-input="${key}"]`, tbody);
      applyQty(key, Number(inp.value || 0) + 1);
    }));
    $$('[data-qty-input]', tbody).forEach(inp => inp.addEventListener('change', () => {
      applyQty(inp.dataset.qtyInput, inp.value);
    }));

    $$('[data-toggle-daily]', tbody).forEach(btn => btn.addEventListener('click', async () => {
      const dish = state.dishes.find(x => x.id === btn.dataset.toggleDaily);
      if (!dish) return;
      dish.isDailySpecial = !dish.isDailySpecial;
      persistAll(); renderKitchen(); renderMenu();
      const res = await window.CanteenDB.updateDishFields(dish.id, { isDailySpecial: dish.isDailySpecial });
      if (!res.ok) { showToast(res.message || 'Lỗi đồng bộ lên Supabase', 'error'); return; }
      showToast(`${dish.name}: ${dish.isDailySpecial ? 'Đã đưa lên Thực đơn hôm nay' : 'Đã gỡ khỏi Thực đơn hôm nay'}`);
    }));

    $$('[data-toggle-stock]', tbody).forEach(btn => btn.addEventListener('click', async () => {
      const [kind, id] = btn.dataset.toggleStock.split(':');
      if (kind === 'tray') {
        const cur = getTrayStock(id);
        const nextIn = !cur.inStock;
        setTrayStock(id, { inStock: nextIn });
        renderTrayBuilder();
        renderKitchen();
        const res = await window.CanteenDB.updateTrayDishFields(id, { inStock: nextIn });
        if (!res.ok) { showToast(res.message || 'Lỗi đồng bộ trạng thái khay cơm', 'error'); return; }
        const td = findTrayDish(id);
        showToast(`${td ? td.name : id}: ${nextIn ? 'Còn hàng' : 'Hết hàng'}`);
      } else {
        const dish = state.dishes.find(x => x.id === id);
        if (!dish) return;
        dish.inStock = !dish.inStock;
        const patch = { inStock: dish.inStock };
        if (dish.group === 'drink') {
          if (dish.inStock && getDishStockQty(dish) === 0) dish.stockQty = 10;
          if (!dish.inStock) dish.stockQty = 0;
          patch.stockQty = dish.stockQty;
        }
        persistAll(); renderMenu(); renderKitchen();
        const res = await window.CanteenDB.updateDishFields(dish.id, patch);
        if (!res.ok) { showToast(res.message || 'Lỗi đồng bộ trạng thái món', 'error'); return; }
        showToast(`${dish.name}: ${dish.inStock ? 'Còn hàng' : 'Hết hàng'}`);
      }
    }));

    $$('[data-upload-photo]', tbody).forEach(btn => btn.addEventListener('click', () => {
      state.quickPhotoTarget = btn.dataset.uploadPhoto;
      $('#quickRowPhotoInput').click();
    }));

    $$('[data-delete-dish]', tbody).forEach(btn => btn.addEventListener('click', async () => {
      if (!isAdmin()) return;
      const idx = state.dishes.findIndex(x => x.id === btn.dataset.deleteDish);
      if (idx === -1) return;
      const target = state.dishes[idx];
      const res = await window.CanteenDB.deleteDish(target.id);
      if (!res.ok) { showToast(res.message || 'Không xóa được món', 'error'); return; }
      state.dishes.splice(idx, 1);
      persistAll(); renderKitchen(); renderMenu();
      showToast(`Đã xóa "${target.name}"`);
    }));

    if (state.kitchenTab === 'prep') renderPrepDashboard();
    if (isAdmin() && state.kitchenTab === 'revenue') renderRevenueDashboard();
    if (isAdmin() && state.kitchenTab === 'users') renderUsersTable();
  }

  /* ---------- Admin Revenue Dashboard ---------- */
  function getOrdersInRange(range) {
    const now = Date.now();
    const startOfToday = new Date(); startOfToday.setHours(0, 0, 0, 0);
    return state.orders.filter(o => {
      if (range === 'today') return o.createdAt >= startOfToday.getTime();
      if (range === '7d') return o.createdAt >= now - 7 * 86400000;
      if (range === '30d') return o.createdAt >= now - 30 * 86400000;
      return true;
    });
  }

  function renderRevenueDashboard() {
    if (!isAdmin()) return;
    const orders = getOrdersInRange(state.revRange);
    const totalRev = orders.reduce((s, o) => s + o.total, 0);
    const totalShip = orders.reduce((s, o) => s + (o.deliveryFee || 0), 0);
    const itemsRev = orders.reduce((s, o) => s + (o.subtotal - (o.discount || 0)), 0);
    const avgOrder = orders.length ? Math.round(totalRev / orders.length) : 0;
    const avgRating = state.reviews.length ? (state.reviews.reduce((s, r) => s + Number(r.rating), 0) / state.reviews.length).toFixed(1) : '—';

    $('#revenueKpis').innerHTML = `
      <div class="kpi-card"><div class="kpi-label">Tổng doanh thu</div><div class="kpi-value accent">${formatVND(totalRev)}</div></div>
      <div class="kpi-card"><div class="kpi-label">Món &amp; đồ uống</div><div class="kpi-value green">${formatVND(itemsRev)}</div></div>
      <div class="kpi-card"><div class="kpi-label">Tổng phí ship</div><div class="kpi-value amber">${formatVND(totalShip)}</div></div>
      <div class="kpi-card"><div class="kpi-label">Số đơn / TB đơn</div><div class="kpi-value blue">${orders.length} / ${formatVND(avgOrder)}</div></div>
      <div class="kpi-card"><div class="kpi-label">Điểm đánh giá TB</div><div class="kpi-value">★ ${avgRating}</div></div>
    `;

    // 7-day bar chart
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setHours(0, 0, 0, 0);
      d.setDate(d.getDate() - i);
      const start = d.getTime();
      const end = start + 86400000;
      const sum = state.orders.filter(o => o.createdAt >= start && o.createdAt < end).reduce((s, o) => s + o.total, 0);
      days.push({ label: `${d.getDate()}/${d.getMonth() + 1}`, sum });
    }
    const maxVal = Math.max(...days.map(x => x.sum), 1);
    $('#revenueBarChart').innerHTML = days.map(d => `
      <div class="bar-col">
        <span class="bar-val">${d.sum ? `${Math.round(d.sum / 1000)}k` : '0'}</span>
        <div class="bar-fill" style="height:${Math.max(4, Math.round(d.sum / maxVal * 150))}px;"></div>
        <span class="bar-lbl">${d.label}</span>
      </div>
    `).join('');

    // Breakdowns
    let foodRev = 0, drinkRev = 0;
    const itemMap = {};
    orders.forEach(o => {
      o.items.forEach(it => {
        const lineTotal = it.unitPrice * it.qty;
        const dishObj = state.dishes.find(d => d.id === it.dishId || d.name === it.name);
        const grp = it.group || (dishObj ? dishObj.group : 'food');
        if (grp === 'drink') drinkRev += lineTotal; else foodRev += lineTotal;

        if (!itemMap[it.name]) itemMap[it.name] = { name: it.name, group: grp, qty: 0, rev: 0, art: it.art || (dishObj ? dishObj.art : 'com-tam') };
        itemMap[it.name].qty += it.qty;
        itemMap[it.name].rev += lineTotal;
      });
    });
    const gdTotal = Math.max(foodRev + drinkRev, 1);

    const campusCnt = orders.filter(o => o.deliveryMode === 'campus').length;
    const outsideCnt = orders.filter(o => o.deliveryMode === 'outside').length;
    const pickupCnt = orders.filter(o => o.deliveryMode === 'pickup').length;
    const dTotal = Math.max(orders.length, 1);

    const qrRev = orders.filter(o => o.paymentMethod === 'vietqr').reduce((s, o) => s + o.total, 0);
    const cashRev = orders.filter(o => o.paymentMethod === 'cash').reduce((s, o) => s + o.total, 0);
    const walRev = orders.filter(o => o.paymentMethod === 'wallet').reduce((s, o) => s + o.total, 0);
    const pTotal = Math.max(totalRev, 1);

    $('#revenueBreakdowns').innerHTML = `
      <div class="bd-group">
        <strong class="bd-title">Món ăn vs Đồ uống</strong>
        <div class="bd-row"><div class="bd-row-top"><span>Món ăn căng tin</span><strong>${formatVND(foodRev)}</strong></div><div class="bd-track"><div class="bd-fill" style="width:${foodRev / gdTotal * 100}%"></div></div></div>
        <div class="bd-row"><div class="bd-row-top"><span>Coffee Shop &amp; Cake</span><strong>${formatVND(drinkRev)}</strong></div><div class="bd-track"><div class="bd-fill gold" style="width:${drinkRev / gdTotal * 100}%"></div></div></div>
      </div>
      <div class="bd-group">
        <strong class="bd-title">Địa điểm giao đơn</strong>
        <div class="bd-row"><div class="bd-row-top"><span>Trong trường (Tòa N01–N05)</span><strong>${campusCnt} đơn</strong></div><div class="bd-track"><div class="bd-fill" style="width:${campusCnt / dTotal * 100}%"></div></div></div>
        <div class="bd-row"><div class="bd-row-top"><span>Ngoài trường</span><strong>${outsideCnt} đơn</strong></div><div class="bd-track"><div class="bd-fill gold" style="width:${outsideCnt / dTotal * 100}%"></div></div></div>
        <div class="bd-row"><div class="bd-row-top"><span>Nhận tại quầy N05</span><strong>${pickupCnt} đơn</strong></div><div class="bd-track"><div class="bd-fill blue" style="width:${pickupCnt / dTotal * 100}%"></div></div></div>
      </div>
      <div class="bd-group">
        <strong class="bd-title">Phương thức thanh toán</strong>
        <div class="bd-row"><div class="bd-row-top"><span>VietQR</span><strong>${formatVND(qrRev)}</strong></div></div>
        <div class="bd-row"><div class="bd-row-top"><span>Tiền mặt</span><strong>${formatVND(cashRev)}</strong></div></div>
        <div class="bd-row"><div class="bd-row-top"><span>Ví sinh viên</span><strong>${formatVND(walRev)}</strong></div></div>
      </div>
    `;

    const top = Object.values(itemMap).sort((a, b) => b.rev - a.rev).slice(0, 5);
    $('#topDishesTableBody').innerHTML = top.length ? top.map((it, idx) => `
      <tr>
        <td><strong>#${idx + 1}</strong></td>
        <td><div class="inv-dish-cell"><div class="inv-thumb">${renderDishArt(it.art)}</div><strong>${escapeHTML(it.name)}</strong></div></td>
        <td><span class="role-badge ${it.group === 'drink' ? 'role-staff' : 'role-customer'}">${it.group === 'drink' ? 'Đồ uống' : 'Món ăn'}</span></td>
        <td><strong>${it.qty}</strong> phần</td>
        <td><strong class="text-accent">${formatVND(it.rev)}</strong></td>
      </tr>
    `).join('') : '<tr><td colspan="5" style="text-align:center;color:var(--text-soft);padding:20px;">Chưa có dữ liệu đơn hàng trong khoảng thời gian này</td></tr>';
  }

  function exportRevenueCSV() {
    const orders = getOrdersInRange(state.revRange);
    const header = ['Ma don', 'Thoi gian', 'Khach hang', 'SDT', 'Dia diem', 'Thanh toan', 'Tam tinh', 'Giam gia', 'Phi ship', 'Tong cong', 'Trang thai'];
    const rows = orders.map(o => [
      o.code,
      new Date(o.createdAt).toLocaleString('vi-VN'),
      o.customerName,
      o.customerPhone || '',
      formatOrderLocation(o),
      PAYMENT_LABELS[o.paymentMethod] || o.paymentMethod,
      o.subtotal,
      o.discount || 0,
      o.deliveryFee || 0,
      o.total,
      STATUS_META[o.status]?.label || o.status
    ].map(sanitizeCsvCell).join(','));
    const csv = '\uFEFF' + [header.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `doanh-thu-ctech-canteen-${todayISO()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Đã xuất file CSV doanh thu!', 'success');
  }

  /* ---------- Wallet Top-Up Modal & Admin Approval ---------- */
  function openTopupModal() {
    if (!state.currentUser) {
      openAuthModal('Đăng nhập để nạp tiền ví');
      return;
    }
    // Admin matches the bank transfer by the phone number in its note
    if (!state.currentUser.phone) { openPhoneModal('topup'); return; }
    const bal = getActiveWalletBalance();
    $('#topupCurrentBalance').textContent = formatVND(bal);
    const amt = Number($('#topupAmountInput').value || 50000);
    $('#topupTransferNote').textContent = `NAPVI ${state.currentUser.phone}`;
    $('#topupQrContainer').innerHTML = renderDemoQR(`NAPVI-${state.currentUser.phone}-${amt}`);
    $('#topupModal').hidden = false;
    document.body.style.overflow = 'hidden';
  }

  function closeTopupModal() {
    $('#topupModal').hidden = true;
    if (!$('#cartDrawer').classList.contains('open')) document.body.style.overflow = '';
  }

  function renderTopupRequests() {
    const wrap = $('#topupRequestsWrap');
    const listEl = $('#topupRequestsList');
    if (!wrap || !listEl || !isAdmin()) return;
    const pending = state.topupRequests.filter(r => r.status === 'pending');
    $('#topupPendingCount').textContent = pending.length;
    wrap.hidden = pending.length === 0;
    listEl.innerHTML = pending.map(r => `
      <div class="topup-req-row">
        <div>
          <strong>${escapeHTML(r.userName)}</strong> (${escapeHTML(r.userPhone)}) ·
          Nạp <strong class="text-accent">${formatVND(r.amount)}</strong>
          <small style="display:block;color:var(--text-muted);">${formatTimeAgo(r.createdAt)} · Nội dung CK: <code>${escapeHTML(r.note)}</code></small>
        </div>
        <div class="topup-req-actions">
          <button type="button" class="btn btn-primary btn-sm" data-approve-topup="${r.id}">Duyệt cộng ví</button>
          <button type="button" class="btn btn-outline btn-sm" data-reject-topup="${r.id}">Từ chối</button>
        </div>
      </div>
    `).join('');

    $$('[data-approve-topup]', listEl).forEach(b => b.addEventListener('click', async () => {
      const req = state.topupRequests.find(x => x.id === b.dataset.approveTopup);
      if (!req) return;
      const res = await window.CanteenDB.approveTopupCloud(req.id);
      if (!res.ok) { showToast(res.message || 'Không duyệt được yêu cầu nạp', 'error'); return; }
      req.status = 'approved';
      await CanteenAuth.refreshAllUsers();
      state.currentUser = CanteenAuth.getCurrentUser();
      updateCartUI(); renderUsersTable();
      showToast(`Đã duyệt cộng ${formatVND(req.amount)} vào ví ${req.userName}`, 'success');
    }));
    $$('[data-reject-topup]', listEl).forEach(b => b.addEventListener('click', async () => {
      const req = state.topupRequests.find(x => x.id === b.dataset.rejectTopup);
      if (!req) return;
      const res = await window.CanteenDB.rejectTopupCloud(req.id);
      if (!res.ok) { showToast(res.message || 'Không từ chối được yêu cầu', 'error'); return; }
      req.status = 'rejected';
      renderUsersTable();
      showToast(`Đã từ chối yêu cầu nạp ví của ${req.userName}`);
    }));
  }

  /* ---------- Admin Users Management ---------- */
  function renderUsersTable() {
    const tbody = $('#usersTableBody');
    if (!tbody || !isAdmin()) return;
    renderTopupRequests();
    const q = normalizeVN(state.userSearch);
    const users = CanteenAuth.listSafeUsers().filter(u => {
      if (state.userRoleFilter !== 'all' && u.role !== state.userRoleFilter) return false;
      if (q && !normalizeVN(`${u.name} ${u.email} ${u.phone} ${u.studentCode || ''}`).includes(q)) return false;
      return true;
    });
    if (!users.length) {
      tbody.innerHTML = '<tr><td colspan="8" style="text-align:center;color:var(--text-soft);padding:24px;">Không tìm thấy tài khoản</td></tr>';
      return;
    }
    tbody.innerHTML = users.map(u => {
      const meta = CanteenAuth.ROLE_META[u.role] || CanteenAuth.ROLE_META.customer;
      const isSelf = state.currentUser && state.currentUser.id === u.id;
      const orderCount = state.orders.filter(o =>
        o.userId === u.id ||
        (o.customerEmail && CanteenAuth.normalizeEmail(o.customerEmail) === CanteenAuth.normalizeEmail(u.email)) ||
        (o.customerPhone && CanteenAuth.normalizePhone(o.customerPhone) === CanteenAuth.normalizePhone(u.phone))
      ).length;
      const bal = CanteenAuth.getWalletBalance(u.id);
      return `
        <tr>
          <td><strong>${escapeHTML(u.name)}</strong>${isSelf ? ' <small style="color:var(--primary);font-weight:700;">(Bạn)</small>' : ''}${u.studentCode ? `<div style="font-size:0.74rem;color:var(--text-soft);">Mã: ${escapeHTML(u.studentCode)}</div>` : ''}</td>
          <td>${escapeHTML(u.email)}</td>
          <td>${escapeHTML(u.phone || '—')}</td>
          <td>${isSelf ? `<span class="role-badge ${meta.badgeClass}">${meta.label}</span>` : `<select class="role-select-inline" data-change-role="${u.id}"><option value="customer" ${u.role === 'customer' ? 'selected' : ''}>Khách hàng</option><option value="staff" ${u.role === 'staff' ? 'selected' : ''}>Nhân viên nhận đơn</option><option value="admin" ${u.role === 'admin' ? 'selected' : ''}>Admin</option></select>`}</td>
          <td><strong>${formatVND(bal)}</strong><button type="button" class="wallet-adjust-btn" data-adjust-wallet="${u.id}" data-user-name="${escapeHTML(u.name)}">± Nạp</button></td>
          <td>${orderCount}</td>
          <td><span class="stock-toggle ${u.active ? 'in-stock' : 'out-stock'}">${u.active ? '● Hoạt động' : '● Đã khóa'}</span></td>
          <td>${isSelf ? '—' : `<button type="button" class="${u.active ? 'delete-link' : 'link-btn'}" data-toggle-user="${u.id}">${u.active ? 'Khóa' : 'Mở khóa'}</button>`}</td>
        </tr>
      `;
    }).join('');

    $$('[data-adjust-wallet]', tbody).forEach(btn => btn.addEventListener('click', async () => {
      const uid = btn.dataset.adjustWallet;
      const uname = btn.dataset.userName;
      const raw = prompt(`Nhập số tiền nạp (số dương) hoặc trừ (số âm) cho ví của ${uname}:`, '50000');
      if (raw === null) return;
      const delta = Number(raw.replace(/[^\d-]/g, ''));
      if (!delta || Number.isNaN(delta)) { showToast('Số tiền không hợp lệ', 'error'); return; }
      const res = await CanteenAuth.adjustWalletBalance(uid, delta);
      if (!res.ok) { showToast(res.message, 'error'); return; }
      state.currentUser = CanteenAuth.getCurrentUser();
      updateCartUI(); renderUsersTable();
      showToast(`Đã cập nhật ví ${uname}: số dư mới ${formatVND(res.balance)}`, 'success');
    }));

    $$('[data-change-role]', tbody).forEach(sel => sel.addEventListener('change', async () => {
      const res = await CanteenAuth.updateUserRole(sel.dataset.changeRole, sel.value, state.currentUser.id);
      if (!res.ok) { showToast(res.message, 'error'); renderUsersTable(); return; }
      showToast(`Đã đổi vai trò ${res.user.name} → ${CanteenAuth.ROLE_META[res.user.role].label}`, 'success');
      renderUsersTable();
    }));
    $$('[data-toggle-user]', tbody).forEach(btn => btn.addEventListener('click', async () => {
      const res = await CanteenAuth.toggleUserActive(btn.dataset.toggleUser, state.currentUser.id);
      if (!res.ok) { showToast(res.message, 'error'); return; }
      showToast(`${res.user.name}: ${res.user.active ? 'Đã mở khóa' : 'Đã khóa'}`);
      renderUsersTable();
    }));
  }

  /* ---------- Auth Modal Helpers ---------- */
  let googleCheckPromise = null;
  function checkGoogleAvailability() {
    if (!googleCheckPromise && window.CanteenDB?.isGoogleEnabled) {
      googleCheckPromise = window.CanteenDB.isGoogleEnabled().catch(() => true);
    }
    return googleCheckPromise || Promise.resolve(true);
  }
  function openAuthModal(title = 'Đăng nhập để đặt món') {
    $('#authModalTitle').textContent = title;
    $('#authErrorBox').hidden = true;
    $('#authModal').hidden = false;
    document.body.style.overflow = 'hidden';
    checkGoogleAvailability().then(enabled => {
      const hint = $('#googleUnavailableHint');
      if (hint) hint.hidden = enabled;
      if (!enabled) {
        const pwDetails = $('#passwordLoginDetails');
        if (pwDetails) pwDetails.open = true;
      }
    });
  }
  function updateRegisterHints() {
    const emailEl = $('#regEmail'), eh = $('#regEmailHint');
    if (emailEl && eh) {
      const ev = emailEl.value.trim();
      if (!ev) { eh.textContent = ''; eh.className = 'field-hint'; }
      else if (!CanteenAuth.isValidGmail(ev)) { eh.textContent = 'Cần đúng định dạng @gmail.com'; eh.className = 'field-hint err'; }
      else { eh.textContent = '✓ Gmail hợp lệ'; eh.className = 'field-hint ok'; }
    }
    const phoneEl = $('#regPhone'), ph = $('#regPhoneHint');
    if (phoneEl && ph) {
      const pv = phoneEl.value.trim();
      if (!pv) { ph.textContent = ''; ph.className = 'field-hint'; }
      else if (!CanteenAuth.isValidPhone(pv)) { ph.textContent = 'SĐT gồm 10 số, bắt đầu bằng 0'; ph.className = 'field-hint err'; }
      else { ph.textContent = '✓ Số điện thoại hợp lệ'; ph.className = 'field-hint ok'; }
    }
  }
  function closeAuthModal() {
    $('#authModal').hidden = true;
    if (!$('#cartDrawer').classList.contains('open')) document.body.style.overflow = '';
  }
  function showAuthError(msg, targetId = 'authErrorBox') {
    const box = $(`#${targetId}`); box.textContent = msg; box.hidden = false;
  }
  // Shared by password login and the return from Google
  function finishLogin() {
    closeAuthModal();
    const user = state.currentUser;
    const action = state.pendingActionAfterLogin;
    state.pendingActionAfterLogin = null;
    showToast(`Xin chào ${user.name} (${CanteenAuth.ROLE_META[user.role].label})!`, 'success');
    if (canAccessKitchen()) {
      if (action) runPendingAction(action);
      else switchView('kitchen');
    } else if (!user.phone && action !== 'orders') {
      openPhoneModal(action, state.typedPhone);
    } else {
      runPendingAction(action);
    }
  }

  function handleGoogleReturn() {
    const result = CanteenAuth.takeGoogleResult();
    if (!result) return;
    state.pendingActionAfterLogin = result.action === 'none' ? null : result.action;
    if (result.ok) { finishLogin(); return; }
    openAuthModal();
    showAuthError(result.message);
  }

  /* ---------- Add New Dish / Drink ---------- */
  function syncNewDishFormFields() {
    const group = $('#newDishGroup')?.value || 'food';
    const isDrink = group === 'drink';
    const drinkWrap = $('#drinkOnlyFieldsWrap');
    const photoWrap = $('#dishPhotoWrap');
    const photoTitle = $('#dishPhotoTitle');
    if (drinkWrap) drinkWrap.hidden = !isDrink;
    // Photo upload (camera / gallery) is ALWAYS shown for BOTH food AND drinks!
    if (photoWrap) photoWrap.hidden = false;
    if (photoTitle) photoTitle.textContent = isDrink ? 'Hình ảnh đồ uống (chụp hoặc chọn ảnh)' : 'Hình ảnh món ăn (chụp hoặc chọn ảnh)';
    const priceEl = $('#newDishPrice');
    const prepEl = $('#newDishPrep');
    const qtyEl = $('#newDishStockQty');
    if (priceEl) priceEl.required = isDrink;
    if (prepEl) prepEl.required = isDrink;
    if (qtyEl) qtyEl.required = isDrink;
  }

  async function handleAddDishSubmit(e) {
    e.preventDefault();
    const name = $('#newDishName').value.trim();
    const group = $('#newDishGroup').value;
    const isDrink = group === 'drink';

    if (!name) {
      showToast('Vui lòng nhập tên món!', 'error');
      return;
    }

    let price = 32400;
    let prepTime = 4;
    let stockQty = 30;
    let category = 'com-bun';
    let stall = 'q1';
    let art = 'com-tam';
    let desc = 'Món ngon tại bếp nóng CTECH Canteen.';

    if (isDrink) {
      price = Number($('#newDishPrice').value || 0);
      prepTime = Math.max(1, Math.min(60, Number($('#newDishPrep').value || 3)));
      stockQty = Math.max(0, Math.min(999, Math.floor(Number($('#newDishStockQty').value ?? 30))));
      category = 'do-uong';
      stall = 'q4';
      art = 'tra-thai';
      desc = 'Đồ uống pha chế tại Coffee Shop & Cake.';
      if (price < 1000) {
        showToast('Vui lòng nhập giá bán đồ uống hợp lệ!', 'error');
        return;
      }
    }

    let imageUrl = '';
    if (state.uploadedDishDataUrl) {
      showToast('Đang tải ảnh lên Supabase Cloud...');
      const up = await window.CanteenDB.uploadDishPhoto(state.uploadedDishDataUrl, isDrink ? 'drinks' : 'foods');
      if (!up.ok) {
        showToast(up.message || 'Không tải được ảnh lên máy chủ!', 'error');
        return;
      }
      imageUrl = up.url;
    }

    const newDish = {
      id: `d_${Date.now()}`,
      name,
      group,
      category,
      stall,
      price,
      prepTime,
      rating: 5.0,
      orders: 0,
      art,
      customImage: imageUrl,
      optionSet: isDrink ? 'drink' : 'rice',
      badges: [{ text: 'Mới', type: 'new' }],
      isDailySpecial: true,
      inStock: isDrink ? stockQty > 0 : true,
      stockQty,
      desc
    };

    const res = await window.CanteenDB.upsertDish(newDish);
    if (!res.ok) {
      showToast(res.message || 'Không lưu được món lên Supabase (kiểm tra quyền Nhân viên/Admin)!', 'error');
      return;
    }

    state.dishes.unshift(res.dish);
    state.uploadedDishDataUrl = '';
    if ($('#newDishPreviewWrap')) $('#newDishPreviewWrap').hidden = true;
    persistAll();
    renderMenu();
    renderKitchen();
    $('#addDishForm').reset();
    syncNewDishFormFields();
    $('#addDishModal').hidden = true;
    document.body.style.overflow = '';
    showToast(`Đã đăng "${name}" lên Supabase Cloud!`, 'success');
  }

  /* ---------- Event Binding ---------- */
  function bindEvents() {
    $('#brandHome').addEventListener('click', e => { e.preventDefault(); switchView('home'); });
    $$('.nav-tab').forEach(t => t.addEventListener('click', () => switchView(t.dataset.view)));
    $$('[data-goto-view]').forEach(b => b.addEventListener('click', () => switchView(b.dataset.gotoView)));

    $('#heroLoginBtn').addEventListener('click', () => openAuthModal('Đăng nhập để đặt món'));
    $('#heroMenuBtn').addEventListener('click', () => switchView('menu'));
    $('#featuredAllBtn').addEventListener('click', () => switchView('menu'));
    $$('[data-jump]').forEach(btn => btn.addEventListener('click', () => {
      $(`#${btn.dataset.jump}`).scrollIntoView({ behavior: 'smooth' });
    }));
    $('#filterTodayMenuBtn').addEventListener('click', () => {
      state.group = 'today'; state.category = 'today';
      renderFilterChips(); renderMenu();
      $('#menuSection').scrollIntoView({ behavior: 'smooth' });
    });

    $$('[data-quick-group]').forEach(btn => btn.addEventListener('click', () => {
      const grp = btn.dataset.quickGroup;
      state.group = grp;
      state.category = grp === 'drink' ? 'do-uong' : 'all';
      renderFilterChips(); renderMenu();
      switchView('menu');
    }));
    $('#showcaseReviewsBtn').addEventListener('click', () => switchView('reviews'));

    $$('[data-group]', $('#groupSwitcher')).forEach(btn => btn.addEventListener('click', () => {
      state.group = btn.dataset.group;
      state.category = btn.dataset.group === 'drink' ? 'do-uong' : (btn.dataset.group === 'today' ? 'today' : 'all');
      renderFilterChips(); renderMenu();
    }));

    const searchInput = $('#searchInput'), clearBtn = $('#searchClearBtn');
    searchInput.addEventListener('input', () => {
      state.search = searchInput.value; clearBtn.hidden = !state.search; renderMenu();
    });
    clearBtn.addEventListener('click', () => {
      searchInput.value = ''; state.search = ''; clearBtn.hidden = true; renderMenu();
    });
    $('#sortSelect').addEventListener('change', e => { state.sort = e.target.value; renderMenu(); });
    $('#resetFiltersBtn').addEventListener('click', () => {
      state.group = 'all'; state.category = 'all'; state.stall = 'all'; state.search = '';
      searchInput.value = ''; clearBtn.hidden = true;
      renderFilterChips(); renderMenu();
    });

    // Cart
    $('#openCartBtn').addEventListener('click', openCart);
    $('#mobileOpenCartBtn').addEventListener('click', openCart);
    $('#closeCartBtn').addEventListener('click', closeCart);
    $('#cartBackdrop').addEventListener('click', closeCart);
    $('#cartBrowseBtn').addEventListener('click', () => { closeCart(); switchView('menu'); });

    $('#applyPromoBtn').addEventListener('click', () => applyPromo($('#promoInput').value));
    $$('.promo-chip').forEach(c => c.addEventListener('click', () => applyPromo(c.dataset.promo)));
    $('#placeOrderBtn').addEventListener('click', handlePlaceOrder);
    $('#pickupSlotSelect').addEventListener('change', e => {
      selectSlot(e.target.value);
      if (e.target.value === 'custom') $('#pickupTimeInput').focus();
    });
    ['#heroSlotTime', '#pickupTimeInput'].forEach(id => $(id).addEventListener('input', e => {
      state.customSlotTime = e.target.value;
      renderSlotControls();
    }));

    // Item Modal
    $('#closeItemModalBtn').addEventListener('click', closeItemModal);
    $('#itemModal').addEventListener('click', e => { if (e.target === $('#itemModal')) closeItemModal(); });
    $('#modalQtyMinus').addEventListener('click', () => {
      if (state.modalQty > 1) { state.modalQty--; $('#modalQtyValue').textContent = state.modalQty; updateModalTotal(); }
    });
    $('#modalQtyPlus').addEventListener('click', () => {
      state.modalQty++; $('#modalQtyValue').textContent = state.modalQty; updateModalTotal();
    });
    $('#modalAddToCartBtn').addEventListener('click', () => {
      const entry = getModalSelection(); if (entry) { addToCart(entry); closeItemModal(); }
    });

    // VietQR
    $('#closeQrModalBtn').addEventListener('click', () => { state.pendingQROrder = null; closeQRModal(); });
    $('#copyQrContentBtn').addEventListener('click', () => {
      const text = $('#qrContent').textContent;
      if (navigator.clipboard) navigator.clipboard.writeText(text).catch(() => {});
      showToast(`Đã sao chép: ${text}`, 'success');
    });
    $('#qrPayLaterBtn').addEventListener('click', async () => {
      if (!state.pendingQROrder) return;
      const o = { ...state.pendingQROrder, payment_method: 'cash' };
      state.pendingQROrder = null;
      closeQRModal();
      await finalizeOrder(o);
    });
    $('#qrConfirmPaidBtn').addEventListener('click', async () => {
      if (!state.pendingQROrder) return;
      const o = state.pendingQROrder;
      state.pendingQROrder = null;
      closeQRModal();
      await finalizeOrder(o);
    });

    // Ticket
    $('#closeTicketModalBtn').addEventListener('click', closeTicketModal);
    $('#ticketModal').addEventListener('click', e => { if (e.target === $('#ticketModal')) closeTicketModal(); });
    $('#printTicketBtn').addEventListener('click', () => window.print());
    $('#viewMyOrdersFromTicketBtn').addEventListener('click', () => { closeTicketModal(); switchView('orders'); });

    // Reviews
    $('#reviewLoginLink').addEventListener('click', () => openAuthModal('Đăng nhập để viết đánh giá'));
    $$('#pageStarPicker .star-btn').forEach(btn => btn.addEventListener('click', () => {
      state.pageReviewStar = Number(btn.dataset.star);
      updateStarPickerUI('#pageStarPicker', state.pageReviewStar, '#pageStarLabel', 'data-star');
    }));
    $$('[data-rv-filter]').forEach(btn => btn.addEventListener('click', () => {
      state.reviewFilter = btn.dataset.rvFilter;
      $$('[data-rv-filter]').forEach(b => b.classList.toggle('active', b === btn));
      renderReviewsPage();
    }));
    $('#newReviewForm').addEventListener('submit', async e => {
      e.preventDefault();
      if (!state.currentUser) { openAuthModal('Đăng nhập để gửi đánh giá'); return; }
      const comment = $('#reviewCommentInput').value.trim();
      if (comment.length < 4) { showToast('Vui lòng viết nhận xét ít nhất 4 ký tự', 'error'); return; }
      const dishVal = $('#reviewDishSelect').value;
      const dishObj = state.dishes.find(d => d.id === dishVal);
      const res = await window.CanteenDB.submitReviewCloud({
        dishId: dishVal,
        dishName: dishObj ? dishObj.name : 'Dịch vụ & giao hàng chung',
        rating: state.pageReviewStar,
        comment
      });
      if (!res.ok) { showToast(res.message || 'Không gửi được đánh giá', 'error'); return; }
      state.reviews.unshift(res.review);
      persistAll();
      $('#reviewCommentInput').value = '';
      renderReviewsPage(); renderShowcaseRating(); renderMenu();
      showToast('Cảm ơn bạn đã gửi đánh giá!', 'success');
    });

    // Order review modal
    $$('#modalStarPicker .star-btn').forEach(btn => btn.addEventListener('click', () => {
      state.modalReviewStar = Number(btn.dataset.mstar);
      updateStarPickerUI('#modalStarPicker', state.modalReviewStar, '#modalStarLabel', 'data-mstar');
    }));
    $('#closeOrderReviewBtn').addEventListener('click', closeOrderReviewModal);
    $('#cancelOrderReviewBtn').addEventListener('click', closeOrderReviewModal);
    $('#orderReviewForm').addEventListener('submit', async e => {
      e.preventDefault();
      const comment = $('#modalReviewComment').value.trim();
      const order = state.orders.find(o => o.code === state.reviewingOrderCode);
      if (!order || comment.length < 3) { showToast('Vui lòng nhập nhận xét của bạn', 'error'); return; }
      const res = await window.CanteenDB.submitReviewCloud({
        dishId: order.items[0] ? order.items[0].dishId : 'service',
        dishName: order.items.map(i => i.name).join(', '),
        orderCode: order.code,
        rating: state.modalReviewStar,
        comment
      });
      if (!res.ok) { showToast(res.message || 'Không gửi được đánh giá', 'error'); return; }
      state.reviews.unshift(res.review);
      order.reviewed = true;
      persistAll();
      closeOrderReviewModal();
      renderOrders(); renderShowcaseRating(); renderMenu();
      showToast('Cảm ơn bạn đã đánh giá đơn hàng!', 'success');
    });

    // Orders filter
    $$('[data-order-filter]').forEach(btn => btn.addEventListener('click', () => {
      state.orderFilter = btn.dataset.orderFilter;
      $$('[data-order-filter]').forEach(b => b.classList.toggle('active', b === btn));
      renderOrders();
    }));

    // Kitchen subtabs
    $$('[data-kitchen-tab]').forEach(btn => btn.addEventListener('click', () => setKitchenSubtab(btn.dataset.kitchenTab)));
    $$('[data-inv-group]').forEach(btn => btn.addEventListener('click', () => {
      state.invGroup = btn.dataset.invGroup;
      $$('[data-inv-group]').forEach(b => b.classList.toggle('active', b === btn));
      renderKitchen();
    }));
    $$('[data-open-mode]').forEach(btn => btn.addEventListener('click', async () => {
      const mode = btn.dataset.openMode || null;
      const res = await window.CanteenDB.saveOpenStatusCloud(mode, getLocalIsoDate(0), state.currentUser.id);
      if (!res.ok) { showToast(res.message, 'error'); return; }
      applyOpenStatus(res.openStatus);
      showToast(mode === 'open' ? 'Đã mở cửa hôm nay' : mode === 'closed' ? 'Đã đóng cửa hôm nay' : 'Đã về giờ mở cửa theo lịch', 'success');
    }));
    $('#saveDailyNoteBtn').addEventListener('click', async () => {
      const nextNote = $('#dailyNoteInput').value.trim() || DEFAULT_DAILY_NOTE;
      const res = await window.CanteenDB.saveDailyNote(nextNote, state.currentUser?.id);
      if (!res.ok) { showToast(res.message || 'Không lưu được thông báo', 'error'); return; }
      state.dailyNote = nextNote;
      persistAll();
      renderDailyBanner();
      showToast('Đã cập nhật thông báo thực đơn hôm nay lên Supabase!', 'success');
    });

    // Revenue range & CSV
    $$('[data-rev-range]').forEach(btn => btn.addEventListener('click', () => {
      state.revRange = btn.dataset.revRange;
      $$('[data-rev-range]').forEach(b => b.classList.toggle('active', b === btn));
      renderRevenueDashboard();
    }));
    $('#exportCsvBtn').addEventListener('click', exportRevenueCSV);

    // Add Dish modal + image upload
    $('#newDishGroup').addEventListener('change', syncNewDishFormFields);
    const handleDishFilePicked = async (fileInput) => {
      const file = fileInput.files && fileInput.files[0];
      if (!file) return;
      try {
        showToast('Đang nén ảnh từ điện thoại / máy tính...');
        const dataUrl = await compressImageFile(file);
        state.uploadedDishDataUrl = dataUrl;
        $('#newDishPreviewImg').src = dataUrl;
        $('#newDishPreviewWrap').hidden = false;
        showToast('Đã chọn ảnh thành công!', 'success');
      } catch (err) {
        showToast(err.message === 'too_large' ? 'Ảnh quá lớn (tối đa 15 MB)' : 'Không đọc được file ảnh này, hãy chọn JPG/PNG/WebP', 'error');
        fileInput.value = '';
      }
    };
    $('#newDishPhotoFile').addEventListener('change', e => handleDishFilePicked(e.target));
    $('#newDishCameraFile').addEventListener('change', e => handleDishFilePicked(e.target));
    $('#clearDishPreviewBtn').addEventListener('click', () => {
      state.uploadedDishDataUrl = '';
      $('#newDishPreviewWrap').hidden = true;
      $('#newDishPhotoFile').value = '';
      $('#newDishCameraFile').value = '';
    });

    // Quick photo replace on any existing row (uploads straight to Supabase Storage!)
    $('#quickRowPhotoInput').addEventListener('change', async e => {
      const file = e.target.files && e.target.files[0];
      const target = state.quickPhotoTarget;
      e.target.value = '';
      if (!file || !target) return;
      try {
        showToast('Đang nén & tải ảnh lên Supabase Cloud...');
        const dataUrl = await compressImageFile(file);
        const [kind, id] = target.split(':');
        const up = await window.CanteenDB.uploadDishPhoto(dataUrl, kind === 'tray' ? 'tray' : 'dishes');
        if (!up.ok) { showToast(up.message || 'Tải ảnh thất bại!', 'error'); return; }
        if (kind === 'tray') {
          const r = await window.CanteenDB.updateTrayDishFields(id, { customImage: up.url });
          if (!r.ok) { showToast(r.message || 'Không lưu được ảnh khay cơm!', 'error'); return; }
          setTrayStock(id, { customImage: up.url });
          renderTrayBuilder();
        } else {
          const d = state.dishes.find(x => x.id === id);
          if (d) {
            const r = await window.CanteenDB.updateDishFields(id, { customImage: up.url });
            if (!r.ok) { showToast(r.message || 'Không lưu được ảnh món!', 'error'); return; }
            d.customImage = up.url;
            persistAll();
            renderMenu();
          }
        }
        renderKitchen();
        showToast('Đã cập nhật ảnh lên Supabase Cloud!', 'success');
      } catch {
        showToast('Không tải được ảnh, hãy thử lại với ảnh JPG/PNG/WebP', 'error');
      }
      state.quickPhotoTarget = null;
    });

    const closeAddDish = () => {
      $('#addDishModal').hidden = true;
      state.uploadedDishDataUrl = '';
      $('#newDishPreviewWrap').hidden = true;
      document.body.style.overflow = '';
    };
    $('#openAddDishBtn').addEventListener('click', () => {
      syncNewDishFormFields();
      $('#addDishModal').hidden = false;
      document.body.style.overflow = 'hidden';
    });
    $('#closeAddDishBtn').addEventListener('click', closeAddDish);
    $('#cancelAddDishBtn').addEventListener('click', closeAddDish);
    $('#addDishModal').addEventListener('click', e => { if (e.target === $('#addDishModal')) closeAddDish(); });
    $('#addDishForm').addEventListener('submit', handleAddDishSubmit);

    // Seed demo order directly in live Supabase
    $('#seedDemoBtn').addEventListener('click', async () => {
      if (!state.currentUser || !canAccessKitchen()) {
        showToast('Chỉ Admin / Nhân viên mới tạo được đơn mẫu.', 'error');
        return;
      }
      const dish = state.dishes.find(d => d.group === 'food' && d.inStock) || state.dishes[0];
      const drink = state.dishes.find(d => d.group === 'drink' && d.inStock && getDishStockQty(d) > 0);
      const b = CTECH_BUILDINGS[Math.floor(Math.random() * 5)];
      const isOut = Math.random() > 0.7;
      const items = [
        { dishId: dish.id, name: dish.name, group: 'food', qty: 1, unitPrice: dish.price, summary: 'Tiêu chuẩn', art: dish.art }
      ];
      if (drink) items.push({ dishId: drink.id, name: drink.name, group: 'drink', qty: 1, unitPrice: drink.price, summary: 'Đá lạnh', art: drink.art });
      const res = await window.CanteenDB.placeOrderCloud({
        customer_name: ['Phạm Gia Huy', 'Vũ Khánh Linh', 'Đỗ Minh Khôi', 'Nguyễn Thảo Vy'][Math.floor(Math.random() * 4)],
        customer_phone: '0912345678',
        customer_code: '2210888',
        delivery_mode: isOut ? 'outside' : 'campus',
        building: isOut ? '' : b.id,
        floor: isOut ? '' : b.floors[0],
        room: isOut ? '' : b.roomHints[0],
        outside_address: isOut ? 'Số 12 Đường Trần Phú, Thường Tín' : '',
        distance_km: isOut ? 2 : null,
        pickup_slot: PICKUP_SLOTS[0].label,
        payment_method: Math.random() > 0.4 ? 'vietqr' : 'cash',
        note: 'Đơn mẫu kiểm tra hàng đợi bếp',
        items
      });
      if (!res.ok) { showToast(res.message || 'Không tạo được đơn mẫu', 'error'); return; }
      await syncFromSupabase();
      showToast(`Đã tạo đơn mẫu #${res.order.code} trên Supabase!`, 'success');
    });

    // Auth & Account Menu
    $('#openAuthBtn').addEventListener('click', () => openAuthModal());
    $('#checkoutLoginLink').addEventListener('click', () => {
      closeCart(); state.pendingActionAfterLogin = 'openCart';
      openAuthModal('Đăng nhập để đặt đơn');
    });
    $('#closeAuthModalBtn').addEventListener('click', closeAuthModal);
    $('#authModal').addEventListener('click', e => { if (e.target === $('#authModal')) closeAuthModal(); });
    // Google refuses to sign in inside most in-app browsers
    $('#inAppBrowserHint').hidden = !/FBAN|FBAV|FB_IAB|Instagram|Zalo|TikTok|musical_ly|; wv\)/i.test(navigator.userAgent);
    $('#googleLoginBtn').addEventListener('click', async () => {
      const btn = $('#googleLoginBtn');
      btn.disabled = true;
      $('#authErrorBox').hidden = true;
      saveCheckoutDraft();
      const res = await CanteenAuth.signInWithGoogle(state.pendingActionAfterLogin);
      if (!res.ok) { btn.disabled = false; takeCheckoutDraft(); showAuthError(res.message); }
    });
    // Back from Google's page: the form is still filled in, only the button needs a reset
    window.addEventListener('pageshow', e => {
      if (e.persisted) { $('#googleLoginBtn').disabled = false; takeCheckoutDraft(); }
    });
    $$('[data-toggle-pw]').forEach(b => b.addEventListener('click', () => {
      const inp = $(`#${b.dataset.togglePw}`);
      const isPw = inp.type === 'password';
      inp.type = isPw ? 'text' : 'password'; b.textContent = isPw ? 'Ẩn' : 'Hiện';
    }));
    $('#loginForm').addEventListener('submit', async e => {
      e.preventDefault();
      const res = await CanteenAuth.loginUser({ identifier: $('#loginIdentifier').value, password: $('#loginPassword').value });
      if (!res.ok) { showAuthError(res.message); return; }
      state.currentUser = res.user;
      await syncFromSupabase();
      updateAuthUI(); updateCartUI(); $('#loginForm').reset();
      finishLogin();
    });
    if ($('#regEmail')) $('#regEmail').addEventListener('input', updateRegisterHints);
    if ($('#regPhone')) $('#regPhone').addEventListener('input', updateRegisterHints);
    if ($('#registerForm')) $('#registerForm').addEventListener('submit', async e => {
      e.preventDefault();
      $('#authErrorBox').hidden = true;
      const pw = $('#regPassword').value;
      const confirmPw = $('#regConfirmPassword').value;
      if (pw !== confirmPw) {
        showAuthError('Mật khẩu nhập lại không khớp.');
        return;
      }
      const btn = $('#regSubmitBtn');
      if (btn) btn.disabled = true;
      const res = await CanteenAuth.registerUser({
        name: $('#regName').value,
        email: $('#regEmail').value,
        phone: $('#regPhone').value,
        studentCode: $('#regStudentCode').value,
        password: pw
      });
      if (btn) btn.disabled = false;
      if (!res.ok) { showAuthError(res.message); updateRegisterHints(); return; }
      const emailCreated = $('#regEmail').value.trim();
      $('#registerForm').reset();
      updateRegisterHints();
      const regDetails = $('#registerDetails');
      if (regDetails) regDetails.open = false;
      const pwDetails = $('#passwordLoginDetails');
      if (pwDetails) pwDetails.open = true;
      if ($('#loginIdentifier')) $('#loginIdentifier').value = emailCreated;
      if (res.needsEmailConfirm) {
        showToast('Đăng ký thành công! Vui lòng mở Gmail xác nhận rồi đăng nhập.', 'success');
        showAuthError('Tài khoản đã được tạo! Vui lòng mở hộp thư Gmail (kiểm tra cả mục Thư rác / Spam) để bấm link xác nhận, sau đó đăng nhập ở mục mật khẩu phía trên.');
      } else {
        showToast('Đăng ký thành công! Bạn có thể đăng nhập ngay.', 'success');
      }
    });

    // Phone number modal
    $('#checkoutPhoneLink').addEventListener('click', () => openPhoneModal(null, $('#customerPhone').value.trim()));
    $('#ddUpdatePhoneBtn').addEventListener('click', () => { $('#accountDropdown').hidden = true; openPhoneModal(); });
    $('#closePhoneModalBtn').addEventListener('click', closePhoneModal);
    $('#cancelPhoneBtn').addEventListener('click', closePhoneModal);
    $('#phoneModal').addEventListener('click', e => { if (e.target === $('#phoneModal')) closePhoneModal(); });
    $('#phoneForm').addEventListener('submit', async e => {
      e.preventDefault();
      const btn = $('#savePhoneBtn');
      btn.disabled = true;
      const res = await savePhone($('#phoneInput').value);
      btn.disabled = false;
      if (!res.ok) { showAuthError(res.message, 'phoneError'); return; }
      // Already null if the user dismissed the dialog while it was saving, so no order is sent
      const action = state.phoneNextAction;
      closePhoneModal();
      showToast('Đã lưu số điện thoại', 'success');
      runPendingAction(action);
    });

    // Change Password modal
    const closeChangePw = () => { $('#changePwModal').hidden = true; $('#changePwError').hidden = true; $('#changePwForm').reset(); document.body.style.overflow = ''; };
    $('#ddChangePwBtn').addEventListener('click', () => {
      if (!state.currentUser) return;
      $('#accountDropdown').hidden = true;
      $('#changePwError').hidden = true;
      $('#changePwModal').hidden = false;
      document.body.style.overflow = 'hidden';
    });
    $('#closeChangePwBtn').addEventListener('click', closeChangePw);
    $('#cancelChangePwBtn').addEventListener('click', closeChangePw);
    $('#changePwModal').addEventListener('click', e => { if (e.target === $('#changePwModal')) closeChangePw(); });
    $('#changePwForm').addEventListener('submit', async e => {
      e.preventDefault();
      if (!state.currentUser) return;
      const res = await CanteenAuth.changePassword(
        state.currentUser.id,
        $('#cpOldPassword').value,
        $('#cpNewPassword').value,
        $('#cpConfirmPassword').value
      );
      if (!res.ok) { showAuthError(res.message, 'changePwError'); return; }
      closeChangePw();
      showToast('Đổi mật khẩu thành công! (đã mã hóa PBKDF2-SHA256)', 'success');
    });

    $('#accountMenuBtn').addEventListener('click', e => {
      e.stopPropagation();
      const dd = $('#accountDropdown'); dd.hidden = !dd.hidden;
    });
    document.addEventListener('click', e => {
      const wrap = $('#accountMenuWrap');
      if (wrap && !wrap.contains(e.target)) $('#accountDropdown').hidden = true;
    });
    $('#ddGoOrdersBtn').addEventListener('click', () => { $('#accountDropdown').hidden = true; switchView('orders'); });
    $('#ddGoKitchenBtn').addEventListener('click', () => { $('#accountDropdown').hidden = true; setKitchenSubtab('queue'); switchView('kitchen'); });
    $('#ddGoRevenueBtn').addEventListener('click', () => { $('#accountDropdown').hidden = true; switchView('kitchen'); setKitchenSubtab('revenue'); });
    $('#ddGoUsersBtn').addEventListener('click', () => { $('#accountDropdown').hidden = true; switchView('kitchen'); setKitchenSubtab('users'); });
    $('#logoutBtn').addEventListener('click', async () => {
      await CanteenAuth.logoutUser();
      state.currentUser = null;
      state.orders = [];
      state.topupRequests = [];
      $('#accountDropdown').hidden = true;
      updateAuthUI(); updateCartUI(); switchView('home');
      await syncFromSupabase();
      showToast('Đã đăng xuất');
    });

    // Admin Users
    $$('[data-user-role]').forEach(b => b.addEventListener('click', () => {
      state.userRoleFilter = b.dataset.userRole;
      $$('[data-user-role]').forEach(x => x.classList.toggle('active', x === b));
      renderUsersTable();
    }));
    $('#userSearchInput').addEventListener('input', e => { state.userSearch = e.target.value; renderUsersTable(); });
    const closeCreateUser = () => { $('#adminCreateUserModal').hidden = true; $('#adminCreateUserError').hidden = true; document.body.style.overflow = ''; };
    $('#openCreateUserBtn').addEventListener('click', () => { $('#adminCreateUserModal').hidden = false; document.body.style.overflow = 'hidden'; });
    $('#closeCreateUserBtn').addEventListener('click', closeCreateUser);
    $('#cancelCreateUserBtn').addEventListener('click', closeCreateUser);
    $('#adminCreateUserForm').addEventListener('submit', async e => {
      e.preventDefault();
      if (!isAdmin()) return;
      const res = await CanteenAuth.registerUser({
        name: $('#adminNewName').value, email: $('#adminNewEmail').value, phone: $('#adminNewPhone').value,
        studentCode: $('#adminNewCode').value, password: $('#adminNewPassword').value,
        role: $('#adminNewRole').value
      });
      if (!res.ok) { showAuthError(res.message, 'adminCreateUserError'); return; }
      $('#adminCreateUserForm').reset(); closeCreateUser(); renderUsersTable();
      showToast(`Đã tạo tài khoản ${res.user.name}`, 'success');
    });

    // GPS Map & Address search
    $('#getGpsLocationBtn').addEventListener('click', handleGetGPS);
    $('#searchAddressBtn').addEventListener('click', handleSearchAddress);

    // Wallet top-up events
    $('#ddTopupBtn').addEventListener('click', () => { $('#accountDropdown').hidden = true; openTopupModal(); });
    $('#checkoutTopupBtn').addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); openTopupModal(); });
    $('#closeTopupModalBtn').addEventListener('click', closeTopupModal);
    $('#cancelTopupBtn').addEventListener('click', closeTopupModal);
    $$('[data-topup-amt]').forEach(b => b.addEventListener('click', () => {
      $$('[data-topup-amt]').forEach(x => x.classList.toggle('active', x === b));
      $('#topupAmountInput').value = b.dataset.topupAmt;
      if (state.currentUser) {
        $('#topupQrContainer').innerHTML = renderDemoQR(`NAPVI-${state.currentUser.phone}-${b.dataset.topupAmt}`);
      }
    }));
    $('#topupAmountInput').addEventListener('input', () => {
      const val = Number($('#topupAmountInput').value || 0);
      if (state.currentUser && val >= 10000) {
        $('#topupQrContainer').innerHTML = renderDemoQR(`NAPVI-${state.currentUser.phone}-${val}`);
      }
    });
    $('#submitTopupReqBtn').addEventListener('click', async () => {
      if (!state.currentUser) return;
      const amount = Math.floor(Number($('#topupAmountInput').value || 0));
      if (!Number.isFinite(amount) || amount < 10000 || amount > 5000000) {
        showToast('Số tiền nạp phải từ 10.000đ đến 5.000.000đ', 'error');
        return;
      }
      const res = await window.CanteenDB.submitTopupRequest({
        userId: state.currentUser.id,
        userName: state.currentUser.name,
        userPhone: state.currentUser.phone,
        amount,
        note: `NAPVI ${state.currentUser.phone}`
      });
      if (!res.ok) { showToast(res.message || 'Không gửi được yêu cầu nạp ví', 'error'); return; }
      state.topupRequests.unshift(res.request);
      closeTopupModal();
      showToast(`Đã gửi yêu cầu nạp ${formatVND(amount)} — chờ Admin duyệt cộng ví!`, 'success');
    });

    /* Casual deterrent against accidental right-click / F12 view-source (does not replace backend security) */
    document.addEventListener('contextmenu', e => {
      if (e.target.closest('input, textarea, select')) return;
      e.preventDefault();
    });
    document.addEventListener('keydown', e => {
      const k = (e.key || '').toUpperCase();
      if (e.key === 'F12' || (e.ctrlKey && e.shiftKey && (k === 'I' || k === 'J' || k === 'C')) || (e.ctrlKey && k === 'U')) {
        e.preventDefault();
      }
    });

    document.addEventListener('keydown', e => {
      if (e.key !== 'Escape') return;
      if (!$('#authModal').hidden) closeAuthModal();
      else if (!$('#phoneModal').hidden) closePhoneModal();
      else if (!$('#changePwModal').hidden) closeChangePw();
      else if (!$('#topupModal').hidden) closeTopupModal();
      else if (!$('#adminCreateUserModal').hidden) closeCreateUser();
      else if (!$('#orderReviewModal').hidden) closeOrderReviewModal();
      else if (!$('#itemModal').hidden) closeItemModal();
      else if (!$('#qrModal').hidden) closeQRModal();
      else if (!$('#ticketModal').hidden) closeTicketModal();
      else if (!$('#addDishModal').hidden) closeAddDish();
      else if ($('#cartDrawer').classList.contains('open')) closeCart();
    });
  }

  let syncTimer = null;
  function scheduleSyncFromSupabase() {
    if (syncTimer) clearTimeout(syncTimer);
    syncTimer = setTimeout(() => { syncFromSupabase(); }, 350);
  }

  async function syncFromSupabase() {
    if (!window.CanteenDB || !window.CanteenDB.isConnected) return;
    const res = await window.CanteenDB.fetchPublicBootstrap();
    if (res && res.ok) {
      if (Array.isArray(res.dishes) && res.dishes.length > 0) {
        state.dishes = res.dishes;
        saveStorage(STORAGE_KEYS.dishes, state.dishes);
      }
      if (Array.isArray(res.trayDishes) && res.trayDishes.length > 0) {
        res.trayDishes.forEach(td => {
          state.trayStock[td.id] = {
            inStock: td.inStock !== false,
            stockQty: 25,
            customImage: td.customImage || ''
          };
        });
        saveStorage(STORAGE_KEYS.trayStock, state.trayStock);
      }
      if (res.dailyNote) {
        state.dailyNote = res.dailyNote;
        saveStorage(STORAGE_KEYS.dailyNote, state.dailyNote);
      }
      if (res.openStatus) applyOpenStatus(res.openStatus);
      if (Array.isArray(res.reviews)) {
        state.reviews = res.reviews;
        saveStorage(STORAGE_KEYS.reviews, state.reviews);
      }
      if (res.trayStats) {
        state.trayStatsCloud = res.trayStats;
      }
    }

    if (state.currentUser) {
      const [ordersRes, topupRes] = await Promise.all([
        window.CanteenDB.fetchOrders(),
        window.CanteenDB.fetchTopupRequests()
      ]);
      if (ordersRes.ok) state.orders = ordersRes.orders;
      if (topupRes.ok) state.topupRequests = topupRes.requests;
      await CanteenAuth.refreshAllUsers();
      state.currentUser = CanteenAuth.getCurrentUser();
    }

    renderDailyBanner();
    renderShowcaseRating();
    renderMenu();
    renderTrayBuilder();
    updateAuthUI();
    updateCartUI();
    if (state.view === 'orders') renderOrders();
    if (state.view === 'reviews') renderReviewsPage();
    if (state.view === 'kitchen') renderKitchen();
  }

  /* ---------- 5-Compartment Stainless Steel Tray Builder ---------- */
  function getActiveTrayTier() {
    return TRAY_TIERS.find(t => t.id === state.trayTierId) || TRAY_TIERS[0];
  }

  function findTrayDish(id) {
    return TRAY_DISHES.find(d => d.id === id) || null;
  }

  function getTrayStatsForDay(dayMode = 'today') {
    const targetIso = dayMode === 'tomorrow' ? getLocalIsoDate(1) : getLocalIsoDate(0);
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    const peopleSet = new Set();
    let totalTrays = 0;
    let count324 = 0;
    let count374 = 0;
    const dishCounts = {};

    TRAY_DISHES.forEach(d => { dishCounts[d.id] = 0; });

    state.orders.forEach(o => {
      if (o.status === 'cancelled') return;
      let hasTrayForDay = false;
      (o.items || []).forEach(it => {
        if (!it.isTray) return;
        let matches = false;
        if (it.forDateIso) {
          matches = it.forDateIso === targetIso;
        } else if (it.forDate) {
          matches = it.forDate === dayMode;
        } else if (dayMode === 'today') {
          matches = o.createdAt >= startOfToday.getTime();
        }
        if (!matches) return;

        hasTrayForDay = true;
        const qty = Number(it.qty || 1);
        totalTrays += qty;
        if (it.trayTier === 's374') count374 += qty;
        else count324 += qty;

        const ch = it.trayChoices || {};
        (ch.man || []).forEach(id => { dishCounts[id] = (dishCounts[id] || 0) + qty; });
        (ch.rau || []).forEach(id => { dishCounts[id] = (dishCounts[id] || 0) + qty; });
        if (ch.canh) dishCounts[ch.canh] = (dishCounts[ch.canh] || 0) + qty;
      });
      if (hasTrayForDay) {
        const personKey = o.customerPhone || o.customerEmail || o.userId || o.customerName;
        if (personKey) peopleSet.add(personKey);
      }
    });

    return {
      peopleCount: peopleSet.size,
      totalTrays,
      count324,
      count374,
      dishCounts
    };
  }

  function getTodayTrayStats() {
    return getTrayStatsForDay('today');
  }

  function renderTrayStatsBadge() {
    const el = $('#trayLiveStatBadge');
    if (!el) return;
    if (state.trayStatsCloud && !canAccessKitchen()) {
      const c = state.trayStatsCloud;
      el.innerHTML = `Hôm nay: <strong>${Number(c.today_people || 0)}</strong> người · <strong>${Number(c.today_trays || 0)}</strong> suất &nbsp;|&nbsp; Ngày mai: <strong>${Number(c.tomorrow_people || 0)}</strong> người · <strong>${Number(c.tomorrow_trays || 0)}</strong> suất`;
      return;
    }
    const todaySt = getTrayStatsForDay('today');
    const tomorrowSt = getTrayStatsForDay('tomorrow');
    el.innerHTML = `Hôm nay: <strong>${todaySt.peopleCount}</strong> người · <strong>${todaySt.totalTrays}</strong> suất &nbsp;|&nbsp; Ngày mai: <strong>${tomorrowSt.peopleCount}</strong> người · <strong>${tomorrowSt.totalTrays}</strong> suất`;
  }

  function renderTrayBuilder() {
    const tier = getActiveTrayTier();
    if ($('#trayTodayDateShort')) $('#trayTodayDateShort').textContent = `(${getShortDate(0)})`;
    if ($('#trayTomorrowDateShort')) $('#trayTomorrowDateShort').textContent = `(${getShortDate(1)})`;
    $$('[data-tray-day]').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.trayDay === state.trayForDate);
    });
    $$('[data-tray-tier]').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.trayTier === tier.id);
    });

    // Enforce quota when switching down from 4 to 3 meat dishes
    if (state.trayMan.length > tier.manCount) {
      state.trayMan = state.trayMan.slice(0, tier.manCount);
    }

    // Top 3 small compartments (man-0, man-1, man-2)
    [0, 1, 2].forEach(idx => {
      const slotEl = $(`[data-slot="man-${idx}"]`);
      if (!slotEl) return;
      const dish = findTrayDish(state.trayMan[idx]);
      const st = dish ? getTrayStock(dish.id) : null;
      const dImg = dish ? ((st.customImage && isSafeImageUrl(st.customImage)) ? st.customImage : dish.img) : '';
      slotEl.innerHTML = dish
        ? `<img class="slot-dish-img" src="${escapeHTML(dImg)}" alt="${escapeHTML(dish.name)}"><span class="inox-cell-tag">${escapeHTML(dish.name)}</span>`
        : `<span class="inox-empty-label">Món mặn ${idx + 1}<br>+ Chọn</span>`;
    });

    // Extra 4th meat slot (only for 37.400đ tray)
    const man4El = $('#inoxMan4Slot');
    if (man4El) {
      if (tier.manCount >= 4) {
        man4El.hidden = false;
        const d4 = findTrayDish(state.trayMan[3]);
        man4El.classList.toggle('filled', Boolean(d4));
        man4El.innerHTML = d4
          ? `<img src="${escapeHTML(d4.img)}" alt="${escapeHTML(d4.name)}" title="Bấm để bỏ ${escapeHTML(d4.name)}">`
          : `<span class="inox-empty-label" style="font-size:0.62rem;">Mặn 4<br>+</span>`;
      } else {
        man4El.hidden = true;
      }
    }

    // Veg compartment (rau-0)
    const rauEl = $('[data-slot="rau-0"]');
    if (rauEl) {
      const rauDish = findTrayDish(state.trayRau[0]);
      const stR = rauDish ? getTrayStock(rauDish.id) : null;
      const rImg = rauDish ? ((stR.customImage && isSafeImageUrl(stR.customImage)) ? stR.customImage : rauDish.img) : '';
      rauEl.innerHTML = rauDish
        ? `<img class="slot-dish-img" src="${escapeHTML(rImg)}" alt="${escapeHTML(rauDish.name)}"><span class="inox-cell-tag">${escapeHTML(rauDish.name)}</span>`
        : `<span class="inox-empty-label">Món rau<br>+ Chọn</span>`;
    }

    // Soup bowl beside tray (canh-0)
    const soupEl = $('#inoxSoupSlot');
    if (soupEl) {
      const soupDish = findTrayDish(state.trayCanh);
      const stC = soupDish ? getTrayStock(soupDish.id) : null;
      const cImg = soupDish ? ((stC.customImage && isSafeImageUrl(stC.customImage)) ? stC.customImage : soupDish.img) : '';
      soupEl.innerHTML = soupDish
        ? `<img src="${escapeHTML(cImg)}" alt="${escapeHTML(soupDish.name)}"><span class="inox-cell-tag">${escapeHTML(soupDish.name.replace('Canh ', ''))}</span>`
        : `<span class="inox-empty-label">Canh<br>+ Chọn</span>`;
    }

    // Progress pills
    const pMan = $('#progMan');
    const pRau = $('#progRau');
    const pCanh = $('#progCanh');
    pMan.textContent = `Món mặn: ${state.trayMan.length}/${tier.manCount}`;
    pMan.classList.toggle('done', state.trayMan.length === tier.manCount);
    pRau.textContent = `Món rau: ${state.trayRau.length}/${tier.rauCount}`;
    pRau.classList.toggle('done', state.trayRau.length === tier.rauCount);
    pCanh.textContent = `Canh miễn phí: ${state.trayCanh ? 1 : 0}/1`;
    pCanh.classList.toggle('done', Boolean(state.trayCanh));
    $('#pickerManQuota').textContent = `(chọn ${tier.manCount} món)`;

    // Render 3 pan pickers (ONLY Còn hàng / Hết hàng — no numeric counts)
    const renderPan = (d, selected) => {
      const st = getTrayStock(d.id);
      const imgSrc = (st.customImage && isSafeImageUrl(st.customImage)) ? st.customImage : (d.thumb || d.img);
      const stockCls = st.inStock ? '' : 'empty';
      const stockLabel = st.inStock ? 'Còn hàng' : 'Hết hàng';
      return `
        <button type="button" class="pan-btn ${selected ? 'selected' : ''} ${st.inStock ? '' : 'out-of-stock'}" data-pick-dish="${d.id}" ${st.inStock ? '' : 'disabled'}>
          <span class="pan-stock-tag ${stockCls}">${stockLabel}</span>
          ${selected ? '<span class="pan-check">✓</span>' : ''}
          <img src="${escapeHTML(imgSrc)}" alt="${escapeHTML(d.name)}" loading="lazy">
          <strong>${escapeHTML(d.name)}</strong>
          <small>${escapeHTML(d.portion)}</small>
        </button>
      `;
    };

    $('#trayManGrid').innerHTML = TRAY_DISHES.filter(d => d.type === 'man').map(d => renderPan(d, state.trayMan.includes(d.id))).join('');
    $('#trayRauGrid').innerHTML = TRAY_DISHES.filter(d => d.type === 'rau').map(d => renderPan(d, state.trayRau.includes(d.id))).join('');
    $('#trayCanhGrid').innerHTML = TRAY_DISHES.filter(d => d.type === 'canh').map(d => renderPan(d, state.trayCanh === d.id)).join('');

    $$('[data-pick-dish]').forEach(btn => {
      btn.addEventListener('click', () => handlePickTrayDish(btn.dataset.pickDish));
    });

    $('#trayQtyValue').textContent = state.trayQty;
    const dayTag = state.trayForDate === 'tomorrow' ? ` ngày mai (${getShortDate(1)})` : '';
    $('#addTrayToCartBtn').textContent = `Thêm ${state.trayQty > 1 ? state.trayQty + ' suất' : 'suất cơm'}${dayTag} · ${formatVND(tier.price * state.trayQty)}`;
    renderTrayStatsBadge();
  }

  function handlePickTrayDish(dishId) {
    const dish = findTrayDish(dishId);
    if (!dish) return;
    if (!getTrayStock(dishId).inStock) {
      showToast(`"${dish.name}" hiện tạm hết món, bạn chọn món khác nhé!`, 'error');
      return;
    }
    const tier = getActiveTrayTier();

    if (dish.type === 'man') {
      const idx = state.trayMan.indexOf(dishId);
      if (idx !== -1) {
        state.trayMan.splice(idx, 1);
      } else if (state.trayMan.length < tier.manCount) {
        state.trayMan.push(dishId);
      } else {
        showToast(`Suất ${tier.name} chỉ chọn tối đa ${tier.manCount} món mặn. Bấm 1 món trên khay để bỏ bớt trước nhé!`, 'error');
        return;
      }
    } else if (dish.type === 'rau') {
      state.trayRau = state.trayRau[0] === dishId ? [] : [dishId];
    } else if (dish.type === 'canh') {
      state.trayCanh = state.trayCanh === dishId ? '' : dishId;
    }
    renderTrayBuilder();
  }

  function handleAddTrayToCart() {
    const tier = getActiveTrayTier();
    if (state.trayMan.length < tier.manCount) {
      showToast(`Vui lòng chọn đủ ${tier.manCount} món mặn (đang chọn ${state.trayMan.length}/${tier.manCount})`, 'error');
      return;
    }
    if (state.trayRau.length < tier.rauCount) {
      showToast('Vui lòng chọn 1 món rau cho khay cơm nhé!', 'error');
      return;
    }
    const dayIssue = getTrayDayIssue(state.trayForDate === 'tomorrow');
    if (dayIssue) { showToast(dayIssue, 'error'); return; }
    const manNames = state.trayMan.map(id => findTrayDish(id)?.name || id);
    const rauNames = state.trayRau.map(id => findTrayDish(id)?.name || id);
    const canhName = state.trayCanh ? (findTrayDish(state.trayCanh)?.name || '') : 'Không lấy canh';
    const summary = `Mặn: ${manNames.join(', ')} · Rau: ${rauNames.join(', ')} · Canh: ${canhName}`;
    const forDate = state.trayForDate === 'tomorrow' ? 'tomorrow' : 'today';
    const forDateIso = forDate === 'tomorrow' ? getLocalIsoDate(1) : getLocalIsoDate(0);
    const forDateLabel = forDate === 'tomorrow' ? getShortDate(1) : getShortDate(0);
    const key = `tray_${tier.id}_${forDate}__${state.trayMan.slice().sort().join(',')}__${state.trayRau.join(',')}__${state.trayCanh}`;

    addToCart({
      key,
      dishId: `tray_${tier.id}`,
      name: `Khay cơm ${tier.name}`,
      group: 'food',
      isTray: true,
      forDate,
      forDateIso,
      forDateLabel,
      trayTier: tier.id,
      trayChoices: { man: [...state.trayMan], rau: [...state.trayRau], canh: state.trayCanh },
      unitPrice: tier.price,
      qty: state.trayQty,
      summary,
      art: 'com-tam',
      customImage: findTrayDish(state.trayMan[0])?.img || ''
    });
    state.trayQty = 1;
    renderTrayBuilder();
  }

  function renderPrepDashboard() {
    const isTomorrow = state.prepDay === 'tomorrow';
    $$('[data-prep-day]').forEach(btn => btn.classList.toggle('active', btn.dataset.prepDay === state.prepDay));
    const labelEl = $('#prepDateLabel');
    if (labelEl) {
      labelEl.textContent = isTomorrow ? `Ngày mai ${getShortDate(1)} — Đặt trước` : `Hôm nay ${getShortDate(0)}`;
    }
    const st = getTrayStatsForDay(state.prepDay);
    const buf = Number(state.prepBufferPct || 0);
    const factor = 1 + buf / 100;
    const suggestTotal = Math.ceil(st.totalTrays * factor);
    const headEl = $('#prepTableHeading');
    if (headEl) {
      headEl.textContent = isTomorrow
        ? `Chi tiết từng món khách đặt trước cho ngày mai (${getShortDate(1)})`
        : `Chi tiết từng món khách đã đặt hôm nay (${getShortDate(0)})`;
    }
    const colHead = $('#prepColOrderedHead');
    if (colHead) colHead.textContent = isTomorrow ? 'Đặt cho ngày mai' : 'Đã đặt hôm nay';

    $('#prepKpis').innerHTML = `
      <div class="kpi-card"><div class="kpi-label">${isTomorrow ? 'Người đặt cơm ngày mai' : 'Người đặt cơm hôm nay'}</div><div class="kpi-value accent">${st.peopleCount} người</div></div>
      <div class="kpi-card"><div class="kpi-label">${isTomorrow ? 'Tổng suất đặt trước' : 'Tổng số suất hôm nay'}</div><div class="kpi-value green">${st.totalTrays} suất</div></div>
      <div class="kpi-card"><div class="kpi-label">Suất 32,4k / Suất 37,4k</div><div class="kpi-value blue">${st.count324} / ${st.count374}</div></div>
      <div class="kpi-card"><div class="kpi-label">Gợi ý chuẩn bị (+${buf}%)</div><div class="kpi-value amber">~${suggestTotal} suất</div></div>
    `;

    const maxCount = Math.max(...Object.values(st.dishCounts), 1);
    const rows = TRAY_DISHES
      .map(d => ({ ...d, count: st.dishCounts[d.id] || 0 }))
      .sort((a, b) => b.count - a.count);

    $('#prepTableBody').innerHTML = rows.map(r => {
      const suggest = r.count > 0 ? Math.ceil(r.count * factor) : 0;
      const typeLabel = r.type === 'man' ? 'Món mặn' : (r.type === 'rau' ? 'Món rau' : 'Canh');
      const badgeCls = r.type === 'man' ? 'role-admin' : (r.type === 'rau' ? 'role-customer' : 'role-staff');
      return `
        <tr>
          <td><div class="inv-dish-cell"><div class="inv-thumb"><img src="${escapeHTML(r.thumb || r.img)}" alt="${escapeHTML(r.name)}" style="width:100%;height:100%;object-fit:contain;"></div><strong>${escapeHTML(r.name)}</strong></div></td>
          <td><span class="role-badge ${badgeCls}">${typeLabel}</span></td>
          <td><strong>${r.count}</strong> phần</td>
          <td><strong class="text-accent">${suggest} phần</strong></td>
          <td style="min-width:140px;"><div class="bd-track"><div class="bd-fill ${r.type === 'rau' ? 'gold' : (r.type === 'canh' ? 'blue' : '')}" style="width:${r.count / maxCount * 100}%"></div></div></td>
        </tr>
      `;
    }).join('');
  }

  function bindTrayEvents() {
    $$('[data-tray-day]').forEach(btn => btn.addEventListener('click', () => {
      state.trayForDate = btn.dataset.trayDay;
      renderTrayBuilder();
    }));

    $$('[data-prep-day]').forEach(btn => btn.addEventListener('click', () => {
      state.prepDay = btn.dataset.prepDay;
      renderPrepDashboard();
    }));

    $$('[data-tray-tier]').forEach(btn => btn.addEventListener('click', () => {
      state.trayTierId = btn.dataset.trayTier;
      renderTrayBuilder();
    }));

    $$('#inoxTray [data-slot], #inoxSoupSlot').forEach(slotEl => {
      slotEl.addEventListener('click', () => {
        const s = slotEl.dataset.slot;
        if (s.startsWith('man-')) {
          const idx = Number(s.split('-')[1]);
          if (state.trayMan[idx]) { state.trayMan.splice(idx, 1); renderTrayBuilder(); }
        } else if (s === 'rau-0' && state.trayRau.length) {
          state.trayRau = []; renderTrayBuilder();
        } else if (s === 'canh-0' && state.trayCanh) {
          state.trayCanh = ''; renderTrayBuilder();
        }
      });
    });

    $('#trayQuickFillBtn').addEventListener('click', () => {
      const tier = getActiveTrayTier();
      const poolMan = TRAY_DISHES.filter(d => d.type === 'man').map(d => d.id);
      state.trayMan = poolMan.sort(() => 0.5 - Math.random()).slice(0, tier.manCount);
      const poolRau = TRAY_DISHES.filter(d => d.type === 'rau').map(d => d.id);
      state.trayRau = [poolRau[Math.floor(Math.random() * poolRau.length)]];
      const poolCanh = TRAY_DISHES.filter(d => d.type === 'canh').map(d => d.id);
      state.trayCanh = poolCanh[Math.floor(Math.random() * poolCanh.length)];
      renderTrayBuilder();
      showToast('Đã xếp gợi ý nhanh vào khay cơm!', 'success');
    });

    $('#trayClearBtn').addEventListener('click', () => {
      state.trayMan = []; state.trayRau = []; state.trayCanh = '';
      renderTrayBuilder();
    });

    $('#trayQtyMinus').addEventListener('click', () => {
      if (state.trayQty > 1) { state.trayQty--; renderTrayBuilder(); }
    });
    $('#trayQtyPlus').addEventListener('click', () => {
      state.trayQty++; renderTrayBuilder();
    });
    $('#addTrayToCartBtn').addEventListener('click', handleAddTrayToCart);

    $('#prepBufferSelect').addEventListener('change', e => {
      state.prepBufferPct = Number(e.target.value || 0);
      renderPrepDashboard();
    });
  }

  async function init() {
    state.orders = [];
    state.topupRequests = [];
    // start-view.js found a stored login: open on the menu unless it turns out to be expired
    const expectSignedIn = document.documentElement.classList.contains('maybe-signed-in');
    if (expectSignedIn) switchView('menu');
    document.documentElement.classList.remove('maybe-signed-in');
    if (getServiceOffset() === 1) state.trayForDate = 'tomorrow';
    initLocationSelectors();
    renderSlotControls();
    renderDailyBanner();
    renderShowcaseRating();
    renderCombos();
    renderTrayBuilder();
    renderFilterChips();
    renderMenu();
    updateAuthUI();
    updateCartUI();
    bindEvents();
    bindTrayEvents();
    restoreCheckoutDraft();

    // Initialize real Supabase Auth session & live Realtime sync
    state.currentUser = await CanteenAuth.initSession();
    if (expectSignedIn && !state.currentUser && state.view === 'menu') switchView('home');
    updateAuthUI();
    updateCartUI();
    handleGoogleReturn();
    CanteenAuth.onAuthChange(user => {
      state.currentUser = user;
      updateAuthUI();
      updateCartUI();
      scheduleSyncFromSupabase();
    });
    await syncFromSupabase();
    if (window.CanteenDB && window.CanteenDB.isConnected) {
      window.CanteenDB.subscribeAll(() => { scheduleSyncFromSupabase(); });
    }
  }

  init();
})();
