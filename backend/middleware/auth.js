const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'prika_secret_key_changez_en_production_2024';

function authMiddleware(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Accès refusé. Connectez-vous d\'abord.' });
  }
  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.admin = decoded;
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Session expirée, veuillez vous reconnecter.' });
  }
}

module.exports = { authMiddleware, JWT_SECRET };
