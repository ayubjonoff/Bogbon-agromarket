export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Faqat POST so‘rov qabul qilinadi' });
  }

  const { login, password } = req.body || {};
  
  // Vercel Environment Variables'dan oladi, agar hali kiritilmagan bo'lsa standart qiymat ishlaydi
  const validLogin = process.env.ADMIN_LOGIN || 'javlon';
  const validPassword = process.env.ADMIN_PASSWORD || 'bogbon2026';

  if (login === validLogin && password === validPassword) {
    return res.status(200).json({ 
      success: true, 
      token: 'bogbon_admin_verified_session' 
    });
  }

  return res.status(401).json({ 
    success: false, 
    error: 'Login yoki parol noto‘g‘ri!' 
  });
}
