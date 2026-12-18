# DESIGN — guía visual

Diseño de referencia (canvas con las 5 pantallas navegables): <https://claude.ai/artifact/JWDtVzTxpueY6EaACLbNS9>
Inspiración de estilo: Wishlist Mobile App (Ronas IT, Dribbble). Tomar el tono, no copiar pantallas.

## Tokens

| Token | Valor | Uso |
|---|---|---|
| `--color-denim` | `#475985` | Fondo principal de casi todas las pantallas |
| `--color-denim-deep` | `#3A4A75` | Chips sin seleccionar, botones circulares, cajas de aviso |
| `--color-ink` | `#2A2F45` | Texto sobre blanco, barra de navegación flotante |
| `--color-muted` | `#5F6680` | Texto secundario sobre blanco |
| `--color-on-denim` | `#E6EAF5` / `#D3DAEC` | Texto secundario sobre denim |
| `--color-pink` | `#F07DA8` | Acento: chips seleccionados, círculo de flecha, ring de selección |
| `--color-pink-ink` | `#2A1F3D` | Texto/íconos **sobre** rosa (el blanco no da contraste) |
| `--color-pink-soft` | `#FDE3EE` | Botones secundarios sobre blanco (texto `#B8336A`) |
| `--color-coral` | `#E8706F` | Fondo de la pantalla "tu amigo invisible" |
| Tiles | `#4C7BE6` azul · `#E8706F` coral · `#F2A445` naranja · `#8F7CF3` violeta · `#2F8F5B` verde · `#C2457A` magenta | Fondo de tarjetas de personas/ideas (texto blanco ≥ 24 px) |

- **Tipografía:** Inter Tight. Títulos grandes en **peso 300** (34–42 px, centrados, interlineado 1.1). Cuerpo 14–16 px, peso 400–600.
- **Radios:** tarjetas 22 px; tile interno 16–17 px (con 5–6 px de "marco" blanco); chips y botones píldora 999 px.
- **Botón primario:** píldora blanca de 56–60 px de alto, texto `ink` a la izquierda y **círculo rosa de 48 px con flecha** a la derecha.
- **Chips seleccionados:** rosa, texto `pink-ink`, levemente **rotados** (−7° a 7°, alternando). Sin seleccionar: `denim-deep`.
- **Barra de navegación:** píldora oscura `ink` flotante centrada abajo; ítem activo en círculo blanco.
- **Ilustraciones** (`src/components/art.tsx`, SVG plano propio): Papá Noel de verano (anteojos de sol, bermudas, ojotas; nada de nieve: en Argentina diciembre es verano), regalos con moño rosa, sol y destellos. Siempre decorativas (`aria-hidden`).
- Íconos de trazo (estilo Lucide, 2 px). **Sin emojis en la UI** (sí en el mensaje de WhatsApp).
- Movimiento: ruleta con desaceleración cúbica; tarjeta de resultado sube con resorte suave. Todo se corta con `prefers-reduced-motion`.

## Pantallas

1. **Inicio / login (denim):** chip con el nombre del grupo, título "Sumate al amigo invisible", nube de chips con los nombres (rosa = ya entró), presupuesto y fecha, botón primario "Continuar con Google", texto de privacidad y aviso de navegador de WhatsApp.
2. **Grupo (denim):** avatar circular coral con ícono de regalo y borde blanco, nombre y fecha, pestañas píldora (Participantes · Reglas), grilla 2 columnas de tarjetas blancas con tile de color + inicial grande + badge de estado (✓ ideas listas / … sin ideas / reloj pendiente). Abajo: botón primario "Cargar mis ideas de regalo" + barra flotante (Grupo · Ideas · Sorteo · Mi amigo).
3. **Mis ideas (denim):** título "¿Qué te gustaría recibir?", nube de chips de categorías (Libros, Ropa, Cocina, Tecnología, Deco, Plantas, Bienestar, Juegos, Música, Experiencias, Mate y café, Deporte), lista "Tus ideas" con tarjetas blancas (tile con ícono, título, precio, barra rosa de precio vs presupuesto, botón quitar), "+ Agregar idea (n/5)", chips de talles y "No me regales". Botón primario "Guardar mis ideas".
4. **Sorteo (denim):** título "Tus posibles amigos invisibles", grilla 3×2 de tarjetas (tile de color con inicial + nombre), chips "Fuera: vos" / "Fuera: {pareja}". Botón "Descubrir a quién le regalo" (ícono shuffle). Durante el giro, la tarjeta activa tiene ring rosa de 4 px y escala 1.06; al terminar, las demás bajan a 45% de opacidad y sube la tarjeta blanca "Tu amigo invisible es {nombre}".
5. **Tu amigo invisible (coral):** ilustración de regalo arriba, hoja blanca con radio 30 px: "Le regalás a {nombre}", presupuesto y días que faltan, cita con sus preferencias, botones "Chat anónimo" (deshabilitado en entrega 1: "Próximamente") y "Ya lo compré", grilla de sus ideas con corazón para elegir.
