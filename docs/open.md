# Open
Only what is not done or not verified. Finished: delete the line, add one line to the latest log file in docs.

## UI rebuild, in this order (each a separate commit, owner checks on phone)
1. editor/session.mjs .fkResourceRow is in no typography list, so it renders t2b while neighbour buttons (#slots button) are t3: add it to the t3 list. Remove unused token --find in :root.
2. One sheet component (.fkBack + .fkSheet + .fkHead + keys Tab, Escape, arrows) for help (editor/panels.js), theme and language (app/settings.js), palettes (editor/palettes.mjs), editor settings and colour picker (sheet() in editor/tools.js), the state picker (shared/base.js); each builds its own now. app/backups.mjs also mentions fkBack: check whether it uses the shared sheet.
3. One button template in the editor instead of id rules in editor/editor.css (#fkTop button, #tools .seg button, #shapes button, #frames button, #fkPalBtn, .fkPick, .fkMenu button, #fkPaletteDialog .fkPaletteDelete) and the bare button reset; they override data-kind. Remove .ghost from editor/panels.js, app/settings.js, editor/palettes.mjs, editor/tools.js and shared/base.js, and the class fkHelpBtn (made by mkBtn in editor/panels.js, styled in shared/styles.css and editor/editor.css).
4. Category menu in editor/panels.js sets width 224px, max-height 65vh and position from JS: use the sheet or a class.
5. Title pill in app/shell.js head(name,pill) is an HTML string; .fkTn 20px and .fkTf 12px shrink 1 and 3; .fkHead serves pill and sheets with a #top .fkHead patch in app/app.css. Make a component, keep .fkHead for sheets only.
6. Status on remaining blocks: editor help errors and info (errText, catText, infoText in editor/panels.js) are plain p.lbl; the editor #msg in editor/editor.css is grey, while the shell #msg in app/app.css already reads --fk-fill and --fk-line; .card, .fkc, .fkError, .fkSettingsDanger set their own fill and border and hide status; .tcard already reads them.
7. Motion in shared/styles.css depends on inline style text [style*=display: none] and [style*=visibility: hidden]; a write without the space disables fade-out.
8. Typography depends on rule order (typography section last among component rules, components use font:inherit); .fkStatePanel .fkStateValue{font-size:inherit} sits outside the section.
9. Replace the parent.document couplings of the editor (see Shape in docs/index.md) with calls through FKE.
10. meta color-scheme only light in app.html and index.html while a dark theme exists; dark look of system controls not checked.
11. Help buttons b1 (header) and b2 (#fkSvc) are built by one mkBtn() and open one sheet.
12. Inline styles that should be classes: the texture row in app/packs-screens.mjs sets flex, margin and word-break on the file name label; shared/base.js sets outline none on the focused sheet. editor/tools.js, editor/canvas.js and editor/session.mjs only set dynamic geometry inline.
13. shared/base.js swap() animates the state panel height and rows in JavaScript (Web Animations, reads --fk-anim), outside the motion section of shared/styles.css: move it to CSS or accept it.

## Features and data
- Find search by file name (query dye_powder shows cards using that file). Today editor/session.mjs compiledSearchIds matches card, source, alias and family ids only. Decide first: what counts as a file name, all faces and states, how to show which file matched.
- Icon files with no link: leaf_litter, lantern, soul_lantern, resin_clump, candles under textures/items. Link only to the same item, only on owner decision.
- Preview states: separate loading, empty, error and transparent image; do not fix by geometry or hiding frames.
- TGA import (entries in packs are ignored now).
- All-in-one local tools without subscriptions: pack check and fix first, then ZIP to mcpack, then Java to Bedrock and Bedrock to Java texture converters, with a report of what was converted and skipped.
- Logo and app name wait for the owner's legal strategy; no branding work before.
- Owner said yes to: pixel-built loading splash, palette from the current texture.
