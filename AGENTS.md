## graphify

This project has a knowledge graph at graphify-out/ with god nodes, community structure, and cross-file relationships.

When the user types `/graphify`, use the installed graphify skill or instructions before doing anything else.

Rules:

- When graphify-out/graph.json exists, run `graphify query "<question>"` before your first grep, search or source-file read for a codebase question, and put this rule in every subagent prompt that explores code. Read raw files only for lines the graph or an earlier read already located. Use `graphify path "<A>" "<B>"` for relationships and `graphify explain "<concept>"` for focused concepts. These return a scoped subgraph, usually much smaller than GRAPH_REPORT.md or raw grep output.
- Dirty graphify-out/ files are expected after hooks or incremental updates; dirty graph files are not a reason to skip graphify. Only skip graphify if the task is about stale or incorrect graph output, or the user explicitly says not to use it.
- If graphify-out/wiki/index.md exists, use it for broad navigation instead of raw source browsing.
- Read graphify-out/GRAPH_REPORT.md only for broad architecture review or when query/path/explain do not surface enough context.
- After modifying code, run `graphify update .` to keep the graph current (AST-only, no API cost).
- A committed graphify-out/graph.json is rewritten whole on every build, so a large diff to it in a pull request is expected. Do not flag it as churn or suggest skipping the graph rebuild or its hooks.

## Frontend module conventions & architecture rules

- Follow [the frontend module conventions](docs/frontend-module-conventions.md) for domain ownership, administrative capabilities, dependency composition and naming. Preserve existing feature layers; do not recreate a central admin feature or cross-domain write dispatcher.
- Follow [the frontend architecture & code quality rules](docs/frontend-architecture-rules.md) strictly for Clean Architecture (mandatory UseCase class per repository operation, `#request-fetch` DI without exporting raw repositories), unified HTTP client (`$lib/http/api-client.ts`), BFF auth & `{@html}` sanitization, scoped `.svelte.ts` contexts, and `@lucide/svelte` icon usage.

## Multi-repo & swarm boundaries

- **Scope lock & read-only backend reference:** Only create or modify files within this repository (`gakkobit-app`). You may inspect route handlers, DTOs, or `graphify-out/` in `../gakkobit-api` as a read-only reference to verify request/response shapes, but **never** modify or create files in `../gakkobit-api`.
- **JSON contract compliance:** Ensure all request/response models and JSON serialization keys match the `gakkobit-api` endpoint contract 100%. Never assume field names or casing without verifying against the backend contract or handler implementation.
- **Verification & graph sync:** Before finishing, verify that type-checks/builds pass and run `graphify update .` inside `gakkobit-app`.
