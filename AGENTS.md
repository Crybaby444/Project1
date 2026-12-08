# Agent notes

- **Start here:** docs/CHECKPOINT.md (where the project stands, in Russian) and docs/NEXT.md (prioritised next tasks).
- Project records: docs/hitexis/PROJECT.md (brief, state and next stage).
- Owner-only items before launch: docs/OWNER-TODO.md.

## Tools

- **Playwright Test Agents** (`.claude/agents/playwright-test-*.md`, MCP `playwright-test` in `.mcp.json`): planner writes plans to `apps/web/specs/`, generator writes specs to `apps/web/e2e/`, healer repairs failing ones. Local only, no credentials, pinned to the locked `@playwright/test`. The healer must report a failure, never `test.fixme()`/`test.skip()` it or weaken assertions; re-run `init-agents` and re-review after a Playwright upgrade.
- **Next.js DevTools MCP** (`next-devtools` in `.mcp.json`, `next-devtools-mcp@0.4.2` pinned): live build/runtime errors, routes and logs from a running `pnpm --filter @yoyo/web dev`, plus Next.js docs. Local only, no credentials, telemetry off (`NEXT_TELEMETRY_DISABLED=1`); keep the version pinned, never `@latest`.
- **Neon MCP, read-only** (`neon` in `.mcp.json`, hosted `mcp.neon.tech`, server only, no plugin): schema, slow queries, `EXPLAIN` and read-only SQL for the one YOYO Neon project. URL carries `readonly=true` and `projectId=${NEON_PROJECT_ID}` (set it in your shell; never commit the id's value or any token). Login is OAuth in the browser, no keys in files. Never ask it to write, migrate or create branches; to widen access the URL must change and OAuth must be redone.
- **Render MCP, writes denied** (`render` in `.mcp.json`, hosted `mcp.render.com`, server only, no plugin): deploy status, events, logs and metrics. Render MCP has no read-only mode, so every write tool (create/update/delete, `trigger_deploy`, `update_environment_variables`, suspend/resume, blueprints, workflows, `run_cron_job`) plus `query_render_postgres` and `submit_feedback` is denied in `.claude/settings.json` `permissions.deny`. Login is OAuth in the browser, no API key in files. Never remove a deny rule; changes on Render are made by the owner.
