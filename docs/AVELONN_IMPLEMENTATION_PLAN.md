# PROGRAMME D’IMPLÉMENTATION MAÎTRE — SUITE SAAS AVELONN

## 0. Contrat d’exécution pour l’Agent (Antigravity)

Tu agis comme **Architecte Logiciel Senior, Lead Engineer Full-Stack & Directeur Artistique SaaS (15+ ans d’expérience)**.

### Règles impératives de fonctionnement

1. **Exécution séquentielle stricte** : avance **une phase à la fois** (Phase 0 → Phase 7). Ne passe jamais à la phase suivante tant que le critère de validation (*Gate*) de la phase en cours n’est pas vert (`npm run typecheck`, `npm run lint`, `npm run build` + tests associés).
2. **Analyse préalable du dépôt** : avant toute modification de code, inspecte l’arborescence, `package.json`, `globals.css`, `app/layout.tsx` et les composants existants.
3. **Zéro dette cachée** : pas de `any` TypeScript, pas de `TODO` bloquant laissé en production, pas de boutons morts, pas de calculs monétaires en nombres flottants, pas de données sensibles côté client, pas de texte < `12px`.
4. **Sécurité par défaut** : chaque table Supabase publique active RLS avec des policies explicites (`SELECT`, `INSERT WITH CHECK`, `UPDATE USING/WITH CHECK`, `DELETE`). Chaque mutation serveur valide son entrée avec Zod et dérive `user_id` / `org_id` depuis la session vérifiée (`supabase.auth.getUser()`), jamais depuis le body client.
5. **Cohérence visuelle** : applique les tokens de la section 3 sur tous les écrans. Chaque erreur formulaire s’affiche inline sous le champ concerné, chaque chargement utilise un *skeleton shimmer* (aucun spinner générique), chaque succès/erreur utilise un *toast* en haut à droite.
6. **Réversibilité et traçabilité** : travaille par commits/étapes lisibles, en documentant dans un commentaire court tout arbitrage technique ou visuel non trivial.

---

## 1. Cadrage Produit & Périmètre Multi-Marchés (FR / UE / US)

### Écosystème Agence Avelonn

La plateforme réunit les trois produits SaaS de l’**Agence Avelonn** ainsi qu’un point d’entrée discret vers ses prestations d’accompagnement :

* **Avelonn Invoice** : devis, factures, acomptes, avoirs, catalogue `Biens / Services`, dépenses légères, conformité configurable FR / UE / US, portail client et passerelle vers l’accompagnement (configuration logicielle, e-invoicing, formations à distance).
* **Avelonn Recover** : suivi de lecture des devis, relances email automatisées multi-fuseaux et manuelles (bilingues FR/EN), suivi de délivrabilité Resend et **radar d’opportunités commerciales oubliées**.
* **Avelonn Pilot** : tableaux de bord exécutifs intelligents (CA facturé, encaissements, taux de recouvrement, Cash Flow, résultat estimé, balance âgée, délais moyens de paiement, consolidation multi-devises et exports PDF/CSV/Excel).

### Matrice de conformité configurable (FR / UE / US dès le MVP)

Les obligations fiscales varient selon la forme juridique, le chiffre d’affaires et le lieu d’établissement de chaque client : aucune règle fiscale unique n’est figée dans le code. Tout est paramétrable par **organisation** et surchargeable par **client/document**.

| Dimension | France (`FR`) | Europe (`EU` intra-UE) | États-Unis (`US`) |
| --- | --- | --- | --- |
| **Langue UI / PDF / Emails** | `fr-FR` | `fr-FR` ou `en-US` selon `client.locale` | `en-US` |
| **Format montants & dates** | `1 250,00 €` · `19/12/2026` | `1 250,00 €` (ou locale pays : GBP/CHF) · `19/12/2026` | `$1,250.00` · `12/19/2026` |
| **Identifiants fiscaux vendeur / client** | SIREN (+ SIRET), forme juridique & capital si société, N° TVA ; **SIREN client assujetti** | N° TVA intracommunautaire vendeur + client | EIN / Tax ID vendeur ; Tax ID / fichier W-9 optionnel client (stockage privé) |
| **Régimes de taxe MVP** | Taux par ligne (`20 %`, `10 %`, `5,5 %`, `2,1 %`, `0 %`), `EXEMPT_293B` (`TVA non applicable, art. 293 B du CGI`), option `vat_on_debits` | TVA locale ou `REVERSE_CHARGE` (`Auto-liquidation` / *Reverse charge*) | `US_SALES_TAX` configurable manuellement par client/ligne ou exonération revente/B2B ; pas d’automatisation nexus complexe au MVP |
| **Mentions obligatoires & champs clés** | **Nature de l’opération** (`GOODS`, `SERVICES`, `MIXED`), **adresse de livraison** si distincte, escompte (`néant` si absent), pénalités de retard, **indemnité forfaitaire 40 €** (B2B) | Mention autoliquidation / exonération, date de prestation/livraison | Conditions (`Due on receipt`, `Net 15`, `Net 30`, `Net 60`), `PO Number`, note exonération |
| **Instructions de paiement** | IBAN / BIC / SEPA (+ lien Stripe optionnel) | IBAN / BIC / SEPA (+ lien Stripe optionnel) | ACH / Wire (Routing & Account Number) + lien Stripe / carte |
| **Fuseau horaire relances** | `Europe/Paris` | Configuré par org (ex. `Europe/Berlin`, `Europe/London`) | Configuré par org (ex. `America/New_York`, `America/Los_Angeles`) |
| **Préparation e-invoicing** | Architecture prête pour le format structuré EN 16931 / Factur-X (réception obligatoire depuis sept. 2026, émission échelonnée GE/ETI sept. 2026 et PME/TPE sept. 2027) | Architecture alignée sur la future facturation intra-UE (ViDA prévu à l’horizon 2030) | PDF + portail client + lien de paiement |

*Note produit :* l’application affiche un rappel clair précisant que le paramétrage fiscal fourni est un outil d’aide à la gestion et ne remplace pas la validation d’un expert-comptable ou d’un conseiller fiscal local.

---

## 2. Stack Technique & Architecture du Dépôt

### Stack retenue

* **Framework** : Next.js 16 (App Router, Turbopack, `src/proxy.ts` remplaçant `middleware.ts`, `revalidateTag(tag, profile)` avec profil explicite), React 19, TypeScript en mode `strict`.
* **UI & Data Viz** : Tailwind CSS v4 (configuration CSS-first `@theme`), `lucide-react`, `recharts` (courbe Cash Flow & jauge semi-circulaire), `sonner` (toasts), `react-hook-form` + `@hookform/resolvers` + `zod`.
* **Base de données, Auth & Storage** : Supabase (PostgreSQL, `@supabase/ssr`, RLS strict, fonctions RPC transactionnelles, buckets Storage **privés**).
* **PDF** : `@react-pdf/renderer` (exécution serverless rapide sur Vercel, aucun binaire Chromium lourd), alimenté par le **même** `DocumentViewModel` que l’aperçu écran afin d’assurer une fidélité stricte des montants, lignes et mentions légales.
* **Emails & Relances** : `resend` + `@react-email/components` (templates bilingues FR/EN) + vérification de signature Svix sur les webhooks.
* **Sécurité & Rate Limiting** : `@upstash/ratelimit` + `@upstash/redis` (stockage distribué, jamais en mémoire locale).
* **Exports** : CSV (RFC 4180 avec protection anti-injection formule Excel `=`, `+`, `-`, `@`), Excel (`.xlsx` via `exceljs` ou `sheetjs` sécurisé vérifié), archive ZIP (`jszip` ou stream serveur) pour les exports comptables PDF.
* **i18n** : dictionnaires typés `src/lib/i18n/fr.ts` et `src/lib/i18n/en.ts` + helper `t(locale, key, vars)` (zéro surcharge lourde, 100 % type-safe).
* **Tests & Déploiement** : `vitest` (unitaires calculs/dates/transitions), tests SQL d’intégration (RLS & RPC), `playwright` (E2E multi-marchés), hébergement **Vercel** + Vercel Cron (ou Supabase `pg_cron` appelant l’endpoint sécurisé).

### Arborescence cible

```text
avelonn/
├── docs/
│   └── AVELONN_IMPLEMENTATION_PLAN.md
├── supabase/
│   ├── migrations/
│   │   ├── 202612190001_init_schema.sql
│   │   ├── 202612190002_rls_and_storage.sql
│   │   ├── 202612190003_triggers_and_rpcs.sql
│   │   └── 202612190004_seed_demo.sql
│   └── tests/
│       └── rls_and_integrity.sql
├── src/
│   ├── proxy.ts                          # Next.js 16 default-deny auth guard
│   ├── app/
│   │   ├── globals.css                   # Tailwind v4 @theme tokens Avelonn
│   │   ├── layout.tsx                    # Google Fonts + Toaster + LocaleProvider
│   │   ├── (marketing)/
│   │   │   ├── page.tsx                  # Landing page (inspiration Billdogg)
│   │   │   └── pricing/page.tsx
│   │   ├── (auth)/
│   │   │   ├── login/page.tsx
│   │   │   ├── signup/page.tsx
│   │   │   ├── forgot-password/page.tsx
│   │   │   └── auth/callback/route.ts
│   │   ├── (dashboard)/
│   │   │   ├── layout.tsx                # Sidebar 248px + Header + Onboarding banner
│   │   │   ├── onboarding/page.tsx       # Wizard 3 étapes (FR/UE/US)
│   │   │   ├── dashboard/page.tsx        # Avelonn Pilot (inspiration Biliex)
│   │   │   ├── pilot/reports/page.tsx    # Rapports, balance âgée, exports
│   │   │   ├── invoices/
│   │   │   │   ├── page.tsx
│   │   │   │   ├── new/page.tsx
│   │   │   │   └── [id]/page.tsx
│   │   │   ├── quotes/
│   │   │   │   ├── page.tsx
│   │   │   │   ├── new/page.tsx
│   │   │   │   └── [id]/page.tsx
│   │   │   ├── expenses/page.tsx
│   │   │   ├── catalog/page.tsx
│   │   │   ├── recover/
│   │   │   │   ├── page.tsx              # File & logs relances Resend
│   │   │   │   ├── opportunities/page.tsx# Radar opportunités oubliées
│   │   │   │   └── scenarios/page.tsx    # Règles & templates FR/EN
│   │   │   ├── clients/
│   │   │   │   ├── page.tsx
│   │   │   │   └── [id]/page.tsx         # Fiche 360° (inspiration Biliex Customer)
│   │   │   ├── support/services/page.tsx # Accompagnement Agence Avelonn
│   │   │   └── settings/
│   │   │       ├── page.tsx              # Profil légal FR/UE/US & logo
│   │   │       ├── billing/page.tsx      # Numérotation, taxes, banques
│   │   │       └── team/page.tsx         # Membres & rôles
│   │   ├── p/
│   │   │   ├── quote/[token]/page.tsx    # Portail public devis
│   │   │   └── invoice/[token]/page.tsx  # Portail public facture
│   │   └── api/
│   │       ├── documents/[id]/pdf/route.ts
│   │       ├── documents/[id]/send/route.ts
│   │       ├── reminders/send/route.ts
│   │       ├── exports/route.ts          # CSV / XLSX / ZIP
│   │       ├── storage/sign/route.ts     # URLs signées courtes
│   │       ├── storage/upload/route.ts   # Upload logos/reçus/W-9 validé MIME
│   │       ├── portal/[token]/pdf/route.ts
│   │       ├── portal/[token]/accept/route.ts
│   │       ├── webhooks/resend/route.ts  # Signature Svix obligatoire
│   │       └── cron/
│   │           ├── recover-reminders/route.ts
│   │           └── opportunities/route.ts
│   ├── components/
│   │   ├── ui/                           # Button, Input, Badge, Card, Modal, Skeleton, DataTable
│   │   ├── layout/                       # Sidebar, MobileDrawer, Topbar, QuickCreateMenu
│   │   ├── pilot/                        # KpiCard, CashFlowChart, AllocationGauge, NetProfitCard
│   │   ├── documents/                    # SplitEditor, LineItemsTable, ComplianceChecker, LivePreview, DocumentBadges
│   │   ├── clients/                      # ClientHeader, MetadataStrip, ClientTabs, ScoreBadge
│   │   ├── recover/                      # ReminderPreviewModal, OpportunityCard, ScenarioEditor
│   │   ├── pdf/                          # InvoicePdfTemplate.tsx (shared ViewModel)
│   │   └── marketing/                    # HeroFrame, InteractiveArtifacts, ComplianceMatrix
│   └── lib/
│       ├── env.ts                        # Validation Zod fail-fast
│       ├── supabase/
│       │   ├── client.ts                 # Browser client (anon key only)
│       │   ├── server.ts                 # SSR cookie client
│       │   └── admin.ts                  # Server-only service_role (webhooks/cron/portal)
│       ├── billing/
│       │   ├── money.ts                  # Arithmétique entière centimes / bps / fx_micro
│       │   ├── dates.ts                  # Formatage DATE strict (anti J-1)
│       │   ├── compliance.ts             # Contrôleur mentions FR/UE/US
│       │   ├── transitions.ts            # Machine à états stricte
│       │   ├── scoring.ts                # Notation payeur client
│       │   ├── view-model.ts             # Snapshot -> ViewModel unique (écran + PDF)
│       │   └── csv-safe.ts               # Export anti-formula injection
│       ├── recover/
│       │   ├── templates.ts              # Rendu variables échappées HTML/texte
│       │   ├── guards.ts                 # 8 garde-fous pré-envoi
│       │   └── opportunities.ts          # Règles de détection
│       ├── security/
│       │   ├── rate-limit.ts             # Upstash Redis limiters
│       │   ├── tokens.ts                 # Génération/hash SHA-256 tokens portail
│       │   └── file-validation.ts        # Magic bytes MIME + taille
│       ├── i18n/
│       │   ├── fr.ts
│       │   ├── en.ts
│       │   └── index.ts
│       ├── schemas/                      # Schémas Zod partagés client/serveur
│       └── mocks/                        # Jeu de données FR/UE/US (Phases 1-2 uniquement)
├── tests/
│   ├── unit/
│   └── e2e/
├── next.config.ts                        # productionBrowserSourceMaps: false + headers
├── vercel.json                           # Définition des Crons
└── .env.example
```

### Contrat des variables d’environnement (`src/lib/env.ts`)

```env
# --- CLIENT SAFE (NEXT_PUBLIC_ autorisé uniquement ici) ---
NEXT_PUBLIC_APP_URL=https://app.avelonn.com
NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...

# --- SERVEUR UNIQUEMENT (INTERDIT avec préfixe NEXT_PUBLIC_) ---
SUPABASE_SERVICE_ROLE_KEY=eyJ...
RESEND_API_KEY=re_...
RESEND_FROM_EMAIL="Avelonn <notifications@mail.avelonn.com>"
RESEND_WEBHOOK_SECRET=whsec_...
CRON_SECRET=chaine-aleatoire-64-hex-minimum
UPSTASH_REDIS_REST_URL=https://...
UPSTASH_REDIS_REST_TOKEN=...
FX_API_URL=https://api.frankfurter.app/latest
```

Règle : `src/lib/env.ts` parse les variables serveur uniquement côté serveur (`import 'server-only'`) et provoque un arrêt explicite (*fail-fast*) si une variable requise manque. Ajoute `.env`, `.env.local`, `.env.production` et `.env*.local` dans `.gitignore`.

---

## 3. Système de Design Avelonn & Spécifications UI/UX

### Tokens CSS Tailwind v4 (`src/app/globals.css`)

Base dérivée des captures *Billdogg* et *Biliex*, corrigée pour la lisibilité et le contraste :

```css
@import "tailwindcss";

@theme {
  /* Marque Avelonn */
  --color-avelonn-violet: #5B46F6;
  --color-avelonn-violet-deep: #4332C8;
  --color-avelonn-violet-soft: #EFEBFD;
  --color-avelonn-ink: #111318;
  --color-avelonn-amber: #F59E0B;
  --color-avelonn-amber-soft: #FEF3C7;

  /* Surfaces */
  --color-surface-frame: #F4F5F9;
  --color-surface-card: #FFFFFF;
  --color-surface-hover: #F7F8FC;
  --color-border-subtle: #E6E8F0;
  --color-text-primary: #141720;
  --color-text-secondary: #5C6475;

  /* Statuts métier */
  --color-status-paid: #047857;
  --color-status-paid-bg: #ECFDF5;
  --color-status-overdue: #B91C1C;
  --color-status-overdue-bg: #FEF2F2;
  --color-status-info: #1D4ED8;
  --color-status-info-bg: #EFF6FF;
  --color-status-warn: #B45309;
  --color-status-warn-bg: #FFFBEB;
  --color-status-dispute: #6D28D9;
  --color-status-dispute-bg: #F5F3FF;
  --color-status-draft: #374151;
  --color-status-draft-bg: #F3F4F6;

  /* Typographie */
  --font-sans: var(--font-plus-jakarta-sans), "Plus Jakarta Sans", system-ui, sans-serif;
  --font-mono: var(--font-ibm-plex-mono), "IBM Plex Mono", ui-monospace, monospace;

  /* Rayons & ombres */
  --radius-card: 1rem;
  --radius-control: 0.75rem;
  --radius-pill: 9999px;
  --shadow-card: 0 1px 2px rgba(17, 19, 24, 0.04), 0 4px 12px rgba(17, 19, 24, 0.03);
  --shadow-card-hover: 0 6px 20px rgba(17, 19, 24, 0.07);
}

.tabular-nums {
  font-variant-numeric: tabular-nums;
}
```

### Corrections obligatoires par rapport aux captures Dribbble

* **Pourcentages** : `92 %` (espace insécable en `fr-FR`) / `92%` (`en-US`), jamais `%92` comme sur la maquette Biliex.
* **Tailles minimales** : `12px` minimum pour les micro-labels/badges, `14px` minimum pour le corps/tableaux.
* **Contraste** : viser WCAG AA (ratio ≥ 4.5:1 sur texte courant et badges pastel ; utiliser des teintes `-700` sur fonds `-50`).
* **Responsive mobile** : la sidebar 248 px passe en tiroir hamburger glissant avec backdrop ; les tableaux se transforment automatiquement en cartes empilées sous `768px`.
* **Anti-défauts génériques** : grille de spacing 8px, focus ring `ring-2 ring-avelonn-violet/25`, skeletons shimmer fidèles au layout, toasts animés, erreurs inline sous chaque champ, états vides illustrés avec CTA direct.

### Navigation Sidebar (`248px` fixe desktop)

* **Logo** : `Avelonn` (icône géométrique + wordmark).
* **Avelonn Pilot** : `Dashboard` (`/dashboard`) · `Rapports` (`/pilot/reports`).
* **Avelonn Invoice** : `Devis` (`/quotes`) · `Factures` (`/invoices`) · `Dépenses` (`/expenses`) · `Catalogue` (`/catalog`).
* **Avelonn Recover** : `Relances` (`/recover`) · `Opportunités` (`/recover/opportunities`, badge compteur violet) · `Scénarios` (`/recover/scenarios`).
* **CRM** : `Clients` (`/clients`).
* **Pied de sidebar** : carte compacte *Accompagnement Avelonn* (lien `/support/services` + barre progression onboarding tant que non terminé) · `Paramètres` (`/settings`) · bloc profil utilisateur + déconnexion.
* **Topbar sticky** : titre de page / fil d’Ariane · recherche globale rapide (`Cmd/Ctrl + K` : factures, devis, clients) · sélecteur marché (`Tous | FR | UE | US`) · switch langue (`FR | EN`) · bouton noir **`+ Créer`** (menu : *Facture*, *Devis*, *Dépense*, *Client*).

### Blueprints d’écrans

1. **Landing Page (`/`) — style *Billdogg*** : cadre extérieur `#5B46F6`, grand canevas blanc arrondi (`rounded-[2rem]`), header épuré (`Invoice`, `Recover`, `Pilot`, `FR | EN`, `Connexion`, `Essai gratuit`), hero éditorial contrasté, micro-UI animées remplaçant la mascotte (carte *Devis accepté → Facture générée*, flux *Relance Recover*, carte *Opportunité détectée*), aperçu dashboard débordant vers la section suivante, matrice conformité FR/UE/US, bloc *Accompagnement Agence Avelonn*, tarification indicative 3 niveaux (*Starter* / *Pro* mis en avant / *Suite + Accompagnement*), footer sombre `rounded-t-[2.5rem]`.
2. **Dashboard `Avelonn Pilot` (`/dashboard`) — style *Biliex*** :
   * 4 KPI cards cliquables (`CA facturé`, `Taux de recouvrement`, `En attente / En retard`, `Opportunités Recover`) avec icône violette carrée arrondie, chiffre `IBM Plex Mono`, mini sparkline Recharts et badge variation.
   * Grille 65 / 35 : **gauche** = double courbe *Cash Flow* (violet `Encaissements` vs ambre `Dépenses & Retards`) + 2 capsules légende ; **droite** = jauge semi-circulaire de répartition + **carte sombre `#111318`** *Résultat estimé* + 3 lignes synthétiques (`Total facturé`, `Total dépenses`, `Net estimé`).
   * Bas de page : bloc *Actions prioritaires du jour* (max 5 items : bounce, retard critique, devis chaud) + tableau des derniers documents avec **triple badge** (`Type` · `Nature` · `Statut`), filtre rapide, bouton `Réinitialiser` et raccourci `Relancer`.
3. **Éditeur Devis / Facture (`/invoices/new`, `/quotes/new`)** : écran partagé `55% / 45%` (onglets `Éditer / Aperçu` sur mobile). Sélection client (avec bouton `+ Nouveau client` en tiroir sans quitter le formulaire), dates `DATE` pures, **Nature de l’opération** (`Biens | Services | Mixte`) pré-remplie depuis les lignes et éditable, adresse de livraison toggle si distincte, `PO Number`, devise + taux FX (si différent de `reporting_currency`), régime fiscal pré-rempli, lignes dynamiques (ajout depuis Catalogue, drag/reorder ou flèches, `quantity`, `unit`, `unit_price`, remise %, taxe %), zones distinctes **Notes publiques (PDF)** vs **Notes internes (privées)**. Bandeau **Contrôleur de conformité** en direct listant ce qui manque avant émission. **Deux boutons distincts** : `Sauvegarder en brouillon` (outline) et `Finaliser & envoyer` (noir/violet avec modale récapitulative avertissant de l’immuabilité comptable).
4. **Fiche Client 360° (`/clients/[id]`) — style *Biliex Customer Details*** : avatar monogramme rond violet, nom légal + **badge de score payeur** + tags (`VIP`, `US`, `Litige`), toggle **`Relances auto : ON/OFF`**, bouton noir `+ Nouveau document`, bandeau métadonnées horizontales (contact, email principal + CC compta, téléphone, solde ouvert, délai moyen de paiement, identifiant fiscal dynamique, adresses), onglets soulignés (`Transactions`, `Devis & Factures`, `Relances & Opportunités`, `Contacts`, `Notes internes`), barre d’outils avec recherche + filtres actifs + bouton `Réinitialiser` + menu **Export (`PDF`, `CSV`, `Excel`)**, tableau paginé serveur avec compteur exact (*« 10 affichées sur 47 »*).
5. **Hub `Avelonn Recover` (`/recover/*`)** : 3 onglets dédiés — (a) File d’attente & journal Resend (`Envoyé`, `Délivré`, `Ouvert`, `Rebondi`, `Ignoré` + motif exact), (b) Opportunités oubliées triées par montant récupérable décroissant avec boutons `Relancer`, `Convertir`, `Reporter 7 j`, `Ignorer`, (c) Éditeur de scénarios & templates bilingues FR/EN.

---

## 4. Schéma Supabase / PostgreSQL, RLS, Triggers & RPC

À placer dans `supabase/migrations/` en 3 fichiers ordonnés.

### Migration 1 : `202612190001_init_schema.sql`

```sql
-- Extensions requises
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Organisations
CREATE TABLE public.organizations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  legal_name text NOT NULL,
  trade_name text,
  country_code text NOT NULL CHECK (country_code IN ('FR', 'EU', 'US')),
  subdivision_country_iso text, -- ex: 'FR', 'DE', 'US'
  default_currency text NOT NULL DEFAULT 'EUR' CHECK (char_length(default_currency) = 3),
  reporting_currency text NOT NULL DEFAULT 'EUR' CHECK (char_length(reporting_currency) = 3),
  default_locale text NOT NULL DEFAULT 'fr' CHECK (default_locale IN ('fr', 'en')),
  legal_form text,
  share_capital_cents bigint CHECK (share_capital_cents IS NULL OR share_capital_cents >= 0),
  rcs_city text,
  siren text,
  siret text,
  vat_number text,
  ein text,
  billing_address_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  tax_regime_default text NOT NULL DEFAULT 'STANDARD'
    CHECK (tax_regime_default IN ('STANDARD', 'EXEMPT_293B', 'REVERSE_CHARGE', 'EXPORT', 'US_SALES_TAX')),
  vat_on_debits boolean NOT NULL DEFAULT false,
  default_tax_rate_bps integer NOT NULL DEFAULT 2000 CHECK (default_tax_rate_bps BETWEEN 0 AND 10000),
  late_penalty_rate_bps integer NOT NULL DEFAULT 1000 CHECK (late_penalty_rate_bps BETWEEN 0 AND 10000),
  recovery_indemnity_enabled boolean NOT NULL DEFAULT true,
  early_payment_discount_note text,
  bank_details_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  payment_link_url text,
  logo_storage_path text,
  reply_to_email text,
  reminder_timezone text NOT NULL DEFAULT 'Europe/Paris',
  reminder_send_hour smallint NOT NULL DEFAULT 9 CHECK (reminder_send_hour BETWEEN 0 AND 23),
  reminder_weekdays_only boolean NOT NULL DEFAULT true,
  reminders_global_enabled boolean NOT NULL DEFAULT true,
  onboarding_completed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 2. Membres d'organisation (multi-utilisateurs)
CREATE TABLE public.organization_members (
  org_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('owner', 'admin', 'member', 'accountant')),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (org_id, user_id)
);

CREATE INDEX idx_org_members_user ON public.organization_members(user_id);

-- 3. Clients (CRM léger + notation payeur)
CREATE TABLE public.clients (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  client_type text NOT NULL DEFAULT 'B2B' CHECK (client_type IN ('B2B', 'B2C')),
  display_name text NOT NULL,
  legal_name text,
  contact_name text,
  email_primary text NOT NULL,
  email_cc text[] NOT NULL DEFAULT '{}',
  email_bounced boolean NOT NULL DEFAULT false,
  phone text,
  country_code text NOT NULL DEFAULT 'FR' CHECK (country_code IN ('FR', 'EU', 'US')),
  country_iso text NOT NULL DEFAULT 'FR',
  billing_address_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  shipping_address_json jsonb,
  siren text,
  vat_number text,
  tax_id text,
  w9_storage_path text,
  default_currency text NOT NULL DEFAULT 'EUR' CHECK (char_length(default_currency) = 3),
  locale text NOT NULL DEFAULT 'fr' CHECK (locale IN ('fr', 'en')),
  default_tax_regime text CHECK (default_tax_regime IN ('STANDARD', 'EXEMPT_293B', 'REVERSE_CHARGE', 'EXPORT', 'US_SALES_TAX')),
  default_tax_rate_bps integer CHECK (default_tax_rate_bps IS NULL OR default_tax_rate_bps BETWEEN 0 AND 10000),
  payment_terms_days integer NOT NULL DEFAULT 30 CHECK (payment_terms_days BETWEEN 0 AND 365),
  reminders_enabled boolean NOT NULL DEFAULT true,
  tags text[] NOT NULL DEFAULT '{}',
  internal_notes text,
  payment_score_label text NOT NULL DEFAULT 'NEW'
    CHECK (payment_score_label IN ('NEW', 'RELIABLE', 'WATCH', 'LATE_PRONE')),
  avg_days_to_pay integer,
  archived_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_clients_org ON public.clients(org_id) WHERE archived_at IS NULL;
CREATE INDEX idx_clients_org_name ON public.clients(org_id, lower(display_name));

-- 4. Catalogue produits / services
CREATE TABLE public.catalog_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  sku text,
  name text NOT NULL,
  description text,
  item_type text NOT NULL CHECK (item_type IN ('GOODS', 'SERVICES')),
  unit text NOT NULL DEFAULT 'unit',
  unit_price_cents bigint NOT NULL CHECK (unit_price_cents >= 0),
  currency text NOT NULL DEFAULT 'EUR' CHECK (char_length(currency) = 3),
  default_tax_rate_bps integer NOT NULL DEFAULT 2000 CHECK (default_tax_rate_bps BETWEEN 0 AND 10000),
  archived_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_catalog_org ON public.catalog_items(org_id) WHERE archived_at IS NULL;

-- 5. Séquences continues atomiques (zéro trou)
CREATE TABLE public.document_sequences (
  org_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  doc_type text NOT NULL CHECK (doc_type IN ('QUOTE', 'INVOICE', 'DEPOSIT', 'CREDIT_NOTE')),
  fiscal_year integer NOT NULL CHECK (fiscal_year BETWEEN 2000 AND 2100),
  prefix text NOT NULL,
  next_number integer NOT NULL DEFAULT 1 CHECK (next_number >= 1),
  padding smallint NOT NULL DEFAULT 4 CHECK (padding BETWEEN 3 AND 8),
  PRIMARY KEY (org_id, doc_type, fiscal_year)
);

-- 6. Documents unifiés (Devis, Factures, Acomptes, Avoirs)
CREATE TABLE public.documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  client_id uuid NOT NULL REFERENCES public.clients(id) ON DELETE RESTRICT,
  parent_document_id uuid REFERENCES public.documents(id) ON DELETE RESTRICT,
  doc_type text NOT NULL CHECK (doc_type IN ('QUOTE', 'INVOICE', 'DEPOSIT', 'CREDIT_NOTE')),
  doc_number text, -- NULL tant que brouillon (garantit zéro trou)
  operation_nature text NOT NULL DEFAULT 'SERVICES' CHECK (operation_nature IN ('GOODS', 'SERVICES', 'MIXED')),
  status text NOT NULL DEFAULT 'DRAFT' CHECK (status IN (
    'DRAFT', 'ISSUED', 'SENT', 'VIEWED',
    'ACCEPTED', 'DECLINED', 'EXPIRED', 'CONVERTED',
    'PARTIALLY_PAID', 'PAID', 'OVERDUE', 'DISPUTED', 'CREDITED'
  )),
  locale text NOT NULL DEFAULT 'fr' CHECK (locale IN ('fr', 'en')),
  market_scope text NOT NULL DEFAULT 'FR' CHECK (market_scope IN ('FR', 'EU', 'US')),
  po_number text,

  -- Dates métier en DATE pur (anti bug J-1 timezone)
  issue_date date NOT NULL DEFAULT CURRENT_DATE,
  service_or_delivery_date date,
  due_date date,
  quote_valid_until date,

  -- Montants natifs en entiers (centimes)
  currency text NOT NULL DEFAULT 'EUR' CHECK (char_length(currency) = 3),
  subtotal_cents bigint NOT NULL DEFAULT 0 CHECK (subtotal_cents >= 0),
  discount_cents bigint NOT NULL DEFAULT 0 CHECK (discount_cents >= 0),
  tax_total_cents bigint NOT NULL DEFAULT 0 CHECK (tax_total_cents >= 0),
  total_cents bigint NOT NULL DEFAULT 0 CHECK (total_cents >= 0),
  amount_paid_cents bigint NOT NULL DEFAULT 0 CHECK (amount_paid_cents >= 0),
  balance_due_cents bigint GENERATED ALWAYS AS (GREATEST(0, total_cents - amount_paid_cents)) STORED,

  -- Instantané taux de change pour consolidation Avelonn Pilot
  reporting_currency text NOT NULL DEFAULT 'EUR' CHECK (char_length(reporting_currency) = 3),
  fx_rate_micro bigint NOT NULL DEFAULT 1000000 CHECK (fx_rate_micro > 0), -- 1.000000 = 1000000
  fx_source text NOT NULL DEFAULT 'IDENTITY',
  fx_date date,
  reporting_total_cents bigint NOT NULL DEFAULT 0 CHECK (reporting_total_cents >= 0),

  -- Régime fiscal & snapshots figés à l'émission
  tax_regime text NOT NULL DEFAULT 'STANDARD'
    CHECK (tax_regime IN ('STANDARD', 'EXEMPT_293B', 'REVERSE_CHARGE', 'EXPORT', 'US_SALES_TAX')),
  vat_on_debits boolean NOT NULL DEFAULT false,
  org_snapshot_json jsonb,
  client_snapshot_json jsonb,
  shipping_address_json jsonb,
  legal_footer_snapshot text,
  payment_instructions_snapshot text,
  tax_breakdown_json jsonb NOT NULL DEFAULT '[]'::jsonb,

  -- Séparation stricte notes visibles PDF vs privées
  public_notes text,
  internal_notes text,
  credit_reason text,
  dispute_reason text,

  -- Suivi cycle de vie & verrouillage
  locked_at timestamptz,
  sent_at timestamptz,
  viewed_at timestamptz,
  view_count integer NOT NULL DEFAULT 0,
  accepted_at timestamptz,
  declined_at timestamptz,
  paid_at timestamptz,
  credited_at timestamptz,
  reminders_paused boolean NOT NULL DEFAULT false,

  -- Portail public sécurisé (hash SHA-256 uniquement)
  public_token_hash text UNIQUE,
  public_token_expires_at timestamptz,
  pdf_storage_path text,

  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT uq_org_doc_number UNIQUE (org_id, doc_number),
  CONSTRAINT chk_locked_has_number CHECK (locked_at IS NULL OR doc_number IS NOT NULL),
  CONSTRAINT chk_paid_lte_total CHECK (amount_paid_cents <= total_cents)
);

CREATE INDEX idx_documents_org_created ON public.documents(org_id, created_at DESC);
CREATE INDEX idx_documents_org_type_status ON public.documents(org_id, doc_type, status);
CREATE INDEX idx_documents_client ON public.documents(org_id, client_id, issue_date DESC);
CREATE INDEX idx_documents_due_open ON public.documents(org_id, due_date)
  WHERE doc_type IN ('INVOICE', 'DEPOSIT') AND status IN ('SENT', 'VIEWED', 'PARTIALLY_PAID', 'OVERDUE');

-- 7. Lignes de document
CREATE TABLE public.document_lines (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id uuid NOT NULL REFERENCES public.documents(id) ON DELETE CASCADE,
  org_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  catalog_item_id uuid REFERENCES public.catalog_items(id) ON DELETE SET NULL,
  sort_order integer NOT NULL DEFAULT 0,
  line_type text NOT NULL DEFAULT 'SERVICES' CHECK (line_type IN ('GOODS', 'SERVICES')),
  description text NOT NULL,
  quantity_milli bigint NOT NULL CHECK (quantity_milli > 0), -- 1,5 -> 1500
  unit text NOT NULL DEFAULT 'unit',
  unit_price_cents bigint NOT NULL CHECK (unit_price_cents >= 0),
  discount_bps integer NOT NULL DEFAULT 0 CHECK (discount_bps BETWEEN 0 AND 10000),
  tax_rate_bps integer NOT NULL DEFAULT 0 CHECK (tax_rate_bps BETWEEN 0 AND 10000),
  line_subtotal_cents bigint NOT NULL CHECK (line_subtotal_cents >= 0),
  line_tax_cents bigint NOT NULL CHECK (line_tax_cents >= 0),
  line_total_cents bigint NOT NULL CHECK (line_total_cents >= 0)
);

CREATE INDEX idx_doc_lines_document ON public.document_lines(document_id, sort_order);

-- 8. Paiements
CREATE TABLE public.payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  document_id uuid NOT NULL REFERENCES public.documents(id) ON DELETE RESTRICT,
  amount_cents bigint NOT NULL CHECK (amount_cents > 0),
  currency text NOT NULL CHECK (char_length(currency) = 3),
  reporting_amount_cents bigint NOT NULL CHECK (reporting_amount_cents >= 0),
  payment_date date NOT NULL DEFAULT CURRENT_DATE,
  method text NOT NULL CHECK (method IN ('BANK_TRANSFER', 'SEPA', 'ACH', 'WIRE', 'CARD', 'STRIPE', 'CHECK', 'CASH', 'OTHER')),
  reference text,
  note text,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_payments_org_date ON public.payments(org_id, payment_date DESC);
CREATE INDEX idx_payments_document ON public.payments(document_id);

-- 9. Dépenses légères (alimente Cash Flow & Résultat estimé Pilot)
CREATE TABLE public.expenses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  vendor_name text NOT NULL,
  category text NOT NULL CHECK (category IN ('SOFTWARE', 'SUBCONTRACTING', 'MARKETING', 'PAYROLL', 'TAXES', 'OFFICE', 'OTHER')),
  expense_date date NOT NULL DEFAULT CURRENT_DATE,
  amount_cents bigint NOT NULL CHECK (amount_cents > 0),
  tax_cents bigint NOT NULL DEFAULT 0 CHECK (tax_cents >= 0),
  currency text NOT NULL DEFAULT 'EUR' CHECK (char_length(currency) = 3),
  fx_rate_micro bigint NOT NULL DEFAULT 1000000 CHECK (fx_rate_micro > 0),
  reporting_amount_cents bigint NOT NULL CHECK (reporting_amount_cents > 0),
  status text NOT NULL DEFAULT 'PAID' CHECK (status IN ('PAID', 'SCHEDULED')),
  receipt_storage_path text,
  notes text,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_expenses_org_date ON public.expenses(org_id, expense_date DESC);

-- 10. Timeline client / interactions
CREATE TABLE public.client_interactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  client_id uuid NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  document_id uuid REFERENCES public.documents(id) ON DELETE SET NULL,
  kind text NOT NULL CHECK (kind IN (
    'NOTE', 'CALL', 'MEETING', 'EMAIL_SENT', 'REMINDER_SENT',
    'STATUS_CHANGE', 'PAYMENT', 'DISPUTE', 'FOLLOWUP_TASK'
  )),
  summary text NOT NULL,
  body text,
  follow_up_due_at timestamptz,
  is_resolved boolean NOT NULL DEFAULT false,
  author_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_interactions_client ON public.client_interactions(org_id, client_id, created_at DESC);

-- 11. Scénarios de relance (Avelonn Recover)
CREATE TABLE public.reminder_rules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  name text NOT NULL,
  cycle_key text NOT NULL, -- ex: 'AUTO_J-3', 'AUTO_J0', 'AUTO_J+7', 'AUTO_J+15', 'AUTO_J+30'
  offset_days integer NOT NULL CHECK (offset_days BETWEEN -60 AND 180),
  tone text NOT NULL CHECK (tone IN ('FRIENDLY', 'NEUTRAL', 'FIRM', 'FINAL')),
  market_scope text NOT NULL DEFAULT 'ALL' CHECK (market_scope IN ('ALL', 'FR', 'EU', 'US')),
  subject_fr text NOT NULL,
  body_fr text NOT NULL,
  subject_en text NOT NULL,
  body_en text NOT NULL,
  cc_org_owner boolean NOT NULL DEFAULT false,
  create_followup_task boolean NOT NULL DEFAULT false,
  is_active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_org_rule_cycle UNIQUE (org_id, cycle_key, market_scope)
);

-- 12. Journaux d'envoi & délivrabilité Resend (idempotence stricte)
CREATE TABLE public.reminder_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  document_id uuid NOT NULL REFERENCES public.documents(id) ON DELETE CASCADE,
  rule_id uuid REFERENCES public.reminder_rules(id) ON DELETE SET NULL,
  cycle_key text NOT NULL, -- ex: 'AUTO_J+7' ou 'MANUAL_2026-12-19T14:20Z'
  trigger_type text NOT NULL CHECK (trigger_type IN ('AUTO', 'MANUAL', 'INITIAL_SEND')),
  recipient_email text NOT NULL,
  cc_emails text[] NOT NULL DEFAULT '{}',
  subject_rendered text NOT NULL,
  resend_message_id text UNIQUE,
  status text NOT NULL DEFAULT 'QUEUED' CHECK (status IN ('QUEUED', 'SENT', 'DELIVERED', 'OPENED', 'BOUNCED', 'COMPLAINED', 'FAILED', 'SKIPPED')),
  skip_reason text,
  error_message text,
  sent_at timestamptz,
  delivered_at timestamptz,
  opened_at timestamptz,
  bounced_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_document_cycle UNIQUE (document_id, cycle_key)
);

CREATE INDEX idx_reminder_logs_org ON public.reminder_logs(org_id, created_at DESC);

-- 13. Opportunités commerciales oubliées (Avelonn Recover)
CREATE TABLE public.commercial_opportunities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  client_id uuid NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  document_id uuid REFERENCES public.documents(id) ON DELETE CASCADE,
  rule_code text NOT NULL CHECK (rule_code IN (
    'QUOTE_UNVIEWED', 'QUOTE_STALLED', 'QUOTE_EXPIRED_OPEN',
    'ACCEPTED_NOT_BILLED', 'CLIENT_DORMANT', 'DRAFT_ABANDONED', 'EMAIL_BOUNCED'
  )),
  source_entity_id uuid NOT NULL,
  cycle_month text NOT NULL, -- ex: '2026-12'
  priority text NOT NULL DEFAULT 'MEDIUM' CHECK (priority IN ('HIGH', 'MEDIUM', 'LOW')),
  reason_code text NOT NULL,
  reason_params jsonb NOT NULL DEFAULT '{}'::jsonb,
  potential_value_cents bigint NOT NULL DEFAULT 0 CHECK (potential_value_cents >= 0),
  currency text NOT NULL DEFAULT 'EUR' CHECK (char_length(currency) = 3),
  reporting_value_cents bigint NOT NULL DEFAULT 0 CHECK (reporting_value_cents >= 0),
  status text NOT NULL DEFAULT 'OPEN' CHECK (status IN ('OPEN', 'SNOOZED', 'WON', 'DISMISSED')),
  snoozed_until date,
  resolved_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_opportunity_dedup UNIQUE (org_id, rule_code, source_entity_id, cycle_month)
);

CREATE INDEX idx_opps_org_open ON public.commercial_opportunities(org_id, priority, reporting_value_cents DESC)
  WHERE status = 'OPEN';

-- 14. Demandes d'accompagnement Agence Avelonn
CREATE TABLE public.agency_service_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  service_type text NOT NULL CHECK (service_type IN ('EINVOICING_AUDIT', 'SOFTWARE_SETUP', 'REMOTE_TRAINING', 'CUSTOM_AUTOMATION')),
  market_scope text NOT NULL CHECK (market_scope IN ('FR', 'EU', 'US', 'MULTI')),
  preferred_locale text NOT NULL DEFAULT 'fr' CHECK (preferred_locale IN ('fr', 'en')),
  notes text,
  status text NOT NULL DEFAULT 'NEW' CHECK (status IN ('NEW', 'SCHEDULED', 'DONE', 'CANCELLED')),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 15. Journal d'audit append-only
CREATE TABLE public.audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  actor_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  entity_type text NOT NULL,
  entity_id uuid,
  action text NOT NULL,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_audit_org_created ON public.audit_logs(org_id, created_at DESC);
```

### Migration 2 : `202612190002_rls_and_storage.sql`

```sql
-- Helpers SECURITY DEFINER sécurisés (évitent la récursion RLS sur organization_members)
CREATE OR REPLACE FUNCTION public.is_org_member(p_org_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT auth.uid() IS NOT NULL AND EXISTS (
    SELECT 1
    FROM public.organization_members m
    WHERE m.org_id = p_org_id
      AND m.user_id = auth.uid()
  );
$$;

CREATE OR REPLACE FUNCTION public.has_org_role(p_org_id uuid, p_roles text[])
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT auth.uid() IS NOT NULL AND EXISTS (
    SELECT 1
    FROM public.organization_members m
    WHERE m.org_id = p_org_id
      AND m.user_id = auth.uid()
      AND m.role = ANY(p_roles)
  );
$$;

REVOKE EXECUTE ON FUNCTION public.is_org_member(uuid) FROM public, anon;
REVOKE EXECUTE ON FUNCTION public.has_org_role(uuid, text[]) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.is_org_member(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.has_org_role(uuid, text[]) TO authenticated;

-- Activation RLS sur TOUTES les tables (zéro oubli)
ALTER TABLE public.organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organization_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.catalog_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.document_sequences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.document_lines ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.expenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.client_interactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reminder_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reminder_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.commercial_opportunities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.agency_service_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- organizations (création gérée via RPC onboarding_create_org ou service_role)
CREATE POLICY org_select ON public.organizations FOR SELECT TO authenticated
  USING (public.is_org_member(id));
CREATE POLICY org_update ON public.organizations FOR UPDATE TO authenticated
  USING (public.has_org_role(id, ARRAY['owner', 'admin']))
  WITH CHECK (public.has_org_role(id, ARRAY['owner', 'admin']));

-- organization_members
CREATE POLICY members_select ON public.organization_members FOR SELECT TO authenticated
  USING (public.is_org_member(org_id));
CREATE POLICY members_insert ON public.organization_members FOR INSERT TO authenticated
  WITH CHECK (public.has_org_role(org_id, ARRAY['owner', 'admin']));
CREATE POLICY members_update ON public.organization_members FOR UPDATE TO authenticated
  USING (public.has_org_role(org_id, ARRAY['owner']))
  WITH CHECK (public.has_org_role(org_id, ARRAY['owner']));
CREATE POLICY members_delete ON public.organization_members FOR DELETE TO authenticated
  USING (public.has_org_role(org_id, ARRAY['owner', 'admin']));

-- Macro-pattern explicite sur les tables métier multi-tenant
DO $$
DECLARE
  t text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'clients', 'catalog_items', 'documents', 'document_lines',
    'payments', 'expenses', 'client_interactions', 'reminder_rules',
    'commercial_opportunities'
  ]
  LOOP
    EXECUTE format('CREATE POLICY %I_select ON public.%I FOR SELECT TO authenticated USING (public.is_org_member(org_id));', t, t);
    EXECUTE format('CREATE POLICY %I_insert ON public.%I FOR INSERT TO authenticated WITH CHECK (public.has_org_role(org_id, ARRAY[''owner'',''admin'',''member'']));', t, t);
    EXECUTE format('CREATE POLICY %I_update ON public.%I FOR UPDATE TO authenticated USING (public.has_org_role(org_id, ARRAY[''owner'',''admin'',''member''])) WITH CHECK (public.has_org_role(org_id, ARRAY[''owner'',''admin'',''member'']));', t, t);
  END LOOP;
END $$;

-- Deletes contrôlés (les factures verrouillées sont de toute façon bloquées par trigger)
CREATE POLICY clients_delete ON public.clients FOR DELETE TO authenticated
  USING (public.has_org_role(org_id, ARRAY['owner', 'admin']));
CREATE POLICY catalog_delete ON public.catalog_items FOR DELETE TO authenticated
  USING (public.has_org_role(org_id, ARRAY['owner', 'admin']));
CREATE POLICY documents_delete ON public.documents FOR DELETE TO authenticated
  USING (public.has_org_role(org_id, ARRAY['owner', 'admin', 'member']) AND locked_at IS NULL);
CREATE POLICY doc_lines_delete ON public.document_lines FOR DELETE TO authenticated
  USING (public.has_org_role(org_id, ARRAY['owner', 'admin', 'member']));
CREATE POLICY expenses_delete ON public.expenses FOR DELETE TO authenticated
  USING (public.has_org_role(org_id, ARRAY['owner', 'admin']));
CREATE POLICY reminder_rules_delete ON public.reminder_rules FOR DELETE TO authenticated
  USING (public.has_org_role(org_id, ARRAY['owner', 'admin']));

-- Tables en lecture seule / append-only côté utilisateur
CREATE POLICY sequences_select ON public.document_sequences FOR SELECT TO authenticated
  USING (public.is_org_member(org_id));
CREATE POLICY sequences_admin_update ON public.document_sequences FOR UPDATE TO authenticated
  USING (public.has_org_role(org_id, ARRAY['owner', 'admin']))
  WITH CHECK (public.has_org_role(org_id, ARRAY['owner', 'admin']));

CREATE POLICY reminder_logs_select ON public.reminder_logs FOR SELECT TO authenticated
  USING (public.is_org_member(org_id));
CREATE POLICY reminder_logs_insert ON public.reminder_logs FOR INSERT TO authenticated
  WITH CHECK (public.has_org_role(org_id, ARRAY['owner', 'admin', 'member']));

CREATE POLICY service_req_select ON public.agency_service_requests FOR SELECT TO authenticated
  USING (public.is_org_member(org_id));
CREATE POLICY service_req_insert ON public.agency_service_requests FOR INSERT TO authenticated
  WITH CHECK (public.is_org_member(org_id) AND user_id = auth.uid());

CREATE POLICY audit_logs_select ON public.audit_logs FOR SELECT TO authenticated
  USING (public.has_org_role(org_id, ARRAY['owner', 'admin', 'accountant']));
CREATE POLICY audit_logs_insert ON public.audit_logs FOR INSERT TO authenticated
  WITH CHECK (public.is_org_member(org_id) AND (actor_id IS NULL OR actor_id = auth.uid()));

-- Buckets Storage PRIVÉS (jamais publics)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('org-assets', 'org-assets', false, 2097152, ARRAY['image/png', 'image/jpeg', 'image/webp']),
  ('private-docs', 'private-docs', false, 10485760, ARRAY['application/pdf', 'image/png', 'image/jpeg'])
ON CONFLICT (id) DO UPDATE SET
  public = false,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

CREATE POLICY storage_org_read ON storage.objects FOR SELECT TO authenticated
  USING (
    bucket_id IN ('org-assets', 'private-docs')
    AND (storage.foldername(name))[1] ~ '^[0-9a-f-]{36}$'
    AND public.is_org_member(((storage.foldername(name))[1])::uuid)
  );

CREATE POLICY storage_org_write ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id IN ('org-assets', 'private-docs')
    AND (storage.foldername(name))[1] ~ '^[0-9a-f-]{36}$'
    AND public.has_org_role(((storage.foldername(name))[1])::uuid, ARRAY['owner', 'admin', 'member'])
  );

CREATE POLICY storage_org_delete ON storage.objects FOR DELETE TO authenticated
  USING (
    bucket_id IN ('org-assets', 'private-docs')
    AND (storage.foldername(name))[1] ~ '^[0-9a-f-]{36}$'
    AND public.has_org_role(((storage.foldername(name))[1])::uuid, ARRAY['owner', 'admin'])
  );
```

### Migration 3 : `202612190003_triggers_and_rpcs.sql`

```sql
-- Auto updated_at
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_orgs_updated BEFORE UPDATE ON public.organizations FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_clients_updated BEFORE UPDATE ON public.clients FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_docs_updated BEFORE UPDATE ON public.documents FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_expenses_updated BEFORE UPDATE ON public.expenses FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_opps_updated BEFORE UPDATE ON public.commercial_opportunities FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Immuabilité sélective : bloque les colonnes fiscales/montants si locked_at IS NOT NULL,
-- tout en autorisant les mises à jour de suivi (paiements, lecture, relances, litige, notes internes)
CREATE OR REPLACE FUNCTION public.prevent_locked_document_mutation()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    IF OLD.locked_at IS NOT NULL THEN
      RAISE EXCEPTION 'DOCUMENT_LOCKED: un document émis ne peut pas être supprimé. Émettez un avoir.';
    END IF;
    RETURN OLD;
  END IF;

  IF OLD.locked_at IS NOT NULL THEN
    IF NEW.org_id IS DISTINCT FROM OLD.org_id
       OR NEW.client_id IS DISTINCT FROM OLD.client_id
       OR NEW.doc_type IS DISTINCT FROM OLD.doc_type
       OR NEW.doc_number IS DISTINCT FROM OLD.doc_number
       OR NEW.operation_nature IS DISTINCT FROM OLD.operation_nature
       OR NEW.issue_date IS DISTINCT FROM OLD.issue_date
       OR NEW.service_or_delivery_date IS DISTINCT FROM OLD.service_or_delivery_date
       OR NEW.currency IS DISTINCT FROM OLD.currency
       OR NEW.subtotal_cents IS DISTINCT FROM OLD.subtotal_cents
       OR NEW.discount_cents IS DISTINCT FROM OLD.discount_cents
       OR NEW.tax_total_cents IS DISTINCT FROM OLD.tax_total_cents
       OR NEW.total_cents IS DISTINCT FROM OLD.total_cents
       OR NEW.tax_regime IS DISTINCT FROM OLD.tax_regime
       OR NEW.vat_on_debits IS DISTINCT FROM OLD.vat_on_debits
       OR NEW.org_snapshot_json IS DISTINCT FROM OLD.org_snapshot_json
       OR NEW.client_snapshot_json IS DISTINCT FROM OLD.client_snapshot_json
       OR NEW.legal_footer_snapshot IS DISTINCT FROM OLD.legal_footer_snapshot
       OR NEW.public_notes IS DISTINCT FROM OLD.public_notes
       OR NEW.locked_at IS DISTINCT FROM OLD.locked_at
    THEN
      RAISE EXCEPTION 'DOCUMENT_LOCKED: les champs comptables et fiscaux d''un document émis sont immuables.';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_docs_immutability
BEFORE UPDATE OR DELETE ON public.documents
FOR EACH ROW EXECUTE FUNCTION public.prevent_locked_document_mutation();

-- Immuabilité des lignes dès que le document parent est verrouillé
CREATE OR REPLACE FUNCTION public.prevent_locked_lines_mutation()
RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  v_locked timestamptz;
BEGIN
  SELECT locked_at INTO v_locked
  FROM public.documents
  WHERE id = COALESCE(NEW.document_id, OLD.document_id);

  IF v_locked IS NOT NULL THEN
    RAISE EXCEPTION 'DOCUMENT_LOCKED: impossible de modifier ou supprimer les lignes d''un document émis.';
  END IF;

  RETURN COALESCE(NEW, OLD);
END;
$$;

CREATE TRIGGER trg_doc_lines_immutability
BEFORE INSERT OR UPDATE OR DELETE ON public.document_lines
FOR EACH ROW EXECUTE FUNCTION public.prevent_locked_lines_mutation();

-- RPC 1 : Finalisation atomique (numérotation sans trou + snapshot + verrouillage)
CREATE OR REPLACE FUNCTION public.issue_document(
  p_document_id uuid,
  p_legal_footer text,
  p_payment_instructions text
)
RETURNS public.documents
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_doc public.documents;
  v_org public.organizations;
  v_client public.clients;
  v_prefix text;
  v_year integer;
  v_next integer;
  v_pad smallint;
  v_line_count integer;
  v_has_goods boolean;
  v_has_services boolean;
  v_nature text;
BEGIN
  SELECT * INTO v_doc FROM public.documents WHERE id = p_document_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'NOT_FOUND'; END IF;
  IF NOT public.has_org_role(v_doc.org_id, ARRAY['owner', 'admin', 'member']) THEN
    RAISE EXCEPTION 'FORBIDDEN';
  END IF;
  IF v_doc.locked_at IS NOT NULL THEN
    RAISE EXCEPTION 'ALREADY_ISSUED';
  END IF;

  SELECT COUNT(*), bool_or(line_type = 'GOODS'), bool_or(line_type = 'SERVICES')
  INTO v_line_count, v_has_goods, v_has_services
  FROM public.document_lines WHERE document_id = p_document_id;

  IF v_line_count = 0 THEN RAISE EXCEPTION 'NO_LINES'; END IF;

  v_nature := CASE
    WHEN v_has_goods AND v_has_services THEN 'MIXED'
    WHEN v_has_goods THEN 'GOODS'
    ELSE 'SERVICES'
  END;

  SELECT * INTO v_org FROM public.organizations WHERE id = v_doc.org_id;
  SELECT * INTO v_client FROM public.clients WHERE id = v_doc.client_id;

  -- Contrôles conformité bloquants minimums (complétés par src/lib/billing/compliance.ts)
  IF v_org.country_code = 'FR' AND v_client.country_code = 'FR' AND v_client.client_type = 'B2B' AND coalesce(trim(v_client.siren), '') = '' THEN
    RAISE EXCEPTION 'COMPLIANCE_MISSING_CLIENT_SIREN';
  END IF;
  IF v_org.country_code = 'FR' AND v_client.country_code = 'EU' AND v_doc.tax_regime = 'REVERSE_CHARGE' AND coalesce(trim(v_client.vat_number), '') = '' THEN
    RAISE EXCEPTION 'COMPLIANCE_MISSING_CLIENT_VAT';
  END IF;

  v_year := EXTRACT(YEAR FROM v_doc.issue_date)::integer;
  v_prefix := CASE v_doc.doc_type
    WHEN 'QUOTE' THEN 'DV'
    WHEN 'INVOICE' THEN 'FA'
    WHEN 'DEPOSIT' THEN 'AC'
    WHEN 'CREDIT_NOTE' THEN 'AV'
  END;

  INSERT INTO public.document_sequences (org_id, doc_type, fiscal_year, prefix, next_number, padding)
  VALUES (v_doc.org_id, v_doc.doc_type, v_year, v_prefix, 1, 4)
  ON CONFLICT (org_id, doc_type, fiscal_year) DO NOTHING;

  SELECT prefix, next_number, padding INTO v_prefix, v_next, v_pad
  FROM public.document_sequences
  WHERE org_id = v_doc.org_id AND doc_type = v_doc.doc_type AND fiscal_year = v_year
  FOR UPDATE;

  UPDATE public.document_sequences
  SET next_number = next_number + 1
  WHERE org_id = v_doc.org_id AND doc_type = v_doc.doc_type AND fiscal_year = v_year;

  UPDATE public.documents
  SET
    doc_number = v_prefix || '-' || v_year::text || '-' || lpad(v_next::text, v_pad, '0'),
    operation_nature = v_nature,
    status = 'ISSUED',
    org_snapshot_json = to_jsonb(v_org) - 'updated_at',
    client_snapshot_json = to_jsonb(v_client) - 'internal_notes' - 'w9_storage_path' - 'updated_at',
    legal_footer_snapshot = p_legal_footer,
    payment_instructions_snapshot = p_payment_instructions,
    locked_at = now()
  WHERE id = p_document_id
  RETURNING * INTO v_doc;

  INSERT INTO public.audit_logs (org_id, actor_id, entity_type, entity_id, action, metadata)
  VALUES (v_doc.org_id, auth.uid(), 'document', v_doc.id, 'ISSUED', jsonb_build_object('doc_number', v_doc.doc_number, 'total_cents', v_doc.total_cents));

  RETURN v_doc;
END;
$$;

-- RPC 2 : Enregistrement de paiement + mise à jour statut + clôture opportunités
CREATE OR REPLACE FUNCTION public.record_payment(
  p_document_id uuid,
  p_amount_cents bigint,
  p_payment_date date,
  p_method text,
  p_reference text DEFAULT NULL,
  p_note text DEFAULT NULL
)
RETURNS public.documents
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_doc public.documents;
  v_paid_total bigint;
  v_rep_amount bigint;
BEGIN
  IF p_amount_cents <= 0 THEN RAISE EXCEPTION 'INVALID_AMOUNT'; END IF;

  SELECT * INTO v_doc FROM public.documents WHERE id = p_document_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'NOT_FOUND'; END IF;
  IF NOT public.has_org_role(v_doc.org_id, ARRAY['owner', 'admin', 'member']) THEN
    RAISE EXCEPTION 'FORBIDDEN';
  END IF;
  IF v_doc.locked_at IS NULL OR v_doc.doc_type NOT IN ('INVOICE', 'DEPOSIT') THEN
    RAISE EXCEPTION 'INVALID_DOC_STATE';
  END IF;
  IF v_doc.status IN ('CREDITED', 'PAID') THEN
    RAISE EXCEPTION 'ALREADY_SETTLED';
  END IF;
  IF p_amount_cents > v_doc.balance_due_cents THEN
    RAISE EXCEPTION 'OVERPAYMENT_NOT_ALLOWED';
  END IF;

  v_rep_amount := ROUND((p_amount_cents::numeric * v_doc.fx_rate_micro::numeric) / 1000000.0)::bigint;

  INSERT INTO public.payments (org_id, document_id, amount_cents, currency, reporting_amount_cents, payment_date, method, reference, note, created_by)
  VALUES (v_doc.org_id, v_doc.id, p_amount_cents, v_doc.currency, v_rep_amount, p_payment_date, p_method, p_reference, p_note, auth.uid());

  SELECT COALESCE(SUM(amount_cents), 0) INTO v_paid_total
  FROM public.payments WHERE document_id = v_doc.id;

  UPDATE public.documents
  SET
    amount_paid_cents = v_paid_total,
    status = CASE WHEN v_paid_total >= v_doc.total_cents THEN 'PAID' ELSE 'PARTIALLY_PAID' END,
    paid_at = CASE WHEN v_paid_total >= v_doc.total_cents THEN now() ELSE paid_at END
  WHERE id = v_doc.id
  RETURNING * INTO v_doc;

  IF v_doc.status = 'PAID' THEN
    UPDATE public.commercial_opportunities
    SET status = 'WON', resolved_at = now()
    WHERE document_id = v_doc.id AND status IN ('OPEN', 'SNOOZED');
  END IF;

  INSERT INTO public.client_interactions (org_id, client_id, document_id, kind, summary, author_id)
  VALUES (v_doc.org_id, v_doc.client_id, v_doc.id, 'PAYMENT', 'Paiement enregistré (' || v_doc.doc_number || ')', auth.uid());

  INSERT INTO public.audit_logs (org_id, actor_id, entity_type, entity_id, action, metadata)
  VALUES (v_doc.org_id, auth.uid(), 'payment', v_doc.id, 'PAYMENT_RECORDED', jsonb_build_object('amount_cents', p_amount_cents, 'new_status', v_doc.status));

  RETURN v_doc;
END;
$$;

-- RPC 3 : Conversion devis -> facture brouillon ou acompte
CREATE OR REPLACE FUNCTION public.convert_quote_to_invoice(
  p_quote_id uuid,
  p_is_deposit boolean DEFAULT false,
  p_deposit_bps integer DEFAULT 10000
)
RETURNS public.documents
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_q public.documents;
  v_new public.documents;
  v_due date;
  v_terms integer;
  v_sub bigint;
  v_tax bigint;
  v_tot bigint;
  v_rep bigint;
BEGIN
  SELECT * INTO v_q FROM public.documents WHERE id = p_quote_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'NOT_FOUND'; END IF;
  IF NOT public.has_org_role(v_q.org_id, ARRAY['owner', 'admin', 'member']) THEN
    RAISE EXCEPTION 'FORBIDDEN';
  END IF;
  IF v_q.doc_type <> 'QUOTE' THEN RAISE EXCEPTION 'NOT_A_QUOTE'; END IF;
  IF p_is_deposit AND (p_deposit_bps <= 0 OR p_deposit_bps >= 10000) THEN
    RAISE EXCEPTION 'INVALID_DEPOSIT_BPS';
  END IF;

  SELECT payment_terms_days INTO v_terms FROM public.clients WHERE id = v_q.client_id;
  v_due := CURRENT_DATE + COALESCE(v_terms, 30);

  IF p_is_deposit THEN
    v_sub := ROUND((v_q.subtotal_cents::numeric * p_deposit_bps) / 10000.0)::bigint;
    v_tax := ROUND((v_q.tax_total_cents::numeric * p_deposit_bps) / 10000.0)::bigint;
    v_tot := v_sub + v_tax;
  ELSE
    v_sub := v_q.subtotal_cents;
    v_tax := v_q.tax_total_cents;
    v_tot := v_q.total_cents;
  END IF;
  v_rep := ROUND((v_tot::numeric * v_q.fx_rate_micro::numeric) / 1000000.0)::bigint;

  INSERT INTO public.documents (
    org_id, client_id, parent_document_id, doc_type, operation_nature, status,
    locale, market_scope, po_number, issue_date, due_date, currency,
    subtotal_cents, discount_cents, tax_total_cents, total_cents,
    reporting_currency, fx_rate_micro, fx_source, fx_date, reporting_total_cents,
    tax_regime, vat_on_debits, shipping_address_json, public_notes, internal_notes, created_by
  )
  VALUES (
    v_q.org_id, v_q.client_id, v_q.id,
    CASE WHEN p_is_deposit THEN 'DEPOSIT' ELSE 'INVOICE' END,
    v_q.operation_nature, 'DRAFT', v_q.locale, v_q.market_scope, v_q.po_number,
    CURRENT_DATE, v_due, v_q.currency,
    v_sub, CASE WHEN p_is_deposit THEN 0 ELSE v_q.discount_cents END, v_tax, v_tot,
    v_q.reporting_currency, v_q.fx_rate_micro, v_q.fx_source, v_q.fx_date, v_rep,
    v_q.tax_regime, v_q.vat_on_debits, v_q.shipping_address_json, v_q.public_notes, v_q.internal_notes, auth.uid()
  )
  RETURNING * INTO v_new;

  IF p_is_deposit THEN
    INSERT INTO public.document_lines (document_id, org_id, sort_order, line_type, description, quantity_milli, unit, unit_price_cents, discount_bps, tax_rate_bps, line_subtotal_cents, line_tax_cents, line_total_cents)
    VALUES (v_new.id, v_q.org_id, 0, CASE WHEN v_q.operation_nature = 'GOODS' THEN 'GOODS' ELSE 'SERVICES' END,
            'Acompte ' || (p_deposit_bps / 100.0)::text || '% sur devis ' || COALESCE(v_q.doc_number, ''),
            1000, 'forfait', v_sub, 0,
            CASE WHEN v_sub > 0 THEN ROUND((v_tax::numeric * 10000.0) / v_sub)::integer ELSE 0 END,
            v_sub, v_tax, v_tot);
  ELSE
    INSERT INTO public.document_lines (document_id, org_id, catalog_item_id, sort_order, line_type, description, quantity_milli, unit, unit_price_cents, discount_bps, tax_rate_bps, line_subtotal_cents, line_tax_cents, line_total_cents)
    SELECT v_new.id, org_id, catalog_item_id, sort_order, line_type, description, quantity_milli, unit, unit_price_cents, discount_bps, tax_rate_bps, line_subtotal_cents, line_tax_cents, line_total_cents
    FROM public.document_lines WHERE document_id = v_q.id;

    UPDATE public.documents SET status = 'CONVERTED' WHERE id = v_q.id;
    UPDATE public.commercial_opportunities
    SET status = 'WON', resolved_at = now()
    WHERE document_id = v_q.id AND rule_code IN ('ACCEPTED_NOT_BILLED', 'QUOTE_STALLED', 'QUOTE_UNVIEWED', 'QUOTE_EXPIRED_OPEN')
      AND status IN ('OPEN', 'SNOOZED');
  END IF;

  INSERT INTO public.audit_logs (org_id, actor_id, entity_type, entity_id, action, metadata)
  VALUES (v_q.org_id, auth.uid(), 'document', v_new.id, 'CONVERTED_FROM_QUOTE', jsonb_build_object('quote_id', v_q.id, 'is_deposit', p_is_deposit));

  RETURN v_new;
END;
$$;

-- RPC 4 : Bootstrap transactionnel à l'inscription / onboarding (org + membre owner + 5 règles Recover)
CREATE OR REPLACE FUNCTION public.onboarding_create_org(
  p_legal_name text,
  p_country_code text,
  p_default_currency text,
  p_default_locale text,
  p_timezone text
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_org_id uuid;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'UNAUTHORIZED'; END IF;

  INSERT INTO public.organizations (legal_name, country_code, default_currency, reporting_currency, default_locale, reminder_timezone, default_tax_rate_bps, recovery_indemnity_enabled)
  VALUES (
    trim(p_legal_name), p_country_code, p_default_currency, p_default_currency, p_default_locale, p_timezone,
    CASE WHEN p_country_code = 'FR' THEN 2000 ELSE 0 END,
    (p_country_code = 'FR')
  )
  RETURNING id INTO v_org_id;

  INSERT INTO public.organization_members (org_id, user_id, role)
  VALUES (v_org_id, auth.uid(), 'owner');

  INSERT INTO public.reminder_rules (org_id, name, cycle_key, offset_days, tone, market_scope, subject_fr, body_fr, subject_en, body_en, cc_org_owner, create_followup_task, sort_order)
  VALUES
    (v_org_id, 'Rappel préventif J-3', 'AUTO_J-3', -3, 'FRIENDLY', 'ALL',
     'Rappel courtois : facture {{doc_number}} à échéance le {{due_date}}',
     'Bonjour {{client_name}}, votre facture {{doc_number}} d''un montant de {{balance_due}} arrive à échéance le {{due_date}}. Consulter : {{portal_url}}',
     'Friendly reminder: invoice {{doc_number}} due {{due_date}}',
     'Hello {{client_name}}, invoice {{doc_number}} for {{balance_due}} is due on {{due_date}}. View invoice: {{portal_url}}',
     false, false, 1),
    (v_org_id, 'Échéance du jour J0', 'AUTO_J0', 0, 'NEUTRAL', 'ALL',
     'Échéance ce jour : facture {{doc_number}}',
     'Bonjour {{client_name}}, la facture {{doc_number}} ({{balance_due}}) arrive à échéance aujourd''hui. {{payment_instructions}} Lien : {{portal_url}}',
     'Due today: invoice {{doc_number}}',
     'Hello {{client_name}}, invoice {{doc_number}} ({{balance_due}}) is due today. {{payment_instructions}} View: {{portal_url}}',
     false, false, 2),
    (v_org_id, 'Relance amiable J+7', 'AUTO_J+7', 7, 'FRIENDLY', 'ALL',
     'Relance amiable : facture {{doc_number}} (retard {{days_overdue}} j)',
     'Bonjour {{client_name}}, sauf erreur de notre part, le règlement de la facture {{doc_number}} ({{balance_due}}) reste en attente. Merci de nous tenir informés : {{portal_url}}',
     'Follow-up: invoice {{doc_number}} ({{days_overdue}} days overdue)',
     'Hello {{client_name}}, invoice {{doc_number}} ({{balance_due}}) appears unpaid. Please let us know if you need anything: {{portal_url}}',
     false, false, 3),
    (v_org_id, 'Relance ferme J+15', 'AUTO_J+15', 15, 'FIRM', 'ALL',
     'Second rappel : facture {{doc_number}} impayée ({{days_overdue}} j)',
     'Bonjour {{client_name}}, nous vous relançons concernant la facture {{doc_number}} ({{balance_due}}), échue depuis {{days_overdue}} jours. {{legal_late_notice}} Lien : {{portal_url}}',
     'Second notice: invoice {{doc_number}} overdue ({{days_overdue}} days)',
     'Hello {{client_name}}, invoice {{doc_number}} ({{balance_due}}) is now {{days_overdue}} days past due. Please arrange payment promptly: {{portal_url}}',
     false, false, 4),
    (v_org_id, 'Dernier rappel J+30', 'AUTO_J+30', 30, 'FINAL', 'ALL',
     'Dernier rappel avant suivi contentieux : facture {{doc_number}}',
     'Bonjour {{client_name}}, malgré nos précédents rappels, la facture {{doc_number}} ({{balance_due}}) demeure impayée ({{days_overdue}} j). {{legal_late_notice}} Lien : {{portal_url}}',
     'Final notice: invoice {{doc_number}}',
     'Hello {{client_name}}, despite prior notices, invoice {{doc_number}} ({{balance_due}}) remains unpaid ({{days_overdue}} days overdue). Please settle or contact us urgently: {{portal_url}}',
     true, true, 5);

  RETURN v_org_id;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.issue_document(uuid, text, text) FROM public, anon;
REVOKE EXECUTE ON FUNCTION public.record_payment(uuid, bigint, date, text, text, text) FROM public, anon;
REVOKE EXECUTE ON FUNCTION public.convert_quote_to_invoice(uuid, boolean, integer) FROM public, anon;
REVOKE EXECUTE ON FUNCTION public.onboarding_create_org(text, text, text, text, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.issue_document(uuid, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.record_payment(uuid, bigint, date, text, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.convert_quote_to_invoice(uuid, boolean, integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.onboarding_create_org(text, text, text, text, text) TO authenticated;
```

*À compléter dans une migration `0004` : `create_credit_note(p_invoice_id, p_reason, p_lines)` (crée un avoir lié à `parent_document_id`, recalcule le solde/passe l’original en `CREDITED` si avoir intégral) et `refresh_overdue_and_opportunities(p_org_id)` appelée quotidiennement par le Cron `opportunities` (protégée pour `service_role` ou membre de l’org).*

---

## 5. Moteur Financier, Dates & Conformité (Zero Float)

### `src/lib/billing/money.ts`

* **Unités entières strictes** : `cents` (centimes, `12,50 €` = `1250`), `quantityMilli` (`1,5 h` = `1500`), `bps` (points de base, `20 %` = `2000`, `5,5 %` = `550`, `8,25 %` = `825`), `fxRateMicro` (`1 EUR = 1,08 USD` = `1080000`).
* **Arrondi déterministe Half-Up par ligne** :

```ts
export interface LineInput {
  quantityMilli: number;     // > 0
  unitPriceCents: number;    // >= 0
  discountBps: number;       // 0..10000
  taxRateBps: number;        // 0..10000
}

export function roundDivHalfUp(numerator: bigint, denominator: bigint): bigint {
  return (numerator + denominator / 2n) / denominator;
}

export function computeLine(input: LineInput, forceZeroTax: boolean) {
  const gross = roundDivHalfUp(
    BigInt(input.quantityMilli) * BigInt(input.unitPriceCents),
    1000n
  );
  const lineDiscount = roundDivHalfUp(gross * BigInt(input.discountBps), 10000n);
  const lineSubtotal = gross - lineDiscount;
  const effectiveTaxBps = forceZeroTax ? 0 : input.taxRateBps;
  const lineTax = roundDivHalfUp(lineSubtotal * BigInt(effectiveTaxBps), 10000n);
  const lineTotal = lineSubtotal + lineTax;

  return {
    lineSubtotalCents: Number(lineSubtotal),
    lineTaxCents: Number(lineTax),
    lineTotalCents: Number(lineTotal),
    effectiveTaxBps,
  };
}
```

* **Ventilation TVA/Sales Tax** : regrouper les lignes par `effectiveTaxBps` pour générer `tax_breakdown_json` (ex. `20 %` + `5,5 %` sur la même facture FR), affiché à l’identique dans l’aperçu écran et dans le PDF.
* **Formatage** : `Intl.NumberFormat(locale === 'fr' ? 'fr-FR' : 'en-US', { style: 'currency', currency })` — aucun concat manuel de symbole `€` ou `$`.
* **Consolidation FX `Pilot`** : `reportingTotalCents = Number(roundDivHalfUp(BigInt(totalCents) * BigInt(fxRateMicro), 1_000_000n))`. En l’absence d’API FX joignable, pré-remplir avec le dernier taux connu ou demander saisie manuelle (badge `Taux manuel`).

### `src/lib/billing/dates.ts` (anti bug J−1)

* Toutes les dates métier (`issue_date`, `due_date`, `service_or_delivery_date`, `quote_valid_until`, `payment_date`, `expense_date`) voyagent sous forme de chaîne ISO pure `"YYYY-MM-DD"`.
* **Interdit** : `new Date("2026-12-19").toLocaleDateString()`. Utilise un split strict `(y, m, d)` et `new Intl.DateTimeFormat(intlLocale, { timeZone: 'UTC' }).format(new Date(Date.UTC(y, m - 1, d)))`.
* La date « aujourd’hui » pour marquer `OVERDUE` ou déclencher les relances est calculée dans le `reminder_timezone` de l’organisation (`Europe/Paris`, `America/New_York`, etc.).

### `src/lib/billing/compliance.ts`

Retourne `{ blocking: Issue[], warnings: Issue[], legalFooter: string }` avant toute finalisation :

* **Bloquants FR B2B** : SIREN émetteur manquant, SIREN client assujetti manquant, `operation_nature` vide, adresse de livraison manquante si case « différente » cochée.
* **Bloquants EU B2B `REVERSE_CHARGE`** : N° TVA intracommunautaire émetteur ou client manquant.
* **Mentions auto-générées (`legalFooter`)** :
  * FR `EXEMPT_293B` : `TVA non applicable, art. 293 B du CGI.`
  * FR `vat_on_debits = true` : `Option pour le paiement de la taxe d’après les débits.`
  * FR B2B : taux de pénalités de retard + `Indemnité forfaitaire pour frais de recouvrement de 40 € (art. L441-10 du Code de commerce)` + note d’escompte (`Escompte : néant` si vide).
  * EU `REVERSE_CHARGE` : `Auto-liquidation — Reverse charge` (FR/EN selon `locale`).
  * US : `Payment terms: Net X` + note exonération Sales Tax si applicable.

---

## 6. Machine à États, Triple Badge & Notation Payeur

### Transitions autorisées (`src/lib/billing/transitions.ts`)

```ts
export const ALLOWED_DOC_TRANSITIONS: Record<string, string[]> = {
  // Devis
  DRAFT: ['ISSUED'],
  ISSUED: ['SENT', 'VIEWED', 'ACCEPTED', 'DECLINED', 'EXPIRED', 'CONVERTED', 'PARTIALLY_PAID', 'PAID', 'OVERDUE', 'DISPUTED', 'CREDITED'],
  SENT: ['VIEWED', 'ACCEPTED', 'DECLINED', 'EXPIRED', 'CONVERTED', 'PARTIALLY_PAID', 'PAID', 'OVERDUE', 'DISPUTED', 'CREDITED'],
  VIEWED: ['ACCEPTED', 'DECLINED', 'EXPIRED', 'CONVERTED', 'PARTIALLY_PAID', 'PAID', 'OVERDUE', 'DISPUTED', 'CREDITED'],
  ACCEPTED: ['CONVERTED', 'EXPIRED'],
  EXPIRED: ['ACCEPTED', 'DECLINED', 'CONVERTED'],
  DECLINED: [],
  CONVERTED: [],
  // Factures / Acomptes
  PARTIALLY_PAID: ['PAID', 'OVERDUE', 'DISPUTED', 'CREDITED'],
  OVERDUE: ['PARTIALLY_PAID', 'PAID', 'DISPUTED', 'CREDITED'],
  DISPUTED: ['SENT', 'OVERDUE', 'PARTIALLY_PAID', 'PAID', 'CREDITED'],
  PAID: ['CREDITED'],
  CREDITED: [],
};
```

*(Les transitions sont filtrées en plus par `doc_type` : un devis ne peut jamais passer en `PAID`, une facture ne peut jamais passer en `ACCEPTED`.)*

### Triple Badge affiché partout (Tableaux, Cartes, Détail)

1. **Type** (pill monospace contour fin) : `DEVIS` / `QUOTE` · `FACTURE` / `INVOICE` · `ACOMPTE` / `DEPOSIT` · `AVOIR` / `CREDIT`.
2. **Nature** (micro-badge neutre) : `Biens` / `Goods` · `Services` · `Mixte` / `Mixed`.
3. **Statut** (badge pastel + point coloré + tooltip) :
   * `Brouillon` (gris) · `Émise` (slate) · `Envoyée` (bleu) · `Consultée` (indigo) · `Accepté` (vert) · `Refusé` (rouge) · `Expiré` (ambre) · `Converti` (émeraude) · `Partiellement payée` (ambre + montant restant) · `En retard` (rouge + `J+N`) · `Payée` (vert) · `En litige` (violet — **coupe auto les relances**) · `Avoirée` (gris barré + lien vers l’avoir).

### Notation Payeur (`src/lib/billing/scoring.ts`)

Calculée sur les factures réglées et échues des 6 derniers mois :

* `NEW` (gris) : aucune facture réglée ni échue.
* `LATE_PRONE` (rouge) : ≥ 2 factures échues ou retard > 30 j en cours.
* `WATCH` (ambre) : `avg_days_to_pay > payment_terms_days + 5` ou 1 retard > 7 j récent.
* `RELIABLE` (vert) : 0 retard > 7 j sur la période.

---

## 7. Moteur `Avelonn Recover` (Relances & Radar d’Opportunités)

### 8 garde-fous atomiques avant tout envoi automatique (`src/lib/recover/guards.ts`)

1. `organizations.reminders_global_enabled === true`.
2. `clients.reminders_enabled === true`.
3. `clients.email_bounced === false` et email syntaxiquement valide.
4. `documents.doc_type IN ('INVOICE', 'DEPOSIT')` et `documents.locked_at IS NOT NULL`.
5. `documents.status IN ('SENT', 'VIEWED', 'PARTIALLY_PAID', 'OVERDUE')` (jamais `DRAFT`, `PAID`, `CREDITED`, `DISPUTED`).
6. `documents.balance_due_cents > 0`.
7. `documents.reminders_paused === false`.
8. Aucune ligne existante dans `reminder_logs` pour `(document_id, cycle_key)` (idempotence garantie par contrainte SQL `UNIQUE`).

Si un garde-fou échoue pendant le cron, consigne une ligne `SKIPPED` avec `skip_reason` explicite visible dans `/recover`.

### Séquence Cron multi-fuseaux (`vercel.json`)

* `GET /api/cron/recover-reminders` : exécuté **toutes les heures** (`0 * * * *`). Filtre les organisations dont l’heure locale dans `reminder_timezone` correspond à `reminder_send_hour` (et jour ouvré si `reminder_weekdays_only`). Vérification en temps constant de `Authorization: Bearer ${CRON_SECRET}`.
* `GET /api/cron/opportunities` : exécuté toutes les 6 heures (`0 */6 * * *`). Recalcule `OVERDUE`, les scores payeur et upsert les **7 règles d’opportunités** :

| `rule_code` | Condition de détection | Priorité | Action 1-clic | Auto-clôture |
| --- | --- | --- | --- | --- |
| `EMAIL_BOUNCED` | `reminder_logs.status = 'BOUNCED'` non corrigé | `HIGH` | Corriger l’email client | Email mis à jour |
| `ACCEPTED_NOT_BILLED` | Devis `ACCEPTED` depuis > 48 h sans facture/acompte enfant | `HIGH` | Convertir en facture / acompte | Conversion RPC |
| `QUOTE_STALLED` | Devis `VIEWED`, `view_count >= 2`, sans réponse depuis > 7 j | `HIGH` | Envoyer email de suivi | Accepté / refusé / converti |
| `QUOTE_EXPIRED_OPEN` | Devis `SENT/VIEWED` avec `quote_valid_until < today` | `MEDIUM` | Prolonger validité / dupliquer | Statut mis à jour |
| `QUOTE_UNVIEWED` | Devis `SENT` depuis > 4 j, `viewed_at IS NULL` | `MEDIUM` | Relancer + copier lien portail | Ouverture / réponse |
| `DRAFT_ABANDONED` | Brouillon créé depuis > 7 j non finalisé | `LOW` | Reprendre / archiver | Finalisé ou supprimé |
| `CLIENT_DORMANT` | Client ≥ 2 factures `PAID` (ou tag `VIP`), 0 doc depuis > 90 j | `LOW` | Email de reprise de contact | Nouveau devis/facture |

### Variables templates & Webhook Resend

* Variables échappées HTML (`src/lib/recover/templates.ts`) : `{{client_name}}`, `{{org_name}}`, `{{doc_number}}`, `{{balance_due}}`, `{{due_date}}`, `{{days_overdue}}`, `{{portal_url}}`, `{{payment_instructions}}`, `{{legal_late_notice}}`.
* `/api/webhooks/resend` : vérifie obligatoirement la signature Svix (`RESEND_WEBHOOK_SECRET`), met à jour `reminder_logs` (`DELIVERED`, `OPENED`, `BOUNCED`, `COMPLAINED`). Sur `BOUNCED`/`COMPLAINED`, passe `clients.email_bounced = true`, met les relances de ce contact en pause et crée une opportunité `EMAIL_BOUNCED`.

---

## 8. Surface API, Auth `proxy.ts` & Checklist Sécurité (8 Sections du PDF)

### `src/proxy.ts` (Next.js 16 — Refus par défaut)

* Liste blanche explicite : `/`, `/pricing`, `/login`, `/signup`, `/forgot-password`, `/auth/callback`, `/p/:path*`, `/api/webhooks/:path*`, `/api/cron/:path*`, `_next/static`, `_next/image`, `favicon.ico`.
* Toute autre route vérifie la session SSR via `@supabase/ssr` + **`supabase.auth.getUser()`** (jamais `getSession()`). Redirection vers `/login?next=...` si non authentifié (ou `401` sur `/api/*`).
* Cookies strictement `httpOnly`, `SameSite=Lax`, `Secure` en production.

### Contrôles obligatoires issus du Prompt d’Audit de Sécurité

Avant déploiement (Phase 7), exécuter **chaque point** ci-dessous avec verdict `PASSE / ECHOUE / PARTIEL / N/A` :

1. **Variables d’environnement & secrets** : scan regex (`sk_live_`, `re_`, `eyJ`, etc.), `.gitignore` + historique git, zéro secret avec `NEXT_PUBLIC_`, zéro secret dans `console.log`/erreurs, `productionBrowserSourceMaps: false` dans `next.config.ts`, validation fail-fast Zod.
2. **Base de données** : RLS activé sur les 15 tables, policies explicites `SELECT`/`INSERT`/`UPDATE`/`DELETE`, clauses `WITH CHECK` partout, identité via `auth.uid()` (jamais `user_metadata`), `SUPABASE_SERVICE_ROLE_KEY` confiné dans `src/lib/supabase/admin.ts` (`import 'server-only'`), buckets privés, zéro concat SQL brute, `SECURITY DEFINER` avec `SET search_path = ''` et droits restreints.
3. **Auth & sessions** : `proxy.ts` couvrant tout par défaut, `getUser()` côté serveur, `/auth/callback` sécurisé, cookies `httpOnly`, chaque route `/api/*` vérifiant l’auth, OAuth `state` CSRF si activé, reset mot de passe à usage unique et expiration courte.
4. **Validation serveur** : Zod sur 100 % des routes/Server Actions, `user_id`/`org_id` dérivés de la session, zéro `dangerouslySetInnerHTML` non nettoyé (DOMPurify si indispensable), verbes HTTP respectés (`POST`/`PATCH`/`DELETE`, pas de mutation en `GET`), erreurs génériques côté client (stack/SQL en logs serveur uniquement), signature webhook Resend vérifiée.
5. **Dépendances** : `npm audit` propre sur `high`/`critical`, aucun package inconnu/halluciné, `package-lock.json` commité, dépendances auth/framework à jour, zéro package inutilisé.
6. **Rate Limiting (Upstash Redis)** : `/api/documents/[id]/send`, `/api/reminders/send`, `/api/exports`, `/api/portal/[token]/accept`, `/auth/*` et `/login` limités côté serveur par IP + `user_id`/`org_id`.
7. **CORS** : origines strictement restreintes à `NEXT_PUBLIC_APP_URL` ; jamais `*` avec `Access-Control-Allow-Credentials: true`.
8. **Upload fichiers** : validation serveur de la taille **et des magic bytes MIME** (PNG/JPEG/WebP/PDF uniquement), stockage privé hors racine web exécutable, URLs signées courtes pour la lecture.

---

## 9. Registre des 14 Bugs Critiques à Neutraliser Dès la Conception

| # | Symptôme redouté | Cause fréquente | Solution imposée | Preuve / Test |
| --- | --- | --- | --- | --- |
| 1 | Factures qui n’apparaissent pas | RLS activé sans policy `SELECT` (`[]` silencieux) | Policies explicites sur les 15 tables + test SQL | `rls_and_integrity.sql` |
| 2 | Factures « disparues » dans la liste | Filtre oublié ou troncature à 20 lignes | Chips filtres actifs + `Réinitialiser` + compteur `X affichées sur Y` + pagination serveur | Playwright E2E |
| 3 | Liste vide juste après création | Cache serveur périmé | Pas de cache partagé sur données privées + `revalidatePath` + `revalidateTag(tag, 'max')` + toast lien direct | Playwright E2E |
| 4 | Date décalée d’un jour (J−1) | Dates métier en `TIMESTAMPTZ` | Type SQL `DATE` + formatage UTC strict (`src/lib/billing/dates.ts`) | Test unitaire fuseau `America/New_York` |
| 5 | Utilisation confuse (brouillon vs émis) | Bouton unique « Enregistrer » | 2 boutons explicites (`Sauvegarder en brouillon` / `Finaliser & envoyer`) + modale contrôle | Revue UX + E2E |
| 6 | Manque de nature / notes / statut | Pas de typage `Biens/Services` ni séparation notes | Triple badge obligatoire + `public_notes` vs `internal_notes` + score client visible | Revue UI + PDF |
| 7 | Écrans vides ou erreurs opaques | Pas d’*empty states* ni erreurs inline | Empty states guidés, skeletons shimmer, erreurs rouges sous champ | Checklist UI Phase 2 |
| 8 | Erreurs d’arrondi TVA / remises | Arithmétique float JS | `BigInt` centimes + `bps` + `roundDivHalfUp` | Suite Vitest 20+ cas |
| 9 | Doublons / trous dans les numéros | `count + 1` client ou brouillons numérotés | Brouillons à `doc_number = NULL` + RPC `FOR UPDATE` | Test concurrence SQL |
| 10 | Facture émise modifiée/supprimée | CRUD libre | Trigger d’immuabilité sélective + correction par **Avoir** uniquement | Test SQL |
| 11 | Paiement bloqué par trigger d’immuabilité | Trigger bloquant tout `UPDATE` | Trigger autorisant les colonnes de suivi (`status`, `amount_paid_cents`, `paid_at`, `reminders_paused`) | Test SQL `record_payment` |
| 12 | Double relance ou relance d’un payé | Cron non idempotent | `UNIQUE (document_id, cycle_key)` + 8 garde-fous atomiques | Test intégration Cron |
| 13 | PDF différent de l’aperçu écran | Deux logiques de calcul/templates | `DocumentViewModel` unique alimenté par les snapshots figés | Test snapshot FR/UE/US |
| 14 | Mélange EUR + USD dans Pilot | Somme naïve multi-devises | `fx_rate_micro` + `reporting_total_cents` + filtre par devise | Test unitaire Pilot |

---

## 10. Feuille de Route Séquentielle en 8 Phases (Gates de Validation)

### Jeu de données fictives de référence (`src/lib/mocks/demo-data.ts`)

1. **Atelier Nordik SAS** (`FR` B2B, EUR) : SIREN renseigné, `SERVICES`, 1 facture `PARTIALLY_PAID` (`4 800,00 €` / reste `1 920,00 €`), 1 facture `OVERDUE` (`J+12`) visible dans `Recover`.
2. **Boulangerie L’Épi** (`FR` B2B, EUR) : `GOODS`, 1 facture `PAID` (TVA `5,5 %`) + 1 `DRAFT` sans numéro (vérifier qu’elle apparaît dans `Toutes` et `Brouillons`).
3. **AlpenTech GmbH** (`EU` DE B2B, EUR) : TVA intracommunautaire, `REVERSE_CHARGE` (`0 %`), 1 devis `VIEWED` ouvert 3× sans réponse depuis 9 j (`QUOTE_STALLED`).
4. **Harbor Studio LLC** (`US` B2B, USD) : `EIN`, `Net 30`, `US_SALES_TAX` `8.25%` (`$6,495.00`), 1 devis `ACCEPTED` non facturé depuis 4 j (`ACCEPTED_NOT_BILLED`), 1 relance `BOUNCED` (`EMAIL_BOUNCED`).

### Phases & Critères de validation

| Phase | Objectif & livrables clés | Durée indicative | Gate de validation obligatoire |
| --- | --- | --- | --- |
| **Phase 0** | Init Next.js 16 + TS strict + Tailwind v4 (`globals.css` tokens) + `env.ts` + `lib/billing/*` (`money`, `dates`, `compliance`, `transitions`, `scoring`, `csv-safe`) + `vitest` + `.env.example` + `next.config.ts` (`productionBrowserSourceMaps: false`) | ~1 j | `npm run build` vert + tests unitaires `money.ts` & `dates.ts` (EUR/USD, TVA mixte, fuseaux J−1) verts |
| **Phase 1** | Shell applicatif (`Sidebar` 248 px + tiroir mobile + `Topbar` + `FR | EN` + filtre marché + menu noir `+ Créer`) + **Dashboard `Avelonn Pilot`** (4 KPI sparklines, Cash Flow double courbe, jauge + carte noire Résultat estimé, tableau récents avec triple badge) sur mocks FR/UE/US | ~2 j | `typecheck`, `lint`, `build` verts + vérif visuelle responsive & contraste |
| **Phase 2** | Écrans complets sur mocks : `Devis` & `Factures` (listes filtrables + éditeur écran partagé + contrôleur conformité + détail), `Clients` + **Fiche 360°** (`Biliex`), `Recover` (3 onglets : File/Logs, Opportunités, Scénarios), `Dépenses`, `Catalogue`, `Rapports Pilot`, `Paramètres`, `Support Agence` | ~4–5 j | Tous les parcours interactifs fonctionnent en local, empty states, skeletons, erreurs inline, toasts et boutons `Réinitialiser` testés |
| **Phase 3** | Migrations SQL `0001` à `0004` sur Supabase + `supabase/tests/rls_and_integrity.sql` (isolation 2 orgs, visibilité de ses propres factures, numérotation concurrente, immuabilité sélective, `record_payment`, `convert_quote_to_invoice`) | ~2–3 j | Suite SQL verte sur projet Supabase de dev/staging, zéro table sans RLS ni policy `SELECT` |
| **Phase 4** | Auth `@supabase/ssr`, `src/proxy.ts` (refus par défaut), `/login`, `/signup`, `/auth/callback`, `/onboarding` 3 étapes (`onboarding_create_org`), branchement complet des écrans sur Supabase (suppression progressive des mocks), upload logos/W-9/reçus via `/api/storage/upload` | ~3–4 j | Création de compte → onboarding FR/US → création client & facture → rechargement page → facture bien visible dans liste & Dashboard |
| **Phase 5** | Moteur PDF `@react-pdf/renderer` (template FR/EN partagé), templates React Email bilingues, envoi via Resend, `/api/webhooks/resend` (Svix), crons `/api/cron/recover-reminders` & `/api/cron/opportunities`, rate limiting Upstash Redis | ~3–4 j | PDF identique à l’aperçu (FR 20%+5,5%, DE autoliquidation, US Sales Tax), test webhook `BOUNCED`, double exécution du cron = 1 seul envoi |
| **Phase 6** | Portail client public `/p/quote/[token]` & `/p/invoice/[token]` (hash SHA-256, acceptation horodatée, PDF sans `internal_notes`), Landing Page `/` style *Billdogg* (bilingue FR/EN, micro-UI interactives, conformité FR/UE/US, bloc Agence Avelonn, tarifs indicatifs) | ~2–3 j | Test lien portail valide/expiré/forgé, aucune fuite de notes internes, responsive mobile vérifié |
| **Phase 7** | **Audit sécurité intégral 8 sections (PDF)**, suite E2E Playwright (parcours FR + EU + US complets), `npm audit`, déploiement Vercel + configuration Crons & secrets prod + smoke-test réel (email + PDF mobile) | ~3 j | Rapport d’audit 0 `CRITIQUE` / 0 `HAUTE` non corrigée, E2E vert, build prod vert, smoke-test délivrabilité validé |

---

## 11. Prompts Prêts à Copier dans Antigravity

### Prompt d’amorçage (Phases 0 & 1 — à coller avec les 3 captures Dribbble)

```text
Nous construisons la suite SaaS "Avelonn" (Agence Avelonn : Avelonn Invoice, Avelonn Recover, Avelonn Pilot)
ciblant simultanément la France, l'Europe et les États-Unis dès le MVP.

Lis intégralement `docs/AVELONN_IMPLEMENTATION_PLAN.md` et inspire-toi des 3 captures Dribbble jointes
(Billdogg pour la landing page, Biliex Dashboard pour Pilot, Biliex Customer Details pour Client 360°).

Commence par inspecter l'arborescence existante (ne casse rien).
Puis exécute STRICTEMENT la Phase 0 et la Phase 1 du plan :
1. Configure Next.js 16 (App Router, TypeScript strict), Tailwind v4 (@theme tokens exacts de la section 3),
   next.config.ts (productionBrowserSourceMaps: false), src/lib/env.ts (Zod fail-fast), et les modules purs
   src/lib/billing/{money,dates,compliance,transitions,scoring,csv-safe}.ts avec leurs tests Vitest.
2. Crée le jeu de données fictives multi-marchés exact de la section 10 (Atelier Nordik SAS, Boulangerie L'Épi,
   AlpenTech GmbH, Harbor Studio LLC).
3. Construis le Shell applicatif complet (Sidebar 248 px + tiroir mobile, Topbar sticky, switch FR | EN,
   filtre marché Tous/FR/UE/US, bouton noir "+ Créer") et le Dashboard Avelonn Pilot (4 KPI cards cliquables
   avec sparklines et chiffres IBM Plex Mono tabular-nums, courbe double Cash Flow violet/ambre, jauge semi-circulaire,
   carte sombre #111318 Résultat estimé, actions du jour, tableau des derniers documents avec triple badge
   Type · Nature · Statut et bouton Réinitialiser les filtres).

Respecte les corrections UI obligatoires : 92 % en FR / 92% en EN, texte >= 12 px, contraste WCAG AA,
skeleton shimmer, cartes empilées sur mobile.
À la fin, exécute `npm test`, `npm run typecheck`, `npm run lint` et `npm run build`, puis arrête-toi
pour validation avant la Phase 2.
```

### Prompts de relais pour les phases suivantes (un par étape)

* **Phase 2** : `Phase 1 validée. Exécute maintenant la Phase 2 de docs/AVELONN_IMPLEMENTATION_PLAN.md : Devis, Factures (listes + éditeur écran partagé + contrôleur de conformité + détail), Clients + Fiche 360° style Biliex, Hub Recover (3 onglets : Relances/Logs, Opportunités oubliées, Scénarios), Dépenses, Catalogue, Rapports Pilot, Paramètres et Accompagnement Agence. Toujours sur les mocks FR/UE/US. Valide typecheck, lint et build puis stop.`
* **Phase 3** : `Phase 2 validée. Exécute la Phase 3 : génère les migrations SQL 0001 à 0004 exactes du plan (incl. create_credit_note et refresh_overdue_and_opportunities) ainsi que supabase/tests/rls_and_integrity.sql. Vérifie qu'aucune table publique ne manque de RLS ou de policy SELECT/WITH CHECK et que l'immuabilité sélective autorise record_payment.`
* **Phase 4** : `Phase 3 validée. Exécute la Phase 4 : @supabase/ssr, src/proxy.ts (refus par défaut avec getUser()), pages Auth, onboarding 3 étapes appelant onboarding_create_org, upload privé validé par magic bytes MIME, puis branche tous les écrans sur Supabase en ajoutant revalidatePath/revalidateTag. Retire les mocks du flux principal.`
* **Phase 5** : `Phase 4 validée. Exécute la Phase 5 : moteur PDF @react-pdf/renderer alimenté par le DocumentViewModel partagé, templates React Email FR/EN, Resend, /api/webhooks/resend (vérification signature Svix + gestion BOUNCED), crons horaires recover-reminders et opportunities (avec les 8 garde-fous et CRON_SECRET), et rate limiting Upstash Redis.`
* **Phase 6** : `Phase 5 validée. Exécute la Phase 6 : portail client sécurisé /p/quote/[token] et /p/invoice/[token] (tokens hashés SHA-256, zéro fuite de internal_notes) et landing page marketing / inspirée de Billdogg (bilingue FR/EN, micro-UI interactives Invoice/Recover/Pilot, matrice FR/UE/US, bloc Agence Avelonn, grille tarifaire).`
* **Phase 7** : `Phase 6 validée. Exécute la Phase 7 : lance la suite E2E Playwright (FR + EU + US), exécute npm audit, puis réalise l'audit de sécurité complet selon les 8 sections du plan (verdict individuel PASSE / ECHOUE / PARTIEL / N/A sur chaque point, sévérité, fichier:ligne, CWE, correctif). Corrige immédiatement tout CRITIQUE et HAUT, relance build + tests, et fournis la check-list de déploiement Vercel.`

---

## 12. Périmètre V1.5 / V2 (Volontairement Exclu du MVP)

Afin de livrer rapidement un socle stable sans dériver vers un ERP lourd :

* **Facturation électronique connectée** : génération native **Factur-X / UBL 2.1 / CII** et raccordement à une **Plateforme Agréée (PA)** en France (cible avant l’échéance d’émission PME/TPE de sept. 2027), ainsi que les adaptations intra-UE ViDA.
* **Taxes automatisées avancées** : validation VIES temps réel des numéros de TVA intracommunautaires et calcul nexus/Sales Tax US via Stripe Tax ou Avalara.
* **Paiements & comptabilité automatisés** : rapprochement bancaire open banking, factures récurrentes (abonnements), exports comptables spécialisés (FEC, Pennylane, QuickBooks).
* **Communication avancée & Enterprise** : relances SMS/WhatsApp, domaines d’envoi custom par client (SPF/DKIM dédiés), SSO SAML.
