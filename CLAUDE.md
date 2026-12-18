# Secret Santa (Amigo invisible) — instrucciones para Claude Code

App web mobile-first para organizar un amigo invisible: cada persona entra con Google, se une al grupo con un link de WhatsApp, carga ideas de regalo dentro del presupuesto y descubre a quién le regala con una ruleta animada. **Nadie, ni la persona que organiza, puede ver todas las asignaciones.**

Primera entrega: hoy. Costo: $0 (planes gratuitos). Prioridad: que funcione y sea seguro, no que sea perfecto.

## Documentos (leelos antes de planificar)

- `docs/SPEC.md` — qué hace la app, reglas de negocio y criterios de aceptación. **Fuente de verdad.**
- `docs/PLAN.md` — fases de la entrega, en orden, con su criterio de "terminado".
- `docs/DESIGN.md` — tokens visuales y descripción de cada pantalla.
- `docs/SETUP.md` — cuentas, variables de entorno y deploy (lo hace la persona, no vos).

Si algo del código contradice `docs/SPEC.md`, gana la spec. Si la spec no alcanza, preguntá antes de inventar.

## Stack (no cambiar sin preguntar)

- **Next.js 16** (App Router, TypeScript, Tailwind v4) — hosting en Vercel Hobby.
- **Clerk** (`@clerk/nextjs` v7) — login solo con Google.
- **Convex** — base de datos, funciones y tiempo real. Toda la lógica de negocio vive acá.
- **motion** (`motion/react`) — animación de la ruleta.
- **vitest** — tests del algoritmo de sorteo y de reglas puras.
- Sin NestJS, sin Postgres, sin ORMs, sin shadcn (componentes propios con Tailwind; son pocos).

## Gotchas verificados de estas versiones (diciembre 2026)

- **Next.js 16 no es el que conocés.** Antes de escribir código de Next, leé la guía correspondiente en `node_modules/next/dist/docs/` (lo pide el `AGENTS.md` que genera create-next-app).
- `middleware.ts` **ahora se llama `proxy.ts`** (export `proxy` o default). Ahí va `clerkMiddleware()` de `@clerk/nextjs/server`.
- `create-next-app` activa `cacheComponents: true` y `partialPrefetching: true`. Esta app lee todo del cliente con Convex: **desactivá ambos** en `next.config.ts` para no pelear con Suspense y cookies de sesión.
- Clerk v7 **eliminó `<SignedIn>`, `<SignedOut>` y `<Protect>`**. Usá `<Authenticated>`, `<Unauthenticated>` y `<AuthLoading>` de `convex/react` (o `<Show>` de Clerk).
- Provider: `ConvexProviderWithClerk` de `convex/react-clerk` con `useAuth` de `@clerk/nextjs`, dentro de `<ClerkProvider>`.
- `convex/auth.config.ts`: `{ providers: [{ domain: process.env.CLERK_JWT_ISSUER_DOMAIN!, applicationID: "convex" }] } satisfies AuthConfig`.
- `vitest` 5 pide `@types/node` ^22 o >=24: instalá `npm i -D vitest @types/node@^22`.
- `create-next-app` no acepta una carpeta con archivos: generá en una carpeta temporal y mové el contenido acá, sin pisar `CLAUDE.md` ni `docs/`.

## Reglas de seguridad (innegociables)

1. **Asignaciones privadas.** La tabla `assignments` solo se lee con una query que filtra por el usuario autenticado como `giverId`. **No existe** ninguna query, ni de admin, que devuelva asignaciones de otras personas. Única excepción: el chat anónimo (`convex/chat.ts`) busca por `receiverId` la fila del usuario autenticado como receptor, solo para leer y escribir sus mensajes; nunca devuelve quién regala (ni seat, ni usuario, ni nombre, ni id de asignación). Revisá esto en cada PR.
2. **Toda validación en Convex**, no solo en el cliente: membresía, rol de organizador, presupuesto, estado del grupo.
3. **El sorteo corre en una sola mutation** de Convex (transaccional), con `crypto.getRandomValues`. Una vez sorteado, solo quien organiza puede rehacerlo (`draw.redo`, por si alguien contó a quién le tocó): reemplaza todo el sorteo en una sola mutation, evitando las parejas anteriores cuando se puede, y no devuelve nada de las asignaciones.
4. Las ideas de regalo de alguien solo las ve esa persona y, después del sorteo, quien le regala.
5. Nunca loguear ni devolver emails de otros participantes al cliente (solo nombre y foto).
6. Las claves van en `.env.local` y en los dashboards; nunca en el código ni en commits.

## Convenciones

- Textos de la UI en **español rioplatense** (vos, tenés, sumate). Código, nombres de funciones y commits en inglés.
- Mobile-first: diseñá a 390 px de ancho; en desktop, columna centrada de máx. 440 px.
- Errores de Convex con `ConvexError("mensaje para la persona")` y mostrarlos tal cual en la UI.
- Accesibilidad: botones reales, `aria-label` en botones de solo ícono, contraste AA, respetar `prefers-reduced-motion`.
- Commits chicos por fase: `feat(groups): ...`, `test(draw): ...`.

## Forma de trabajo

- Trabajá **por fases de `docs/PLAN.md`**, una a la vez. Al empezar una fase, usá modo plan y esperá aprobación.
- Cada fase termina con: `npx tsc --noEmit` y `npm run lint` sin errores, `npx vitest run` en verde (si aplica), y el criterio de "terminado" de la fase verificado.
- Agentes disponibles en `.claude/agents/`: `planner` (planifica), `implementer` (escribe código), `reviewer` (revisa seguridad y spec), `tester` (tests y verificación). El comando `/fase N` orquesta una fase completa.
- No agregues dependencias fuera del stack sin preguntar.

<!-- BEGIN:convex-agent-rules -->

## This is NOT the Convex you know

<!-- prettier-ignore -->
This version of Convex may differ from your training data: APIs, conventions and
recommended components may all have changed. Before writing any Convex code,
read `node_modules/convex/docs/what-to-use-when.md` first, then the relevant
guide in `node_modules/convex/docs/`. They match the installed version.

<!-- prettier-ignore -->
If your user has no Convex account, `npx convex dev` runs a backend on this
machine only. To put the app online without an account, follow
`node_modules/convex/docs/auth.md`.

`npx convex dev` adds this block back if it's removed, so commit it with your
work.

<!-- To turn this off, run npx convex ai-files disable. -->
<!-- END:convex-agent-rules -->
