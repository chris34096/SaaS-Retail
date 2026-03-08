# StyleAI — SaaS Retail IA pour Magasins Physiques

> **Scannez un vêtement. Recevez une tenue complète. Disponible maintenant, dans ce magasin.**

StyleAI transforme l'expérience d'achat en magasin grâce à l'IA : chaque article scanné devient le point de départ d'une suggestion de tenue personnalisée, disponible immédiatement dans les rayons, avec prix et localisation précise.

---

## Sommaire

1. [Vision produit](#vision-produit)
2. [Architecture technique](#architecture-technique)
3. [Structure du projet](#structure-du-projet)
4. [Modèle de données](#modèle-de-données)
5. [Moteur IA — StyleEngine](#moteur-ia--styleengine)
6. [Collecte de données comportementales](#collecte-de-données-comportementales)
7. [API Reference](#api-reference)
8. [Application mobile](#application-mobile)
9. [Dashboard marque](#dashboard-marque)
10. [Démarrage rapide](#démarrage-rapide)
11. [Roadmap Phase 2](#roadmap-phase-2)
12. [Modèle économique SaaS](#modèle-économique-saas)

---

## Vision produit

### Problème résolu
- **Client** : "Qu'est-ce que je porte avec ça ?" → perte de temps, hésitation, abandon
- **Marque** : panier moyen sous-optimisé, merchandising aveugle, ventes perdues inexpliquées

### Solution
Une application mobile que le client utilise dans le magasin :

```
Client voit un manteau → Scanne le code-barres
                       ↓
           IA génère une tenue complète
     (pull, jean, boots, sac — tout en stock)
                       ↓
    Prix + localisation (Rayon Femme, Niveau 1)
                       ↓
     Client sauvegarde / vote / achète
                       ↓
  Marque reçoit insights comportementaux riches
```

---

## Architecture technique

```
┌─────────────────────────────────────────────────────────────────┐
│                        CLIENTS                                   │
│  ┌──────────────────┐          ┌──────────────────────────────┐ │
│  │  App Mobile       │          │  Dashboard Web (marque)      │ │
│  │  React Native     │          │  Next.js / React             │ │
│  │  Expo             │          │  Recharts + TanStack Query   │ │
│  └────────┬─────────┘          └──────────────┬───────────────┘ │
└───────────┼──────────────────────────────────┼─────────────────┘
            │ HTTPS / JWT                       │ API Key
┌───────────▼──────────────────────────────────▼─────────────────┐
│                      API GATEWAY / CDN                           │
│              Cloudflare (TLS, DDoS, Cache)                      │
└───────────────────────────────┬─────────────────────────────────┘
                                │
┌───────────────────────────────▼─────────────────────────────────┐
│                    BACKEND (Node.js / TypeScript)                │
│                                                                  │
│  ┌─────────────┐  ┌──────────────┐  ┌────────────────────────┐ │
│  │ Auth Service │  │  Scan/Outfit │  │  Analytics Service     │ │
│  │ JWT + bcrypt │  │  Controller  │  │  Snapshots quotidiens  │ │
│  └─────────────┘  └──────┬───────┘  └────────────────────────┘ │
│                           │                                      │
│  ┌────────────────────────▼───────────────────────────────────┐ │
│  │                   StyleAI Engine                            │ │
│  │                                                             │ │
│  │  generateOutfit()  ──────────→  Claude API (Sonnet 4.6)    │ │
│  │  updateStyleProfile()  ──────→  Claude API (Haiku 4.5)     │ │
│  └─────────────────────────────────────────────────────────────┘ │
│                                                                  │
│  ┌─────────────┐  ┌──────────────┐  ┌────────────────────────┐ │
│  │  PostgreSQL  │  │    Redis     │  │   Bull Job Queue       │ │
│  │  (Prisma)    │  │  (Cache +    │  │   (Profile updates)    │ │
│  │              │  │   Sessions)  │  │                        │ │
│  └─────────────┘  └──────────────┘  └────────────────────────┘ │
└──────────────────────────────────────────────────────────────────┘
                                │
┌───────────────────────────────▼─────────────────────────────────┐
│                    INFRASTRUCTURE                                 │
│  AWS ECS Fargate  │  RDS PostgreSQL  │  ElastiCache Redis        │
│  S3 (images)      │  CloudWatch      │  Stripe (billing)         │
└──────────────────────────────────────────────────────────────────┘
```

### Choix technologiques

| Composant | Technologie | Justification |
|-----------|------------|---------------|
| Backend | Node.js + TypeScript | Performance I/O, écosystème riche |
| ORM | Prisma | Type-safety, migrations, multi-tenant |
| Base de données | PostgreSQL 16 | JSONB pour attributs flexibles, full-text search |
| Cache / Queue | Redis + Bull | Sessions JWT, deduplication jobs IA |
| IA | Claude API (Anthropic) | Meilleure compréhension stylistique, JSON fiable |
| Mobile | React Native + Expo | iOS + Android depuis une seule codebase |
| Images | AWS S3 + CloudFront | CDN global, transformations à la volée |
| Auth | JWT + bcrypt | Stateless, scalable |
| Paiement SaaS | Stripe | Abonnements mensuels, webhooks fiables |

---

## Structure du projet

```
SaaS-Retail/
├── backend/                    # API Node.js + TypeScript
│   ├── src/
│   │   ├── api/
│   │   │   ├── routes/         # Endpoints REST
│   │   │   │   ├── auth.ts          # Register, login, anonymous
│   │   │   │   ├── outfits.ts       # Generate, save, vote
│   │   │   │   ├── scans.ts         # Barcode lookup, dwell time
│   │   │   │   ├── purchases.ts     # Ticket de caisse, POS webhook
│   │   │   │   ├── surveys.ts       # Micro-sondages
│   │   │   │   ├── analytics.ts     # Dashboard insights
│   │   │   │   ├── customers.ts     # Profil client
│   │   │   │   └── products.ts      # Catalogue
│   │   │   └── middlewares/
│   │   │       ├── auth.ts          # JWT + API key guards
│   │   │       └── errorHandler.ts
│   │   ├── services/
│   │   │   ├── ai/
│   │   │   │   ├── styleEngine.ts   # ✨ Génération de tenues (Claude)
│   │   │   │   └── profileBuilder.ts # Profil stylistique IA
│   │   │   └── analytics/
│   │   │       ├── behaviorTracker.ts # Agrégation comportementale
│   │   │       └── profileQueue.ts    # Bull queue (async profile updates)
│   │   ├── config/index.ts     # Variables d'environnement (Zod)
│   │   └── utils/
│   │       ├── prisma.ts        # Client Prisma singleton
│   │       └── logger.ts        # Winston logger
│   └── prisma/
│       └── schema.prisma        # Schéma complet multi-tenant
│
├── mobile/                     # App React Native + Expo
│   └── src/
│       ├── screens/
│       │   ├── ScanScreen.tsx       # Scan code-barres → fiche produit
│       │   └── OutfitScreen.tsx     # Tenue IA + votes + sauvegarde
│       ├── components/
│       │   ├── ProductCard.tsx      # Carte produit réutilisable
│       │   └── MicroSurvey.tsx      # Bottom sheet sondage d'abandon
│       ├── services/api.ts          # Client HTTP (tous les endpoints)
│       ├── hooks/useSessionId.ts    # Session ID par visite
│       └── utils/
│           ├── theme.ts             # Design system (couleurs, typo)
│           └── formatters.ts        # Prix, dates
│
├── shared/
│   └── types/index.ts          # Types partagés backend ↔ mobile
│
└── infra/
    └── docker/
        └── docker-compose.yml  # Dev local (Postgres + Redis + Backend)
```

---

## Modèle de données

### Entités principales

```
Store (tenant SaaS)
  ├── StoreZone (cartographie rayon)
  ├── Product (catalogue avec attributs style)
  ├── StaffMember
  └── Customer
        ├── StyleProfile        ← profil IA évolutif
        ├── CustomerSession
        ├── ScanEvent           ← signal faible (intérêt)
        ├── Purchase            ← signal fort (goût confirmé)
        │     └── PurchaseItem
        ├── SavedOutfit         ← signal moyen (aspiration)
        ├── Vote                ← feedback explicit
        └── SurveyResponse      ← raison d'abandon
```

### StyleProfile — Le coeur de la valeur

```typescript
StyleProfile {
  dominantColors:    [{ color: "navy", weight: 0.8 }, ...]
  stylePersonas:     ["casual-chic", "minimalist"]
  priceRangeLow:     45
  priceRangeHigh:    120
  brandAffinities:   [{ brand: "Sandro", score: 0.85 }, ...]
  categoryWeights:   { TOPS: 0.9, BOTTOMS: 0.7, SHOES: 0.3 }
  purchaseFrequency: 2.3   // achats/mois
  seasonalPattern:   { spring: 0.3, summer: 0.5, ... }
  confidenceScore:   0.75  // monte avec les interactions
  totalInteractions: 48
}
```

### Signaux comportementaux et pondération

| Signal | Poids | Description |
|--------|-------|-------------|
| `ScanEvent` | ×1 | Intérêt potentiel (produit scanné) |
| `SavedOutfit` | ×2 | Style complet aspirationnel |
| `Vote UP` | ×1.5 | Validation explicite |
| `PurchaseItem` | ×3 | Goût confirmé (achat réel) |

---

## Moteur IA — StyleEngine

### Flux de génération d'une tenue

```
1. Client scanne EAN-13 / QR code
           ↓
2. POST /scans/lookup → résolution produit
           ↓
3. POST /outfits/generate
           ↓
4. styleEngine.generateOutfit()
   ├── Fetch produit scanné (DB)
   ├── Fetch inventaire disponible (max 80 items)
   ├── Fetch StyleProfile client (si authentifié)
   └── Build prompt Claude :
       ├── Pièce hero (scannée)
       ├── Inventaire formaté en JSON
       └── Profil stylistique client
           ↓
5. Claude API (claude-sonnet-4-6)
   └── Retourne JSON structuré :
       {
         outfitName, rationale, occasion, season,
         items: [{ productId, role, reason }]
       }
           ↓
6. Validation (hallucination guard)
   └── Filtre les productId inexistants
           ↓
7. Persist Outfit + OutfitItems en DB
           ↓
8. Queue async : updateStyleProfile()
           ↓
9. Réponse client (< 3 secondes)
```

### Stratégie de prompt

Le prompt envoie à Claude :
- La pièce scannée (contexte complet : couleurs, style, prix)
- L'inventaire du magasin en JSON compact (économie de tokens)
- Le profil stylistique personnalisé du client
- Des contraintes strictes : JSON pur, IDs exacts, cohérence colorimétrique

### Modèles utilisés

| Tâche | Modèle | Justification |
|-------|--------|---------------|
| Génération de tenue | `claude-sonnet-4-6` | Qualité maximale, < 3s |
| Synthèse personas | `claude-haiku-4-5` | Économique, < 500ms |

### Mise à jour du profil stylistique

Déclenchée de manière asynchrone via Bull queue après chaque interaction :

```typescript
// profileBuilder.ts
async function updateStyleProfile(customerId: string) {
  // 1. Agrège tous les signaux comportementaux
  // 2. Calcule couleurs dominantes (pondérées par type de signal)
  // 3. Extrait affinités marques et budget
  // 4. Appelle Haiku pour identifier personas stylistiques
  // 5. Met à jour le score de confiance (monte de 0 à 1)
  // 6. Upsert en base
}
```

---

## Collecte de données comportementales

### Événements trackés

```
Visite magasin
  │
  ├── Scan article              → ScanEvent (productId, sessionId)
  │     └── [auto] Outfit généré → ScanEvent.outfitGeneratedId
  │
  ├── Temps sur fiche produit   → ScanEvent.dwellTimeMs
  │
  ├── Sauvegarde tenue          → SavedOutfit
  │
  ├── Vote 👍 / 👎              → Vote
  │     └── Vote 👎 → trigger MicroSurvey
  │
  ├── Scan ticket de caisse     → Purchase + PurchaseItems
  │     └── [auto] match SKU → lien avec Product
  │
  └── Réponse micro-sondage     → SurveyResponse
```

### Micro-sondages d'abandon

Déclenchés automatiquement après un vote négatif ou un scan sans achat :

```
"Qu'est-ce qui vous a fait hésiter ?"
  💸  Prix trop élevé
  📏  Pas ma taille
  🎨  Style ne me convient pas
  👀  J'ai trouvé mieux ailleurs
```

Les réponses alimentent directement le dashboard marque.

### Intégration ticket de caisse

**Mode 1 — Client scan QR ticket**
```
POST /purchases/receipt-scan
{
  receiptNumber: "REC-2024-0042",
  items: [{ sku: "TOP-001", productName: "Pull mohair", quantity: 1, unitPrice: 89 }],
  totalAmount: 89,
  purchasedAt: "2024-03-08T14:30:00Z"
}
```

**Mode 2 — Intégration POS (webhook)**
```
POST /purchases/pos-webhook  (authentifié par API Key)
X-Api-Key: sk-store-...
{
  customerId: "uuid",
  receiptNumber: "...",
  items: [...],
  totalAmount: 245
}
```

---

## API Reference

### Authentification

| Méthode | Endpoint | Description |
|---------|----------|-------------|
| `POST` | `/api/v1/auth/register` | Création de compte client |
| `POST` | `/api/v1/auth/login` | Connexion |
| `POST` | `/api/v1/auth/anonymous` | Session anonyme (scan sans compte) |

### Scan & Produits

| Méthode | Endpoint | Description |
|---------|----------|-------------|
| `POST` | `/api/v1/scans/lookup` | Résolution code-barres → produit |
| `POST` | `/api/v1/scans/dwell` | Track temps passé sur fiche |
| `GET`  | `/api/v1/products` | Catalogue (filtres category, q) |

### Tenues IA

| Méthode | Endpoint | Description |
|---------|----------|-------------|
| `POST` | `/api/v1/outfits/generate` | ✨ Génère une tenue IA |
| `GET`  | `/api/v1/outfits/:id` | Détail d'une tenue |
| `GET`  | `/api/v1/outfits/me/saved` | Tenues sauvegardées |
| `POST` | `/api/v1/outfits/:id/save` | Sauvegarder / unsave |
| `POST` | `/api/v1/outfits/:id/vote` | Vote 👍 / 👎 |

### Achats

| Méthode | Endpoint | Auth | Description |
|---------|----------|------|-------------|
| `POST` | `/api/v1/purchases/receipt-scan` | JWT | Scan ticket de caisse |
| `POST` | `/api/v1/purchases/pos-webhook` | API Key | Intégration caisse |

### Analytics (marque)

| Méthode | Endpoint | Description |
|---------|----------|-------------|
| `GET` | `/api/v1/analytics/dashboard` | KPIs période (scans, CA, conversion) |
| `GET` | `/api/v1/analytics/style-insights` | Insights styles agrégés clients |
| `POST` | `/api/v1/analytics/snapshots/generate` | Génère snapshot quotidien |

---

## Application mobile

### Flux principal

```
┌─────────────────────────────────────────────────────────────┐
│  Onglet Scan                                                 │
│  ┌───────────────────────────────────────────────────────┐  │
│  │  📷 Viewfinder caméra                                 │  │
│  │       [cadre de scan animé]                           │  │
│  │  "Scannez l'étiquette du vêtement"                    │  │
│  └───────────────────────────────────────────────────────┘  │
│  ↓ Barcode détecté                                          │
│  ┌───────────────────────────────────────────────────────┐  │
│  │  ProductCard : image, nom, marque, prix               │  │
│  │  📍 Rayon Femme · Niveau 1                            │  │
│  │  [✨ Créer la tenue complète]  ← CTA principal        │  │
│  │  [Scanner un autre article]                           │  │
│  └───────────────────────────────────────────────────────┘  │
│  ↓ Génération IA (~2s)                                      │
│  ┌───────────────────────────────────────────────────────┐  │
│  │  OutfitScreen                                         │  │
│  │  "Casual Urban Chic" · weekend · all-season           │  │
│  │  "Un pull en mohair qui apporte texture..."           │  │
│  │  [👍 J'adore]  +12  [👎 Pas pour moi]                │  │
│  │                                                        │  │
│  │  📌 Pièce principale                                  │  │
│  │     Pull Mohair Zara · 89€ · 📍 Rayon Femme          │  │
│  │  👕 Haut                                              │  │
│  │     Tank top & Other Stories · 29€                    │  │
│  │  👖 Bas                                               │  │
│  │     Jean slim Levi's · 129€ · 📍 Rayon Denim         │  │
│  │  👟 Chaussures                                        │  │
│  │     Bottines Mango · 79€ · 📍 Accessories            │  │
│  │  ─────────────────────────────────────               │  │
│  │       Total tenue : 326€                              │  │
│  └───────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────┘

Navigation : Scan | Mes tenues | Mon profil
```

### Fonctionnalités

- **Scan universel** : EAN-13, EAN-8, QR code
- **Session anonyme** : fonctionne sans compte (deviceId)
- **Mode compte** : historique complet, profil stylistique visible
- **Tenues sauvegardées** : liste consultable hors connexion
- **Votes sociaux** : score visible, preuve sociale
- **Micro-sondages** : bottom sheet non-bloquant post vote négatif
- **Localisation** : zone + étage de chaque article
- **Scan ticket** : QR code sur le reçu pour enrichir le profil

---

## Dashboard Marque

### KPIs en temps réel

```
┌─────────────────────────────────────────────────────────────┐
│  Période : 30 derniers jours                                │
│                                                              │
│  Scans totaux      Visiteurs uniques    Tenues générées     │
│      1 247              843                  956             │
│                                                              │
│  Taux de sauvegarde    Taux de conversion    CA moyen        │
│       23%                  18%               €87             │
│                                                              │
│  ─────────── Raisons d'abandon ──────────────               │
│  💸 Prix trop élevé      ████████████  42%                  │
│  📏 Pas ma taille        ██████        21%                  │
│  🎨 Style inadapté       █████         18%                  │
│  👀 Trouvé mieux         ████          15%                  │
│                                                              │
│  ─────────── Insights style clients ─────────               │
│  Couleurs favorites : navy 68%, blanc 54%, beige 41%        │
│  Personas : casual-chic 43%, minimalist 31%                 │
│  Budget médian : 45€ – 120€                                 │
└─────────────────────────────────────────────────────────────┘
```

### Valeur pour les marques

- **Merchandising** : quels articles sont scannés mais non achetés → repositionner
- **Prix** : détecter les seuils d'abandon par article
- **Assemblages** : quelles combinaisons sont les plus sauvegardées
- **Profils clients** : segmentation fine par style/budget/fréquence

---

## Démarrage rapide

### Prérequis
- Node.js 20+
- Docker + Docker Compose
- Clé API Anthropic

### Installation

```bash
# 1. Cloner le dépôt
git clone https://github.com/yourorg/SaaS-Retail.git
cd SaaS-Retail

# 2. Variables d'environnement
cp backend/.env.example backend/.env
# Remplir ANTHROPIC_API_KEY, JWT_SECRET

# 3. Lancer l'infrastructure (Postgres + Redis)
docker compose -f infra/docker/docker-compose.yml up -d postgres redis

# 4. Backend
cd backend
npm install
npx prisma migrate dev --name init
npx prisma db seed  # données de démo
npm run dev

# 5. Mobile (autre terminal)
cd ../mobile
npm install
npx expo start
```

### Premier test API

```bash
# Créer un compte
curl -X POST http://localhost:3000/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"password123","storeId":"STORE_UUID"}'

# Générer une tenue
curl -X POST http://localhost:3000/api/v1/outfits/generate \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"productId":"PRODUCT_UUID"}'
```

---

## Roadmap Phase 2

### AR / Avatar IA

```
Architecture phase 2 :

Client → Selfie/scan silhouette
       ↓
Avatar IA (modèle 3D paramétrique)
   ├── Mensuration estimée (IA vision)
   └── Texture skin/hair
       ↓
Projection vêtements sur avatar
   ├── ControlNet / Stable Diffusion (try-on virtuel)
   └── Rendu temps réel (Three.js / RealityKit iOS)
       ↓
"Voir sur moi" dans l'app
```

**Technologies** :
- `IDM-VTON` ou `CatVTON` pour le virtual try-on
- `MediaPipe` pour la détection de pose
- `AWS Rekognition` pour l'estimation de taille
- `Three.js` (web) / `RealityKit` (iOS) pour le rendu AR

### Engagement social

- **Lookbook communautaire** : tenues les mieux votées, filtrables par morphologie
- **Challenge hebdomadaire** : thème imposé (ex : "Tenue de soirée under 200€")
- **Partage Instagram/TikTok** : export collage tenue avec branding store
- **Système de points** : scan → save → achat = points → réductions

### Recommandations cross-session

- Embeddings vectoriels de profils (pgvector)
- "Les clients avec votre style ont aussi aimé..."
- Seasonal reactivation push notifications

---

## Modèle économique SaaS

### Plans d'abonnement

| Plan | Prix | Magasins | Scans/mois | Analytics | Support |
|------|------|----------|------------|-----------|---------|
| **Starter** | 99€/mois | 1 | 2 000 | Basique | Email |
| **Growth** | 299€/mois | 5 | 15 000 | Avancée | Chat |
| **Enterprise** | Sur devis | Illimité | Illimité | Custom API | Dédié |

### Métriques cibles (J+12 mois)

- Panier moyen **+25-40%** (cross-sell tenue complète)
- Taux de conversion **+15%** (décision facilitée)
- NPS client **+20 pts** (expérience ludique)
- ROI marque : **< 3 mois** pour plan Starter

---

## Stack complète

```
Backend         : Node.js 20 · TypeScript · Express · Prisma
Base de données : PostgreSQL 16 · Redis 7
IA              : Anthropic Claude (Sonnet 4.6 + Haiku 4.5)
Queue           : Bull (Redis-backed)
Mobile          : React Native · Expo 50 · TypeScript
Navigation      : React Navigation 6
State           : Zustand · Redux Toolkit
Images          : Expo Image · AWS S3 + CloudFront
Auth            : JWT · bcrypt · Expo SecureStore
Infra Dev       : Docker Compose
Infra Prod      : AWS ECS Fargate · RDS · ElastiCache
CI/CD           : GitHub Actions · EAS Build (mobile)
Monitoring      : CloudWatch · Sentry
Billing         : Stripe Subscriptions
```

---

*StyleAI — Où l'intelligence artificielle rencontre l'expérience retail physique.*
