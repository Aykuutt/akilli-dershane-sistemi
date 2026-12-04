const jwt = require('jsonwebtoken');

// Authorization: Bearer <token> başlığını doğrular, req.auth = { id, rol }
exports.requireAuth = (req, res, next) => {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) {
    return res.status(401).json({ success: false, message: 'Oturum bulunamadı, lütfen tekrar giriş yapın.' });
  }
  try {
    req.auth = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    return res.status(401).json({ success: false, message: 'Oturum süresi dolmuş, lütfen tekrar giriş yapın.' });
  }
};

// Sadece verilen rollere izin verir (requireAuth'tan sonra kullanılır)
exports.requireRole = (...roller) => (req, res, next) => {
  if (!req.auth || !roller.includes(req.auth.rol)) {
    return res.status(403).json({ success: false, message: 'Bu işlem için yetkiniz yok.' });
  }
  next();
};
