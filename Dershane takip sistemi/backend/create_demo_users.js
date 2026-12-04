// Yerel deneme için onaylı demo öğrenci ve öğretmen hesabı oluşturur.
// Kullanım: node create_demo_users.js   (gerçek kullanımda bu hesapları silin)
const bcrypt = require('bcryptjs');
const { sequelize, User, Student, Teacher } = require('./models');

// Öğretmen şifresi: ogretmen123 · Öğrenci şifresi: ogrenci123
// Frontend'deki demo verisi (Sistem › Ayarlar › Demo verisi yükle) bu e-postaları kullanır.
const T = (ad, soyad, email, brans) => ({ ad, soyad, email, brans, sifre: 'ogretmen123', rol: 'ogretmen' });
const S = (ad, soyad, email, sinif, bolum) => ({ ad, soyad, email, sinif, bolum, sifre: 'ogrenci123', rol: 'ogrenci' });

const DEMO = [
  T('Demo', 'Öğretmen', 'ogretmen@dershane.com', 'Matematik'),
  T('Elif', 'Yıldız', 'elif.yildiz@dershane.com', 'Fizik'),
  T('Murat', 'Kaya', 'murat.kaya@dershane.com', 'Kimya'),
  T('Zeynep', 'Arslan', 'zeynep.arslan@dershane.com', 'Biyoloji'),
  T('Can', 'Demir', 'can.demir@dershane.com', 'Edebiyat'),
  T('Selin', 'Aydın', 'selin.aydin@dershane.com', 'Tarih'),
  S('Demo', 'Öğrenci', 'ogrenci@dershane.com', 12, 'Sayısal'),
  S('Ali', 'Yılmaz', 'ali.yilmaz@dershane.com', 12, 'Sayısal'),
  S('Ayşe', 'Çelik', 'ayse.celik@dershane.com', 12, 'Eşit Ağırlık'),
  S('Mehmet', 'Öztürk', 'mehmet.ozturk@dershane.com', 11, 'Sayısal'),
  S('Zehra', 'Koç', 'zehra.koc@dershane.com', 12, 'Eşit Ağırlık'),
  S('Emre', 'Şahin', 'emre.sahin@dershane.com', 11, 'Sayısal'),
  S('Deniz', 'Polat', 'deniz.polat@dershane.com', 12, 'Sayısal')
];

async function createDemoUsers() {
  try {
    await sequelize.authenticate();
    for (const d of DEMO) {
      let user = await User.findOne({ where: { email: d.email } });
      if (!user) {
        user = await User.create({
          ad: d.ad, soyad: d.soyad, email: d.email, rol: d.rol,
          sifre_hash: await bcrypt.hash(d.sifre, 10),
          is_verified: true // demo hesap: e-posta onayı atlanır
        });
        console.log(`Oluşturuldu: ${d.email} / ${d.sifre}`);
      } else {
        console.log(`Zaten var: ${d.email}`);
      }
      // Rol profili eksikse tamamla
      if (d.rol === 'ogrenci') await Student.findOrCreate({ where: { user_id: user.id }, defaults: { sinif_seviyesi: d.sinif, bolum: d.bolum } });
      if (d.rol === 'ogretmen') await Teacher.findOrCreate({ where: { user_id: user.id }, defaults: { brans: d.brans } });
    }
  } catch (err) {
    console.error('Hata:', err.message);
  } finally {
    await sequelize.close();
  }
}

createDemoUsers();
