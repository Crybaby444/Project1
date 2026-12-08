# Agent notes

- **Start here:** docs/CHECKPOINT.md (where the project stands, in Russian) and docs/NEXT.md (prioritised next tasks).
- Project records: docs/hitexis/PROJECT.md (brief, state and next stage).
- Owner-only items before launch: docs/OWNER-TODO.md.

## Tools

- **Playwright Test Agents** (`.claude/agents/playwright-test-*.md`, MCP `playwright-test` in `.mcp.json`): planner writes plans to `apps/web/specs/`, generator writes specs to `apps/web/e2e/`, healer repairs failing ones. Local only, no credentials, pinned to the locked `@playwright/test`. The healer must report a failure, never `test.fixme()`/`test.skip()` it or weaken assertions; re-run `init-agents` and re-review after a Playwright upgrade.
- **Next.js DevTools MCP** (`next-devtools` in `.mcp.json`, `next-devtools-mcp@0.4.2` pinned): live build/runtime errors, routes and logs from a running `pnpm --filter @yoyo/web dev`, plus Next.js docs. Local only, no credentials, telemetry off (`NEXT_TELEMETRY_DISABLED=1`); keep the version pinned, never `@latest`.
