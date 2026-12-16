# FoundryKin
Static web app, no build step, no package.json. Bedrock resource-pack texture editor with 3D block preview. Hosted on GitHub Pages. Classic scripts (window globals) plus ES modules (.mjs). Owner: arseninp; talk to the owner in Russian, write docs and commit messages in English.

Read order: this file, docs/index.md (structure), docs/open.md (todo). docs/log-N.md is the journal: do not read it whole, search it by keyword only when you need to know why something was decided. Every other .md in the repo except README.md is frozen history: do not read, cite or update it.

## Rules
- Bump FK_V in shared/version.js in the same commit as every code change. It only busts caches. Docs-only commits need no bump.
- Every tracked js/mjs/css/html/md/json/yml file must stay below 33000 bytes (scripts/validate.mjs). Agent tools do not show a file much past 40000 bytes and the owner would have to send it by hand, so the limit stays. Split a file before it passes about 30000.
- Each source file starts with a header comment: path - purpose. Map: docs/index.md. Keep it true when behaviour moves. To list all purposes: search the repo for Map: docs/index.md.
- Page file lists live only in shared/boot.js. The html pages hold no versions and no file lists.
- Never rename fk* identifiers, storage keys, or FKAPI/FKE names. Old class names (.ghost, .fkBtn) are cleaned up only while touching the same code, never in their own commit.
- No test runner is available to the agent. Never claim tests or Validate passed unless the owner says so. The owner runs node scripts/validate.mjs (syntax check of every js/mjs, all tests/**/*.test.mjs, size limit).
- When a system changes (tokens, text variants, templates, counts), update the matching tests in tests/repo and docs/index.md in the same commit.
- Ask before: mass edits, renames or deletes outside the code being changed, changing the pinned catalog commit, hand-editing data/catalog-candidate, adding a dependency or external script.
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
- AGENTS.md: rules. Changes rarely.
- docs/index.md: structure only, the current skeleton: folders, files, how parts connect, invariants, known limits. No dates, versions, status or history. When a file, link or invariant is added, changed or removed, edit this file in place in the same commit and delete what no longer exists.
- docs/open.md: only what is not done or not verified, one line each. When an item is finished, delete the line and add one line to the log.
- docs/log-N.md: journal of owner decisions, owner checks, closed tasks and rejected ideas. Append only: never edit, reorder or delete old lines. Line format: YYYY-MM-DD | tag | text, tags decision, verified, done, rejected. Write verified only for what the owner reported. When the current file passes about 20000 bytes, start log-(N+1).md and keep writing there. The current log is the one with the highest N.
- Do not record suspicions, unreproduced incidents, test results the owner did not report, or anything derivable from the code.
- Name files and symbols, do not link line numbers (they go stale). Find code by file name or symbol search.
- Plain short text for machines, no formatting for humans. Every character must be useful.
