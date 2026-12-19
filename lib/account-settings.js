import { createClient } from '@supabase/supabase-js';

function getServiceClient() {
  const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    throw new Error('SUPABASE_URL yoki SUPABASE_SERVICE_ROLE_KEY sozlanmagan');
  }
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function parseBody(req) {
  if (!req.body) return {};
  if (typeof req.body === 'string') {
    try {
      return JSON.parse(req.body);
    } catch (_) {
      return {};
    }
  }
  return req.body;
}

export async function handleAccountSettings(req, res) {
  let supabase;
  try {
    supabase = getServiceClient();
  } catch (err) {
    return res.status(503).json({ ok: false, error: err.message });
  }

  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (!token) {
    return res.status(401).json({ ok: false, error: 'Unauthorized' });
  }

  const { data: userData, error: userErr } = await supabase.auth.getUser(token);
  if (userErr || !userData?.user) {
    return res.status(401).json({ ok: false, error: 'Invalid token' });
  }

  const user = userData.user;
  const userId = user.id;

  if (req.method === 'GET') {
    const { data: profile } = await supabase
      .from('user_profiles')
      .select('id, full_name, phone, avatar_url, metadata')
      .eq('id', userId)
      .maybeSingle();

    const meta = user.user_metadata || {};
    return res.status(200).json({
      ok: true,
      profile: {
        id: userId,
        full_name: profile?.full_name || meta.full_name || 'Javlon Kamolov',
        phone: profile?.phone || meta.phone || '+998938898808',
        email: user.email || '',
        avatar_url: profile?.avatar_url || meta.avatar_url || '/assets/default-avatar.png',
      },
      preferences: {
        notification_prefs: meta.notification_prefs || null,
        lang: meta.lang || 'uz',
        theme: meta.theme || 'light',
        deletion_requested_at: meta.deletion_requested_at || null,
      },
    });
  }

  if (req.method === 'POST' || req.method === 'PATCH') {
    const body = parseBody(req);
    const action = body.action || 'update_preferences';

    if (action === 'update_profile') {
      const fullName = String(body.full_name || '').trim();
      const phone = String(body.phone || '').trim();
      const avatarUrl = String(body.avatar_url || '').trim() || '/assets/default-avatar.png';
      const email = body.email ? String(body.email).trim() : undefined;

      const authUpdate = {
        data: {
          ...(user.user_metadata || {}),
          full_name: fullName,
          phone,
          avatar_url: avatarUrl,
        },
      };
      if (email && email !== user.email) authUpdate.email = email;

      const { error: authErr } = await supabase.auth.admin.updateUserById(userId, authUpdate);
      if (authErr) return res.status(500).json({ ok: false, error: authErr.message });

      await supabase
        .from('user_profiles')
        .upsert({ id: userId, full_name: fullName, phone, avatar_url: avatarUrl }, { onConflict: 'id' });

      return res.status(200).json({ ok: true });
    }

    if (action === 'request_deletion') {
      const reason = String(body.reason || '').trim();
      const requestedAt = new Date().toISOString();

      const { error: authErr } = await supabase.auth.admin.updateUserById(userId, {
        user_metadata: {
          ...(user.user_metadata || {}),
          deletion_requested_at: requestedAt,
          deletion_reason: reason,
        },
      });
      if (authErr) return res.status(500).json({ ok: false, error: authErr.message });

      // Mavjud notifications tizimi bilan integratsiya: foydalanuvchiga tasdiq xabari
      await supabase.from('notifications').insert([{
        user_id: userId,
        category: 'system',
        title: 'Akkauntni o‘chirish so‘rovi qabul qilindi',
        body: reason ? `Sabab: ${reason}` : 'So‘rovingiz ko‘rib chiqish uchun navbatga qo‘yildi.',
        priority: 'normal',
        action_url: '/account/dashboard.html',
        is_read: false,
      }]);

      return res.status(200).json({ ok: true, requested_at: requestedAt });
    }

    // default: preferences (notification_prefs, lang, theme)
    const nextMeta = { ...(user.user_metadata || {}) };
    if (body.notification_prefs && typeof body.notification_prefs === 'object') {
      nextMeta.notification_prefs = body.notification_prefs;
    }
    if (body.lang) nextMeta.lang = String(body.lang);
    if (body.theme) nextMeta.theme = String(body.theme);

    const { error: authErr } = await supabase.auth.admin.updateUserById(userId, {
      user_metadata: nextMeta,
    });
    if (authErr) return res.status(500).json({ ok: false, error: authErr.message });

    return res.status(200).json({ ok: true });
  }

  return res.status(405).json({ ok: false, error: 'Method not allowed' });
}
