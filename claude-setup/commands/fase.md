---
description: Ejecuta una fase de docs/PLAN.md de punta a punta (planificar, implementar, testear, revisar)
argument-hint: <número de fase>
---

Vamos con la **Fase $ARGUMENTS** de `docs/PLAN.md`.

1. Usá el agente `planner` para planificar la fase. Mostrame el plan y **esperá mi aprobación**.
2. Con el plan aprobado, usá el agente `implementer`.
3. Usá el agente `tester` para correr typecheck, lint y tests.
4. Usá el agente `reviewer` para revisar lo hecho. Si hay hallazgos bloqueantes, volvé al paso 2 solo para esos.
5. Cerrá con: qué quedó hecho, qué tengo que probar a mano para dar la fase por terminada, y el mensaje de commit sugerido. No hagas commit sin que te lo pida.
