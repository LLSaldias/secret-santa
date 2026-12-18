# SPEC — Amigo invisible (entrega 1)

## Objetivo

Que un grupo familiar de WhatsApp pueda hacer su amigo invisible **hoy**, sin que nadie (ni quien organiza) pueda ver a quién le tocó a cada uno.

## Roles

- **Organizador/a**: crea el grupo, define presupuesto y fecha, marca exclusiones y puede quitar miembros. También participa.
- **Participante**: entra con Google, se une con el link, carga sus ideas, descubre a quién le regala.

## Flujo principal

1. El organizador entra con Google y crea un grupo: nombre, presupuesto (ARS, entero > 0) y fecha del intercambio, y **carga los nombres de todas las personas** (mínimo 3 contándose, sin repetidos). Cada nombre es un lugar en el grupo.
2. La app genera un **link de invitación** (`/g/<codigo>`, 8 caracteres sin ambiguos) y un botón **"Compartir en WhatsApp"** (`https://wa.me/?text=<mensaje armado + link>`).
3. Cada participante abre el link, entra con Google y en **"¿Quién sos?"** elige su nombre entre los que nadie reclamó. Cada nombre se reclama una sola vez (antes o después del sorteo).
4. Cada miembro carga sus **preferencias**: categorías que le gustan (chips), talles, "no me regales" y **hasta 5 ideas** con título, nota opcional, link opcional y **precio estimado ≤ presupuesto**.
5. El organizador marca **exclusiones** (parejas: no se regalan entre sí en ninguna dirección).
6. Cada miembro entra a **"Descubrir"** y siempre ve la animación de la ruleta. **El primer giro de cualquier miembro hace el sorteo de todos los lugares**, aunque haya gente que todavía no entró (una sola mutation, idempotente) y el grupo pasa a `drawn`. Ve una ruleta con sus candidatos posibles, que desacelera y cae en su amigo invisible. Después ve las ideas y preferencias de esa persona.

## Reglas de negocio

### Grupo
- Estados: `open` → `drawn`. Solo en `open` el organizador puede agregar o quitar nombres y cambiar exclusiones. Reclamar un nombre se puede siempre. Cualquier miembro puede disparar el sorteo (no hace falta el organizador).
- Mínimo **3** participantes para sortear, máximo **40**.
- El organizador puede agregar o quitar nombres **solo antes** del sorteo.
- Presupuesto y fecha se pueden editar antes del sorteo.

### Ideas y preferencias
- Máximo 5 ideas por persona y grupo.
- `price` entero, `0 < price ≤ budget`. Se valida en el servidor. En la UI, barra de precio vs presupuesto y error claro si se pasa.
- Se pueden editar después del sorteo (quien regala las ve actualizadas en tiempo real).
- Visibilidad: la persona dueña siempre; quien le regala, solo después del sorteo; nadie más.

### Sorteo
- Genera **un único ciclo** (A→B→C→…→A): nadie se saca a sí mismo, se respetan las exclusiones y no hay pares cruzados (A↔B).
- Algoritmo: barajar con `crypto.getRandomValues` y reintentar (hasta ~2000 veces); si no sale, backtracking con orden aleatorio que encuentra un ciclo o **demuestra que es imposible**.
- Si es imposible, la mutation falla con un mensaje que lo explica ("Con estas exclusiones no hay forma de sortear: sacá alguna") y el grupo sigue `open`.
- Es una mutation transaccional e idempotente: si el grupo ya está `drawn`, falla.
- El algoritmo vive en un módulo puro (`convex/lib/draw.ts`) **con tests** (ver Criterios).

### Revelación
- `getMyAssignment(groupId)` devuelve solo la asignación del usuario autenticado: nombre y foto de su receptor, sus ideas y preferencias, y `candidates` (nombres de todos los miembros menos uno mismo y sus excluidos) para la animación.
- La animación es **solo visual**: el resultado ya está guardado.
- Al terminar la animación se marca `revealedAt`. El organizador ve **quién ya descubrió (sí/no)**, nunca a quién.
- Quien regala puede marcar **"Ya lo compré"** y elegir qué idea compró (para sí mismo; no se le muestra a nadie más).

## Modelo de datos (Convex)

| Tabla | Campos | Índices |
|---|---|---|
| `users` | tokenIdentifier, name, email?, imageUrl? | by_token |
| `groups` | name, ownerId, budget, exchangeDate (YYYY-MM-DD), inviteCode, status, drawnAt? | by_invite |
| `memberships` (lugares) | groupId, name, userId? (vacío hasta que alguien lo reclama), categories[], sizes?, avoid? | by_group, by_user, by_group_user |
| `exclusions` | groupId, a, b (ids de `memberships`) | by_group |
| `messages` | assignmentId, fromGiver, body (≤ 500) | by_assignment |
| `wishlistItems` | groupId, userId, title, note?, price, link?, icon? (uno de `convex/lib/ideaIcons.ts`) | by_group_user |
| `assignments` | groupId, giverId, receiverId (ids de `memberships`), revealedAt?, purchased?, purchasedItemId? | by_group, by_group_giver |

## Funciones de Convex (contrato)

| Función | Tipo | Quién | Qué hace |
|---|---|---|---|
| `users.store` | mutation | logueado | Crea o actualiza el usuario con los datos de Google |
| `groups.create` | mutation | logueado | Crea grupo + membresía del owner. Devuelve id e inviteCode |
| `groups.mine` | query | logueado | Mis grupos con estado y si ya descubrí |
| `groups.byInvite` | query | público | Nombre, organizador, presupuesto, fecha, cantidad de miembros, si ya soy miembro |
| `groups.claim` | mutation | logueado | Reclamar un nombre libre del grupo por código (antes o después del sorteo) |
| `groups.addMember` | mutation | organizador | Agregar un nombre (solo `open`) |
| `groups.get` | query | miembro | Grupo + miembros (nombre, foto, cantidad de ideas, ya descubrió sí/no) + `isOwner` |
| `groups.update` | mutation | owner | Nombre y fecha siempre; presupuesto solo `open` |
| `groups.removeMember` | mutation | owner | Solo `open`; borra membresía, ideas y exclusiones de esa persona |
| `groups.renameMember` | mutation | owner | Corregir un nombre; siempre (no revela nada) |
| `groups.releaseMember` | mutation | owner | Solo `open`; libera un nombre tomado por error y borra lo que cargó esa persona |
| `groups.remove` | mutation | owner | Borra el grupo con integrantes, ideas, exclusiones, sorteo y mensajes |
| `exclusions.list/add/remove` | query/mutation | owner | Pares excluidos (solo `open`) |
| `wishlist.mine` | query | miembro | Mis ideas y preferencias |
| `wishlist.add/update/remove` | mutation | miembro | Con validación de presupuesto y máximo 5 |
| `wishlist.setPreferences` | mutation | miembro | categorías, talles, "no me regales" |
| `draw.run` | mutation | miembro | Sortea al primer giro (idempotente) |
| `draw.redo` | mutation | owner | Rehace el sorteo ya hecho (alguien contó): parejas nuevas, distintas de las anteriores si se puede; todos vuelven a girar |
| `chat.thread/unread/send/markRead` | query/mutation | miembro | Chat anónimo: `friend` = con quien le regalo (después de descubrirlo), `santa` = con quien me regala (sin saber quién es). Se borra si se rehace el sorteo |
| `draw.myAssignment` | query | miembro | Solo mi asignación (ver Revelación) |
| `draw.markRevealed` | mutation | miembro | Marca `revealedAt` |
| `draw.setPurchased` | mutation | miembro | "Ya lo compré" + idea elegida |

## Pantallas (detalle en `docs/DESIGN.md`)

1. `/` — sin sesión: presentación + "Continuar con Google". Con sesión: mis grupos + "Crear grupo".
2. `/nuevo` — formulario para crear grupo.
3. `/g/[code]` — invitación: datos del grupo, login y "¿Quién sos?" con los nombres libres.
4. `/grupo/[id]` — grupo: miembros con estado, compartir en WhatsApp, checklist "Tus pasos", panel de organizador (exclusiones, quitar miembros).
5. `/grupo/[id]/ideas` — mis preferencias e ideas.
6. `/grupo/[id]/sorteo` — ruleta + resultado.
7. `/grupo/[id]/amigo` — ideas y preferencias de mi amigo invisible + "Ya lo compré".
8. `/sign-in/[[...sign-in]]` — `<SignIn />` de Clerk con la paleta de la app.

## Casos borde que sí entran

- **Navegador interno de WhatsApp/Instagram/Facebook**: Google bloquea el login ahí. Detectar por user agent (`FBAN|FBAV|Instagram|WhatsApp|Line|wv\)`) y mostrar un aviso con "Copiar link" + instrucciones para abrir en Chrome/Safari, **antes** del botón de login.
- Link de invitación inválido o grupo ya sorteado: mensaje claro, sin error técnico.
- Usuario que entra a `/grupo/[id]` sin ser miembro: mensaje + volver al inicio.
- `prefers-reduced-motion`: la ruleta muestra el resultado directo.

## Fuera de alcance (entrega 2)

Chat anónimo, emails (Resend), reparación del ciclo si alguien se baja después del sorteo, duplicar grupo para el año siguiente, revelación en cadena, PWA instalable, participantes sin cuenta de Google.

## Criterios de aceptación

- [ ] Tests (`vitest`) del algoritmo: ciclo único válido para n = 3…15 repetido 200 veces; respeta 4 parejas excluidas en 8 personas (500 corridas); detecta imposible (3 personas + 1 pareja); encuentra la única solución cuando las exclusiones dejan un solo ciclo; los resultados varían entre corridas.
- [ ] Con 3 cuentas de Google reales: crear grupo, unirse por link, cargar ideas, sortear, y cada una ve **solo** su asignación.
- [ ] Probar desde las herramientas de desarrollo del navegador que llamar a `draw.myAssignment` con otro `groupId` o sin sesión no devuelve nada ajeno.
- [ ] Una idea con precio > presupuesto es rechazada por el servidor.
- [ ] Deploy en Vercel funcionando con la instancia de producción de Clerk.
