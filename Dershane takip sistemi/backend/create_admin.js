const { User } = require('./models');
const bcrypt = require('bcryptjs');
const { sequelize } = require('./models');

async function createAdmin() {
  try {
    await sequelize.authenticate();
    const existing = await User.findOne({ where: { email: 'admin@dershane.com' } });
    if (existing) {
      console.log('Admin already exists.');
      return;
    }

    const sifre_hash = await bcrypt.hash('admin123', 10);
    await User.create({
      ad: 'Sistem',
      soyad: 'Yöneticisi',
      email: 'admin@dershane.com',
      sifre_hash: sifre_hash,
      rol: 'admin',
      is_verified: true // Adminleri manuel oluşturduğumuz için direkt onaylıyoruz
    });
    console.log('Admin created: admin@dershane.com / admin123');
  } catch (err) {
    console.error('Error:', err);
  } finally {
    await sequelize.close();
  }
}

createAdmin();
