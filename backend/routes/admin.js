const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const { getDb } = require('../database');
const { authMiddleware, JWT_SECRET } = require('../middleware/auth');

// ─── Multer (upload images) ───────────────────────────────────────────────────
const uploadDir = path.join(__dirname, '../uploads');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `product_${Date.now()}${ext}`);
  }
});
const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (!file.mimetype.startsWith('image/')) {
      return cb(new Error('Seules les images sont acceptées.'));
    }
    cb(null, true);
  }
});

// ─── POST /api/admin/login ────────────────────────────────────────────────────
router.post('/login', (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: 'Email et mot de passe requis.' });
  }
  const db = getDb();
  const admin = db.prepare('SELECT * FROM admins WHERE email = ?').get(email.trim().toLowerCase());
  if (!admin || !bcrypt.compareSync(password, admin.password_hash)) {
    return res.status(401).json({ error: 'Email ou mot de passe incorrect.' });
  }
  const token = jwt.sign(
    { id: admin.id, email: admin.email, name: admin.name },
    JWT_SECRET,
    { expiresIn: '8h' }
  );
  res.json({ token, name: admin.name, email: admin.email });
});

// ─── Routes protégées (auth requis) ──────────────────────────────────────────
router.use(authMiddleware);

// --- Tableau de bord stats ---
router.get('/stats', (req, res) => {
  const db = getDb();
  const stats = {
    total_products: db.prepare('SELECT COUNT(*) as n FROM products WHERE active=1').get().n,
    active_promos: db.prepare('SELECT COUNT(*) as n FROM products WHERE is_promo=1 AND active=1').get().n,
    new_products: db.prepare('SELECT COUNT(*) as n FROM products WHERE is_new=1 AND active=1').get().n,
    total_categories: db.prepare('SELECT COUNT(*) as n FROM categories WHERE active=1').get().n,
  };
  res.json(stats);
});

// ─── CATÉGORIES ───────────────────────────────────────────────────────────────
router.get('/categories', (req, res) => {
  const db = getDb();
  const cats = db.prepare('SELECT * FROM categories ORDER BY sort_order, name').all();
  res.json(cats);
});

router.post('/categories', (req, res) => {
  const { name, description, icon, sort_order } = req.body;
  if (!name) return res.status(400).json({ error: 'Le nom est obligatoire.' });
  const db = getDb();
  const slug = slugify(name);
  try {
    const result = db.prepare(
      'INSERT INTO categories (name, slug, description, icon, sort_order) VALUES (?, ?, ?, ?, ?)'
    ).run(name, slug, description || '', icon || '📦', sort_order || 0);
    res.status(201).json({ id: result.lastInsertRowid, slug });
  } catch (e) {
    res.status(400).json({ error: 'Cette catégorie existe déjà (nom en double).' });
  }
});

router.put('/categories/:id', (req, res) => {
  const { name, description, icon, sort_order, active } = req.body;
  const db = getDb();
  const cat = db.prepare('SELECT * FROM categories WHERE id = ?').get(req.params.id);
  if (!cat) return res.status(404).json({ error: 'Catégorie introuvable.' });
  const slug = name ? slugify(name) : cat.slug;
  db.prepare(`
    UPDATE categories SET name=?, slug=?, description=?, icon=?, sort_order=?, active=?
    WHERE id=?
  `).run(name || cat.name, slug, description ?? cat.description, icon || cat.icon,
         sort_order ?? cat.sort_order, active !== undefined ? (active ? 1 : 0) : cat.active,
         req.params.id);
  res.json({ success: true });
});

router.delete('/categories/:id', (req, res) => {
  const db = getDb();
  db.prepare('UPDATE categories SET active = 0 WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

// ─── PRODUITS ─────────────────────────────────────────────────────────────────
router.get('/products', (req, res) => {
  const db = getDb();
  const { search, category, active } = req.query;
  let sql = `
    SELECT p.*, c.name AS category_name
    FROM products p LEFT JOIN categories c ON p.category_id = c.id
    WHERE 1=1
  `;
  const params = [];
  if (search) { sql += ' AND p.name LIKE ?'; params.push(`%${search}%`); }
  if (category) { sql += ' AND p.category_id = ?'; params.push(category); }
  if (active === '1') { sql += ' AND p.active = 1'; }
  sql += ' ORDER BY p.created_at DESC';
  res.json(db.prepare(sql).all(...params));
});

router.get('/products/:id', (req, res) => {
  const db = getDb();
  const p = db.prepare('SELECT * FROM products WHERE id = ?').get(req.params.id);
  if (!p) return res.status(404).json({ error: 'Produit introuvable.' });
  res.json(p);
});

router.post('/products', (req, res) => {
  const db = getDb();
  const { name, category_id, description, price, promo_price, discount_percent,
          image_url, is_new, is_promo, is_featured, is_low_stock } = req.body;
  if (!name || !price) return res.status(400).json({ error: 'Nom et prix obligatoires.' });
  const slug = slugify(name) + '-' + Date.now();

  // Calcul automatique du % de réduction
  let discPct = discount_percent || null;
  let promoPrc = promo_price || null;
  if (promoPrc && price && !discPct) {
    discPct = Math.round((1 - promoPrc / price) * 100);
  }

  try {
    const result = db.prepare(`
      INSERT INTO products
        (name, slug, category_id, description, price, promo_price, discount_percent,
         image_url, is_new, is_promo, is_featured, is_low_stock)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(name, slug, category_id || null, description || '', Number(price),
           promoPrc ? Number(promoPrc) : null, discPct,
           image_url || null,
           is_new ? 1 : 0, is_promo ? 1 : 0, is_featured ? 1 : 0, is_low_stock ? 1 : 0);
    res.status(201).json({ id: result.lastInsertRowid });
  } catch (e) {
    res.status(400).json({ error: 'Erreur lors de la création : ' + e.message });
  }
});

router.put('/products/:id', (req, res) => {
  const db = getDb();
  const existing = db.prepare('SELECT * FROM products WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Produit introuvable.' });

  const { name, category_id, description, price, promo_price, discount_percent,
          image_url, is_new, is_promo, is_featured, is_low_stock, active } = req.body;

  let discPct = discount_percent !== undefined ? discount_percent : existing.discount_percent;
  let promoPrc = promo_price !== undefined ? promo_price : existing.promo_price;
  const prc = price !== undefined ? Number(price) : existing.price;
  if (promoPrc && prc && !discPct) {
    discPct = Math.round((1 - promoPrc / prc) * 100);
  }

  db.prepare(`
    UPDATE products SET
      name=?, category_id=?, description=?, price=?, promo_price=?, discount_percent=?,
      image_url=?, is_new=?, is_promo=?, is_featured=?, is_low_stock=?, active=?
    WHERE id=?
  `).run(
    name ?? existing.name,
    category_id !== undefined ? category_id : existing.category_id,
    description ?? existing.description,
    prc,
    promoPrc !== null ? (promoPrc ? Number(promoPrc) : null) : existing.promo_price,
    discPct,
    image_url !== undefined ? image_url : existing.image_url,
    is_new !== undefined ? (is_new ? 1 : 0) : existing.is_new,
    is_promo !== undefined ? (is_promo ? 1 : 0) : existing.is_promo,
    is_featured !== undefined ? (is_featured ? 1 : 0) : existing.is_featured,
    is_low_stock !== undefined ? (is_low_stock ? 1 : 0) : existing.is_low_stock,
    active !== undefined ? (active ? 1 : 0) : existing.active,
    req.params.id
  );
  res.json({ success: true });
});

router.delete('/products/:id', (req, res) => {
  const db = getDb();
  db.prepare('UPDATE products SET active = 0 WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

// ─── Upload image ─────────────────────────────────────────────────────────────
router.post('/upload', upload.single('image'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'Aucun fichier reçu.' });
  const url = `/uploads/${req.file.filename}`;
  res.json({ url });
});

// ─── Changer mot de passe admin ───────────────────────────────────────────────
router.put('/change-password', (req, res) => {
  const { current_password, new_password } = req.body;
  const db = getDb();
  const admin = db.prepare('SELECT * FROM admins WHERE id = ?').get(req.admin.id);
  if (!bcrypt.compareSync(current_password, admin.password_hash)) {
    return res.status(400).json({ error: 'Mot de passe actuel incorrect.' });
  }
  const hash = bcrypt.hashSync(new_password, 10);
  db.prepare('UPDATE admins SET password_hash = ? WHERE id = ?').run(hash, req.admin.id);
  res.json({ success: true });
});

// ─── Utilitaire : créer un slug ───────────────────────────────────────────────
function slugify(str) {
  return str
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

module.exports = router;
