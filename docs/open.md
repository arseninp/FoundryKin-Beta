# Open
Only what is not done or not verified. Finished: delete the line, add one line to the latest log file in docs.
Rule: every leftover found while working (unused code, duplicates, strings, notes, stale comments) is removed at once, in the same or the next commit. A leftover is never parked in this list; only owner decisions and features wait here.

## UI rebuild, in this order (each a separate commit, owner checks on phone)
1. Cards take no status (owner decision: a card is either plain or edited, a pack either loads or not). Remove the unused status support from .card (app/app.css) and .fkc (editor/editor.css): their fill and line read --fk-fill and --fk-line, and no code sets data-status on them. .fkSettingsDanger stays burgundy by its place.
2. Test that lists unused keys of the i18n dictionary (shared/i18n.js), run once, then delete the test.

## Features and data
- Find search by file name (query dye_powder shows cards using that file). Today editor/session.mjs compiledSearchIds matches card, source, alias and family ids only. Decide first: what counts as a file name, all faces and states, how to show which file matched.
- Icon files with no link: leaf_litter, lantern, soul_lantern, resin_clump, candles under textures/items. Link only to the same item, only on owner decision.
- Preview states: separate loading, empty, error and transparent image; do not fix by geometry or hiding frames.
- TGA import (entries in packs are ignored now).
- All-in-one local tools without subscriptions: pack check and fix first, then ZIP to mcpack, then Java to Bedrock and Bedrock to Java texture converters, with a report of what was converted and skipped.
- Logo and app name wait for the owner's legal strategy; no branding work before.
- Owner said yes to: pixel-built loading splash, palette from the current texture.
