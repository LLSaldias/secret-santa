# PLAN — Entrega 1 (un día)

Cada fase se corre con `/fase N` en Claude Code (o con el prompt sugerido, en modo plan). **No se pasa a la siguiente hasta cumplir el "terminado".** Tiempos estimados entre paréntesis.

> Antes de la fase 0, completá `docs/SETUP.md` pasos 1 a 4 (cuentas y claves). Lleva unos 20 minutos.

---

## Fase 0 — Estructura base (30 min)

**Objetivo:** proyecto Next.js 16 + Convex + Clerk andando en local, con login con Google.

Tareas:
- Generar Next.js en carpeta temporal (`npx create-next-app@latest tmp-app --ts --tailwind --app --eslint --src-dir --import-alias "@/*" --use-npm`) y mover el contenido a la raíz sin pisar `CLAUDE.md`, `README.md`, `docs/` ni `.claude/` (descartar el README generado, unir los dos `.gitignore` y conservar el `AGENTS.md` de Next). Borrar la carpeta temporal.
- En `next.config.ts`: sacar `cacheComponents` y `partialPrefetching`.
- `npm i convex @clerk/nextjs motion` y `npm i -D vitest @types/node@^22`.
- `npx convex dev` (lo corre la persona: elegir el proyecto existente `secret-santa`). Después: `npx convex env set CLERK_JWT_ISSUER_DOMAIN https://distinct-chimp-6453.clerk.accounts.dev`.
- `convex/auth.config.ts`, `src/proxy.ts` con `clerkMiddleware()`, providers (`ClerkProvider` + `ConvexProviderWithClerk`).
- Fuente Inter Tight con `next/font/google`, colores de `docs/DESIGN.md` como variables de Tailwind (`@theme`).
- Página `/` mínima: con sesión muestra "Hola, {nombre}"; sin sesión, botón de login.
- Script `"test": "vitest run"` en `package.json`.

**Terminado:** `npm run dev`, entro con Google y veo mi nombre. `tsc`, `lint` y `npm test` (sin tests todavía) pasan.

---

## Fase 1 — Esquema y usuarios (20 min)

- `convex/schema.ts` según `docs/SPEC.md`.
- `convex/lib/auth.ts`: `getMe`, `requireMe`, `ensureMe` (upsert desde la identidad de Clerk), `requireMember`, `requireOwner`.
- `users.store` y `users.me`. Hook en el cliente que llama a `users.store` una vez al iniciar sesión.

**Terminado:** al loguearme aparece mi usuario en el dashboard de Convex con nombre y foto.

---

## Fase 2 — Algoritmo de sorteo + tests (30 min) ⚠️ crítica

- `convex/lib/draw.ts` puro (sin imports de Convex): `drawCycle(participants, exclusions, rng)` → `{ ok: true, assignments } | { ok: false, reason: "too_few" | "too_many" | "impossible" }`, y `secureRandom()` con `crypto.getRandomValues`.
- `convex/lib/draw.test.ts` con **todos** los casos de "Criterios de aceptación" de la spec.

**Terminado:** `npm test` en verde. El agente `reviewer` confirma que el ciclo es único y que se usa `crypto.getRandomValues`.

---

## Fase 3 — Grupos e invitación (60 min)

- `groups.create`, `groups.mine`, `groups.byInvite`, `groups.join`, `groups.get`, `groups.update`, `groups.removeMember`.
- Pantallas `/` (mis grupos), `/nuevo`, `/g/[code]`, `/grupo/[id]` (sin panel de sorteo todavía).
- Botón "Compartir en WhatsApp" con `wa.me` y mensaje: "🎁 ¡Amigo invisible {nombre}! Presupuesto ${budget}. Sumate acá: {link}".
- Componente `InAppBrowserNotice` (ver casos borde de la spec) en `/` y `/g/[code]`.

**Terminado:** con 2 cuentas (una en ventana de incógnito), creo un grupo, comparto el link, la otra se suma y aparece en la lista en tiempo real.

---

## Fase 4 — Ideas y preferencias (45 min)

- `wishlist.mine/add/update/remove/setPreferences` con validación de presupuesto y máximo 5.
- Pantalla `/grupo/[id]/ideas` según `docs/DESIGN.md` (chips de categorías, tarjetas con barra de precio vs presupuesto, talles y "no me regales").

**Terminado:** cargo 3 ideas; una de precio mayor al presupuesto es rechazada **por el servidor** (probarlo también llamando a la mutation sin pasar por la UI).

---

## Fase 5 — Exclusiones y sorteo (45 min)

- `exclusions.list/add/remove` (solo owner, solo `open`).
- `draw.run`, `draw.myAssignment`, `draw.markRevealed`, `draw.setPurchased`.
- Panel de organizador en `/grupo/[id]`: armar parejas (elegir 2 miembros), lista de exclusiones, botón "Sortear" con confirmación ("No se puede deshacer").
- Estado por miembro "ya descubrió" (sí/no).

**Terminado:** con 3 cuentas, sorteo; cada una ve solo su asignación. El agente `reviewer` revisa **todas** las queries buscando fugas de `assignments`.

---

## Fase 6 — Ruleta y amigo invisible (60 min)

- `/grupo/[id]/sorteo`: grilla de candidatos, botón "Descubrir a quién le regalo", ruleta con `motion` que recorre las tarjetas desacelerando (55 ms → ~475 ms por paso, ~4 vueltas) y cae en el receptor; tarjeta de resultado que sube. Con `prefers-reduced-motion`, resultado directo. Llamar a `markRevealed` al terminar.
- `/grupo/[id]/amigo`: ideas y preferencias del receptor, elegir idea (corazón), "Ya lo compré".

**Terminado:** flujo completo en el teléfono (Chrome o Safari) de punta a punta.

---

## Fase 7 — Deploy y prueba real (45 min)

- `docs/SETUP.md` paso 5 a 7: Vercel, producción de Convex, producción de Clerk con Google OAuth propio.
- Prueba con 3 cuentas reales en el dominio `*.vercel.app`.
- Checklist de `docs/SPEC.md` → Criterios de aceptación, todo tildado.

**Terminado:** link listo para mandar al grupo de WhatsApp. 🎁

---

## Prompt de arranque (primera vez)

```
Leé CLAUDE.md y docs/. Vamos a hacer la entrega 1 siguiendo docs/PLAN.md fase por fase.
Empezá por la Fase 0 en modo plan: decime exactamente qué comandos vas a correr y qué
archivos vas a crear. Las claves ya están en .env.local (no las imprimas).
```
