# Structure
Per-file purpose is in each file's first-line header (search Map: docs/index.md). This file holds only what headers cannot: how parts connect and what must not break. Current state only; edit in place, delete what is gone.

## Shape
- index.html is the editor (catalog search + pixel editor + 3D preview). app.html is the shell (packs, backups, settings). The shell embeds index.html in an iframe.
- The shell talks to the editor only through app/editor-bridge.js (FKE) to window.FKAPI (defined in editor/core.js). The editor owns the mode (search/edit); the shell reads it.
- The editor reaches the shell only through FKE.host (app/editor-bridge.js: theme(), watchTheme(fn), back(), splashUp(), version()), called as parent.FKE.host inside try/catch so the editor still starts alone: editor/core.js copies data-theme and the version from the shell, editor/panels.js presses the shell button #back and waits for the shell loading screen #fkSplash to leave before it prepares previews.
- Pages are assembled by shared/boot.js from shared/version.js (FK_V): styles, scripts, import map, aliases. Old versioned import specifiers such as palettes.mjs?v=0.9.21 are aliases in boot.js, not stale.
- External libraries are pinned: Three r128 (editor page, listed in shared/boot.js) and JSZip 3.10.1 (script tag in app.html), both from cdnjs; the Montserrat font is linked from the html heads. Changing any of them needs the owner.

## Folders
- app/ is the shell. shell.js is the flow; packs-storage.mjs owns pack data, writer, import and editor save; packs-recovery.mjs is the other-tab conflict UI; backups.mjs, packs-screens.mjs, settings.js are screens.
- editor/ is the editor document. core.js holds state and FKAPI; session.mjs selection and resource groups; panels.js the Find grid, help and category menu; tools.js, canvas.js, palettes.mjs, view.js (the 3D renderer).
- catalog/ loader.js fetches, verifies and compiles the catalog in the browser; build.mjs assembles chunks; lookup.mjs is access and normalizeBlock; policy.mjs and rules-*.mjs are rule tables.
- preview/ resolver.mjs turns a selection into a plan; runtime.mjs prepares previews and loads vanilla textures; controls-*.mjs and labels-*.mjs are the preview menus and their text.
- builder/ registry.mjs compiles models, core.mjs holds materials and textures, the rest are model builders by object family.
- shared/ boot.js, version.js, base.js (FKLog diagnostics, FKM menu manager with FKM.createSheet, FKModelState picker), i18n.js (FK, FK.t, FK.lang), guards.mjs, palettes.mjs (palette store), styles.css (tokens, templates, typography, motion).
- data/catalog-candidate is generated catalog chunks plus manifest.json hashes; never hand-edited. Other files in data/ are family tables and audit output.
- scripts/ validate.mjs is the gate; build-catalog-candidate.mjs and prepare-catalog-inputs.mjs generate data/catalog-candidate; the other scripts audit the catalog or run in CI.
- tests/ mirrors the source folders; tests/repo holds repo-wide checks (typography, version, docs, import graph); tests/review holds review helpers.
- docs/ holds index.md (this), open.md and the log files. .github/workflows holds validate.yml, catalog-audit.yml, catalog-candidate.yml.

## Data flow
data/catalog-candidate/*.json -> catalog/loader.js (sha256 per file from manifest.json) -> catalog/build.mjs assembleChunks -> builder/registry.mjs compileModelCatalog + catalog/lookup.mjs + preview/resolver.mjs -> preview/runtime.mjs -> builder/core.mjs materials -> editor/view.js scene.
Vanilla textures: Mojang/bedrock-samples at the pinned commit, raw.githubusercontent.com then cdn.jsdelivr.net, PNG then TGA (preview/runtime.mjs loadVanillaImage). When all fail, the error lists what each source answered.
Icons: icon files are linked to blocks in the item atlas by catalog/rules-identity.mjs (blockIconLinks, withFileIcons). The Block/Icon display menu is offered only for cards that declare icons (preview/controls-core.mjs); an item card with a model gets Model/Icon. A carried image that is the same on all faces and not a world texture only gets the label icon (carriedIcon in catalog/rules-identity.mjs); it is never promoted to record icons or model bindings.
Card kinds: every card has one kind (catalog/kinds.mjs) and the source of its id decides it. blocks.json gives block cards. The inventory section (catalog/rules-inventory.mjs, from mojang-items.json, mojang-blocks.json and item_texture.json) gives item cards: flat sprites kept in catalog.items, listed in catalog.kinds, filed under the items category. An item whose file a block shows as its icon is no card; catalog.itemAliases opens that block, and a second registry id for one file is an item alias of the card. A block card that an item name opens keeps its own category and is also listed under items in catalog.alsoCategories; editor/panels.js lists a card under its own category and under these, and under the Items filter opens such a card in the Icon view: the Find grid calls FKAPI.grid().select(id, view) with view sprite, which editor/core.js puts into the selection request, and editor/session.mjs compiledSelection shows a declared icon (a card with no icon keeps the Block view). createCatalogAccess derives the kind of an id from these tables, and editor/session.mjs asks the resolver for kind item when the card is an item.
Worn armor: catalog/rules-armor.mjs names the sheet under textures/models/armor that a helmet, chestplate, leggings or boots card owns (layer 1 for helmet, chestplate and boots, layer 2 for leggings); the elytra card owns textures/models/armor/elytra. compileInventory in catalog/build.mjs then gives that item card paths with the sprite first, icons with the sprite, a model name and bindings {armor: [sheet]}; a card whose sheet is missing from the inventory stays a plain sprite. The resolver (preview/resolver.mjs) keeps the Icon as the default view of every item and draws the model only when the request names view model. editor/session.mjs compiledSelection opens an item card that has a model and bindings in the Model view on its first bound file when the request names no view, builder/armor.mjs draws the four armor models from the pinned Mojang player_armor.json and the elytra from geometry.elytra in resource_pack/models/mobs.json, all on 64x32 sheets, and the Icon view of such a card draws its declared icon (compiledSelection reads the icons of items too).

## UI system (shared/styles.css, one place for each rule)
- Colours only in :root and the two dark blocks. Blue is primary and success, --red (dusty burgundy) is errors and delete, --warn (bronze) is notes and limits. Other tints derive via color-mix.
- Status: data-status (accent, danger, warning) on blocks, data-kind (action, danger, warning) on buttons, .fkNote for text blocks, the #msg toast takes status by message key. A block that sets its own background or border hides the status; read --fk-fill and --fk-line instead.
- Templates: .btn, .fkBtn, .fkBubble, .fkResourceRow (shared-texture and resource-group rows; the row itself carries the frame).
- Editor buttons: .btn is the template; editor/editor.css keeps only layout for the buttons built on it. Plain buttons by owner decision, all on the bare button reset in editor/editor.css: the tool, brush-size and resolution segments (.seg), the frame buttons (#frames), the texture slot rows (#slots), the Find cards (.fkc) and the category menu items (.fkMenu button). The class fkHelpBtn stays as the layout hook of the help and category buttons (.fk-header .fkHelpBtn in shared/styles.css, #fkSvc>.fkHelpBtn in editor/editor.css); fk* names are not renamed.
- Sheets: every sheet is built by FKM.createSheet (shared/base.js): backdrop .fkBack, .fkSheet, .fkHead, title, body, backdrop tap, Escape, arrows. A screen never makes its own sheet markup or key handler for it.
- Press feedback: one rule for button, summary, .btn, .fkBtn, [role=button]; darken and 1px down. A pressable element must carry its own border. Colour swatches do not darken.
- Typography: sizes and weights only in the typography section of shared/styles.css, five variants t1, t2, t2b, t3, t4 (tokens --fk-t*), enforced by tests/repo/typography.test.mjs.
- Motion: one motion section. Pages and sheets fade with --fk-anim; details open and close with an opacity transition on ::details-content with content-visibility, --fk-anim-fast, without any height animation. Reduced motion respected.

## Invariants
- The pinned Bedrock samples commit is written in catalog/loader.js COMMIT, preview/runtime.mjs PIN, scripts/build-catalog-candidate.mjs COMMIT, scripts/model-coverage.mjs PIN, .github/workflows/catalog-candidate.yml (twice) and recorded in data/catalog-candidate/manifest.json, data/catalog-families/manifest.json and data/catalog-audit.json. All must hold the same value; changing it needs the owner. Code comments that cite the commit are provenance and stay.
- Catalog hashes, counts and path validators are never weakened. An unknown object never falls back to a cube or the first PNG.
- One id belongs to one kind. An item card id never equals a block id; an item that would share a block id gets another id (wheat_item, beetroot_item, straw_bed_item).
- All pack writes go through createPackWriter (Web Locks, compare with the raw string read earlier). A changed store raises PACK_WRITE_CONFLICT; there is no auto-rebase. reloadSaved requires confirmed:true.
- Commit order is storage first, then live state. Import and editor save use abort signals and drop stale results.
- Editor save uses captureSave, isSaveCurrent, markSaved tokens; a superseded draft is rejected.
- Saved textures are data:image/png;base64 strings. Import accepts only .png entries; entries that are not PNG bytes are decoded by the browser and re-encoded as PNG, otherwise the import fails and names each bad file with size and first bytes.
- Import limits: textures plus icon at most 4000000 base64 characters; the stored packs plus 1.4 times the import must stay under 5000000 characters.
- Backup is one slot per pack; restoring keeps the snapshot. Palettes are stored apart from packs and are not part of backups or export.
- Storage keys: fk070_packs (packs and backupEntries), fk_hist (the Mix colour history, at most 20 RGBA hex8), fk_brush, fk_pixel_grid.v1, palettes key PALETTE_KEY in shared/palettes.mjs.
- Diagnostics (FKLog) hold no pixel data and send nothing.
- 3D view scale fit() with margin 1.15 in editor/view.js is not changed without the owner asking.
- A block icon file is linked to a block only when it is the same item; similar images are never linked.

## Known limits
- Import reads .png entries only; .tga entries are ignored.
- Converted non-PNG images pass through a canvas; colour of fully transparent pixels is not preserved.
