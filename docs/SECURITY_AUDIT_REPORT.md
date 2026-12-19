# Rapport d'Audit de Sécurité & Check-list de Déploiement Vercel — Avelonn (Phase 7)

Date : 2026-12-19  
Périmètre : Suite SaaS Avelonn (`Invoice`, `Recover`, `Pilot`) — Next.js 16 + Supabase PostgreSQL + Resend + Upstash Redis

---

## 1. Synthèse de l'Audit (8 Sections du Plan)

| Section | Contrôle vérifié | Verdict | Sévérité | Preuve / Emplacement |
| --- | --- | --- | --- | --- |
| **1. Env & Secrets** | Scan regex (`sk_live_`, `re_`, `whsec_`, `eyJ`), `.gitignore` complet (`.env*`), historique git propre | **PASSE** | — | [`.gitignore`](../.gitignore), [`.env.example`](../.env.example) |
| **1. Env & Secrets** | Zéro secret sous préfixe `NEXT_PUBLIC_`, `productionBrowserSourceMaps: false`, validation fail-fast Zod (`server-only`) | **PASSE** | — | [`src/lib/env.ts`](../src/lib/env.ts#L1-L52), [`next.config.ts`](../next.config.ts#L4) |
| **2. Base de données** | RLS activé sur les 15 tables publiques + policies explicites `SELECT`/`INSERT`/`UPDATE`/`DELETE` avec `WITH CHECK` | **PASSE** | — | [`202612190002_rls_and_storage.sql`](../supabase/migrations/202612190002_rls_and_storage.sql), [`rls_and_integrity.sql`](../supabase/tests/rls_and_integrity.sql) |
| **2. Base de données** | `SUPABASE_SERVICE_ROLE_KEY` confiné côté serveur (`server-only`), buckets privés (`public = false`), `SECURITY DEFINER` avec `SET search_path = ''` | **PASSE** | — | [`src/lib/supabase/admin.ts`](../src/lib/supabase/admin.ts), [`202612190003_triggers_and_rpcs.sql`](../supabase/migrations/202612190003_triggers_and_rpcs.sql) |
| **3. Auth & Sessions** | `src/proxy.ts` refus par défaut via `supabase.auth.getUser()` (jamais `getSession()`), cookies `httpOnly` / `SameSite=Lax` / `Secure` | **PASSE** | — | [`src/proxy.ts`](../src/proxy.ts#L50-L115), [`src/lib/supabase/server.ts`](../src/lib/supabase/server.ts) |
| **3. Auth & Sessions** | `/auth/callback` protégé contre open-redirect (`sanitizeNextPath`), toutes routes `/api/*` protégées vérifiant session + appartenance org | **PASSE** | — | [`src/app/(auth)/auth/callback/route.ts`](../src/app/%28auth%29/auth/callback/route.ts), [`src/lib/security/redirect.ts`](../src/lib/security/redirect.ts) |
| **4. Validation serveur** | Zod sur 100 % des routes/Server Actions, `user_id`/`org_id` dérivés de la session, zéro `dangerouslySetInnerHTML`, échappement HTML templates & CSV/XLSX | **PASSE** | — | [`src/app/actions/billing.ts`](../src/app/actions/billing.ts), [`src/lib/recover/templates.ts`](../src/lib/recover/templates.ts), [`src/lib/billing/csv-safe.ts`](../src/lib/billing/csv-safe.ts) |
| **4. Validation serveur** | Vérification signature webhook Resend (Svix) + `CRON_SECRET` comparé en temps constant (`timingSafeEqual`) | **PASSE** | — | [`src/app/api/webhooks/resend/route.ts`](../src/app/api/webhooks/resend/route.ts), [`src/lib/security/cron-auth.ts`](../src/lib/security/cron-auth.ts) |
| **5. Dépendances** | `npm audit --audit-level=moderate` : **0 vulnérabilité** (`exceljs`/`unzipper` remplacé par générateur OpenXML pur sur `jszip`), `package-lock.json` commité | **PASSE** | — | [`package.json`](../package.json), [`src/lib/billing/xlsx-safe.ts`](../src/lib/billing/xlsx-safe.ts) |
| **6. Rate Limiting** | `@upstash/ratelimit` + `@upstash/redis` sur `/api/documents/[id]/send`, `/api/reminders/send`, `/api/exports`, `/api/portal/[token]/accept`, `/auth/callback` (refus en prod si Redis absent) | **PASSE** | — | [`src/lib/security/rate-limit.ts`](../src/lib/security/rate-limit.ts) |
| **7. CORS** | `Access-Control-Allow-Origin` restreint à `NEXT_PUBLIC_APP_URL` sur `/api/*` (jamais `*` avec credentials) | **PASSE** | — | [`next.config.ts`](../next.config.ts#L31-L44) |
| **8. Upload fichiers** | Validation taille max (2 Mo / 10 Mo) + magic bytes MIME (`PNG`/`JPEG`/`WebP`/`PDF`), stockage privé préfixé `<org_id>/`, URLs signées 60 s | **PASSE** | — | [`src/lib/security/file-validation.ts`](../src/lib/security/file-validation.ts), [`src/app/api/storage/upload/route.ts`](../src/app/api/storage/upload/route.ts), [`src/app/api/storage/sign/route.ts`](../src/app/api/storage/sign/route.ts) |

**Résultat global : 0 vulnérabilité CRITIQUE · 0 vulnérabilité HAUTE · 0 vulnérabilité MOYENNE.**

---

## 2. Check-list de Déploiement Production (Vercel + Supabase + Resend + Upstash)

1. **Supabase** :
   - Créer le projet Supabase de production et appliquer les migrations `supabase/migrations/202612190001_init_schema.sql` à `202612190004_credit_note_and_opportunities_rpcs.sql`.
   - Configurer les URLs de redirection Auth autorisées : `https://<votre-domaine>/auth/callback`.
   - Vérifier que les buckets `org-assets` et `private-docs` sont en mode `public = false`.
2. **Resend & Domaine Email** :
   - Vérifier les enregistrements DNS (`SPF`, `DKIM`, `DMARC`) du domaine d'envoi (`RESEND_FROM_EMAIL`).
   - Créer le webhook Resend pointant vers `https://<votre-domaine>/api/webhooks/resend` pour `email.delivered`, `email.opened`, `email.bounced`, `email.complained` et récupérer `RESEND_WEBHOOK_SECRET`.
3. **Upstash Redis** :
   - Provisionner une base Redis Upstash et renseigner `UPSTASH_REDIS_REST_URL` et `UPSTASH_REDIS_REST_TOKEN`.
4. **Vercel Environment Variables** :
   - Renseigner toutes les variables de `.env.example` (sans jamais exposer les secrets sous `NEXT_PUBLIC_`), avec un `CRON_SECRET` aléatoire d'au moins 64 caractères hexadécimaux (`openssl rand -hex 32`).
   - Vérifier `vercel.json` (`0 * * * *` pour `/api/cron/recover-reminders` et `0 */6 * * *` pour `/api/cron/opportunities`).
5. **Smoke-test post-déploiement** :
   - Créer un compte → `/onboarding` FR → créer un client B2B avec SIREN → finaliser une facture → envoyer via `/api/documents/[id]/send` → ouvrir le lien `/p/invoice/[token]` sur mobile et vérifier le PDF téléchargé.
