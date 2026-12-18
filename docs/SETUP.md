# SETUP — de 0 a producción, sin gastar un peso

## Estado actual (17/12)

- [x] **Clerk:** app "Secret Santa" creada (solo Google), integración con Convex activada. Frontend API URL: `https://distinct-chimp-6453.clerk.accounts.dev`
- [x] **Convex:** proyecto `secret-santa` creado, deployment de desarrollo `careful-tiger-932` (US East).
- [x] `.env.local` creado con la publishable key.
- [ ] **Vos:** pegá `CLERK_SECRET_KEY` en `.env.local` (Clerk → API keys → Reveal Secret Key).
- [ ] **Fase 0:** `npx convex dev` → elegir el proyecto existente `secret-santa`. Después:
      `npx convex env set CLERK_JWT_ISSUER_DOMAIN https://distinct-chimp-6453.clerk.accounts.dev`
- [ ] Vercel, Clerk producción y Google OAuth: en la Fase 7.

Todo lo de este archivo lo hacés vos (cuentas, claves, dashboards). Claude Code no puede crear cuentas ni ver tus claves. Ninguno de estos servicios pide tarjeta para el plan gratis.

## 1. Clerk (login con Google) — 5 min

1. Entrá a <https://dashboard.clerk.com> con GitHub o Google y creá una aplicación **"Secret Santa"**.
2. En las opciones de ingreso dejá **solo Google** (desactivá email/contraseña).
3. En la sección de **Integrations** del dashboard, activá **Convex** (si no la encontrás, creá un **JWT template** con la plantilla "Convex", que debe llamarse `convex`). Copiá el **Frontend API URL** (algo como `https://xxx.clerk.accounts.dev`): es tu `CLERK_JWT_ISSUER_DOMAIN`.
4. En **API Keys**, copiá `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` y `CLERK_SECRET_KEY`.

> En desarrollo, Clerk usa credenciales de Google compartidas: funciona en el momento. Para producción hace falta un OAuth client propio (paso 7).

## 2. Convex (backend) — 5 min

1. Creá la cuenta en <https://dashboard.convex.dev> (con GitHub).
2. El proyecto se crea solo cuando corrés `npx convex dev` en la Fase 0 (te abre el navegador para vincularlo). Eso escribe `CONVEX_DEPLOYMENT` y `NEXT_PUBLIC_CONVEX_URL` en `.env.local`.
3. En el dashboard del proyecto → **Settings → Environment Variables**, agregá `CLERK_JWT_ISSUER_DOMAIN` con el valor del paso 1.3.

## 3. Variables locales

Copiá `.env.example` a `.env.local` y completá las claves de Clerk. Las de Convex las completa `npx convex dev`. `.env.local` nunca se commitea.

## 4. Repo

Ya está creado (`~/LsStudio/secret-santa`). Subilo a GitHub como repo **privado** antes de la Fase 7.

---

## 5. Vercel (deploy) — 10 min, en la Fase 7

1. <https://vercel.com/new> → importá el repo de GitHub. Plan **Hobby** (gratis, uso personal no comercial).
2. **Build Command**: `npx convex deploy --cmd 'npm run build'`
3. Variables de entorno (Production):
   - `CONVEX_DEPLOY_KEY` → dashboard de Convex → Settings → **Deploy keys → Generate production deploy key**.
   - `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` y `CLERK_SECRET_KEY` → las de **producción** de Clerk (paso 7).
4. Deploy. Te queda una URL tipo `secret-santa-xxx.vercel.app`.

## 6. Convex en producción

El primer deploy de Vercel crea el deployment de producción de Convex. En el dashboard de Convex, cambiá a **Production** y cargá ahí también `CLERK_JWT_ISSUER_DOMAIN` (con el valor de la instancia de **producción** de Clerk, paso 7).

## 7. Clerk en producción + Google propio — 15 min

1. En Clerk: **Development → Create production instance** (clonando la configuración). Como dominio usá tu `*.vercel.app` (Clerk lo acepta; el Account Portal no funciona ahí, pero esta app usa el `<SignIn />` integrado, así que no afecta).
2. En <https://console.cloud.google.com>: proyecto nuevo → **APIs & Services → OAuth consent screen** (External, nombre "Amigo invisible") → **Credentials → Create OAuth client ID** (Web application). En **Authorized redirect URIs** pegá la que te muestra Clerk en la configuración de Google de la instancia de producción.
3. Pegá el Client ID y Secret de Google en Clerk (producción → Google).
4. Activá la integración de Convex también en producción y usá su Frontend API URL como `CLERK_JWT_ISSUER_DOMAIN` en Convex Production.
5. Actualizá las claves de Clerk de producción en Vercel y redeployá.

> No uses la instancia de desarrollo de Clerk para la versión real: tiene seguridad relajada, credenciales de Google compartidas y límites de usuarios.

## 8. Prueba final

Con 3 cuentas de Google: crear grupo → compartir link → sumarse → cargar ideas → sortear → cada uno descubre. Recién ahí, mandalo al grupo de WhatsApp.
