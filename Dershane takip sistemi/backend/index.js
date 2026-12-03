require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { sequelize } = require('./models');

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Routes
const scheduleRoutes = require('./routes/scheduleRoutes');
const authRoutes = require('./routes/authRoutes');
app.use('/api/schedules', scheduleRoutes);
app.use('/api/auth', authRoutes);

// Test Route
app.get('/', (req, res) => {
  res.send('Dershane Takip Sistemi Backend Çalışıyor!');
});

// Veritabanı bağlantısı ve Senkronizasyon (Tabloları oluşturma)
const PORT = process.env.PORT || 5000;

sequelize.sync({ alter: true }) // Veritabanını güncelleştirir
  .then(() => {
    console.log('Veritabanı bağlandı ve tablolar senkronize edildi.');
    app.listen(PORT, () => {
      console.log(`Sunucu http://localhost:${PORT} portunda çalışıyor.`);
    });
  })
  .catch(err => {
    console.error('Veritabanı bağlantı hatası:', err);
  });
