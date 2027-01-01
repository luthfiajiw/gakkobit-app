# Frontend module conventions

> See also [docs/frontend-architecture-rules.md](frontend-architecture-rules.md) for the complete mandatory rules covering Strict Clean Architecture (UseCase per operation), unified HTTP client (`$lib/http/api-client.ts`), BFF auth & HTML sanitization, scoped Svelte 5 `.svelte.ts` contexts, and `@lucide/svelte` icon standards.

## Domain ownership

Administrative capabilities belong to the same feature as their student counterparts. There is no `src/features/admin` feature, combined administrative repository, or cross-domain write dispatcher.

| Feature      | Administrative & domain ownership                                                                            |
| ------------ | ------------------------------------------------------------------------------------------------------------ |
| achievement  | Student achievements, unseen notices, showcase badges, and admin achievement tier target management          |
| activity     | Daily XP, streak, heatmap, activity history, learning progress, practice completion, and XP summary          |
| auth         | BFF sign-in/Google/sign-out (`proxyAuthSignIn` stripping session tokens), `/api/v1/admin/me`, and layout guards |
| belajar      | Learning path progression, practice detail, activity actions/study/SRS enrollment                            |
| certificate  | Course certificate eligibility, PDF preview/issuance, public verification, and admin revocation/reissue      |
| content-ai   | Admin AI generation jobs, usage metrics, background job queue, and AI content review                         |
| course       | Courses, modules, lessons, levels, catalog, prerequisites, ordering, lesson activities/speech, and previews  |
| dashboard    | Pure presentation aggregator composing UseCases from owning domains (no own `domain/`/`data/`/`dependency`)  |
| grammar      | Bunpou topics/points/examples, sentence-order & JLPT ★ exercises, SRS grammar cards & admin HTML curation    |
| jlpt         | Blueprints, mock packages, exam runner, mistakes, weakness analysis, placement test, and admin bank/packages |
| kanji        | Published kanji catalog, 20-kanji SRS sets, stroke animation/writing practice, admin curation & 214 radicals |
| kotoba       | Topics, vocabulary, private media, uploads and the scoped admin notice context                               |
| landing-page | Public landing sections, pricing plans/details, and scoped `/pricing/[code]` payment selection context       |
| league       | Weekly leaderboard, tiers, history, participation toggle, and admin league moderation/flags                  |
| listening    | Choukai listening sets, practice/simulation player, multi-speaker transcripts, media uploads & TTS render    |
| question     | Question sets, questions/options, attempts/reload recovery, publication versions, and kana templates         |
| reading      | Dokkai passages, furigana/popup reader, comprehension quiz, Kagome preview & token override admin editor     |
| speaking     | Shadowing cross-module deck, browser Azure Pronunciation Assessment & embedded speaking practice panels      |
| srs          | SRS summary/stats/review sessions, card enrollment, and topic enrollment/reset                               |
| user         | Profile, learning preferences, password/Google linking, social/public profile settings, and admin user roles |

Preserve each data-backed feature's `domain`/`data`/`presentation` layout. Every repository operation (student and admin) must have a dedicated `*UseCase` class under `domain/usecases/`. Existing source and repository implementations implement their feature's narrow administrative repository contract while keeping student repository interfaces independent of administrative capabilities. Large entity modules split student and admin DTOs into `<feature>.entity.ts` and `<feature>-admin.entity.ts` (e.g. `course`, `question`, `jlpt`).

The course catalog is a read model containing courses, modules, lessons and question-set summaries. It does not give course ownership of question-set writes. Question editor use cases receive a `QuestionCourseCatalogReader` through dependency composition; question's domain does not import course, and course's administrative capabilities do not import question. Existing student lesson/assessment integration retains its established dependencies. Dependency composition adapts the course catalog to that read-only port.

Routes keep the `/admin` namespace and delegate to the owning feature. Lesson and module routes compose question-set management into their own editors; there is no global question-set editor or list. The dynamic content-kind route redirects unsupported resources. The dashboard is local to its route and composes UseCases from owning features (reusing parent layout data via `await parent()`). Shared management components, styles, unified HTTP transport (`$lib/http/api-client.ts`), shared Zod primitives (`$lib/validation/schema-primitives.ts`), HTML sanitization (`$lib/utils/sanitize-html.ts`), shared asset constants (`$lib/constants/assets.ts`), and presentation error adapters live under `src/lib` and contain no domain write dispatch.

## Data tables and pagination

All administrative tables use the shared `<DataTable />` component from `$lib/components/data-table` built with `@tanstack/svelte-table` v9, shadcn-svelte table, and pagination components. Tables include integrated debounced search, sortable headers, and URL-synchronized pagination. Administrative loaders parse pagination via `parsePaginationParams(event.url)` and pass `PaginationQueryOptions` to domain UseCases, receiving `PaginatedResult<T>` with `PaginationMeta`. Existing custom button styling in `src/lib/components/ui/button/button.svelte` must remain intact.

## Naming, DI, Contexts & UI Standards

New or relocated feature files start with their owning domain and use kebab-case: `course-admin-loaders.ts`, `question-admin-sets-view.svelte`, `kotoba-admin.model.ts`, `kotoba-admin-context.svelte.ts`. Existing files outside the refactor keep their established names. Tests use the corresponding responsibility name and `.test.ts` or `.svelte.test.ts` suffix.

Use PascalCase for types/classes (`CourseAdminEditorData`, `GetQuestionAdminEditorUseCase`) and camelCase with an operation followed by domain/context for functions and instances (`loadCourseAdminEditor`, `manageQuestionAdminContentUseCase`). Common presentation names describe their responsibility, such as `ManagementPageHeader` and `ManagementFormResult`.

Create source/repository/use-case instances in each domain's `src/dependencies/<feature>.dependency.ts`. Every source/repository receives `fetcher: typeof fetch` via constructor injection and delegates HTTP transport to `$lib/http/api-client.ts` with error classes extending `HttpError`. Preserve `#request-fetch`: server instances resolve the active request when invoked and must never retain a user's session or request fetch. Keep repository/source instances private (`const`) inside `.dependency.ts` and export only UseCase instances (plus explicit cross-domain read helpers). Browser lesson preview composition is in `course-preview.dependency.ts`.

Svelte 5 reactive contexts live in `presentation/contexts/<feature>-context.svelte.ts` using a `create<Name>State()` factory with `[get..., set...]` + `tryGet...` exports, mounted in the narrowest `+layout.svelte` subtree. Icons exclusively use `@lucide/svelte` (never `lucide-svelte`). Every `{@html}` rendering (student and admin) must pass through `sanitizeHtml()`.

## Compatibility and verification

The resource endpoints are `/api/v1/admin/courses`, `/modules`, `/lessons`, and `/question-sets`. Legacy `/content/{kind}` and `/lesson-content/preview` API URLs have no aliases. Browser question-set management lives in the Question Sets tab on `/admin/content/lesson/{id}` and the Ujian Akhir tab on `/admin/content/module/{id}`. Browser previews remain `/api/admin/lesson-preview` and `/api/admin/kana-template-preview`. The `/api/v1/[...path]` proxy enforces bounded payload sizes (`2 MiB` for validated JSON routes, `25 MiB` for uploads/binary). Payloads, error statuses, full-payload updates, draft/publish behavior, null/empty/omitted values and role checks retain their existing contracts.

Run `npm run check`, `npm run test:unit -- --run`, `npm run build`, `npm run test:admin`, and `npm run test:api-proxy`. Browser smoke tests use an isolated API fixture. Edge can be selected with `VITEST_BROWSER_CHANNEL=msedge`, `ADMIN_SMOKE_CHANNEL=msedge`, and `API_PROXY_CHANNEL=msedge`. After code changes run `graphify update .` and verify that queries find the owning domains and no source nodes for removed feature paths remain.
