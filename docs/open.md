# Open
Only what is not done or not verified. Finished: delete the line, add one line to the latest log file in docs.
Rule: every leftover found while working (unused code, duplicates, strings, notes, stale comments) is removed at once, in the same or the next commit. A leftover is never parked in this list; only owner decisions and features wait here.

## Features and data
- Find search by file name (query dye_powder shows cards using that file). Today editor/session.mjs compiledSearchIds matches card, source, alias and family ids only. Decide first: what counts as a file name, all faces and states, how to show which file matched.
- Icon files with no link: leaf_litter, lantern, soul_lantern, resin_clump, candles under textures/items. Link only to the same item, only on owner decision.
- Entities are not loaded. Until they are, catalog/rules-inventory.mjs leaves out the spawn eggs (88 registry items) and every file under textures/entity (IGNORED, with the reason). When entity cards exist: remove those two rules and link each spawn egg to its entity card.
- Item cards are plain sprites for now (kind item). Armor and every other item that needs a model (worn armor, elytra, shield and the like) get their cards rewritten when item models exist: the card then opens the model view and keeps the sprite as its icon. Models are shared with future entities, so build the shared view structure first, then rewrite these cards.
- An item name that opens a block (catalog.itemAliases, items whose file a block shows as its icon) opens the Block view. Opening it in the Icon view needs an initial view in the selection request (editor/core.js).
- The banner item has no item texture of its own and no card (NO_ICON in catalog/rules-inventory.mjs); the shield image is an entity texture.
- Preview states: separate loading, empty, error and transparent image; do not fix by geometry or hiding frames.
- TGA import (entries in packs are ignored now).
- All-in-one local tools without subscriptions: pack check and fix first, then ZIP to mcpack, then Java to Bedrock and Bedrock to Java texture converters, with a report of what was converted and skipped.
- Logo and app name wait for the owner's legal strategy; no branding work before.
- Owner said yes to: pixel-built loading splash, palette from the current texture.
