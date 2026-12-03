# OneDrive (personal) fixes

## Goal / done criteria
OneDrive for personal (App Folder) connects and syncs from Obsidian 1.15 on Linux, without silent data loss.

## Status (2026-12-03)
Done and verified against a live OneDrive personal account in Obsidian 1.15.1 (driven over CDP, `--remote-debugging-port=9222`).
First sync uploaded 403 of 404 files; dry run afterwards: 4940 equal, 0 deletions.
Open: account returns 507 quotaLimitReached for any upload while Graph reports 1.72 GB free (account-side, likely Microsoft shared storage).

## Changes
- PR #1186 merged (callback routing, surfaced errors, token lifetime, approot folder creation).
- `src/fsOnedrive.ts`: requestUrl for token and Graph JSON; `_jsonRequest` and `_fetchPut` check status, retry 429/503 with Retry-After; downloads check status; name check; un-double-encoded conflictBehavior.
- `src/onedriveHttp.ts` (+ `tests/onedriveHttp.test.ts`): pure retry/error/name helpers.
- `pro/src/sync.ts` (+ `pro/tests/sync.test.ts`): branch 141 keeps empty local files the remote refused to store.
- `src/settings.ts`: auth modal renders text first, shows link errors, Open in browser button.
- Build: lockfile committed (deps as of 2024-11-10); TS >= 5.7 and webpack >= 5.100 break the build.

## Findings
- "Auth does nothing": not the plugin. Obsidian 1.15 shows Settings as a bare `.modal` in a popout window; the vault theme's `.modal { z-index: 1000 }` covered every `.modal-container` (z 50). Fixed in the theme with `body.is-popout-modal > .modal { z-index: auto; }`.
- OneDrive forbids `" * : < > ? \ |` in names; those files cannot sync until renamed.

## Verification
- `npx -y mocha@11 --import=tsx 'tests/**/*.ts' 'pro/tests/**/*.ts'`: 90 passing, 2 failing (OpenSSL tests, fail identically on upstream master).
- `npx tsc -noEmit -skipLibCheck`: 0 errors. `npm run build`: OK.
- Old mocha in the lockfile does not run on Node 26; use `npx -y mocha@11`.

## Next
- Resolve account storage (507) before further uploads.
- Consider upstream PR #1175 (`metadataOnRemote` typo) and #1202 (sync-plan sizing perf) if needed.
