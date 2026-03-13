const express = require('express');
const router = express.Router();
const { getDb } = require('../database');

// ─── GET /api/categories ──────────────────────────────────────────────────────
router.get('/categories', (req, res) => {
  const db = getDb();
  const cats = db.prepare(
    'SELECT * FROM categories WHERE active = 1 ORDER BY sort_order, name'
  ).all();
  res.json(cats);
});

// ─── GET /api/products ────────────────────────────────────────────────────────
// Filtres : ?category=slug&search=mot&promo=1&new=1&featured=1&limit=20&offset=0
router.get('/products', (req, res) => {
  const db = getDb();
  const { category, search, promo, new: isNew, featured, limit = 100, offset = 0 } = req.query;

  let sql = `
    SELECT p.*, c.name AS category_name, c.slug AS category_slug
    FROM products p
    LEFT JOIN categories c ON p.category_id = c.id
    WHERE p.active = 1
  `;
  const params = [];

  if (category) {
    sql += ' AND c.slug = ?';
    params.push(category);
  }
  if (search) {
    sql += ' AND (p.name LIKE ? OR p.description LIKE ?)';
    params.push(`%${search}%`, `%${search}%`);
  }
  if (promo === '1') {
    sql += ' AND p.is_promo = 1';
  }
  if (isNew === '1') {
    sql += ' AND p.is_new = 1';
  }
  if (featured === '1') {
    sql += ' AND p.is_featured = 1';
  }

  sql += ' ORDER BY p.created_at DESC LIMIT ? OFFSET ?';
  params.push(Number(limit), Number(offset));

  const products = db.prepare(sql).all(...params);
  res.json(products);
});

// ─── GET /api/products/:slug ──────────────────────────────────────────────────
router.get('/products/:slug', (req, res) => {
  const db = getDb();
  const product = db.prepare(`
    SELECT p.*, c.name AS category_name, c.slug AS category_slug
    FROM products p
    LEFT JOIN categories c ON p.category_id = c.id
    WHERE p.slug = ? AND p.active = 1
  `).get(req.params.slug);

  if (!product) return res.status(404).json({ error: 'Produit introuvable.' });
  res.json(product);
});

module.exports = router;
