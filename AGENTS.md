# FoundryKin

Static web app, no build step, no package.json. Bedrock resource-pack texture editor with 3D block preview. Hosted on GitHub Pages. Classic scripts (window globals) plus ES modules (.mjs). Owner: arseninp; talk to the owner in Russian, write docs and commit messages in English.

Read order: this file, then docs/index.md (codemap and invariants), then docs/status.md (verified, open, planned). Every other .md in the repo except README.md is frozen history: do not read, cite or update it.

## Rules
- Bump FK_V in shared/version.js in the same commit as every code change. It only busts caches. Docs-only commits need no bump.
- Every tracked js/mjs/css/html/md/json/yml file must stay below 33000 bytes (scripts/validate.mjs). Split a file before it passes about 30000.
- Each source file starts with a header comment: `path - purpose. Map: docs/index.md`. Keep it true when behaviour moves. To list all purposes: search the repo for `Map: docs/index.md`.
- Page file lists live only in shared/boot.js. The html pages hold no versions and no file lists.
- Never rename fk* identifiers, storage keys, or FKAPI/FKE names. Old class names (.ghost, .fkBtn) are cleaned up only while touching the same code, never in their own commit.
- No test runner is available to the agent. Never claim tests or Validate passed unless the owner says so. The owner runs `node scripts/validate.mjs` (syntax check of every js/mjs, all tests/**/*.test.mjs, size limit).
- Ask before: mass edits, renames or deletes outside the code being changed, changing the pinned catalog commit, hand-editing data/catalog-candidate, adding a dependency or external script.
- Owner checks behaviour by hand: after a change say what to open and what to look at, and what stays unverified.

## Safe changes
- Before editing, read the whole file and search the repo (code, tests, boot.js aliases, html) for every user of the symbol you change.
- One purpose per commit. Touch only what the task needs; no drive-by refactors.
- Fix the cause with the smallest change. No fallback that hides an error: fail with a message that names the cause (file, size, first bytes, HTTP status).
- Respect single owners: pack writes only through createPackWriter, editor state only through FKAPI, versions only in shared/version.js.
- When behaviour changes, update or add the test in the mirrored tests/ folder. Never weaken a test to make it pass.
- Keep user data safe: no network calls with pack content, no secrets in the repo, diagnostics without pixel data.

## Delete garbage
- Remove logical garbage in every file you touch: dead code, unused exports and constants, commented-out code, aliases and flags with no user, comments or doc lines that describe code that no longer exists. Say what was removed in the commit message. Git history is the archive; never keep code just in case.
- Before deleting a symbol, search the whole repo for its name. If anything uses it, it is not garbage.
- Garbage found outside the code being changed is reported to the owner, not removed silently.

## Docs rules
- Write only verified facts. No history, no duplicates, no unverified suspicions.
- A closed item is deleted from open lists and added to docs/status.md as one verified line.
- Name files and symbols, do not link line numbers (they go stale). Find code by file name or symbol search.
- Formatting for humans is not needed. Short, plain, every character useful.
