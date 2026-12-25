# Frontend Architecture & Code Quality Rules (`gakkobit-app`)

This document defines the **mandatory** architecture, security, state-management, and code-quality standards for developers and AI agents creating, modifying, or refactoring features, routes, contexts, authentication flows, or HTTP clients in `gakkobit-app`. It complements [docs/frontend-module-conventions.md](frontend-module-conventions.md).

---

## 1. Strict Clean Architecture & Dependency Injection

### 1.1 Mandatory Layer Layout per Feature
Every feature that communicates with an API or data store **must** follow the 3-layer Clean Architecture layout under `src/features/<feature>/`:

```text
src/features/<feature>/
├── domain/
│   ├── entities/          # Domain models, DTOs, & HttpError subclasses (<feature>.entity.ts, <feature>-admin.entity.ts)
│   ├── repositories/      # Repository interface contracts (<feature>.repository.ts)
│   ├── schemas/           # Zod validation schemas (<feature>-request.schema.ts)
│   └── usecases/          # MANDATORY: one UseCase class per repository operation (<feature>.usecase.ts)
├── data/
│   ├── sources/           # HTTP data sources (receiving fetcher: typeof fetch via constructor)
│   └── repositories/      # Repository implementations (<feature>.repository.impl.ts)
└── presentation/
    ├── components/        # Internal feature UI components
    ├── contexts/          # Scoped Svelte 5 reactive context (<feature>-context.svelte.ts)
    ├── models/            # View-models, formatters, draft builders
    ├── server/            # SvelteKit server loaders & actions (<feature>-loaders.ts)
    └── views/             # Page views (<feature>-view.svelte)
```

- **Pure Presentation Exception:** Features that purely aggregate other domains and have no API endpoints of their own (e.g. `dashboard`) do **not** need `domain/`, `data/`, `usecases/`, or a `.dependency.ts` file — compose UseCases from the owning features instead.
- **Splitting Large Entity Files:** When an entity file exceeds ~500 lines or mixes extensive student and admin DTOs, split it into `<feature>.entity.ts` (student/shared) and `<feature>-admin.entity.ts` (admin), following `course`, `question`, and `jlpt`.

### 1.2 Strict UseCase per Operation
- **Every operation** on a repository interface (both student and admin) **must** have its own `*UseCase` class with an `exec(...)` method under `domain/usecases/`.
- Class naming: PascalCase with an explicit verb (`GetAchievementsUseCase`, `UpdateKanjiAdminUseCase`, `ListJlptAdminQuestionsUseCase`).
- Instance naming in `.dependency.ts`: camelCase (`getAchievementsUseCase`, `updateKanjiAdminUseCase`).

### 1.3 Composition Root (`src/dependencies/<feature>.dependency.ts`) & `#request-fetch`
- Every source and repository implementation **must** receive `fetcher: typeof fetch` via constructor injection (never import `#request-fetch` or `globalThis.fetch` directly inside a repository or source implementation so unit tests can inject mock fetchers).
- `src/dependencies/<feature>.dependency.ts` is the sole composition root that binds `#request-fetch` to sources/repositories.
- **Never export raw repository or source instances** from `src/dependencies/<feature>.dependency.ts` to views or routes. Keep repository instances as private `const` inside `.dependency.ts` and export **only UseCase instances** (plus explicit cross-domain read adapters/helpers where needed).
- **SSR Safety:** Singletons in `.dependency.ts` must never retain a user's `RequestEvent`, cookie, or `event.fetch`.

### 1.4 Strict Dependency Rule Boundaries
- **`domain/` must never import** from `data/`, `presentation/`, `$dependencies/`, `$lib/server/*`, `$app/*`, or `svelte`.
  - Pure Zod validation primitives (`resourceIdSchema`, `uniqueIds`, `parseRequest`, `RequestValidationError`) live in `$lib/validation/schema-primitives.ts` (**not** `$lib/server/validation.ts`) so domain schemas remain reusable in both client and server code.
  - Core domain types and constants (e.g. `KotobaLevel`, `KotobaVocabulary`, `CertificateCorrection`, `CourseActivity`, `LessonSpeechToken`) **must** live in `domain/entities/`, never in `data/`.
- **`data/` must never import** from `presentation/` or `$dependencies/`.
- **`presentation/` and `src/routes/` must never import** from `data/` or invoke raw `fetch('/api/...')` directly — always invoke UseCases from `$dependencies/<feature>.dependency`.
- **Thin Routes:** Keep `+page.server.ts`, `+layout.server.ts`, and `+page.svelte` thin by delegating logic to `features/<domain>/presentation/server/` and `presentation/views/`.

---

## 2. Unified HTTP Transport & API Proxy

### 2.1 Centralized HTTP Client (`$lib/http/api-client.ts`)
- **Never copy-paste** custom `private async request()` boilerplate into sources or repositories.
- Use `createApiClient(fetcher, config)` or `requestApi` from `$lib/http/api-client.ts` (or `requestJson` / `v4Request`, which delegate to it).
- `Content-Type: application/json` is only attached automatically when `body` is a string — **never** force `Content-Type: application/json` on `GET`, `DELETE`, or `FormData` requests.
- All custom API error classes (`GrammarApiError`, `JlptApiError`, `KanjiApiError`, `ListeningApiError`, `ReadingApiError`, `SpeakingApiError`, `V4RequestError`, etc.) **must extend `HttpError`** (`$lib/http/http-error.ts`) so `managementLoad` and `managementActionFailure` handle `401`/`403`/`4xx` uniformly.

### 2.2 Proxy Payload Bounds & Header Hygiene (`/api/v1/[...path]`)
- The proxy at [src/routes/api/v1/[...path]/+server.ts](../src/routes/api/v1/%5B...path%5D/+server.ts) must preserve bounded body reading (`readBoundedBody`):
  - Max **2 MiB** for JSON routes matched by a Zod schema (`hasApiRequestSchema`).
  - Max **25 MiB** for binary/upload routes without JSON schema validation.
  - Reject early with HTTP `413` when `Content-Length` or streamed chunks exceed the limit.
- Sensitive transport headers (`cookie`, `authorization`, `host`, `set-cookie`, `content-length`, `content-encoding`) must always be stripped via `proxyHeaders()`.

---

## 3. Authentication, Security & HTML Sanitization

### 3.1 BFF Token Boundary (`httpOnly` Cookie)
- Auth BFF endpoints (`/api/auth/signin`, `/api/auth/google`) **must** delegate to `proxyAuthSignIn` ([src/lib/server/auth-route.ts](../src/lib/server/auth-route.ts)).
- Tokens (`access_token`, `refresh_token`) are stored exclusively inside the AES-256-GCM encrypted `httpOnly` cookie (`setAuthState` wrapped in `try/catch`) and **must be stripped (`stripSessionFromPayload`) from the JSON response returned to the browser**.
- Never re-add `session` or raw token fields to browser-facing response DTOs such as `SignInResponse`.

### 3.2 Protected Layout Guard & Safe Redirects
- [src/routes/(protected)/+layout.server.ts](../src/routes/(protected)/+layout.server.ts) **must check `if (!locals.session || !locals.user)` both before and after upstream API calls**, because a failed token refresh (`InvalidRefreshTokenError`) inside `handleFetch` clears `event.locals`.
- Every `redirectTo` parameter passed to `/signin` or `/register` **must be validated** through `resolveSafeRedirectPath()` ([auth-redirect.ts](../src/features/auth/presentation/models/auth-redirect.ts)) to prevent open-redirect vulnerabilities.

### 3.3 Centralized Client Sign-Out
- Use `signOutClient()` ([auth-client-signout.ts](../src/features/auth/presentation/models/auth-client-signout.ts)) for all sign-out buttons in the UI. Never duplicate `fetch('/api/auth/signout')` and **never force-redirect** when sign-out fails while the auth cookie may still be active.

### 3.4 No State-Changing Mutations in `GET` Loaders
- **Never** execute state-changing mutations (`POST`, `PUT`, `PATCH`, `DELETE`) inside a `GET` `PageServerLoad` (such as `/notifications/unsubscribe`).
- Always use SvelteKit **Form Actions** (`export const actions`) behind an explicit confirmation action so email link-scanners and browser prefetchers cannot trigger unintended side effects.

### 3.5 Mandatory `{@html}` Sanitization
- **Every** `{@html ...}` block — in both student and admin views (including AI-generated previews) — **must** pass through the centralized `sanitizeHtml()` helper in [src/lib/utils/sanitize-html.ts](../src/lib/utils/sanitize-html.ts) (which uses `isomorphic-dompurify` and safely allows ruby tags `rb` and `rtc`).
- Never render raw API or LLM HTML strings without `sanitizeHtml(...)`.

---

## 4. Svelte 5 Contexts, State & Layout

### 4.1 Narrowest Context Scoping
- Mount context providers in the **narrowest `+layout.svelte` subtree** that needs them (e.g. `LandingPricingPaymentContext` in `src/routes/pricing/[code]/+layout.svelte`, `KotobaAdminState` in `src/routes/(protected)/admin/kotoba/+layout.svelte`).
- **Never** mount feature-specific contexts in root `src/routes/+layout.svelte`.

### 4.2 Standard `.svelte.ts` State Factory Pattern
- Every context must live in `presentation/contexts/<feature>-context.svelte.ts`.
- Encapsulate all `$state`, `$derived`, `$effect`, and `sessionStorage` logic inside a `create<Name>State(...)` factory — **never** inline context state management inside `+layout.svelte`.
- Export `[get<Name>Context, set<Name>Context]` along with a safe `tryGet<Name>Context()` accessor.
- Guard async context refreshes (e.g. `SrsSummaryContext.refresh()`) with a monotonic version counter (`refreshVersion`) so stale responses cannot overwrite newer state.

### 4.3 Reload Resilience & Load Efficiency
- Flows relying on in-memory context (such as `/exam/[id]` and `/practice/[id]`) **must recover gracefully** on browser reload or direct URL navigation.
- Child `+page.server.ts` loaders **must reuse parent layout data via `await parent()`** (e.g. `srsSummary` on `/dashboard`) instead of calling the same backend endpoint twice.
- Render the global route-navigation progress bar (`navigating.to`) once in root `src/routes/+layout.svelte` with `fixed` positioning.
- Always clean up timers (`setTimeout`/`setInterval`), event listeners, and audio/media resources in `onDestroy` or `$effect` cleanup callbacks.

---

## 5. Icons, Assets & Repository Hygiene

- **Single Icon Package:** Import icons **exclusively from `@lucide/svelte`** (Lucide v1 names). **Never** install or import `lucide-svelte`.
- **Shared Asset Constants:** Keep shared external asset URLs centralized in `$lib/constants/assets.ts` (e.g. `DEFAULT_AVATAR_URL`) instead of repeating raw URLs across views.
- **Svelte 5 & SvelteKit Compliance:**
  - Always wrap internal route paths in `resolve()` from `$app/paths` for `<a href>` and `goto(...)`.
  - Always key every `{#each ... as item (item.id)}` block.
  - Never leave starter demo routes (`src/routes/demo/`), dead placeholder links (`href="##"`), or non-functional UI buttons in the codebase.
- **Testing & Graph Sync:**
  - Every new repository must include unit tests (`*.repository.test.ts`) verifying endpoints, HTTP methods, payloads, and `HttpError` handling via a mock `fetcher`.
  - Before finishing any change, verify all of the following pass:
    1. `npm run check`
    2. `npx eslint` on all modified/created files
    3. `npm run test:unit -- --run` (or targeted unit/browser suites)
    4. `npm run build`
    5. `graphify update .`
