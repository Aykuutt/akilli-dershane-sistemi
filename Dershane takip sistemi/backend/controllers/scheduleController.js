const { Schedule, Teacher, Class, User } = require('../models');

// Yeni ders/etüt ekleme
exports.createSchedule = async (req, res) => {
  try {
    const { ogretmen_id, sinif_id, ders_tarihi, konu } = req.body;
    
    const newSchedule = await Schedule.create({
      ogretmen_id,
      sinif_id,
      ders_tarihi,
      konu
    });

    res.status(201).json({ success: true, message: 'Ders programı başarıyla eklendi', data: newSchedule });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Sunucu hatası', error: error.message });
  }
};

// Tüm ders programını getirme
exports.getSchedules = async (req, res) => {
  try {
    const schedules = await Schedule.findAll({
      include: [
        { 
          model: Teacher,
          include: [{ model: User, as: 'KullaniciBilgisi', attributes: ['ad', 'soyad'] }]
        },
        { model: Class, attributes: ['sinif_adi'] }
      ]
    });
    res.status(200).json({ success: true, data: schedules });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Sunucu hatası', error: error.message });
  }
};
