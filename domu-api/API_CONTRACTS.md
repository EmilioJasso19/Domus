# API_CONTRACTS.md

# Domus API Contracts

Shared API integration rules and conventions for the Domus monorepo.

This document exists to:

* maintain frontend/backend consistency
* prevent contract drift
* reduce duplicated type definitions
* guide AI agents when integrating APIs
* preserve predictable API behavior

This is NOT intended to be a complete manual API specification.

The backend codebase is the source of truth.

---

# Source of Truth

The NestJS backend implementation is the canonical source of truth.

Before:

* consuming APIs
* creating frontend types
* modifying response structures
* introducing new fields
* implementing integrations

agents must inspect:

* controllers
* DTOs
* entities
* services

inside the corresponding backend module.

Do NOT assume:

* field names
* endpoint structures
* response shapes
* nested objects
* optional properties

based only on frontend usage or previous implementations.

---

# Architecture

Backend:

* NestJS
* PostgreSQL
* TypeORM
* Modular monolith architecture

Frontend:

* React Native
* Expo
* Zustand

Package manager:

* pnpm

---

# API Design Philosophy

The API should prioritize:

1. Simplicity
2. Predictability
3. Explicitness
4. Maintainability

Avoid:

* unnecessary abstraction
* deeply nested responses
* inconsistent naming
* overengineered patterns
* premature scalability optimizations

The project is an academic MVP maintained by a single developer.

---

# Route Conventions

Use:

* plural resource naming
* kebab-case or lowercase routes
* REST-style endpoints

Examples:

```text
/auth/login
/homes
/tasks
/preferences
```

Prefer:

```text
GET /tasks
POST /tasks
PATCH /tasks/:id
DELETE /tasks/:id
```

Avoid:

* deeply nested routes
* RPC-style naming
* inconsistent route patterns

---

# DTO Rules

Use explicit DTOs.

DTOs should:

* use class-validator
* reflect actual payloads
* remain small and focused
* avoid excessive inheritance chains

Avoid:

* generic DTO systems
* highly abstract base DTOs
* implicit transformations

Frontend types should be derived from existing backend DTOs and responses whenever possible.

Avoid creating duplicated or parallel contract definitions unless explicitly necessary.

---

# Response Philosophy

Responses should remain:

* predictable
* lightweight
* stable

Avoid:

* exposing raw internal entities
* leaking implementation details
* unnecessary nesting

When changing responses:

1. preserve backward compatibility when possible
2. update frontend integrations
3. avoid unnecessary breaking changes

---

# Error Handling

Use standard HTTP status codes.

Frontend should rely primarily on:

* HTTP status codes
* stable error message fields

Avoid:

* inconsistent error structures
* HTML responses
* exposing stack traces

---

# Authentication

Authentication uses JWT.

Frontend responsibilities:

* store token securely
* attach Bearer token to authenticated requests
* clear token during logout

Backend responsibilities:

* validate JWTs
* protect routes
* enforce authorization
* avoid exposing sensitive information

## Password Recovery

Two public endpoints (no Bearer token). The user receives a 6-digit code by
email (sent via Resend) and enters it in the app with the new password.

### `POST /auth/request-reset-password`

Request:

```json
{ "email": "user@example.com" }
```

Response `200` (always the same body, whether or not the account exists, to
prevent account enumeration):

```json
{ "message": "Si el correo está registrado, te enviamos un código." }
```

Rules:

* code expires after 15 minutes
* requesting a new code invalidates the previous one
* per-account cooldown of 60 seconds: requests inside that window return the
  same `200` but no email is sent
* rate limit: 3 requests/min per IP → `429`

### `POST /auth/reset-password`

Request:

```json
{ "email": "user@example.com", "code": "123456", "new_password": "Nueva#Pass1" }
```

`new_password` follows the same rules as registration: min 8 chars, at least
one lowercase, one uppercase, one number and one symbol.

Response `200`:

```json
{ "message": "Contraseña actualizada" }
```

Errors:

* `400` `"Código inválido o expirado"` — single message for unknown email, no
  code, wrong code, expired code or exhausted attempts
* `400` validation errors (bad code format, weak password)
* rate limit: 5 requests/min per IP → `429`

Rules:

* 5 wrong attempts invalidate the code; a new one must be requested
* on success, every refresh token of the user is revoked (all devices are
  logged out) and no session is returned — the frontend must send the user to
  the login screen

---

# Business Logic Ownership

Business logic belongs to the backend.

The frontend must NOT:

* reproduce assignment calculations
* enforce authorization rules
* simulate fairness logic
* infer hidden business state
* duplicate backend validation logic

The frontend is responsible for:

* presentation
* local UI state
* optimistic UI only when explicitly safe
* displaying backend results

---

# Assignment Algorithm

The automatic assignment algorithm is the primary differentiator of Domus.

Assignment behavior must remain:

* deterministic
* predictable
* maintainable
* backend-controlled

Frontend should only display:

* assignment results
* assignment status
* explanation-friendly information when available

Do NOT implement assignment calculations in the frontend.

---

# Module Integration Workflow

Before implementing frontend/backend integrations:

1. Inspect the backend module structure
2. Inspect controllers
3. Inspect DTOs
4. Inspect entities only when necessary
5. Reuse existing response structures
6. Reuse existing API services whenever possible

Avoid:

* inventing undocumented endpoints
* assuming response fields
* creating duplicate integration layers

---

# Mock Data Rules

If backend endpoints do not yet exist:

* use isolated mocked frontend data
* clearly label mocked implementations
* structure mocked data for easy future replacement

Do NOT:

* silently invent API contracts
* create undocumented backend behavior
* tightly couple UI to temporary mocked structures

---

# Frontend API Layer Rules

Frontend API access should remain centralized.

Do:

* keep API logic inside services/modules
* reuse shared request utilities
* reuse shared types when possible

Avoid:

* direct fetch calls inside screens
* duplicated endpoint strings
* mixing networking logic with UI logic

---

# State Management Rules

Global state should remain minimal and explicit.

Use:

* Zustand stores
* feature-oriented organization

Avoid:

* duplicating backend state unnecessarily
* caching excessive server state
* introducing alternative state management libraries

---

# Performance Philosophy

This MVP prioritizes:

1. Maintainability
2. Simplicity
3. Delivery speed
4. Predictability

NOT:

* massive scale
* enterprise infrastructure
* hyper-optimized architectures

Avoid premature optimization.

---

# AI Agent Guidelines

Agents should:

* inspect existing backend modules before implementing integrations
* reuse existing DTOs and services
* preserve architectural consistency
* avoid introducing unnecessary abstractions

Do NOT:

* introduce GraphQL
* introduce CQRS
* introduce event sourcing
* introduce microservices
* create generic integration frameworks
* redesign existing API patterns without explicit request

When uncertain:

* inspect the existing implementation first
* prefer consistency over novelty
* prefer explicit code over clever abstractions

## Documentos legales y acceso

La app y la landing pueden consultar `GET /legal/documents` sin iniciar sesión. La fuente editable está en `src/legal/documentos.json`. El objeto `responsable` se muestra en ambos textos, también en el aviso simplificado del registro. Completar el nombre y domicilio en ese bloque habilita la publicación al desplegar la API. El registro requiere `adult_confirmed: true`. La declaración de mayoría de edad también forma parte de la versión de los términos que acepta cada usuario. La respuesta de documentos incluye el texto, su estado de publicación y la huella SHA-256 de cada versión. Al cambiar un texto, conserva su revisión anterior en el historial del repositorio y comunica la actualización por correo antes de exigir la nueva aceptación.

El registro y el login devuelven `pending_document` con `privacy`, `terms` o `null`. La app también consulta `GET /legal/status` con el JWT al restaurar una sesión. Los hogares y sus códigos solo se entregan cuando ambas versiones están aceptadas. Las rutas privadas del producto responden con HTTP 403 y `code: LEGAL_ACCEPTANCE_REQUIRED` si queda un documento pendiente.

`POST /legal/acceptances` recibe `document` y la `version` mostrada. La cuenta proviene del JWT y la fecha la asigna PostgreSQL. Repetir una aceptación conserva la fecha original. El servidor devuelve el nuevo `pending_document` o HTTP 409 si hace falta recargar el documento o aceptar primero el aviso. El registro de aceptaciones empieza vacío también para cuentas existentes.
