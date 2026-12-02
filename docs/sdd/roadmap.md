# Te Lo Share — Roadmap SDD (Specs 0–10)

## Prioridad global
1. Seguridad y autenticación real (Spec 1 + Spec 2)
2. Modelo SaaS y arquitectura API (Spec 3 + Spec 4)
3. Calidad, CI/CD y confiabilidad (Spec 8)
4. UX/UI y Accesibilidad AA (Spec 6 + Spec 7)
5. Billing y monetización (Spec 5)
6. Analytics y growth (Spec 9)
7. Portfolio-grade packaging (Spec 10)

## Especificaciones

### Spec 0 — Product Strategy & ICP
- Estado: Iniciado
- Entregable clave: ICP + JTBD + posicionamiento + pricing hypothesis.
- Dependencias: Ninguna.

### Spec 1 — Trust & Security Core
- Estado: En progreso — núcleo implementado, hardening avanzado pendiente
- Entregable clave: Auth wallet verificable, autorización por recurso, storage hardening.
- Dependencias: Spec 0.

### Spec 2 — Identity & Access
- Estado: Pendiente
- Alcance: wallet + email + SSO opcional, sesiones, linking de identidades, RBAC inicial.
- Dependencias: Spec 1.

### Spec 3 — Core SaaS Domain
- Estado: Pendiente
- Alcance: workspace, share lifecycle, access policy, quotas por plan.
- Dependencias: Spec 1, Spec 2.

### Spec 4 — API & Architecture
- Estado: En progreso — API documentada y SDK TypeScript alpha creado
- Alcance: BFF/API, jobs async, observabilidad y SLOs.
- Dependencias: Spec 3.

### Spec 5 — Billing & Monetization
- Estado: Pendiente
- Alcance: planes, límites, suscripción y enforcement de features.
- Dependencias: Spec 3, Spec 4.

### Spec 6 — UX/UI System Upgrade
- Estado: Pendiente
- Alcance: design system v1 y optimización de flujos críticos.
- Dependencias: Spec 0.

### Spec 7 — Accessibility (WCAG 2.2 AA)
- Estado: Pendiente
- Alcance: auditoría completa + remediación + pruebas automatizadas.
- Dependencias: Spec 6.

### Spec 8 — Quality Engineering & CI/CD
- Estado: En progreso — lint/typecheck/build/E2E en CI implementados
- Alcance: pipeline lint/type/tests/e2e/security + quality gates.
- Dependencias: Spec 1, Spec 3, Spec 4.

### Spec 9 — Product Analytics & Growth
- Estado: Pendiente
- Alcance: embudos, NSM, dashboards y experimentación.
- Dependencias: Spec 0, Spec 3.

### Spec 10 — Portfolio-Grade Packaging
- Estado: En progreso — README, docs base y activos iniciales creados
- Alcance: PRD/ADR/case studies/demo narrativa.
- Dependencias: avance tangible de Specs 1–9.

## Backlog inmediato (next actions)
- [x] Implementar challenge/response wallet y autorización server-side inicial.
- [x] Endurecer acceso directo a tabla/storage y agregar auditoría base.
- [x] Crear suite E2E inicial y ejecutarla en CI.
- [ ] Validar flujo completo contra Supabase local/hosted.
- [ ] Añadir cifrado E2E, revocación de sesiones y scanning/rate limiting avanzado.
- [ ] Cerrar packaging self-hosted/demo pública para lanzamiento OSS.
- [ ] Definir estándar WCAG 2.2 AA como requisito transversal de aceptación.
