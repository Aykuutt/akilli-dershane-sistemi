const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const jwt = require('jsonwebtoken');
const { User, Student, Teacher } = require('../models');
const { sendVerificationEmail } = require('../services/EmailService');

// KAYIT OL
exports.register = async (req, res) => {
  try {
    const { ad, soyad, email, sifre, rol, sinif_seviyesi, bolum, brans } = req.body;

    // Email daha önce kullanılmış mı?
    const mevcutKullanici = await User.findOne({ where: { email } });
    if (mevcutKullanici) {
      return res.status(400).json({ success: false, message: 'Bu email adresi zaten kayıtlı.' });
    }

    // Şifreyi hashle
    const sifre_hash = await bcrypt.hash(sifre, 10);
    
    // Doğrulama token'ı oluştur
    const verification_token = uuidv4();

    // Kullanıcıyı kaydet
    const yeniKullanici = await User.create({
      ad, soyad, email, sifre_hash, rol,
      is_verified: false,
      verification_token
    });

    // Rol'e göre ek bilgileri kaydet
    if (rol === 'ogrenci') {
      await Student.create({
        user_id: yeniKullanici.id,
        sinif_seviyesi: sinif_seviyesi || null,
        bolum: bolum || null
      });
    } else if (rol === 'ogretmen') {
      await Teacher.create({
        user_id: yeniKullanici.id,
        brans: brans || 'Belirtilmedi'
      });
    }

    // Doğrulama maili gönder
    const mailLink = await sendVerificationEmail(email, verification_token);

    res.status(201).json({
      success: true,
      message: 'Kayıt başarılı! Lütfen e-posta adresinizi kontrol edin ve hesabınızı onaylayın.',
      // Geliştirme aşamasında mail önizleme linkini de gönderiyoruz
      dev_mail_preview: mailLink
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Sunucu hatası', error: error.message });
  }
};

// HESABI ONAYLA
exports.verify = async (req, res) => {
  try {
    const { token } = req.params;

    const kullanici = await User.findOne({ where: { verification_token: token } });

    if (!kullanici) {
      return res.status(400).send(`
        <html><body style="display:flex;align-items:center;justify-content:center;height:100vh;font-family:Arial;background:#f8f8f8;">
          <div style="text-align:center;background:white;padding:40px;border-radius:16px;box-shadow:0 4px 20px rgba(0,0,0,0.1)">
            <div style="font-size:60px;">❌</div>
            <h2 style="color:#e74c3c;">Geçersiz veya Süresi Dolmuş Link</h2>
            <p>Bu onay linki geçerli değil.</p>
          </div>
        </body></html>
      `);
    }

    // Hesabı onayla
    await kullanici.update({ is_verified: true, verification_token: null });

    // Başarı sayfasını göster
    res.send(`
      <!DOCTYPE html>
      <html lang="tr">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Hesap Onaylandı</title>
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700&display=swap" rel="stylesheet">
        <style>
          * { margin: 0; padding: 0; box-sizing: border-box; }
          body {
            font-family: 'Inter', sans-serif;
            background: #f9fafb;
            display: flex;
            align-items: center;
            justify-content: center;
            height: 100vh;
          }
          .card {
            background: white;
            padding: 60px 50px;
            border-radius: 20px;
            box-shadow: 0 8px 40px rgba(0,0,0,0.08);
            text-align: center;
            max-width: 420px;
            width: 100%;
            animation: fadeIn 0.5s ease;
          }
          @keyframes fadeIn {
            from { opacity: 0; transform: translateY(20px); }
            to { opacity: 1; transform: translateY(0); }
          }
          .checkmark {
            width: 80px;
            height: 80px;
            background: #e8f5e9;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            margin: 0 auto 24px;
            font-size: 40px;
          }
          h1 { font-size: 22px; color: #1a1a2e; margin-bottom: 12px; font-weight: 700; }
          p { color: #6b7280; font-size: 15px; line-height: 1.6; margin-bottom: 28px; }
          a {
            display: inline-block;
            background: #4f46e5;
            color: white;
            padding: 12px 32px;
            border-radius: 10px;
            text-decoration: none;
            font-weight: 600;
            font-size: 15px;
            transition: background 0.2s;
          }
          a:hover { background: #4338ca; }
        </style>
      </head>
      <body>
        <div class="card">
          <div class="checkmark">✅</div>
          <h1>Hesabınız Başarıyla Onaylandı!</h1>
          <p>Artık sisteme giriş yapabilirsiniz. Başlamak için aşağıdaki butona tıklayın.</p>
          <a href="${process.env.FRONTEND_URL || 'http://localhost:5500'}/">Giriş Sayfasına Git</a>
        </div>
      </body>
      </html>
    `);

  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Sunucu hatası', error: error.message });
  }
};

// GİRİŞ YAP
exports.login = async (req, res) => {
  try {
    const { email, sifre } = req.body;

    const kullanici = await User.findOne({ where: { email } });

    if (!kullanici) {
      return res.status(401).json({ success: false, message: 'E-posta veya şifre hatalı.' });
    }

    if (!kullanici.is_verified) {
      return res.status(403).json({ success: false, message: 'Lütfen önce e-posta adresinizi onaylayın.' });
    }

    const sifreDogrumu = await bcrypt.compare(sifre, kullanici.sifre_hash);
    if (!sifreDogrumu) {
      return res.status(401).json({ success: false, message: 'E-posta veya şifre hatalı.' });
    }

    const token = jwt.sign(
      { id: kullanici.id, rol: kullanici.rol },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.status(200).json({
      success: true,
      message: 'Giriş başarılı!',
      token,
      kullanici: {
        id: kullanici.id,
        ad: kullanici.ad,
        soyad: kullanici.soyad,
        email: kullanici.email,
        rol: kullanici.rol
      }
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Sunucu hatası', error: error.message });
  }
};
// ŞİFRE DEĞİŞTİR (giriş yapmış kullanıcı, mevcut şifre doğrulanır)
exports.changePassword = async (req, res) => {
  try {
    const { mevcutSifre, yeniSifre } = req.body;
    if (!mevcutSifre || !yeniSifre) {
      return res.status(400).json({ success: false, message: 'Mevcut ve yeni şifre zorunludur.' });
    }
    if (yeniSifre.length < 6) {
      return res.status(400).json({ success: false, message: 'Yeni şifre en az 6 karakter olmalı.' });
    }

    const kullanici = await User.findByPk(req.auth.id);
    if (!kullanici) {
      return res.status(404).json({ success: false, message: 'Kullanıcı bulunamadı.' });
    }

    const dogru = await bcrypt.compare(mevcutSifre, kullanici.sifre_hash);
    if (!dogru) {
      return res.status(401).json({ success: false, message: 'Mevcut şifre hatalı.' });
    }

    await kullanici.update({ sifre_hash: await bcrypt.hash(yeniSifre, 10) });
    res.status(200).json({ success: true, message: 'Şifreniz güncellendi.' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Sunucu hatası' });
  }
};

// TÜM KULLANICILARI GETİR (Admin İçin)
exports.getAllUsers = async (req, res) => {
  try {
    const [users, students, teachers] = await Promise.all([
      User.findAll({ attributes: ['id', 'ad', 'soyad', 'email', 'rol', 'is_verified'] }),
      Student.findAll({ attributes: ['user_id', 'sinif_seviyesi', 'bolum'] }),
      Teacher.findAll({ attributes: ['user_id', 'brans'] })
    ]);
    // Öğretmen branşı ve öğrenci sınıf/bölüm bilgisi ayrı tablolarda; listeye ekle
    const studentBy = new Map(students.map(s => [s.user_id, s]));
    const teacherBy = new Map(teachers.map(t => [t.user_id, t]));
    const result = users.map(u => ({
      ...u.toJSON(),
      sinif_seviyesi: studentBy.get(u.id)?.sinif_seviyesi ?? null,
      bolum: studentBy.get(u.id)?.bolum ?? null,
      brans: teacherBy.get(u.id)?.brans ?? null
    }));
    res.status(200).json({ success: true, users: result });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Sunucu hatası', error: error.message });
  }
};
