require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');

const { initDatabase } = require('./database');
const publicRoutes = require('./routes/public');
const adminRoutes = require('./routes/admin');

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors({ origin: '*' }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Images uploadées
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Site client → accessible sur /
app.use('/', express.static(path.join(__dirname, '../frontend')));

// Admin → accessible sur /admin
app.use('/admin', express.static(path.join(__dirname, '../admin')));

// Routes API
app.use('/api', publicRoutes);
app.use('/api/admin', adminRoutes);

// Fallback SPA
app.get('*', (req, res) => {
  if (req.path.startsWith('/admin')) {
    res.sendFile(path.join(__dirname, '../admin/index.html'));
  } else {
    res.sendFile(path.join(__dirname, '../frontend/index.html'));
  }
});

app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Erreur serveur' });
});

initDatabase();

app.listen(PORT, '0.0.0.0', () => {
  console.log(`✅ PRIKA démarré sur le port ${PORT}`);
  console.log(`🛍️  Site client → /`);
  console.log(`🔐 Admin       → /admin`);
});
