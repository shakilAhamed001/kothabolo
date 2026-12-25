# Rules for AI helpers working on KothaBolo

KothaBolo is an AI English speaking tutor. The owner is new to programming.

- Explain in simple words. Give exact commands and say which folder to run them in.
- The owner uses Google Antigravity on Windows. Never ask them to install VS Code.
- Read `docs/ROADMAP.md` first and update it when something is finished.
- Read a file before changing it. Read `AGENTS.md` inside `apps/web` or `apps/mobile` before working there.
- Look up the official documentation before using an external API. Never guess endpoints or model names.
- No fake features, invented statistics or buttons that do nothing.
- Secret keys belong only in `backend/.env`. Never print, commit or move them into `apps/`.
- The product name is KothaBolo. Brand colours are in `apps/web/src/app/globals.css` and `apps/mobile/src/constants/theme.ts`; keep the two the same.
- After changing backend requests or responses, or a file in `contracts/` or `database/migrations/`, run `npm run sync`.
- Run `npm run check` before saying that something works. Say plainly what was not tested.
