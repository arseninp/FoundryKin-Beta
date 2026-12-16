# Structure
Per-file purpose is in each file's first-line header (search Map: docs/index.md). This file holds only what headers cannot: how parts connect and what must not break. Current state only; edit in place, delete what is gone.

## Shape
- index.html is the editor (catalog search + pixel editor + 3D preview). app.html is the shell (packs, backups, settings). The shell embeds index.html in an iframe.
- The shell talks to the editor only through app/editor-bridge.js (FKE) to window.FKAPI (defined in editor/core.js). Editor owns the mode (search/edit); the shell reads it.
- Pages are assembled by shared/boot.js from shared/version.js (FK_V): styles, scripts, import map, aliases. Old versioned import specifiers such as palettes.mjs?v=0.9.21 are aliases in boot.js, not stale.

## Folders
- app/ shell: shell.js (flow), settings.js, packs-storage.mjs (normalize, writer, committer, clear, import, editor save), packs-screens.mjs, packs-recovery.mjs (other-tab conflict UI), backups.mjs, editor-bridge.js, app.css.
- editor/ core.js (state, FKAPI, selection, frames, undo), tools.js (tools, colour sheet, settings), canvas.js (pixel grid, PNG viewport), panels.js (Find grid, help, category menu), palettes.mjs (personal palettes), session.mjs (selection, resource usage, before/after), view.js (FKView renderer), editor.css.
- catalog/ loader.js (FKCatalogData: fetch, verify, compile), build.mjs (assembleChunks), lookup.mjs (access, describe, search, normalizeBlock), policy.mjs, rules-*.mjs (rule tables).
- preview/ resolver.mjs (selection to plan), runtime.mjs (prepared preview, image source, vanilla texture loader), controls-*.mjs and labels-*.mjs (preview menus and their text), variants.mjs, banner.mjs.
- builder/ registry.mjs (compileModelCatalog, model descriptors), core.mjs (materials, textures), creatures, furniture, machines, plants, wild, workshop (3D model builders by object family).
- shared/ boot.js, version.js, base.js (FK, FKM menus), i18n.js (FK.t, FK.lang), guards.mjs, palettes.mjs (palette store), styles.css (tokens, templates, typography, motion).
- data/ catalog-candidate (generated catalog chunks + manifest.json), catalog-families, catalog-audit.json.
- scripts/ validate.mjs (the gate), build-catalog-candidate.mjs and prepare-catalog-inputs.mjs (generate data/catalog-candidate), audit and coverage scripts, ci-*.mjs.
- tests/ mirrors source folders (app, builder, catalog, editor, preview, shared) plus helpers (three-mock), repo (repo-wide checks: typography, version, size), review.
- docs/ index.md (this), open.md, log-N.md. Everything else in docs/ is frozen history.
- .github/workflows validate.yml, catalog-audit.yml, catalog-candidate.yml.

## Data flow
data/catalog-candidate/*.json -> catalog/loader.js (sha256 per file from manifest.json) -> catalog/build.mjs assembleChunks -> builder/registry.mjs compileModelCatalog + catalog/lookup.mjs + preview/resolver.mjs -> preview/runtime.mjs -> builder/core.mjs materials -> editor/view.js scene.
Vanilla textures: Mojang/bedrock-samples at the pinned commit, raw.githubusercontent.com then cdn.jsdelivr.net, PNG then TGA (preview/runtime.mjs loadVanillaImage). When all fail, the error lists what each source answered.
Icons: a carried image that is the same on all faces, not a world texture and not in model bindings is lifted into the record icons in catalog/lookup.mjs normalizeBlock; the view menu Block/Icon and the icon label follow icons.

## UI system (shared/styles.css, one place for each rule)
- Colours only in :root and the two dark blocks. Blue is primary and success, --red (dusty burgundy) is errors and delete, --warn (bronze) is notes and limits. Other tints derive via color-mix.
- Status: data-status on blocks, data-kind (danger, warning) on buttons, .fkNote for text blocks, #msg toast takes status by message key. A block that sets its own background or border hides the status; read --fk-fill and --fk-line instead.
- Templates: .btn, .fkBtn, .fkBubble, .fkResourceRow (shared-texture and resource-group rows; the row itself carries the frame).
- Press feedback: one rule for button, summary, .btn, .fkBtn, .ghost, [role=button]; darken and 1px down. A pressable element must carry its own border. Colour swatches do not darken.
- Typography: sizes and weights only in the typography section at the end of the file, five variants t1, t2, t2b, t3, t4 (tokens --fk-t*), enforced by tests/repo/typography.test.mjs.
- Motion: one motion section. Pages and sheets fade with --fk-anim, details open and close with an opacity transition on ::details-content with content-visibility, --fk-anim-fast. No height animation. Reduced motion respected.
- shared/version.js is the only place with the version.

## Invariants
- Pinned catalog commit is the same string in catalog/loader.js COMMIT, preview/runtime.mjs PIN and manifest.json source.commit.
- Catalog hashes, counts and path validators are never weakened. An unknown object never falls back to a cube or the first PNG.
- All pack writes go through createPackWriter (Web Locks, compare with the raw string read earlier). A changed store raises PACK_WRITE_CONFLICT; there is no auto-rebase. reloadSaved requires confirmed:true.
- Commit order is storage first, then live state. Import and editor save use abort signals and drop stale results.
- Editor save uses captureSave, isSaveCurrent, markSaved tokens; a superseded draft is rejected.
- Saved textures are data:image/png;base64 strings. Import accepts only .png entries; entries that are not PNG bytes are decoded by the browser and re-encoded as PNG, otherwise the import fails and names each bad file with size and first bytes.
- Import limits: 4000000 base64 characters of textures in one pack; total storage budget about 5000000.
- Storage keys: fk070_packs (packs and backupEntries), fk_hist, fk_brush, fk_pixel_grid.v1, palettes key PALETTE_KEY in shared/palettes.mjs.
- Diagnostics (FKLog) hold no pixel data and send nothing.
- 3D view scale fit() with margin 1.15 in editor/view.js is not changed without the owner asking.
- A block icon file is linked to a block only when it is the same item; similar images are never linked.

## Known limits
- Import reads .png entries only; .tga entries are ignored.
- Converted non-PNG images pass through a canvas; colour of fully transparent pixels is not preserved.
