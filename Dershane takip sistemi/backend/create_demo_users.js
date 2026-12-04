// Yerel deneme için onaylı demo öğrenci ve öğretmen hesabı oluşturur.
// Kullanım: node create_demo_users.js   (gerçek kullanımda bu hesapları silin)
const bcrypt = require('bcryptjs');
const { sequelize, User, Student, Teacher } = require('./models');

const DEMO = [
  { ad: 'Demo', soyad: 'Öğrenci', email: 'ogrenci@dershane.com', sifre: 'ogrenci123', rol: 'ogrenci' },
  { ad: 'Demo', soyad: 'Öğretmen', email: 'ogretmen@dershane.com', sifre: 'ogretmen123', rol: 'ogretmen', brans: 'Matematik' }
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
      if (d.rol === 'ogrenci') await Student.findOrCreate({ where: { user_id: user.id }, defaults: { sinif_seviyesi: '12', bolum: 'Sayısal' } });
      if (d.rol === 'ogretmen') await Teacher.findOrCreate({ where: { user_id: user.id }, defaults: { brans: d.brans } });
    }
  } catch (err) {
    console.error('Hata:', err.message);
  } finally {
    await sequelize.close();
  }
}

createDemoUsers();
