# stabilisite: agent instructions

Next.js (App Router) site with NextAuth and Firebase for the Stability OSRS clan. It is one of four repos that run as one system: `stabilibot`, `stabiliserver`, `stabilisite-backend`, `stabilisite` (all under `github.com/Fuzznip`).

## Branch and PR flow

- `staging` is the default branch. `main` is the release branch.
- Flow: task branch → pull request into `staging` → release pull request `staging` → `main`.
- Cut task branches from `origin/staging`, and open every pull request against `staging`. Use `origin/main` as the base only for a production hotfix.
- Open a `staging` → `main` release pull request only when asked for a release.
- Never commit to or push `staging` or `main` directly.
- `staging` is where in-progress work is tested, against the staging backend and the Discord test server. Merging to `main` releases to production.

## What this repo owns

- Layout, copy, client state, and the site's server-side route handlers and actions. `functions/` holds Firebase scheduled functions.
- Data is read and written only through the backend API: `src/lib/api.ts` `apiFetch`, server-side only, with `X-API-Key`. Browser code calls the site's own `/api/*` routes, which proxy to the backend. Live drops are read from Firestore.
- No database access and no domain rules here. If the backend API lacks what a page needs, add an endpoint in `stabilisite-backend` instead of working around it.
- The only Discord contact is OAuth in `src/auth.ts`. Server membership is checked against `STABILITY_GUILD_ID`, which differs between staging and production; do not hardcode guild IDs or invite links.

## Cross-repo changes

- When a change alters a contract (endpoint path, payload shape, auth, env var), find every consumer in the other repos and change them in the same task: one branch and one pull request per repo, same task name, each description linking the others and stating the merge order.
- The provider (usually the backend) merges and deploys before this repo. Prefer additive changes so each pull request is safe to deploy alone.
- New env vars are called out in the pull request, because they are set in the hosting dashboard by hand, once for staging and once for production.

## Verification

- Run `npm run lint` and `npm run build` before calling work done.
- Never commit `.env` files or secrets.
