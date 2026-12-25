## Frontend Architecture & Code Quality Rules

Always read and follow `docs/frontend-architecture-rules.md` before creating or editing features, routes, contexts, auth handlers, or HTTP clients in `gakkobit-app`.

Non-negotiable summary:

- **Strict Clean Architecture & UseCases:** Every data-backed feature MUST have `domain/entities`, `domain/repositories`, `domain/usecases` (one `*UseCase` class with `.exec()` per repository operation), injectable `data/*` (accepting `fetcher: typeof fetch`), and `src/dependencies/<feature>.dependency.ts` wired with `#request-fetch`. Never export raw repositories from `.dependency.ts` to views/routes. Pure presentation aggregators (like `dashboard`) do not need their own domain/data/DI layers.
- **Strict Dependency Boundaries:** `domain/` must never import `data/`, `presentation/`, `$dependencies/`, `$lib/server/*`, `$app/*`, or `svelte`. Put shared Zod primitives in `$lib/validation/schema-primitives.ts`. Presentation/routes must never import `data/` or call raw `fetch('/api/...')` directly.
- **Unified HTTP Client:** Use `createApiClient` / `requestApi` (`$lib/http/api-client.ts`) — never copy-paste `fetch` boilerplate. Custom API error classes must extend `HttpError`. Keep bounded body size limits in `/api/v1/[...path]/+server.ts`.
- **Auth & Security:** Auth BFF routes must use `proxyAuthSignIn` (`$lib/server/auth-route.ts`) and strip `data.session` tokens from browser responses. Re-check `locals.user` & `locals.session` after upstream calls in `(protected)/+layout.server.ts` and validate `redirectTo` via `resolveSafeRedirectPath`. Never run state-changing `POST` mutations inside `GET` `load` functions (use Form Actions). Sanitize every `{@html}` via `sanitizeHtml()` (`$lib/utils/sanitize-html.ts`).
- **Svelte 5 Contexts & UI Hygiene:** Scope contexts to the narrowest `+layout.svelte` subtree using `.svelte.ts` state factories (`create*State` + `tryGet*Context`). Reuse layout data via `await parent()` instead of duplicating API calls. Use `@lucide/svelte` exclusively (never `lucide-svelte`), centralize default asset URLs in `$lib/constants/assets.ts`, wrap internal paths in `resolve()`, and key every `{#each}` block.
