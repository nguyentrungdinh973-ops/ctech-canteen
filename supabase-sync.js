/* ============================================================
   CTECH CANTEEN — Full Live Supabase Cloud Client & Realtime Sync
   Project: ctech-canteen (ap-southeast-1, PostgreSQL 17 + RLS)
   Only the public publishable key is used here — NEVER service_role.
   ============================================================ */

(() => {
  'use strict';

  const SUPABASE_URL = 'https://aqrqbdccaeynjovicjzi.supabase.co';
  const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_kvjue5RLqsx57L-6ML8cqw_bCM0rILQ';
  const MEDIA_BUCKET = 'canteen-media';

  const client = (window.supabase && typeof window.supabase.createClient === 'function')
    ? window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: true
        }
      })
    : null;

  function createEphemeralClient() {
    if (!window.supabase || typeof window.supabase.createClient !== 'function') return null;
    return window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
        storageKey: 'ctech_ephemeral_signup'
      }
    });
  }

  /* ---------- Row Mappers ---------- */
  function mapDishFromDB(row) {
    return {
      id: row.id,
      name: row.name,
      group: row.item_group || 'food',
      category: row.category || 'com-bun',
      stall: row.stall || 'q1',
      price: Number(row.price || 0),
      prepTime: Number(row.prep_time || 4),
      rating: Number(row.rating || 4.8),
      orders: Number(row.sold_count || 0),
      art: row.art_key || (row.item_group === 'drink' ? 'tra-thai' : 'com-tam'),
      customImage: row.image_url || '',
      optionSet: row.option_set || (row.item_group === 'drink' ? 'drink' : 'rice'),
      badges: Array.isArray(row.badges) ? row.badges : [],
      isDailySpecial: Boolean(row.is_daily_special),
      inStock: Boolean(row.in_stock),
      stockQty: typeof row.stock_qty === 'number' ? Math.max(0, row.stock_qty) : 30,
      desc: row.description || ''
    };
  }

  function mapTrayDishFromDB(row) {
    return {
      id: row.id,
      type: row.dish_type,
      name: row.name,
      portion: row.portion || '1 phần',
      img: row.img_url || '',
      thumb: row.thumb_url || '',
      customImage: row.custom_image_url || '',
      inStock: row.in_stock !== false,
      sortOrder: Number(row.sort_order || 0)
    };
  }

  function mapOrderFromDB(row) {
    return {
      id: row.id,
      code: row.order_code,
      createdAt: row.created_at ? new Date(row.created_at).getTime() : Date.now(),
      userId: row.user_id,
      customerName: row.customer_name,
      customerEmail: row.customer_email || '',
      customerPhone: row.customer_phone || '',
      customerCode: row.customer_code || '',
      deliveryMode: row.delivery_mode,
      building: row.building || '',
      floor: row.floor || '',
      room: row.room || '',
      outsideAddress: row.outside_address || '',
      shipTierLabel: row.ship_tier_label || '',
      distanceKm: row.distance_km !== null && row.distance_km !== undefined ? Number(row.distance_km) : null,
      customerLat: row.customer_lat !== null && row.customer_lat !== undefined ? Number(row.customer_lat) : null,
      customerLng: row.customer_lng !== null && row.customer_lng !== undefined ? Number(row.customer_lng) : null,
      mapsUrl: row.maps_url || '',
      pickupSlot: row.pickup_slot || 'Giao / Nhận ngay (~10 phút)',
      paymentMethod: row.payment_method,
      note: row.note || '',
      status: row.status || 'pending',
      reviewed: Boolean(row.reviewed),
      items: Array.isArray(row.items) ? row.items : [],
      subtotal: Number(row.subtotal || 0),
      discount: Number(row.discount || 0),
      promoCode: row.promo_code || '',
      deliveryFee: Number(row.delivery_fee || 0),
      total: Number(row.total || 0),
      forDate: row.for_date || 'today',
      forDateIso: row.for_date_iso || '',
      forDateLabel: row.for_date_label || ''
    };
  }

  function mapReviewFromDB(row) {
    return {
      id: row.id,
      userId: row.user_id,
      userName: row.user_name,
      dishId: row.dish_id || 'service',
      dishName: row.dish_name,
      orderCode: row.order_code || '',
      rating: Number(row.rating || 5),
      comment: row.comment,
      createdAt: row.created_at ? new Date(row.created_at).getTime() : Date.now()
    };
  }

  function mapProfileFromDB(row) {
    if (!row) return null;
    return {
      id: row.id,
      name: row.full_name,
      email: row.email,
      phone: row.phone || '', // Google accounts start without one
      studentCode: row.student_code || '',
      role: row.role || 'customer',
      walletBalance: Number(row.wallet_balance || 0),
      active: row.is_active !== false,
      createdAt: row.created_at ? new Date(row.created_at).getTime() : Date.now()
    };
  }

  function mapTopupFromDB(row) {
    return {
      id: row.id,
      userId: row.user_id,
      userName: row.user_name || '',
      userPhone: row.user_phone || '',
      amount: Number(row.amount || 0),
      note: row.transfer_note || '',
      status: row.status || 'pending',
      createdAt: row.created_at ? new Date(row.created_at).getTime() : Date.now()
    };
  }

  /* ---------- Public Data Fetch ---------- */
  async function fetchPublicBootstrap() {
    if (!client) return { ok: false, reason: 'sdk_missing' };
    try {
      const [dishesRes, trayRes, noteRes, reviewsRes, statsRes] = await Promise.all([
        client.from('canteen_dishes').select('*').order('sold_count', { ascending: false }),
        client.from('canteen_tray_dishes').select('*').order('sort_order', { ascending: true }),
        client.from('canteen_daily_notes').select('*').eq('id', 1).maybeSingle(),
        client.from('canteen_reviews').select('*').order('created_at', { ascending: false }).limit(100),
        client.rpc('canteen_get_tray_stats')
      ]);

      if (dishesRes.error) throw dishesRes.error;
      return {
        ok: true,
        dishes: (dishesRes.data || []).map(mapDishFromDB),
        trayDishes: (trayRes.data || []).map(mapTrayDishFromDB),
        dailyNote: noteRes.data ? noteRes.data.note_text : null,
        openStatus: noteRes.data ? mapOpenStatus(noteRes.data) : null,
        reviews: (reviewsRes.data || []).map(mapReviewFromDB),
        trayStats: statsRes.data || null
      };
    } catch (err) {
      return { ok: false, error: err };
    }
  }

  async function fetchTrayStatsCloud() {
    if (!client) return null;
    const { data, error } = await client.rpc('canteen_get_tray_stats');
    if (error || !data) return null;
    return data;
  }

  async function resolveLoginEmail(phone) {
    if (!client) return null;
    try {
      const { data, error } = await client.rpc('canteen_resolve_login_email', { p_phone: phone || '' });
      if (error || !data) return null;
      return String(data).trim().toLowerCase();
    } catch {
      return null;
    }
  }

  async function checkDuplicateCloud(email, phone) {
    if (!client) return null;
    try {
      const { data, error } = await client.rpc('canteen_check_duplicate', {
        p_email: email || '',
        p_phone: phone || ''
      });
      if (error || !data) return null;
      return {
        emailTaken: Boolean(data.email_taken),
        phoneTaken: Boolean(data.phone_taken)
      };
    } catch {
      return null;
    }
  }

  // Without this check a disabled provider strands the user on a raw JSON error page
  async function isGoogleEnabled() {
    try {
      const res = await fetch(`${SUPABASE_URL}/auth/v1/settings`, { headers: { apikey: SUPABASE_PUBLISHABLE_KEY } });
      const settings = await res.json();
      return settings?.external?.google !== false;
    } catch {
      return true;
    }
  }

  /* ---------- Storage Upload (Compressed Image -> Supabase Bucket) ---------- */
  async function uploadDishPhoto(dataUrlOrBlob, prefix = 'dish') {
    if (!client) return { ok: false, message: 'Chưa kết nối Supabase.' };
    try {
      let blob = dataUrlOrBlob;
      if (typeof dataUrlOrBlob === 'string' && dataUrlOrBlob.startsWith('data:image/')) {
        const res = await fetch(dataUrlOrBlob);
        blob = await res.blob();
      }
      if (!blob || !(blob instanceof Blob)) {
        return { ok: false, message: 'Dữ liệu ảnh không hợp lệ.' };
      }
      const ext = (blob.type === 'image/png') ? 'png' : (blob.type === 'image/webp' ? 'webp' : 'jpg');
      const safePrefix = String(prefix).replace(/[^a-z0-9_-]/gi, '_').slice(0, 32);
      const path = `${safePrefix}/${Date.now()}_${Math.random().toString(36).slice(2, 8)}.${ext}`;

      const { error: upErr } = await client.storage
        .from(MEDIA_BUCKET)
        .upload(path, blob, { contentType: blob.type || 'image/jpeg', upsert: true });
      if (upErr) throw upErr;

      const { data } = client.storage.from(MEDIA_BUCKET).getPublicUrl(path);
      return { ok: true, url: data.publicUrl, path };
    } catch (err) {
      return { ok: false, message: err?.message || 'Tải ảnh lên Supabase thất bại.' };
    }
  }

  /* ---------- Dishes & Tray Dishes Mutations (Staff / Admin) ---------- */
  async function upsertDish(dish) {
    if (!client) return { ok: false, message: 'Chưa kết nối Supabase.' };
    const row = {
      id: dish.id,
      name: dish.name,
      item_group: dish.group,
      category: dish.category,
      stall: dish.stall,
      price: Math.round(Number(dish.price || 0)),
      prep_time: Math.max(1, Math.min(60, Math.round(Number(dish.prepTime || 4)))),
      rating: Number(dish.rating || 5.0),
      description: dish.desc || '',
      art_key: dish.art || 'com-tam',
      image_url: dish.customImage || '',
      option_set: dish.optionSet || (dish.group === 'drink' ? 'drink' : 'rice'),
      badges: Array.isArray(dish.badges) ? dish.badges : [],
      is_daily_special: Boolean(dish.isDailySpecial),
      in_stock: Boolean(dish.inStock),
      stock_qty: Math.max(0, Math.min(999, Math.floor(Number(dish.stockQty ?? 30)))),
      sold_count: Math.max(0, Math.floor(Number(dish.orders || 0))),
      updated_at: new Date().toISOString()
    };
    const { data, error } = await client.from('canteen_dishes').upsert(row).select('*').single();
    if (error) return { ok: false, message: error.message };
    return { ok: true, dish: mapDishFromDB(data) };
  }

  async function updateDishFields(id, patch) {
    if (!client) return { ok: false, message: 'Chưa kết nối Supabase.' };
    const row = { updated_at: new Date().toISOString() };
    if (patch.inStock !== undefined) row.in_stock = Boolean(patch.inStock);
    if (patch.isDailySpecial !== undefined) row.is_daily_special = Boolean(patch.isDailySpecial);
    if (patch.stockQty !== undefined) row.stock_qty = Math.max(0, Math.min(999, Math.floor(Number(patch.stockQty) || 0)));
    if (patch.customImage !== undefined) row.image_url = patch.customImage || '';
    if (patch.price !== undefined) row.price = Math.round(Number(patch.price));
    const { data, error } = await client.from('canteen_dishes').update(row).eq('id', id).select('*').single();
    if (error) return { ok: false, message: error.message };
    return { ok: true, dish: mapDishFromDB(data) };
  }

  async function deleteDish(id) {
    if (!client) return { ok: false, message: 'Chưa kết nối Supabase.' };
    const { error } = await client.from('canteen_dishes').delete().eq('id', id);
    if (error) return { ok: false, message: error.message };
    return { ok: true };
  }

  async function updateTrayDishFields(id, patch) {
    if (!client) return { ok: false, message: 'Chưa kết nối Supabase.' };
    const row = { updated_at: new Date().toISOString() };
    if (patch.inStock !== undefined) row.in_stock = Boolean(patch.inStock);
    if (patch.customImage !== undefined) row.custom_image_url = patch.customImage || '';
    const { data, error } = await client.from('canteen_tray_dishes').update(row).eq('id', id).select('*').single();
    if (error) return { ok: false, message: error.message };
    return { ok: true, trayDish: mapTrayDishFromDB(data) };
  }

  async function saveDailyNote(noteText, userId) {
    if (!client) return { ok: false, message: 'Chưa kết nối Supabase.' };
    const { error } = await client.from('canteen_daily_notes').upsert({
      id: 1,
      note_text: noteText,
      updated_by: userId || null,
      updated_at: new Date().toISOString()
    });
    if (error) return { ok: false, message: error.message };
    return { ok: true };
  }

  /* ---------- Open / closed for one day ---------- */
  function mapOpenStatus(row) {
    return { mode: row.open_override || null, date: row.open_override_date || null };
  }

  // Returns null when the request fails, so the caller keeps what it already knows
  async function fetchOpenStatus() {
    if (!client) return null;
    const { data } = await client.from('canteen_daily_notes').select('*').eq('id', 1).maybeSingle();
    return data ? mapOpenStatus(data) : null;
  }

  async function saveOpenStatusCloud(mode, date, userId) {
    if (!client) return { ok: false, message: 'Chưa kết nối Supabase.' };
    const { data, error } = await client
      .from('canteen_daily_notes')
      .update({ open_override: mode, open_override_date: mode ? date : null, updated_by: userId, updated_at: new Date().toISOString() })
      .eq('id', 1)
      .select('*')
      .single();
    if (error) return { ok: false, message: 'Chưa lưu được trạng thái đóng / mở cửa. Vui lòng thử lại.' };
    return { ok: true, openStatus: mapOpenStatus(data) };
  }

  /* ---------- Orders ---------- */
  async function fetchOrders() {
    if (!client) return { ok: false, orders: [] };
    const { data, error } = await client
      .from('canteen_orders')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(200);
    if (error) return { ok: false, orders: [], message: error.message };
    return { ok: true, orders: (data || []).map(mapOrderFromDB) };
  }

  async function placeOrderCloud(payload) {
    if (!client) return { ok: false, message: 'Chưa kết nối Supabase.' };
    const { data, error } = await client.rpc('canteen_place_order', { p_payload: payload });
    if (error) return { ok: false, message: error.message };
    return { ok: true, order: mapOrderFromDB(data) };
  }

  async function updateOrderStatusCloud(orderCode, nextStatus) {
    if (!client) return { ok: false, message: 'Chưa kết nối Supabase.' };
    const { data, error } = await client
      .from('canteen_orders')
      .update({ status: nextStatus })
      .eq('order_code', orderCode)
      .select('*')
      .single();
    if (error) return { ok: false, message: error.message };
    return { ok: true, order: mapOrderFromDB(data) };
  }

  async function confirmOrderReceivedCloud(orderCode) {
    if (!client) return { ok: false, message: 'Chưa kết nối Supabase.' };
    const { data, error } = await client.rpc('canteen_confirm_order_received', { p_order_code: orderCode });
    if (error) return { ok: false, message: error.message };
    return { ok: true, order: mapOrderFromDB(data) };
  }

  /* ---------- Reviews ---------- */
  async function submitReviewCloud({ dishId, dishName, orderCode = '', rating, comment }) {
    if (!client) return { ok: false, message: 'Chưa kết nối Supabase.' };
    const { data, error } = await client.rpc('canteen_submit_review', {
      p_dish_id: dishId || 'service',
      p_dish_name: dishName || 'CTECH Canteen',
      p_order_code: orderCode || '',
      p_rating: Number(rating || 5),
      p_comment: comment
    });
    if (error) return { ok: false, message: error.message };
    return { ok: true, review: mapReviewFromDB(data) };
  }

  async function deleteReviewCloud(reviewId) {
    if (!client) return { ok: false, message: 'Chưa kết nối Supabase.' };
    const { error } = await client.from('canteen_reviews').delete().eq('id', reviewId);
    if (error) return { ok: false, message: error.message };
    return { ok: true };
  }

  /* ---------- Wallet Top-Up Requests ---------- */
  async function fetchTopupRequests() {
    if (!client) return { ok: false, requests: [] };
    const { data, error } = await client
      .from('canteen_topup_requests')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(100);
    if (error) return { ok: false, requests: [], message: error.message };
    return { ok: true, requests: (data || []).map(mapTopupFromDB) };
  }

  async function submitTopupRequest({ userId, userName, userPhone, amount, note }) {
    if (!client) return { ok: false, message: 'Chưa kết nối Supabase.' };
    const { data, error } = await client
      .from('canteen_topup_requests')
      .insert({
        user_id: userId,
        user_name: userName || '',
        user_phone: userPhone || '',
        amount: Math.round(Number(amount || 0)),
        transfer_note: note,
        status: 'pending'
      })
      .select('*')
      .single();
    if (error) return { ok: false, message: error.message };
    return { ok: true, request: mapTopupFromDB(data) };
  }

  async function approveTopupCloud(reqId) {
    if (!client) return { ok: false, message: 'Chưa kết nối Supabase.' };
    const { data, error } = await client.rpc('canteen_approve_topup', { p_req_id: reqId });
    if (error) return { ok: false, message: error.message };
    return { ok: true, newBalance: data?.new_balance };
  }

  async function rejectTopupCloud(reqId) {
    if (!client) return { ok: false, message: 'Chưa kết nối Supabase.' };
    const { error } = await client.rpc('canteen_admin_reject_topup', { p_req_id: reqId });
    if (error) return { ok: false, message: error.message };
    return { ok: true };
  }

  async function adminAdjustWalletCloud(targetUserId, delta) {
    if (!client) return { ok: false, message: 'Chưa kết nối Supabase.' };
    const { data, error } = await client.rpc('canteen_admin_adjust_wallet', {
      p_target_user_id: targetUserId,
      p_delta: Math.round(Number(delta || 0))
    });
    if (error) return { ok: false, message: error.message };
    return { ok: true, newBalance: data?.new_balance };
  }

  /* ---------- Profiles (Self & Admin) ---------- */
  // Returns null when the profile does not exist, undefined when the request failed
  async function fetchProfileById(userId) {
    if (!client || !userId) return null;
    const { data, error } = await client
      .from('canteen_profiles')
      .select('*')
      .eq('id', userId)
      .maybeSingle();
    if (error) return undefined;
    return mapProfileFromDB(data);
  }

  // The sign-up trigger creates profiles; this covers accounts that existed in Auth before the canteen did
  async function ensureProfileCloud(user) {
    if ((await fetchProfileById(user.id)) !== null) return;
    const meta = user.user_metadata || {};
    const fullName = String(meta.full_name || meta.name || '').trim().slice(0, 80);
    await client.from('canteen_profiles').insert({
      id: user.id,
      full_name: fullName.length >= 2 ? fullName : 'Khách hàng',
      email: user.email,
      role: 'customer',
      wallet_balance: 0,
      is_active: true
    });
  }

  async function updateMyPhoneCloud(phone) {
    if (!client) return { ok: false, message: 'Chưa kết nối Supabase.' };
    const { data, error } = await client.rpc('canteen_update_my_phone', { p_phone: phone });
    if (error) {
      // P0001 = message raised on purpose by the SQL function, already in Vietnamese
      return { ok: false, message: error.code === 'P0001' ? error.message : 'Chưa lưu được số điện thoại. Vui lòng thử lại.' };
    }
    return { ok: true, user: mapProfileFromDB(data) };
  }

  async function fetchAllProfiles() {
    if (!client) return { ok: false, users: [] };
    const { data, error } = await client
      .from('canteen_profiles')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) return { ok: false, users: [], message: error.message };
    return { ok: true, users: (data || []).map(mapProfileFromDB) };
  }

  async function updateProfileRoleCloud(userId, nextRole) {
    if (!client) return { ok: false, message: 'Chưa kết nối Supabase.' };
    const { data, error } = await client
      .from('canteen_profiles')
      .update({ role: nextRole })
      .eq('id', userId)
      .select('*')
      .single();
    if (error) return { ok: false, message: error.message };
    return { ok: true, user: mapProfileFromDB(data) };
  }

  async function toggleProfileActiveCloud(userId, nextActive) {
    if (!client) return { ok: false, message: 'Chưa kết nối Supabase.' };
    const { data, error } = await client
      .from('canteen_profiles')
      .update({ is_active: Boolean(nextActive) })
      .eq('id', userId)
      .select('*')
      .single();
    if (error) return { ok: false, message: error.message };
    return { ok: true, user: mapProfileFromDB(data) };
  }

  /* ---------- Realtime Subscriptions ---------- */
  let activeChannel = null;
  function subscribeAll(onChange) {
    if (!client || typeof onChange !== 'function') return null;
    try {
      if (activeChannel) {
        client.removeChannel(activeChannel);
        activeChannel = null;
      }
      activeChannel = client
        .channel('canteen-live-sync')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'canteen_dishes' }, () => onChange('dishes'))
        .on('postgres_changes', { event: '*', schema: 'public', table: 'canteen_tray_dishes' }, () => onChange('trayDishes'))
        .on('postgres_changes', { event: '*', schema: 'public', table: 'canteen_daily_notes' }, () => onChange('dailyNote'))
        .on('postgres_changes', { event: '*', schema: 'public', table: 'canteen_orders' }, () => onChange('orders'))
        .on('postgres_changes', { event: '*', schema: 'public', table: 'canteen_reviews' }, () => onChange('reviews'))
        .on('postgres_changes', { event: '*', schema: 'public', table: 'canteen_topup_requests' }, () => onChange('topup'))
        .on('postgres_changes', { event: '*', schema: 'public', table: 'canteen_profiles' }, () => onChange('profiles'))
        .subscribe();
      return activeChannel;
    } catch {
      return null;
    }
  }

  window.CanteenDB = {
    url: SUPABASE_URL,
    client,
    createEphemeralClient,
    isConnected: Boolean(client),
    mapDishFromDB,
    mapTrayDishFromDB,
    mapOrderFromDB,
    mapReviewFromDB,
    mapProfileFromDB,
    mapTopupFromDB,
    fetchPublicBootstrap,
    fetchTrayStatsCloud,
    resolveLoginEmail,
    checkDuplicateCloud,
    isGoogleEnabled,
    uploadDishPhoto,
    upsertDish,
    updateDishFields,
    deleteDish,
    updateTrayDishFields,
    saveDailyNote,
    fetchOpenStatus,
    saveOpenStatusCloud,
    fetchOrders,
    placeOrderCloud,
    updateOrderStatusCloud,
    confirmOrderReceivedCloud,
    submitReviewCloud,
    deleteReviewCloud,
    fetchTopupRequests,
    submitTopupRequest,
    approveTopupCloud,
    rejectTopupCloud,
    adminAdjustWalletCloud,
    fetchProfileById,
    ensureProfileCloud,
    updateMyPhoneCloud,
    fetchAllProfiles,
    updateProfileRoleCloud,
    toggleProfileActiveCloud,
    subscribeAll
  };
})();
