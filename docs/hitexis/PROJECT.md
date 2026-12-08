# Yoyo — project record

- **Project:** Yoyo, P2P rental marketplace, https://yoyo.rent. Owner and decision maker: Zogal (private person until real payments).
- **Outcome:** first real deals in Riga within 3 months of launch (target 100 listings, 20 completed deals without dispute).
- **Market / languages:** Latvia (Riga first); EN default, LV, RU; EUR.
- **Brief:** [P00-brief.md](P00-brief.md). **State and next stage:** [state.json](state.json).
- **Specification:** `docs/superpowers/specs/2026-11-03-yoyo-design.md` (§0 overrides the rest; payments test-mode badge decided 2026-11-06).
- **Plans and roadmap:** carried out and removed from the tree; still in git history (last in `5924aa1`, `docs/superpowers/plans/`). Later design spec: `docs/superpowers/specs/2026-11-29-yoyo-one-place-design.md`. **Design:** `DESIGN.md`. **Owner's pre-launch list:** `docs/OWNER-TODO.md`.
- **Environments:** web on Vercel (team cry22, project yoyo-rent), API on Render (yoyo-api, Frankfurt), DB on Neon. Production = `main` via CI (GitHub Actions) and auto-deploy.
- **Commands:** `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`, e2e via Playwright (see `.github/workflows/ci.yml`).
- **Secrets:** never in documents. Local `.env.deploy` (git-ignored) and the Render / Vercel / GitHub settings of the owner's accounts.
- **Current state and next tasks:** `docs/CHECKPOINT.md`, `docs/NEXT.md` (2026-12-08).
- **Audits:** `docs/audits/2026-11-05-P00-W01-W11.md`, `docs/audits/2026-11-05-C01-C11.md` (snapshot of `7ec4d0d`; what is still open is in `docs/NEXT.md`); SEO audit `docs/seo/2026-11-16-audit.md`. The full audit of 2026-11-16 is done and its owner items live in `docs/OWNER-TODO.md` (the audit itself is in git history, last in `5924aa1`).
