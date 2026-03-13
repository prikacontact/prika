const Database = require('better-sqlite3');
const bcrypt = require('bcryptjs');
const path = require('path');

const DB_PATH = path.join(__dirname, 'prika.db');
let db;

function getDb() {
  if (!db) {
    db = new Database(DB_PATH);
    db.pragma('journal_mode = WAL');
    db.pragma('foreign_keys = ON');
  }
  return db;
}

function initDatabase() {
  const db = getDb();

  // ─── Création des tables ────────────────────────────────────────────────────
  db.exec(`
    CREATE TABLE IF NOT EXISTS categories (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      name        TEXT    NOT NULL,
      slug        TEXT    UNIQUE NOT NULL,
      description TEXT,
      icon        TEXT    DEFAULT '📦',
      image_url   TEXT,
      sort_order  INTEGER DEFAULT 0,
      active      INTEGER DEFAULT 1,
      created_at  DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS products (
      id               INTEGER PRIMARY KEY AUTOINCREMENT,
      name             TEXT    NOT NULL,
      slug             TEXT    UNIQUE NOT NULL,
      category_id      INTEGER REFERENCES categories(id) ON DELETE SET NULL,
      description      TEXT,
      price            REAL    NOT NULL,
      promo_price      REAL,
      discount_percent INTEGER,
      image_url        TEXT,
      is_new           INTEGER DEFAULT 0,
      is_promo         INTEGER DEFAULT 0,
      is_featured      INTEGER DEFAULT 0,
      is_low_stock     INTEGER DEFAULT 0,
      active           INTEGER DEFAULT 1,
      created_at       DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS admins (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      email         TEXT    UNIQUE NOT NULL,
      password_hash TEXT    NOT NULL,
      name          TEXT    DEFAULT 'Administrateur',
      created_at    DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // ─── Données initiales ──────────────────────────────────────────────────────
  const catCount = db.prepare('SELECT COUNT(*) as n FROM categories').get().n;
  if (catCount === 0) {
    const insertCat = db.prepare(
      'INSERT INTO categories (name, slug, description, icon, sort_order) VALUES (?, ?, ?, ?, ?)'
    );
    const categories = [
      ['Lessive & entretien',   'lessive-entretien',   'Produits de nettoyage, lessives, détergents…',          '🧺', 1],
      ['Cuisine & vaisselle',   'cuisine-vaisselle',   'Ustensiles, appareils, vaisselle et accessoires.',       '🍳', 2],
      ['Maison & déco',         'maison-deco',         'Décoration, rangement et accessoires maison.',           '🏠', 3],
      ['Hygiène & beauté',      'hygiene-beaute',      'Soins du corps, cosmétiques et hygiène quotidienne.',    '💄', 4],
      ['Machines & équipements','machines-equipements','Petit et grand électroménager à prix cassés.',           '⚡', 5],
      ['Autres bons plans',     'autres-bons-plans',   'Toutes les bonnes affaires inclassables !',              '🎁', 6],
    ];
    categories.forEach(c => insertCat.run(...c));
    console.log('✅  Catégories créées');
  }

  const prodCount = db.prepare('SELECT COUNT(*) as n FROM products').get().n;
  if (prodCount === 0) {
    const insertProd = db.prepare(`
      INSERT INTO products
        (name, slug, category_id, description, price, promo_price, discount_percent,
         image_url, is_new, is_promo, is_featured)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const sampleProducts = [
      // Lessive & entretien (cat 1)
      ['Lessive Ariel 3L', 'lessive-ariel-3l', 1, 'Lessive liquide toutes températures, efficace dès 20°C.', 8.99, 5.99, 33, null, 0, 1, 1],
      ['Nettoyant Sol Citron 2L', 'nettoyant-sol-citron-2l', 1, 'Nettoie et désodorise tous types de sols.', 3.49, null, null, null, 1, 0, 0],
      ['Éponges Scotch-Brite x6', 'eponges-scotch-brite-x6', 1, 'Pack de 6 éponges grattantes ultra-résistantes.', 2.99, null, null, null, 0, 0, 0],
      // Cuisine & vaisselle (cat 2)
      ['Mixeur Plongeant 800W', 'mixeur-plongeant-800w', 2, 'Puissant, silencieux, inox alimentaire. Parfait pour soupes et smoothies.', 29.99, 14.99, 50, null, 0, 1, 1],
      ['Casserole Inox 20cm', 'casserole-inox-20cm', 2, 'Fond diffuseur, compatible induction. Qualité professionnelle.', 15.99, 11.99, 25, null, 1, 1, 0],
      ['Cafetière Italienne 6 tasses', 'cafetiere-italienne-6-tasses', 2, 'Aluminium alimentaire, design classique, café authentique.', 12.99, null, null, null, 1, 0, 1],
      // Maison & déco (cat 3)
      ['Coussin Velours Bleu 45x45', 'coussin-velours-bleu-45x45', 3, 'Doux et confortable, parfait pour canapé ou chambre.', 9.99, 6.99, 30, null, 1, 1, 0],
      ['Vase Céramique Blanc', 'vase-ceramique-blanc', 3, 'Design moderne, idéal pour fleurs fraîches ou séchées.', 7.99, null, null, null, 1, 0, 0],
      // Hygiène & beauté (cat 4)
      ['Gel Douche Monoi 500ml', 'gel-douche-monoi-500ml', 4, 'Parfum exotique, hydratant et doux pour la peau.', 2.99, 1.99, 33, null, 0, 1, 1],
      ['Dentifrice Blancheur 3x75ml', 'dentifrice-blancheur-3x75ml', 4, 'Pack trio économique, protection complète 24h.', 4.49, null, null, null, 0, 0, 0],
      // Machines & équipements (cat 5)
      ['Aspirateur Sans Fil 22V', 'aspirateur-sans-fil-22v', 5, '45 min d\'autonomie, filtre HEPA, léger et maniable.', 59.99, 39.99, 33, null, 1, 1, 1],
      ['Bouilloire Électrique 1.7L', 'bouilloire-electrique-1-7l', 5, 'Ébullition rapide, arrêt automatique, filtre amovible.', 19.99, 13.99, 30, null, 0, 1, 0],
      // Autres bons plans (cat 6)
      ['Pack Sacs Poubelle 100L x20', 'pack-sacs-poubelle-100l-x20', 6, 'Ultra-résistants, grand format, contenance 100 litres.', 5.99, 3.99, 33, null, 0, 1, 0],
      ['Ampoules LED E27 9W x4', 'ampoules-led-e27-9w-x4', 6, 'Lumière chaude 3000K, durée de vie 15 000h, économie max.', 6.99, null, null, null, 1, 0, 1],
    ];
    sampleProducts.forEach(p => insertProd.run(...p));
    console.log('✅  Produits exemples créés');
  }

  const adminCount = db.prepare('SELECT COUNT(*) as n FROM admins').get().n;
  if (adminCount === 0) {
    const hash = bcrypt.hashSync('Prika2024!', 10);
    db.prepare('INSERT INTO admins (email, password_hash, name) VALUES (?, ?, ?)')
      .run('admin@prika.fr', hash, 'Admin PRIKA');
    console.log('✅  Compte admin créé → admin@prika.fr / Prika2024!');
  }

  console.log('✅  Base de données prête');
}

module.exports = { getDb, initDatabase };
