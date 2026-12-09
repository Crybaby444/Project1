# Agent notes

- **Start here:** docs/CHECKPOINT.md (where the project stands, in Russian) and docs/NEXT.md (prioritised next tasks).
- Project records: docs/hitexis/PROJECT.md (brief, state and next stage).
- Owner-only items before launch: docs/OWNER-TODO.md.

## Tools

- **Playwright Test Agents** (`.claude/agents/playwright-test-*.md`, MCP `playwright-test` in `.mcp.json`): planner writes plans to `apps/web/specs/`, generator writes specs to `apps/web/e2e/`, healer repairs failing ones. Local only, no credentials, pinned to the locked `@playwright/test`. The healer must report a failure, never `test.fixme()`/`test.skip()` it or weaken assertions; re-run `init-agents` and re-review after a Playwright upgrade.
- **Next.js DevTools MCP** (`next-devtools` in `.mcp.json`, `next-devtools-mcp@0.4.2` pinned): live build/runtime errors, routes and logs from a running `pnpm --filter @yoyo/web dev`, plus Next.js docs. Local only, no credentials, telemetry off (`NEXT_TELEMETRY_DISABLED=1`); keep the version pinned, never `@latest`.
- **Neon MCP, read-only** (`neon` in `.mcp.json`, hosted `mcp.neon.tech`, server only, no plugin): schema, slow queries, `EXPLAIN` and read-only SQL for the one YOYO Neon project. URL carries `readonly=true` and `projectId=${NEON_PROJECT_ID}` (set it in your shell; never commit the id's value or any token). Login is OAuth in the browser, no keys in files. Never ask it to write, migrate or create branches; to widen access the URL must change and OAuth must be redone.
- **Chrome DevTools MCP** (`chrome-devtools` in `.mcp.json`, `chrome-devtools-mcp@1.15.0` pinned): performance traces, LCP breakdown, network and console of a page on a locally running app (`pnpm --filter @yoyo/web start -p 3100` after build). Runs headless in an isolated temp profile (never the owner's browser), usage statistics and CrUX lookups off (`--no-usage-statistics --no-performance-crux`), update checks off (`CHROME_DEVTOOLS_MCP_NO_UPDATE_CHECKS=1`). Local pages only: never trace production or a logged-in session; keep the version pinned.
