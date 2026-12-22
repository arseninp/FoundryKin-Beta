# Log 1. Append only. Format: date | tag | text
2026-12-12 | decision | docs rewritten by logic without duplicates; old docs frozen, not edited
2026-12-12 | decision | 3D view fit() margin 1.15 not changed without owner request
2026-12-10 | decision | block icon links only for the same item; similar images never linked; dye_powder separate except cocoa beans (variant 3)
2026-12-10 | decision | Find should search by file names too; not implemented
2026-12-15 | verified | owner checked on 0.9.102: import of a 1897-texture pack (282 files are BMP bytes named .png), transparency intact; edit, save, restart; export, delete, re-import; backup, change, restore; two-tab conflict dialog shows and nothing is overwritten; dispenser/dropper direction menu
2026-12-15 | decision | audit items D07, D08, P03, M04, C01 closed by owner without measurements
2026-12-15 | decision | new docs in English, agent-oriented, no history, no suspicions; old docs left untouched
2026-12-15 | decision | carried image equal on all faces and not a world texture counts as an icon; dispenser and dropper get a Direction menu (side, up)
2026-12-15 | done | non-PNG textures and icon (BMP, JPEG, WebP) converted to PNG on import; pack icon must be an image
2026-12-15 | rejected | unsaved-changes indicator: leave-page warning already exists
2026-12-15 | decision | all-in-one local tools without subscriptions is the growth plan
2026-12-16 | decision | logo and name deferred until legal strategy
2026-12-16 | decision | one shared press feedback for every button; pressed element must carry its own border
2026-12-16 | decision | statuses: blue success and primary, dusty burgundy errors and delete, bronze notes and limits; colours defined only in styles.css tokens
2026-12-16 | decision | list open animation stays as opacity fade on details content, no height animation; owner accepted
2026-12-16 | decision | UI rebuild goes by layers with owner checking on phone, order in docs/open.md
2026-12-16 | done | typography test knows five variants; owner reports latest commits green in Validate
2026-12-16 | verified | owner reports manual checks of versions 0.9.103 to 0.9.124 as fine
2026-12-16 | decision | docs are four live files: AGENTS, index (structure), open (todo), log-N (journal)
2026-12-16 | decision | file size limit stays 33000 bytes: agent tools do not show a file much past 40000 and the owner would send it by hand
2026-12-16 | decision | one task is one commit with one version bump, all its files together
2026-12-16 | decision | live docs hold only the current truth; a changed decision is rewritten in place, never written as decision plus reversal; history only in the log
2026-12-16 | decision | owner moves old docs into an archive folder by hand; live docs do not mention it
2026-12-16 | decision | links to code are file paths and plain symbol names, no line numbers
2026-12-16 | done | tests/repo/docs.test.mjs added: index.md and open.md may name only tracked files; version 0.9.125; not run by the agent
2026-12-16 | done | owner moved all old docs to archive/ (commit 64a6da2); only AGENTS.md and README.md stay in the root, docs/ holds index, open and log
2026-12-16 | verified | owner ran Validate after the move on version 0.9.125: 869 tests pass, 0 fail, including docs.test.mjs
2026-12-16 | done | .fkResourceRow added to the t3 typography list; unused --find token removed; version 0.9.126; not run by the agent
2026-12-16 | decision | owner allowed splitting the sheet unification (open.md item 1) into one commit per file; owner postpones all checks until the code is done
2026-12-16 | done | FKM.createSheet added in shared/base.js, app/settings.js moved to it, tests/shared/menu-sheet.test.mjs added; version 0.9.127; not run by the agent
2026-12-16 | done | state picker moved to FKM.createSheet (close function, Escape and arrows from the sheet); version 0.9.128; not run by the agent
2026-12-16 | done | palette sheet moved to FKM.createSheet; its own backdrop and key handlers removed; version 0.9.129; not run by the agent
2026-12-16 | done | editor settings and colour sheets (sheet() in editor/tools.js) moved to FKM.createSheet; version 0.9.130; not run by the agent
2026-12-16 | done | help sheet (editor/panels.js) moved to FKM.createSheet and now has a titled head; docs/index.md names FKM.createSheet as the one sheet builder; version 0.9.131; not run by the agent
2026-12-16 | done | .ghost replaced by .btn in the state picker (shared/base.js); version 0.9.132; not run by the agent
2026-12-16 | done | .ghost replaced by .btn in editor/panels.js, app/settings.js and editor/palettes.mjs; version 0.9.133; not run by the agent
2026-12-16 | done | .ghost replaced by .btn in editor/tools.js; no script uses .ghost any more, the stylesheets still hold the selectors; version 0.9.134; not run by the agent
2026-12-17 | done | blocks that an item name opens (doors, beds) are listed under items and blocks again: catalog.alsoCategories built in catalog/build.mjs, read in editor/panels.js, test added; version 0.9.178; not run by the agent
2026-12-17 | done | FKAPI.grid().select(id, view) passes an optional view into the selection request; version 0.9.179; not run by the agent
2026-12-17 | done | under the Items filter the Find grid opens such a card in the Icon view (view sprite); version 0.9.180; not run by the agent
2026-12-17 | decision | item icon note (flat sprite, no rotation) removed from the editor: obvious from the preview; session.mjs appendResourceUsage; version 0.9.181; not run by the agent
2026-12-17 | done | docs updated for the item-listed block cards; version 0.9.182
2026-12-17 | done | worn-armor item cards own their model sheet: catalog/rules-armor.mjs, compileInventory adds model and bindings, test added; version 0.9.183; not run by the agent
2026-12-17 | done | builder/armor.mjs: four armor models from player_armor.json, registry holds 117 models, test added; version 0.9.184; not run by the agent
2026-12-17 | done | an item card with a model opens in the Model view with a Model/Icon display menu; armor bindings fixed to arrays of paths; version 0.9.185; not run by the agent
2026-12-17 | done | the Icon view of an item card draws its declared icon (compiledSelection), test added; docs updated for worn armor; version 0.9.186; not run by the agent
2026-12-17 | decision | leather armor left out until the owner decides its sheet and dye; armor model scale and facing not yet seen in the app
2026-12-17 | verified | owner ran Validate on 0.9.185: 909 of 914 tests pass; four armor-preview tests asked for items without kind item, and the resolver default for items was changed against the preview-parts test
2026-12-17 | done | the Model view of an armor card is chosen in compiledSelection; the resolver default for items is the Icon again; armor-preview tests carry kind item; version 0.9.187; not run by the agent
2026-12-17 | verified | owner reports Validate green on 0.9.187
2026-12-17 | decision | elytra goes ahead of the shared entity view structure: its geometry.elytra is its own, not an entity model
2026-12-17 | done | elytra card owns textures/models/armor/elytra and opens in the Model view: armor_elytra in builder/armor.mjs, rule in catalog/rules-armor.mjs, tests; registry holds 118 models; scale 0.8 is a guess; version 0.9.188; not run by the agent
2026-12-17 | verified | owner reports Validate green on 0.9.188
2026-12-18 | decision | leather armor wears leather_N: the attachables leather_*.json of the pinned samples name textures/models/armor/leather_1 as the worn texture; cloth_N is not referenced there
2026-12-18 | done | .tga entries of an imported pack decoded to PNG, decoder moved to shared/tga.mjs, leather cards own leather_N; version 0.9.189 (commit 30a31695); not run by the agent
2026-12-18 | decision | owner: a pack must keep its TGA files as TGA, without any conversion; the 0.9.189 conversion is replaced; localStorage stays, IndexedDB waits for the preservation of every other pack file because the app, writer, backups and recovery are synchronous
2026-12-18 | done | an imported TGA is kept as src {ext, bytes, fp}; exportEntries writes the original bytes, or a 32-bit TGA (encodeTga) after an edit or replace; editor save keeps src; code in aa816738, tests and docs here; version 0.9.190; not run by the agent
2026-12-18 | done | a card that owns a model sheet (worn armor, leather, turtle helmet, elytra) is also listed under a second filter section through catalog.alsoCategories; version 0.9.191 (commit 774bc10d); not run by the agent
2026-12-18 | decision | owner: filter sections follow the file folders and nothing is renamed; the section is models (it was called equipment), card ids and file paths stay; the section list is hand-written in editor/panels.js; version 0.9.192 (commit 91648d71); not run by the agent
2026-12-18 | verified | owner: with antialias false in editor/view.js the seam lines are gone from every model (armor, fences, others); cause: multisampling takes the UV of a partly covered pixel from outside the face; version 0.9.193 (commit 0eab81e9)
2026-12-18 | done | the renderer stays without multisampling: trial comment in editor/view.js made the rule, docs record it, the models section and the open filter names; version 0.9.194; not run by the agent
2026-12-18 | done | armor cards of one material are one card (iron_armor, chain_armor, gold_armor, diamond_armor, netherite_armor, copper_armor, leather_armor) and a piece name opens it; Model view has a switch per piece and the Running pose; armor and elytra turn 180 degrees at the first view (FRONT_VIEW_MODELS); the left leg is inflated a hair more than the right one against flicker; the owner accepted the larger front leg; armor is a cutout; versions 0.9.195 to 0.9.199; not run by the agent
2026-12-18 | verified | alpha report of 0.9.200 (removed in 0.9.201): leather_1 and leather_2 are 64x32 and hold only the alpha values 0, 1 and 255; leather_1 has 1371, 52 and 625 pixels with alpha 0, partial and 255, leather_2 has 1768, 108 and 172; the helmet face opening and the lower body are alpha 0
2026-12-18 | done | the vanilla TGA loader keeps the decoded pixels by path (rememberRawColors in builder/core.mjs, loadTga in preview/runtime.mjs) and readSources puts the true colour back under partial alpha when the alpha is unchanged; test tests/builder/raw-colors.test.mjs; version 0.9.201 (commit 2e787ea0); not run by the agent
2026-12-18 | rejected | one-sided armor with a Back faces switch in the menu (0.9.202, commit 11efe7e8): the owner did not accept the look; rolled back, both sides stay; not run by the agent
2026-12-18 | decision | owner: leather armor preview is postponed; a full display is not possible while the sheet is a TGA read through a canvas (colour under alpha 1 lost on edit and save, dye not shown); version 0.9.203; not run by the agent
2026-12-18 | decision | owner asked for a button that returns the vanilla texture and a switch that hides the checkered backdrop of the drawing field; not built, listed in open.md
2026-12-18 | decision | owner: Restore original only puts the vanilla texture into the drawing field (the pack's copy is not removed)
2026-12-18 | done | Restore original button in a second file row #fkSvc2: ctx.restoreOriginal in editor/core.js redraws the vanilla sheet (reader with no pack data, drawFrame) into the open file, undoable when the size is equal, and a save writes it as an edit; row built in editor/tools.js, styled in editor/editor.css; code in a8e18f23; version 0.9.204; not run by the agent
2026-12-18 | done | Extract palette from texture in the palette sheet (editor/palettes.mjs, textureColors in editor/tools.js): up to 64 exact RGBA colours of the open sheet, most used first, fully transparent pixels skipped, offered through the Save palette form; version 0.9.205 (commit 3ee50edd); not run by the agent
2026-12-18 | rejected | bronze recolour of the icon mark in the texture list (0.9.205): the owner wants the mark as it was; restored in 0.9.206
2026-12-18 | done | the icon mark now shows for worn armor and the elytra: slotIconLabels in editor/core.js reads the item cards of catalog.items as well as block records; the Display row of the state menu (data-field view in shared/base.js) is bronze in shared/styles.css; code in 60a4ea75; version 0.9.206; not run by the agent
2026-12-18 | done | the file buttons keep the same set but sit in two rows by logic: Clear and Restore original above (#fkSvc, with the help button), Replace and Download below (#fkSvc2); no menu; code in 8361afa7; version 0.9.207; not run by the agent
2026-12-18 | done | the drawing bubble stays in place on a switch inside one card (Model to Icon): FKAPI.quiet is set by loading(same) in editor/core.js and sync() in editor/canvas.js hides #fkPngPanel only while busy and not quiet; code in a8fc56d5; version 0.9.207; not run by the agent
2026-12-18 | decision | owner: the slow Model to Icon switch is the network, not the bubble: a vanilla icon is a request to raw.githubusercontent.com, read only at the switch; the owner agreed to read ahead like the rest of the app
2026-12-18 | done | warmOtherView in editor/core.js reads the files of the other view (icon for the Model view, model sheets for the Icon view) in the background after a selection is shown, through the same image source; a failure is only logged (warn); code in b007c26b; version 0.9.208; not run by the agent
2026-12-18 | done | the drawing settings sheet got two switches, both on by default: the checkered backdrop of the field (fk_checker.v1) and stopping a stroke at the field edge (fk_stroke_edge.v1), made by extraOptions in editor/canvas.js; code in 53490447; version 0.9.209; not run by the agent
2026-12-18 | done | the drawing settings sheet has a Close button at the bottom instead of the check in the head; sheet() in editor/tools.js adds the check only for the colour picker; code in 780da783; version 0.9.210; not run by the agent
2026-12-18 | done | the category filter is a sheet (FKM.createSheet, two buttons per row, a tap applies and closes); .fkMenu, #fkCategoryMenu, its position code and the tokens --fk-z-menu and --fk-shadow removed; code in 5723afd0; version 0.9.211; not run by the agent
2026-12-18 | decision | owner: the app has two kinds of windows only, both sheets: a list of choices that applies a tap at once, and a sheet with a Close button; no popup menus
2026-12-18 | done | FKM.mark removed from shared/base.js (the classes fkTrigOn and fkMenuOpen had no reader); code in 80b1726a; version 0.9.212; not run by the agent
2026-12-18 | done | the labels theme.auto, theme.light, theme.dark, lang.auto, lang.en and lang.ru restored in shared/i18n.js (the settings pickers showed bare keys); code in 5fc2741a; version 0.9.213; not run by the agent
2026-12-18 | verified | owner reports that the category sheet and the settings sheets work and open fine on the phone (0.9.211 to 0.9.213); Validate not reported
2026-12-18 | done | docs/index.md and docs/open.md updated for the sheets, the drawing settings sheet and the i18n keys; commit 13bfe149; no code change
2026-12-19 | decision | owner: Find filter sections are named as the folders under textures and are not translated (blocks, colormap, entity, environment, gui, items, map, misc, models, painting, particle, particles, persona_thumbnails, trims, ui); the Other section is removed; the filter button is burgundy while a section is chosen (data-kind danger, rule in shared/styles.css); code in 1cecd4f, d988543 and ed78a47; version 0.9.214; not run by the agent
2026-12-19 | verified | owner: the filter sections and the burgundy filter button work (0.9.214)
2026-12-19 | decision | owner: docs are updated on the owner's request about every 20 to 25 commits, not in every commit; AGENTS.md changed in 90b45f7
2026-12-19 | done | Find searches by file name: compiledSearchIds matches the name of every file a card owns, without folder and extension, or the path under textures when the query holds a slash; test in tests/catalog/item-session.test.mjs; code in 15de539; version 0.9.215
2026-12-19 | verified | owner: Validate is green on 0.9.215 and the query dye finds cocoa beans, bone meal, shulker boxes and ink
2026-12-19 | rejected | a mark of the matched file on the search card: it does not fit the card style, too small to read or too large
2026-12-19 | rejected | a note for an empty Find section: the data is still being loaded
2026-12-19 | rejected | separate preview states (loading, empty, error, transparent): the catalog either loads fully or fails, an edited texture is shown in blue and a transparent texture shows as transparent
2026-12-21 | done | state menu order Form, Display, Count and bronze colouring; commit bd88f06; version 0.9.217; not run by the agent
2026-12-21 | rejected | leather sheets drawn solid (0.9.218, commit 400834a): alpha 0 holds both the dye mask and empty sheet, so the head swelled and white areas appeared; rolled back in 0.9.219 (commit 34bf5f8)
2026-12-21 | decision | owner: leather armor stays incomplete and its card shows a note (burgundy since 0.9.220, commit a3278bf); the leather horse armor has none; a dye trial was cancelled before it was written
2026-12-21 | done | every card that shows a vanilla TGA gets a bronze note first in the resource info: isTgaSheet in builder/core.mjs, appendResourceUsage in editor/session.mjs, test tests/catalog/tga-note.test.mjs; commit 9a8d360; version 0.9.221; not run by the agent
2026-12-21 | decision | colour like the game from game data is not started: bedrock-samples holds textures/colormap and the tint_method names, but the tint of vanilla blocks lives in the engine, so the app would need its own table; listed in open.md
2026-12-21 | done | Download saves only the open texture (editor/tools.js): it started one download per file of the card and the browser let only the first through; commit a4aa0d7; version 0.9.222; not run by the agent
2026-12-21 | decision | owner: the pack work is meant to match the other pack builders: no conversion, no damage, a TGA stays a TGA; sounds come last, the first versions may have no sound support, and it is built when the app has users
2026-12-21 | done | the other files of an imported pack are kept byte for byte as pack.files and written back by exportEntries, a TGA outside textures/ included; sounds and archive junk are not kept; same import limits, a pack that does not fit is refused; test tests/app/pack-files.test.mjs; commit 02c09b2; version 0.9.223; not run by the agent
2026-12-22 | done | the manifest of an imported pack is kept as pack.manifest and buildManifest in app/packs-storage.mjs lays the form fields and the ids over it, so capabilities, dependencies, subpacks and the other fields are written back; manifest() and ver() removed from app/shell.js; test tests/app/pack-manifest.test.mjs; commit b67a52c; version 0.9.224; not run by the agent
2026-12-22 | decision | owner: the backup of a pack with a TGA that has no preview is the next task; found while reading app/backups.mjs, not verified
2026-12-22 | done | docs/index.md and docs/open.md updated for versions 0.9.217 to 0.9.224; no code change
