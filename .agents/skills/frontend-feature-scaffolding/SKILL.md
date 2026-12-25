---
name: frontend-feature-scaffolding
description: Use when creating a new feature module, layer, UI view, loader/action, or refactoring frontend code in nihon-no-hikari according to frontend module conventions.
---

# Frontend Feature Scaffolding

Standard operating procedure for scaffolding and implementing feature modules in the `nihon-no-hikari` (`gakkobit-app`) SvelteKit frontend according to Strict Clean Architecture, [docs/frontend-module-conventions.md](../../../docs/frontend-module-conventions.md), and [docs/frontend-architecture-rules.md](../../../docs/frontend-architecture-rules.md).

---

## 1. Core Architectural Principles

1. **Strict Domain Ownership (No Central Admin Feature)**:
   - **THERE IS NO** `src/features/admin` feature.
   - Administrative capabilities belong to the exact same feature as their student/public counterparts.
   - Example: administrative topic/vocabulary editing resides in `src/features/kotoba`, course management lives in `src/features/course`.
   - **Pure Presentation Exception**: Features that purely aggregate other domains and have no API endpoints of their own (e.g. `dashboard`) do not need `domain/`, `data/`, `usecases/`, or a `.dependency.ts` file.

2. **Strict UseCase per Operation & Domain Boundaries**:
   - **Every operation** on a repository interface (student and admin) **MUST** have a dedicated `*UseCase` class with an `exec(...)` method under `domain/usecases/`.
   - Never create cross-domain write dispatchers.
   - When Domain A requires read data from Domain B, consume a read-only port/reader via _dependency composition_ (e.g., `QuestionCourseCatalogReader`). Domain `question` must never directly import domain `course`.
   - **`domain/` MUST NEVER import** from `data/`, `presentation/`, `$dependencies/`, `$lib/server/*`, `$app/*`, or `svelte`. Place shared pure Zod primitives (`resourceIdSchema`, `uniqueIds`, `parseRequest`, `RequestValidationError`) in `$lib/validation/schema-primitives.ts`.
   - **`presentation/` and `src/routes/` MUST NEVER import** from `data/` or invoke raw `fetch('/api/...')` directly — always invoke UseCases from `$dependencies/<feature>.dependency`.

3. **SSR Session Safety with `#request-fetch` & Composition Root**:
   - Every data source and repository implementation **MUST** accept `fetcher: typeof fetch` via constructor injection (never import `#request-fetch` directly inside a repository/source implementation).
   - Bind `#request-fetch` exclusively inside `src/dependencies/<feature>.dependency.ts`.
   - **Never export raw repository or source instances** from `src/dependencies/<feature>.dependency.ts` to views/routes — keep them as private `const` inside `.dependency.ts` and export only UseCase instances (and explicit read-only adapters/helpers).
   - Server singletons **MUST NEVER** retain a user's `RequestEvent`, cookie, or `event.fetch`.

4. **Unified HTTP Client & Error Hierarchy**:
   - Always use `createApiClient` / `requestApi` from `$lib/http/api-client.ts` (or `requestJson` / `v4Request` which delegate to it). **Never copy-paste** custom `private async request()` boilerplate into new sources or repositories.
   - Only set `Content-Type: application/json` for string JSON bodies (handled automatically by `createApiClient`; safe for `GET`, `DELETE`, and `FormData`).
   - All domain/API error classes **MUST extend `HttpError`** (`$lib/http/http-error.ts`) so `managementLoad` and `managementActionFailure` handle `401`/`403`/`4xx` consistently.

5. **Auth, Security & HTML Sanitization**:
   - Auth BFF endpoints (`/api/auth/signin`, `/api/auth/google`) use `proxyAuthSignIn` (`$lib/server/auth-route.ts`) and **must strip `data.session` tokens** from browser responses.
   - Never trigger state-changing mutations (`POST`/`PUT`/`PATCH`/`DELETE`) inside a `GET` `PageServerLoad` — use SvelteKit Form Actions (`export const actions`).
   - Validate any `redirectTo` target with `resolveSafeRedirectPath()` (`$features/auth/presentation/models/auth-redirect.ts`) and use `signOutClient()` for client sign-out.
   - **Mandatory `{@html}` Sanitization**: Every `{@html ...}` expression (in both student and admin views, including AI previews) **MUST** be sanitized with `sanitizeHtml()` from `$lib/utils/sanitize-html.ts`.

6. **Svelte 5 Runes, Scoped Contexts & Modern UI**:
   - Use Svelte 5 Runes (`$props()`, `$state()`, `$derived()`, `$effect()`).
   - **Scoped `.svelte.ts` Contexts**: Define contexts in `presentation/contexts/<feature>-context.svelte.ts` encapsulating reactive state in a `create<Name>State(...)` factory + `[get..., set...]` + `tryGet...` helper. Mount providers in the **narrowest `+layout.svelte` subtree** (never mount feature-specific contexts in root `src/routes/+layout.svelte`).
   - **Icons (`@lucide/svelte` only)**: Always import icons from `@lucide/svelte` (Lucide v1 names). **Never** install or import `lucide-svelte`.
   - **Shared Assets**: Reuse shared asset constants from `$lib/constants/assets.ts` (e.g. `DEFAULT_AVATAR_URL`) instead of hardcoding external URLs.
   - **Avoid Duplicate Server Calls**: Child `+page.server.ts` loaders must reuse layout data via `await parent()` rather than re-fetching the same API endpoint.
   - **Type-safe Routing with `resolve()` (`svelte/no-navigation-without-resolve`)**: Always wrap internal route paths in `resolve()` from `$app/paths` for every `<a href={...}>` link and programmatic `goto(...)` call.
   - **Mandatory Keyed `{#each}` Blocks (`svelte/require-each-key`)**: Every `{#each}` block **MUST** specify a unique key (e.g. `{#each items as item (item.id)}`).
   - Utilize shadcn-svelte components (`$lib/components/ui/...`) and Tailwind CSS.

7. **Admin Data Tables & Pagination Standards**:
   - Use the shared `<DataTable />` component from `$lib/components/data-table` for all admin list tables.
   - Powered by `@tanstack/svelte-table` v9 with Svelte 5 reactivity (columns & data passed through getters).
   - Standard pagination models and query helpers reside in `$lib/models/pagination.model.ts` (`PaginationMeta`, `PaginatedResult<T>`, `parsePaginationParams`, `buildPaginationQuery`).
   - **Button Component Protection**: The custom button styles in `src/lib/components/ui/button/button.svelte` must never be overwritten.

---

## 2. Standard Feature Folder Structure

Each data-backed feature lives under `src/features/<feature>/` adhering to a 3-layer Clean Architecture layout:

```text
src/features/<feature>/
├── domain/
│   ├── entities/          # Entity models & HttpError subclasses (<feature>.entity.ts, <feature>-admin.entity.ts)
│   ├── repositories/      # Repository interface contracts (<feature>.repository.ts)
│   ├── schemas/           # Zod schemas importing $lib/validation/schema-primitives (<feature>-request.schema.ts)
│   └── usecases/          # Mandatory UseCase class per operation (<feature>.usecase.ts, <feature>-admin.usecase.ts)
├── data/
│   ├── sources/           # (Optional) Remote API data sources using createApiClient(fetcher)
│   └── repositories/      # Repository implementations (<feature>.repository.impl.ts)
└── presentation/
    ├── components/        # Internal UI components (<feature>-card.svelte)
    ├── views/             # Full page views (<feature>-view.svelte)
    ├── models/            # UI view-models or form state models (<feature>-form.model.ts)
    ├── server/            # SvelteKit loaders & actions (<feature>-loaders.ts)
    └── contexts/          # Scoped Svelte 5 reactive context (<feature>-context.svelte.ts)
```

---

## 3. Mandatory Naming Conventions

All new files within a feature **MUST** start with their owning domain in `kebab-case`:

| Category                 | File Naming Pattern                     | Examples                                                                   |
| :----------------------- | :-------------------------------------- | :------------------------------------------------------------------------- |
| **Domain Entity**        | `<feature>[-admin].entity.ts`           | `jlpt.entity.ts`<br>`jlpt-admin.entity.ts`                                 |
| **Repository Interface** | `<feature>[-admin].repository.ts`       | `kotoba.repository.ts`<br>`course-admin.repository.ts`                     |
| **Repository Impl**      | `<feature>[-admin].repository.impl.ts`  | `kotoba.repository.impl.ts`<br>`achievement.repository.impl.ts`            |
| **Use Cases**            | `<feature>[-admin].usecase.ts` or `[action]-<feature>.usecase.ts` | `achievement.usecase.ts`<br>`get-course-detail.usecase.ts` |
| **Server Loaders**       | `<feature>[-admin]-loaders.ts`          | `kotoba-admin-loaders.ts`<br>`course-admin-loaders.ts`                     |
| **Server Actions**       | `<feature>[-admin]-actions.ts`          | `course-admin-actions.ts`                                                  |
| **Reactive Contexts**    | `<feature>[-admin]-context.svelte.ts`   | `kotoba-admin-context.svelte.ts`<br>`srs-summary-context.svelte.ts`        |
| **Presentation Views**   | `<feature>[-admin]-view.svelte`         | `kotoba-admin-view.svelte`<br>`course-detail-view.svelte`                  |
| **Unit & View Tests**    | `*.test.ts` / `*.svelte.test.ts`        | `achievement.repository.test.ts`<br>`lesson-reader.svelte.test.ts`         |

**Casing Guidelines:**

- **PascalCase** for Classes and Types (`CourseAdminEditorData`, `GetBookmarksUseCase`).
- **camelCase** for functions and object instances (`loadCourseAdminEditor`, `getBookmarksUseCase`).

---

## 4. Step-by-Step Feature Scaffolding

### Step 1: Entity & Domain Error (`domain/entities/<feature>.entity.ts`)

Extend `HttpError` so server loaders (`managementLoad`) and actions (`managementActionFailure`) handle status codes uniformly:

```typescript
import { HttpError } from '$lib/http/http-error';

export interface BookmarkRecord {
	id: string;
	user_id: string;
	target_id: string;
	created_at: string;
}

export interface BookmarkInput {
	target_id: string;
}

export class BookmarkApiError extends HttpError {
	constructor(
		status: number,
		message: string,
		public readonly fieldErrors: Record<string, string> = {}
	) {
		super(status, message);
		this.name = 'BookmarkApiError';
	}
}
```

---

### Step 2: Repository Interface & Use Cases (`domain/`)

**Repository Contract (`domain/repositories/bookmark.repository.ts`):**

```typescript
import type { BookmarkInput, BookmarkRecord } from '../entities/bookmark.entity';

export interface BookmarkRepository {
	list(): Promise<BookmarkRecord[]>;
	create(input: BookmarkInput): Promise<BookmarkRecord>;
	remove(id: string): Promise<void>;
}
```

**Use Cases (`domain/usecases/bookmark.usecase.ts`) — one class per repository operation:**

```typescript
import type { BookmarkInput, BookmarkRecord } from '../entities/bookmark.entity';
import type { BookmarkRepository } from '../repositories/bookmark.repository';

export class GetBookmarksUseCase {
	constructor(private readonly repository: BookmarkRepository) {}

	exec(): Promise<BookmarkRecord[]> {
		return this.repository.list();
	}
}

export class CreateBookmarkUseCase {
	constructor(private readonly repository: BookmarkRepository) {}

	exec(input: BookmarkInput): Promise<BookmarkRecord> {
		return this.repository.create(input);
	}
}

export class RemoveBookmarkUseCase {
	constructor(private readonly repository: BookmarkRepository) {}

	exec(id: string): Promise<void> {
		return this.repository.remove(id);
	}
}
```

---

### Step 3: Repository Implementation (`data/repositories/<feature>.repository.impl.ts`)

Inject `fetcher: typeof fetch` and use `createApiClient` from `$lib/http/api-client`:

```typescript
import { createApiClient } from '$lib/http/api-client';
import {
	BookmarkApiError,
	type BookmarkInput,
	type BookmarkRecord
} from '../../domain/entities/bookmark.entity';
import type { BookmarkRepository } from '../../domain/repositories/bookmark.repository';

interface ApiPayload<T> {
	success?: boolean;
	data: T;
}

export class BookmarkRepositoryImpl implements BookmarkRepository {
	private readonly client: ReturnType<typeof createApiClient>;

	constructor(fetcher: typeof fetch) {
		this.client = createApiClient(fetcher, {
			basePath: '/api/v1/',
			credentials: 'same-origin',
			cache: 'no-store',
			defaultErrorMessage: 'Operasi bookmark gagal. Silakan coba lagi.',
			networkErrorMessage: 'Gagal terhubung ke server.',
			createError: (status, message, payload) =>
				new BookmarkApiError(status, message, payload.field_errors ?? {}),
			isHandledError: (cause) => cause instanceof BookmarkApiError
		});
	}

	async list(): Promise<BookmarkRecord[]> {
		return (await this.client<ApiPayload<BookmarkRecord[]>>('bookmarks')).data ?? [];
	}

	async create(input: BookmarkInput): Promise<BookmarkRecord> {
		return (
			await this.client<ApiPayload<BookmarkRecord>>('bookmarks', {
				method: 'POST',
				body: JSON.stringify(input)
			})
		).data;
	}

	async remove(id: string): Promise<void> {
		await this.client<void>(`bookmarks/${encodeURIComponent(id)}`, { method: 'DELETE' });
	}
}
```

---

### Step 4: Dependency Injection Composition (`src/dependencies/<feature>.dependency.ts`)

Bind `#request-fetch`, keep the repository private, and export **only UseCase instances**:

```typescript
import { requestFetch } from '#request-fetch';
import { BookmarkRepositoryImpl } from '$features/bookmark/data/repositories/bookmark.repository.impl';
import {
	CreateBookmarkUseCase,
	GetBookmarksUseCase,
	RemoveBookmarkUseCase
} from '$features/bookmark/domain/usecases/bookmark.usecase';

const bookmarkRepository = new BookmarkRepositoryImpl(requestFetch);

export const getBookmarksUseCase = new GetBookmarksUseCase(bookmarkRepository);
export const createBookmarkUseCase = new CreateBookmarkUseCase(bookmarkRepository);
export const removeBookmarkUseCase = new RemoveBookmarkUseCase(bookmarkRepository);
```

---

### Step 5: Presentation Server Loaders (`presentation/server/<feature>-loaders.ts`)

Use `managementLoad` for administrative endpoints or invoke UseCases directly (reuse layout data via `await event.parent()` instead of re-fetching):

```typescript
import type { RequestEvent } from '@sveltejs/kit';
import { getBookmarksUseCase } from '$dependencies/bookmark.dependency';

export async function loadBookmarks(_event: RequestEvent) {
	const items = await getBookmarksUseCase.exec();
	return { items };
}
```

---

### Step 6: Scoped Reactive Context (Optional — `presentation/contexts/<feature>-context.svelte.ts`)

When a feature needs shared reactive state across child routes, encapsulate state inside a `.svelte.ts` factory and mount it in the narrowest `+layout.svelte`:

```typescript
import { createContext } from 'svelte';

export interface BookmarkFilterContext {
	readonly query: string;
	setQuery: (next: string) => void;
}

export function createBookmarkFilterState(): BookmarkFilterContext {
	let query = $state('');
	return {
		get query() {
			return query;
		},
		setQuery(next: string) {
			query = next;
		}
	};
}

export const [getBookmarkFilterContext, setBookmarkFilterContext] =
	createContext<BookmarkFilterContext>();

export function tryGetBookmarkFilterContext(): BookmarkFilterContext | null {
	try {
		return getBookmarkFilterContext();
	} catch {
		return null;
	}
}
```

---

### Step 7: Presentation View with Svelte 5 Runes (`presentation/views/<feature>-view.svelte`)

Use `@lucide/svelte` icons, `resolve()`, keyed `{#each}`, and `sanitizeHtml()` whenever rendering HTML:

```svelte
<script lang="ts">
	import { resolve } from '$app/paths';
	import { Bookmark } from '@lucide/svelte';
	import type { BookmarkRecord } from '../../domain/entities/bookmark.entity';
	import * as Card from '$lib/components/ui/card';

	interface Props {
		items: BookmarkRecord[];
	}

	let { items }: Props = $props();
</script>

<div class="space-y-6 p-4 sm:p-6">
	<div class="flex items-center justify-between">
		<h1 class="flex items-center gap-2 text-2xl font-bold tracking-tight">
			<Bookmark class="size-5" />
			Bookmarks
		</h1>
		<a
			href={resolve('/dashboard')}
			class="text-sm font-semibold text-primary hover:underline"
		>
			Kembali ke Dashboard
		</a>
	</div>
	{#if items.length === 0}
		<Card.Root>
			<Card.Content class="py-6 text-center text-muted-foreground">
				No bookmarks saved yet.
			</Card.Content>
		</Card.Root>
	{:else}
		<div class="grid grid-cols-1 gap-4 md:grid-cols-2">
			{#each items as item (item.id)}
				<Card.Root>
					<Card.Header>
						<Card.Title class="text-base">{item.target_id}</Card.Title>
					</Card.Header>
				</Card.Root>
			{/each}
		</div>
	{/if}
</div>
```

---

### Step 8: Thin SvelteKit Routes

SvelteKit route files act as thin delegates:

**`src/routes/(protected)/bookmarks/+page.server.ts`**:

```typescript
import { loadBookmarks } from '$features/bookmark/presentation/server/bookmark-loaders';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = loadBookmarks;
```

**`src/routes/(protected)/bookmarks/+page.svelte`**:

```svelte
<script lang="ts">
	import BookmarkView from '$features/bookmark/presentation/views/bookmark-view.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<BookmarkView items={data.items} />
```

---

## 5. Testing & Verification

1. **Unit & Repository Tests**:
   - Mock `fetcher` using `vi.fn()` to verify endpoints, headers, multipart boundaries, and `HttpError` translation.
   - Format test files as `<feature>.repository.test.ts`.

2. **Mandatory Verification Suite**:
   Run the following verification commands:

   ```bash
   npx eslint <modified-files>
   npm run check
   npm run test:unit -- --run
   npm run build
   ```

   For admin navigation and API proxy test suites:

   ```bash
   npm run test:admin
   npm run test:api-proxy
   ```

3. **Knowledge Graph Synchronization**:
   After adding or modifying components, use cases, or views:
   ```bash
   graphify update .
   ```
   Ensure graphify detects all newly created views, use cases, and dependencies without invalid circular dependencies.
