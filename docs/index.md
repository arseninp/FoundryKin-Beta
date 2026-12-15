# Codemap

Per-file purpose is in each file's first-line header (search `Map: docs/index.md`). This file holds only what headers cannot: how parts connect and what must not break.

## Shape
- index.html is the editor (catalog search + pixel editor + 3D preview). app.html is the shell (packs, backups, settings). The shell embeds index.html in an iframe.
- The shell talks to the editor only through app/editor-bridge.js (FKE) to window.FKAPI (defined in editor/core.js). Editor owns the mode (search/edit); the shell reads it.
- Pages are assembled by shared/boot.js from shared/version.js (FK_V): styles, scripts, import map, aliases. Old versioned import specifiers such as `palettes.mjs?v=0.9.21` are aliases in boot.js, not stale.

## Folders
- app/ shell: shell.js (flow), settings.js, packs-storage.mjs (normalize, writer, committer, clear, import, editor save), packs-screens.mjs, packs-recovery.mjs (other-tab conflict UI), backups.mjs, editor-bridge.js.
- editor/ core.js (state, FKAPI, selection, frames, undo), tools.js (tools, colour sheet, settings), canvas.js (pixel grid, PNG viewport), panels.js (Find grid, help), palettes.mjs (personal palettes), session.mjs (selection, resource usage, before/after), view.js (FKView renderer).
- catalog/ loader.js (FKCatalogData: fetch, verify, compile), build.mjs (assembleChunks), lookup.mjs (access, describe, search), policy.mjs, rules-*.mjs (rule tables).
- preview/ resolver.mjs (selection to plan), runtime.mjs (prepared preview, image source, vanilla texture loader), controls-*.mjs and labels-*.mjs (preview menus and their text), variants.mjs, banner.mjs.
- builder/ registry.mjs (compileModelCatalog, model descriptors), core.mjs (materials, textures), creatures, furniture, machines, plants, wild, workshop (3D model builders by object family).
- shared/ boot.js, version.js, base.js (FK, FKM menus), i18n.js (FK.t, FK.lang), guards.mjs, palettes.mjs (palette store), styles.css.
- data/ catalog-candidate (generated catalog chunks + manifest.json), catalog-families, catalog-audit.json.
- scripts/ validate.mjs (the gate), build-catalog-candidate.mjs and prepare-catalog-inputs.mjs (generate data/catalog-candidate), audit and coverage scripts, ci-*.mjs.
- tests/ mirrors source folders (app, builder, catalog, editor, preview, shared) plus helpers (three-mock), repo (repo-wide checks), review.
- .github/workflows validate.yml, catalog-audit.yml, catalog-candidate.yml.

## Data flow
data/catalog-candidate/*.json -> catalog/loader.js (sha256 per file from manifest.json) -> catalog/build.mjs assembleChunks -> builder/registry.mjs compileModelCatalog + catalog/lookup.mjs + preview/resolver.mjs -> preview/runtime.mjs -> builder/core.mjs materials -> editor/view.js scene.
Vanilla textures: Mojang/bedrock-samples at the pinned commit, raw.githubusercontent.com then cdn.jsdelivr.net, PNG then TGA (preview/runtime.mjs loadVanillaImage). When all fail, the error lists what each source answered.

## Invariants
- Pinned catalog commit is the same string in catalog/loader.js COMMIT, preview/runtime.mjs PIN and manifest.json source.commit.
- Catalog hashes, counts and path validators are never weakened. An unknown object never falls back to a cube or the first PNG.
- All pack writes go through createPackWriter (Web Locks, compare with the raw string read earlier). A changed store raises PACK_WRITE_CONFLICT; there is no auto-rebase. reloadSaved requires confirmed:true.
- Commit order is storage first, then live state. Import and editor save use abort signals and drop stale results.
- Editor save uses captureSave, isSaveCurrent, markSaved tokens; a superseded draft is rejected.
- Saved textures are `data:image/png;base64,` strings. Import accepts only .png entries; entries that are not PNG bytes are decoded by the browser and re-encoded as PNG, otherwise the import fails and names each bad file with size and first bytes.
- Import limits: 4000000 base64 characters of textures in one pack; total storage budget about 5000000.
- Storage keys: fk070_packs (packs and backupEntries), fk_hist, fk_brush, fk_pixel_grid.v1, palettes key PALETTE_KEY in shared/palettes.mjs.
- Diagnostics (FKLog) hold no pixel data and send nothing.
