/* ============================================================
   CTECH CANTEEN — Live Supabase Cloud Database Client
   Project: ctech-canteen (ap-southeast-1, PostgreSQL 17 + RLS)
   Only the public publishable key is used here — NEVER service_role.
   ============================================================ */

(() => {
  'use strict';

  const SUPABASE_URL = 'https://aqrqbdccaeynjovicjzi.supabase.co';
  const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_kvjue5RLqsx57L-6ML8cqw_bCM0rILQ';

  const client = (window.supabase && typeof window.supabase.createClient === 'function')
    ? window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY)
    : null;

  function mapDishFromDB(row) {
    return {
      id: row.id,
      name: row.name,
      group: row.item_group || 'food',
      category: row.category,
      stall: row.stall,
      price: Number(row.price || 0),
      prepTime: Number(row.prep_time || 4),
      rating: Number(row.rating || 4.8),
      orders: Number(row.sold_count || 0),
      art: row.art_key || 'com-tam',
      customImage: row.image_url || '',
      optionSet: row.option_set || (row.item_group === 'drink' ? 'drink' : 'rice'),
      badges: Array.isArray(row.badges) ? row.badges : [],
      isDailySpecial: Boolean(row.is_daily_special),
      inStock: Boolean(row.in_stock),
      desc: row.description || ''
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

  async function fetchPublicBootstrap() {
    if (!client) return { ok: false, reason: 'sdk_missing' };
    try {
      const [dishesRes, noteRes, reviewsRes] = await Promise.all([
        client.from('canteen_dishes').select('*').order('sold_count', { ascending: false }),
        client.from('canteen_daily_notes').select('note_text, updated_at').eq('id', 1).maybeSingle(),
        client.from('canteen_reviews').select('*').order('created_at', { ascending: false }).limit(100)
      ]);

      if (dishesRes.error) throw dishesRes.error;
      return {
        ok: true,
        dishes: (dishesRes.data || []).map(mapDishFromDB),
        dailyNote: noteRes.data ? noteRes.data.note_text : null,
        reviews: (reviewsRes.data || []).map(mapReviewFromDB)
      };
    } catch (err) {
      return { ok: false, error: err };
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

  function subscribePublicMenu(onChange) {
    if (!client || typeof onChange !== 'function') return null;
    try {
      return client
        .channel('canteen-public-sync')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'canteen_dishes' }, () => onChange('dishes'))
        .on('postgres_changes', { event: '*', schema: 'public', table: 'canteen_daily_notes' }, () => onChange('dailyNote'))
        .on('postgres_changes', { event: '*', schema: 'public', table: 'canteen_reviews' }, () => onChange('reviews'))
        .subscribe();
    } catch {
      return null;
    }
  }

  window.CanteenDB = {
    url: SUPABASE_URL,
    client,
    isConnected: Boolean(client),
    fetchPublicBootstrap,
    checkDuplicateCloud,
    subscribePublicMenu
  };
})();
