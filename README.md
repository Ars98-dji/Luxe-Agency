# Luxe Agency — Real estate & property management platform

**🇬🇧 English · [🇫🇷 Français](#-français)**

A full-stack real estate platform for a West African agency (Cotonou, Abidjan, Lomé):
a public listings site with an **interactive 3D tour of every room**, and a back office
where landlords manage properties, tenants, leases, rent collection and maintenance.

> Demo project by **[Arsène Djivoedo](https://arsene-djivoedo.vercel.app)**. Properties, people and amounts are fictional.
> Demo login: `demo@luxe-agency.com` / `demo2026` (data resets every 24 h).

## Features

**Public site**
- Search with filters (city, type, budget, bedrooms, area, amenities, 3D tour) kept in the URL, so every search can be shared
- List and **map view** (Leaflet + OpenStreetMap) with price markers
- Property pages with gallery, key facts, room plan, location and **viewing request form**
- **3D tour** generated from each room's real dimensions (React Three Fiber):
  overview or eye-level view, day / sunset / night lighting, furnished or empty,
  dimensions on/off, try another floor or wall colour, snapshot export
- Per-property Open Graph tags, so links shared on WhatsApp or LinkedIn show the right photo and title
- Fully bilingual **French / English**, including validation messages and PDF documents

**Owner back office**
- Dashboard: occupancy rate, rent collected vs expected, arrears, 12-month chart, upcoming viewings, leases ending
- Properties: bilingual editor, photo upload (auto-resized), drag-and-drop ordering, **room editor with live 3D preview**
- Tenants and leases (creating a lease rents the property and schedules every month's rent)
- Rent ledger: monthly lines generated automatically, partial payments, Mobile Money / cash / transfer / card,
  **PDF rent receipts** (FR/EN) numbered once a month is settled
- Viewing requests and contact messages from the public site
- Maintenance board (to do / in progress / resolved) with costs
- Role-based access: admins see everything, owners only their own records (enforced server-side)

## Stack

| Layer | Choice | Why |
|---|---|---|
| Backend | **Laravel 12** (PHP 8.2+), MySQL/MariaDB | Runs on low-cost shared hosting |
| Front end | **React 18 + TypeScript**, Vite, Tailwind CSS 4 | Served by Laravel from the same domain |
| Data fetching | TanStack Query | Caching, loading and error states |
| 3D | Three.js via React Three Fiber + drei | Procedural rooms, no 3D files to host |
| Maps | Leaflet, CARTO basemap | Free, no API key |
| PDF | dompdf | Pure PHP, works on shared hosting |
| i18n | i18next (UI) + Laravel translations (API, PDF) | |

**Architecture notes**
- The SPA and the API share one origin and use Laravel's **session cookie + CSRF token**: no tokens in `localStorage`, no CORS.
- Translatable fields (`title`, `description`, room names) are stored as JSON `{fr, en}`, with English falling back to French.
- Rent payment status (`paid`, `partial`, `overdue`, `pending`) is **derived** from amounts and dates, never stored, so it cannot drift.
- Uploads are written to `public/uploads` and resized with GD, because shared hosts cannot create the `storage` symlink.
- The public demo restores itself on the first demo login after 24 h, since free hosting has no cron.
- Three.js (~250 kB gzip) is lazy-loaded: only the tour and editor pages download it.

## Run locally

```bash
composer install && npm install
cp .env.example .env && php artisan key:generate
touch database/database.sqlite && php artisan migrate --seed
npm run build            # or: npm run dev
php artisan serve        # http://localhost:8000
```

Tests (18 feature tests: catalogue, filters, i18n, auth, data isolation between owners, leases, payments, receipts, demo reset):

```bash
php artisan test
npm run typecheck
```

Deployment to shared hosting (InfinityFree or similar): see **[DEPLOYMENT.md](DEPLOYMENT.md)**.

---

## 🇫🇷 Français

Plateforme immobilière complète pour une agence d'Afrique de l'Ouest : un site public d'annonces avec une
**visite 3D interactive de chaque pièce**, et un espace propriétaire pour gérer les biens, locataires, baux,
loyers (avec **quittances PDF**) et interventions.

- **Site public** : recherche multicritère, vue carte, fiches détaillées, demande de visite (sur place ou en vidéo), visite 3D (jour/nuit, meublé/vide, cotes, choix du sol et des murs).
- **Espace propriétaire** : tableau de bord (occupation, encaissements, impayés), éditeur de biens bilingue, éditeur de pièces avec aperçu 3D en direct, baux, loyers et quittances, visites, messages, maintenance.
- **Technique** : Laravel 12 + React/TypeScript, session sécurisée sur le même domaine, données bilingues, 18 tests automatisés, déployable sur un hébergement mutualisé gratuit.

Compte de démonstration : `demo@luxe-agency.com` / `demo2026`.
