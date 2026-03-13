# 🛍️ PRIKA — Boutique en ligne vitrine

**DES PRIX CASSÉS ! Vos produits préférés à petits prix 🎉**

---

## 📁 Architecture du projet

```
prika/
├── backend/              ← Serveur Node.js + API
│   ├── server.js         ← Point d'entrée principal
│   ├── database.js       ← Base SQLite + données initiales
│   ├── package.json      ← Dépendances Node
│   ├── .env              ← (à créer) Variables d'environnement
│   ├── middleware/
│   │   └── auth.js       ← Middleware JWT admin
│   ├── routes/
│   │   ├── public.js     ← Routes API publiques
│   │   └── admin.js      ← Routes API admin (protégées)
│   └── uploads/          ← Images uploadées (créé automatiquement)
├── frontend/
│   └── index.html        ← Site client (SPA)
└── admin/
    └── index.html        ← Interface admin (SPA)
```

---

## ⚡ Installation en 5 minutes

### Prérequis
- [Node.js](https://nodejs.org/) version 18 ou supérieure

### 1. Installer les dépendances

```bash
cd prika/backend
npm install
```

### 2. (Optionnel) Créer un fichier `.env`

Créez `prika/backend/.env` :

```env
PORT=3001
JWT_SECRET=changez-cette-cle-secrete-en-production-2024
```

> ⚠️ En production, **changez impérativement** `JWT_SECRET` pour une valeur unique et secrète.

### 3. Démarrer le serveur

```bash
# Depuis le dossier backend/
npm start
```

Ou pour le développement (redémarre automatiquement) :

```bash
npm run dev
```

---

## 🌐 Accéder aux sites

Une fois le serveur démarré :

| Site | URL |
|------|-----|
| 🛍️ Site client | http://localhost:3001/frontend/index.html |
| 🔐 Admin | http://localhost:3001/admin/index.html |

---

## 🔐 Connexion Admin

| Champ | Valeur |
|-------|--------|
| Email | `admin@prika.fr` |
| Mot de passe | `Prika2024!` |

> **Changez ce mot de passe** après la première connexion !

---

## 📦 API — Routes disponibles

### Routes publiques

| Méthode | Route | Description |
|---------|-------|-------------|
| GET | `/api/categories` | Liste toutes les catégories |
| GET | `/api/products` | Liste les produits (filtres ci-dessous) |
| GET | `/api/products/:slug` | Détail d'un produit |

**Filtres disponibles pour `/api/products` :**
- `?category=lessive-entretien` — par catégorie (slug)
- `?search=savon` — recherche texte
- `?promo=1` — promotions uniquement
- `?new=1` — nouveautés uniquement
- `?featured=1` — produits mis en avant
- `?limit=20&offset=0` — pagination

### Routes admin (token JWT requis)

| Méthode | Route | Description |
|---------|-------|-------------|
| POST | `/api/admin/login` | Connexion admin |
| GET | `/api/admin/stats` | Statistiques tableau de bord |
| GET/POST | `/api/admin/products` | Liste / Créer un produit |
| GET/PUT/DELETE | `/api/admin/products/:id` | Voir / Modifier / Supprimer |
| GET/POST | `/api/admin/categories` | Liste / Créer |
| PUT/DELETE | `/api/admin/categories/:id` | Modifier / Supprimer |
| POST | `/api/admin/upload` | Upload image |
| PUT | `/api/admin/change-password` | Changer mot de passe |

---

## 📱 Commande WhatsApp

Les boutons WhatsApp du site ouvrent automatiquement une conversation avec :
- **Numéro :** 06 01 71 28 69 (`+33601712869`)
- **Message pré-rempli** avec la liste du panier ou le produit sélectionné

Pour changer le numéro, modifiez dans `frontend/index.html` :
```javascript
const WA_NUM = '33601712869'; // ← ligne ~340, format international sans le +
```

---

## 🖼️ Remplacer les logos

Dans `frontend/index.html`, cherchez le commentaire :
```html
<!-- ← Remplacer par : <img src="logo-blanc.png" alt="PRIKA"> -->
```

Placez vos fichiers logo dans `frontend/` et remplacez le code `<div class="hero-logo">PRIKA</div>` par `<img src="logo-blanc.png" ...>`.

---

## 🔧 Modifier les catégories

Les catégories initiales sont créées dans `backend/database.js`.  
Vous pouvez les modifier directement dans l'interface admin → **Catégories**.

---

## 🚀 Déploiement en production

1. Modifier `.env` avec votre `JWT_SECRET` et `PORT`
2. Utilisez un reverse-proxy (nginx, Caddy) pour exposer le port 3001
3. Pour les images, configurez un service de stockage cloud (ou laissez le dossier `uploads/`)
4. Lancez avec `PM2` pour la stabilité :
   ```bash
   npm install -g pm2
   pm2 start server.js --name prika
   pm2 save && pm2 startup
   ```

---

## ❓ Résolution de problèmes

| Problème | Solution |
|----------|----------|
| `cannot find module 'better-sqlite3'` | Relancer `npm install` dans `backend/` |
| Site affiche "Serveur déconnecté" | Vérifier que `npm start` est bien lancé dans `backend/` |
| Erreur 401 dans l'admin | Session expirée, se reconnecter |
| Images non affichées | Vérifier le chemin dans le champ "Image URL" |

---

*PRIKA — Fait avec ❤️ pour des prix cassés !*
