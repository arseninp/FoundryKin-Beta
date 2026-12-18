# FoundryKin
Static web app, no build step, no package.json. Bedrock resource-pack texture editor with 3D block preview. Hosted on GitHub Pages. Classic scripts (window globals) plus ES modules (.mjs). Owner: arseninp; talk to the owner in Russian, write docs and commit messages in English.

Read order: this file, docs/index.md (structure), docs/open.md (todo). The journal is the docs/log-N.md with the highest N: never read it whole, search it by keyword only to learn why something was decided. These are the only live docs. Ignore every other .md except README.md.

## Rules
- Bump FK_V in shared/version.js in the same commit as every code change. It only busts caches. Docs-only commits need no bump.
- Every tracked js/mjs/css/html/md/json/yml file must stay below 33000 bytes (scripts/validate.mjs). Agent tools do not show a file much past 40000 bytes and the owner would have to send it by hand, so the limit stays. Split a file before it passes about 30000.
- App files start with a header comment: path - purpose. Map: docs/index.md. Keep it true when behaviour moves. To list all purposes: search the repo for Map: docs/index.md.
- Local script and style lists live only in shared/boot.js. The html pages hold no versions and no local file lists.
- Never rename fk* identifiers, storage keys, or FKAPI/FKE names. Old class names (.ghost, .fkBtn) are cleaned up only while touching the same code, never in their own commit.
- No test runner is available to the agent. Never claim tests or Validate passed unless the owner says so. The owner runs node scripts/validate.mjs (syntax check of every js/mjs, all tests/**/*.test.mjs, size limit).
- When a system changes (tokens, text variants, templates, counts), update the matching tests in tests/repo in the same commit. The docs follow later (see Docs rules, Timing).
- Ask before: mass edits, renames or deletes outside the code being changed, changing the pinned catalog commit, hand-editing data/catalog-candidate, adding or changing a dependency or external script.
- Owner checks behaviour by hand: after a change say what to open and what to look at, and what stays unverified.

## Safe changes
- Before editing, read the whole file and search the repo (code, tests, boot.js aliases, html) for every user of the symbol you change.
- One task is one commit and one version bump, with all its files together. Do not split one change into several commits or versions. Touch only what the task needs; no drive-by refactors.
- Fix the cause with the smallest change. No fallback that hides an error: fail with a message that names the cause (file, size, first bytes, HTTP status).
- Respect single owners: pack writes only through createPackWriter, editor state only through FKAPI, versions only in shared/version.js.
- When behaviour changes, update or add the test in the mirrored tests/ folder. Never weaken a test to make it pass.
- Keep user data safe: no network calls with pack content, no secrets in the repo, diagnostics without pixel data.

## Delete garbage
- Remove logical garbage in every file you touch: dead code, unused exports and constants, commented-out code, aliases and flags with no user, comments or doc lines that describe code that no longer exists. Say what was removed in the commit message. Git history is the archive; never keep code just in case.
- Before deleting a symbol, search the whole repo for its name. If anything uses it, it is not garbage.
- Garbage found outside the code being changed is reported to the owner, not removed silently.

## Docs rules
Four live kinds of file. Each fact lives in exactly one of them. Nothing else is written down.
- Timing: code commits do not touch docs/index.md, docs/open.md or docs/log-N.md. The owner asks for a docs update about every 20 to 25 commits; then one docs commit brings all three up to date from the code and from the commit messages since the last docs commit. Until then the docs may lag behind the code. One exception: a commit that deletes or renames a tracked file also fixes the name of that file in docs/index.md and docs/open.md, because tests/repo/docs.test.mjs fails on a name that is not tracked.
- Commit messages of code commits say what was decided, what was removed and what the owner reported as checked (verified only for what the owner reported), because the docs update and the log are written from them.
- Live files hold only the current truth. Never leave a decision and then its reversal: rewrite the line. Only the log keeps history.
- AGENTS.md: rules. Changes rarely.
- docs/index.md: structure only, the current skeleton: folders, how parts connect, invariants, known limits. Per-file purpose lives in file headers, not here. No dates, versions, status or history. At a docs update, edit this file in place for every file, link or invariant that was added, changed or removed, and delete what no longer exists.
- docs/open.md: only what is not done or not verified, one line each. At a docs update, delete the finished items and add one line for each to the log.
- docs/log-N.md: journal of owner decisions, owner checks, closed tasks and rejected ideas. Append only: never edit, reorder or delete old lines. Line format: YYYY-MM-DD | tag | text, tags decision, verified, done, rejected. Write verified only for what the owner reported. When the current file passes about 20000 bytes, start log-(N+1).md and keep writing there.
- tests/repo/docs.test.mjs fails when docs/index.md or docs/open.md names a file that is not tracked. Name files by full path from the repo root; name symbols by plain name, never by line number.
- Do not record suspicions, unreproduced incidents, test results the owner did not report, or anything derivable from the code.
- On request: audit docs/index.md and docs/open.md against the code and fix every drift in one commit.
- Plain short text for machines, no formatting for humans. Every character must be useful.
