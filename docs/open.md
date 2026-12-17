# Open
Only what is not done or not verified. Finished: delete the line, add one line to the latest log file in docs.
Rule: every leftover found while working (unused code, duplicates, strings, notes, stale comments) is removed at once, in the same or the next commit. A leftover is never parked in this list; only owner decisions and features wait here.

## Features and data
- Find search by file name (query dye_powder shows cards using that file). Today editor/session.mjs compiledSearchIds matches card, source, alias and family ids only. Decide first: what counts as a file name, all faces and states, how to show which file matched.
- Find filter sections: the names Entities, Particles, Paintings and Maps differ from the folders entity, particle, painting and map under textures, and the folders gui, misc, trims and persona_thumbnails have no section. The owner decides the names; every section except Blocks, Items and Models stays empty until its data is loaded.
- Model edges are jagged because the renderer has no multisampling (editor/view.js). Smooth edges would need centroid-sampled UVs in the model materials (builder/core.mjs, Three r128) and a check against the seam lines; owner decision.
- Icon files with no link: leaf_litter, lantern, soul_lantern, resin_clump, candles under textures/items. Link only to the same item, only on owner decision.
- Entities are not loaded. Until they are, catalog/rules-inventory.mjs leaves out the spawn eggs (88 registry items) and every file under textures/entity (IGNORED, with the reason). When entity cards exist: remove those two rules and link each spawn egg to its entity card.
- Worn-armor cards (helmet, chestplate, leggings, boots; chainmail, iron, gold, diamond, netherite, copper, leather, and the turtle helmet, wherever a sheet exists) and the elytra card open in the Model view. Not yet seen in the app: the model scale (PIECES in builder/armor.mjs, the elytra scale 0.8 is a guess), the facing, the mirrored left limbs and wing, the doubled V of the 64x32 sheet, and which side of the unrotated elytra the view shows. The owner reports the armor models look wrong except the helmet. The shared texture panel does not list the other armor cards that use the same sheet (resourceUsages in editor/session.mjs counts block owners only).
- Leather dye: leather_N is shown untinted and its alpha is the dye mask. Decide how a dye colour is chosen and shown.
- Other pack files are dropped on import and missing from export: texture_set.json, _mers, _normal and _heightmap images, other json, sounds. Keep them byte for byte. Whole packs do not fit the 5000000 characters of localStorage, so this needs blob storage outside the synchronous pack record (IndexedDB); that touches the writer, committer, recovery and backups.
- The editor draws through a canvas, so an edited TGA is encoded from canvas pixels and the colour under fully transparent pixels is lost (emissive and dye masks live in alpha). Give the editor its own RGBA buffer.
- A TGA the reader rejects (colour map types 1 and 9, 16 bit, interleaved) is stored but has an empty preview; its Edit, Replace and Export PNG buttons in the pack screen do not work for it. Whether Bedrock reads colour-mapped TGA is not verified. Biome tint maps (textures/colormap) are not handled.
- Shield and every other item that needs a model are still flat sprites. Their models are shared with future entities, so build the shared view structure first, then rewrite these cards.
- The banner item has no item texture of its own and no card (NO_ICON in catalog/rules-inventory.mjs); the shield image is an entity texture.
- Preview states: separate loading, empty, error and transparent image; do not fix by geometry or hiding frames.
- All-in-one local tools without subscriptions: pack check and fix first, then ZIP to mcpack, then Java to Bedrock and Bedrock to Java texture converters, with a report of what was converted and skipped.
- Logo and app name wait for the owner's legal strategy; no branding work before.
- Owner said yes to: pixel-built loading splash, palette from the current texture.
