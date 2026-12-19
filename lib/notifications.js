import { createClient } from '@supabase/supabase-js';

function getSupabase() {
  const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  return createClient(url, key);
}

// ADMIN: bildirishnoma yuborish, ro'yxat olish, o'chirish
export async function handleAdminNotifications(req, res) {
  const supabase = getSupabase();
  const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
  const action = body.action || req.query?.action;

  // 1. Ro'yxat
  if (action === 'list_notifications') {
    const { data, error } = await supabase
      .from('notifications')
      .select('id, user_id, category, title, body, priority, action_url, metadata, is_read, read_at, created_at')
      .order('created_at', { ascending: false })
      .limit(100);

    if (error) return res.status(500).json({ ok: false, error: error.message });
    return res.status(200).json({ ok: true, notifications: data || [] });
  }

  // 2. Yaratish / yuborish
  if (action === 'create_notification') {
    const title = String(body.title || '').trim();
    const text = String(body.body || body.message || '').trim();
    const category = String(body.category || body.type || 'system').trim();
    const priority = String(body.priority || 'normal').trim();
    const actionUrl = body.action_url || null;
    const targetUserId = body.user_id || null;

    if (!title || !text) {
      return res.status(400).json({ ok: false, error: 'Sarlavha va matn majburiy' });
    }

    if (targetUserId) {
      const { data, error } = await supabase
        .from('notifications')
        .insert([{
          user_id: targetUserId,
          category,
          title,
          body: text,
          priority,
          action_url: actionUrl,
          is_read: false
        }])
        .select()
        .single();

      if (error) return res.status(500).json({ ok: false, error: error.message });
      return res.status(200).json({ ok: true, notification: data });
    }

    // Barcha foydalanuvchilarga yuborish
    const { data: users, error: usersErr } = await supabase
      .from('user_profiles')
      .select('id');

    if (usersErr) return res.status(500).json({ ok: false, error: usersErr.message });
    if (!users || users.length === 0) {
      return res.status(400).json({ ok: false, error: 'Foydalanuvchilar topilmadi' });
    }

    const rows = users.map(u => ({
      user_id: u.id,
      category,
      title,
      body: text,
      priority,
      action_url: actionUrl,
      is_read: false
    }));

    const { error: insErr } = await supabase.from('notifications').insert(rows);
    if (insErr) return res.status(500).json({ ok: false, error: insErr.message });
    return res.status(200).json({ ok: true, sent_count: rows.length });
  }

  // 3. O'chirish
  if (action === 'delete_notification') {
    const id = body.id || req.query?.id;
    if (!id) return res.status(400).json({ ok: false, error: 'id kerak' });

    const { error } = await supabase.from('notifications').delete().eq('id', id);
    if (error) return res.status(500).json({ ok: false, error: error.message });
    return res.status(200).json({ ok: true });
  }

  return res.status(400).json({ ok: false, error: 'Noma’lum action' });
}

// FOYDALANUVCHI: o'z bildirishnomalarini olish va o'qildi deb belgilash
export async function handleAccountNotifications(req, res) {
  const supabase = getSupabase();
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';

  if (!token) return res.status(401).json({ ok: false, error: 'Unauthorized' });

  const { data: userData, error: userErr } = await supabase.auth.getUser(token);
  if (userErr || !userData?.user) {
    return res.status(401).json({ ok: false, error: 'Invalid token' });
  }

  const userId = userData.user.id;

  if (req.method === 'GET') {
    const { data, error } = await supabase
      .from('notifications')
      .select('id, user_id, category, title, body, priority, action_url, metadata, is_read, read_at, created_at')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(50);

    if (error) return res.status(500).json({ ok: false, error: error.message });
    return res.status(200).json({ ok: true, notifications: data || [] });
  }

  if (req.method === 'POST' || req.method === 'PATCH') {
    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
    const nowIso = new Date().toISOString();

    if (body.mark_all_read || body.action === 'mark_all_read') {
      const { error } = await supabase
        .from('notifications')
        .update({ is_read: true, read_at: nowIso })
        .eq('user_id', userId)
        .eq('is_read', false);

      if (error) return res.status(500).json({ ok: false, error: error.message });
      return res.status(200).json({ ok: true });
    }

    if (body.id) {
      const { error } = await supabase
        .from('notifications')
        .update({ is_read: true, read_at: nowIso })
        .eq('id', body.id)
        .eq('user_id', userId);

      if (error) return res.status(500).json({ ok: false, error: error.message });
      return res.status(200).json({ ok: true });
    }

    return res.status(400).json({ ok: false, error: 'id yoki mark_all_read kerak' });
  }

  return res.status(405).json({ ok: false, error: 'Method not allowed' });
}
