const { User } = require('./models');
const { sequelize } = require('./models');

async function checkAdmins() {
  try {
    await sequelize.authenticate();
    const admins = await User.findAll({ where: { rol: 'admin' } });
    console.log('Admin count:', admins.length);
    admins.forEach(a => console.log('Admin Email:', a.email));
  } catch (err) {
    console.error('Error:', err);
  } finally {
    await sequelize.close();
  }
}

checkAdmins();
