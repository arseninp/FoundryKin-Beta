# Open
Only what is not done or not verified. Finished: delete the line, add one line to the latest log file in docs.

## UI rebuild, in this order (each a separate commit, owner checks on phone)
1. One sheet component FKM.createSheet (shared/base.js) builds the shell settings sheet (app/settings.js), the state picker (shared/base.js) and the palette sheet (editor/palettes.mjs). Move the rest to it, one commit each: editor settings and colour picker (sheet() in editor/tools.js), help (editor/panels.js). app/backups.mjs uses no sheet. Then update docs/index.md (shared/ line); the state picker keeps only its Tab handler, drop it when tests/shared/model-state-ui.test.mjs is changed to the manager Tab handling.
2. One button template in the editor instead of id rules in editor/editor.css (#fkTop button, #tools .seg button, #shapes button, #frames button, #fkPalBtn, .fkPick, .fkMenu button, #fkPaletteDialog .fkPaletteDelete) and the bare button reset; they override data-kind. Remove .ghost from editor/panels.js, app/settings.js, editor/palettes.mjs, editor/tools.js and shared/base.js, and the class fkHelpBtn (made by mkBtn in editor/panels.js, styled in shared/styles.css and editor/editor.css).
3. Category menu in editor/panels.js sets width 224px, max-height 65vh and position from JS: use the sheet or a class.
4. Title pill in app/shell.js head(name,pill) is an HTML string; .fkTn 20px and .fkTf 12px shrink 1 and 3; .fkHead serves pill and sheets with a #top .fkHead patch in app/app.css. Make a component, keep .fkHead for sheets only.
5. Status on remaining blocks: editor help errors and info (errText, catText, infoText in editor/panels.js) are plain p.lbl; the editor #msg in editor/editor.css is grey, while the shell #msg in app/app.css already reads --fk-fill and --fk-line; .card, .fkc, .fkError, .fkSettingsDanger set their own fill and border and hide status; .tcard already reads them.
6. Motion in shared/styles.css depends on inline style text [style*=display: none] and [style*=visibility: hidden]; a write without the space disables fade-out.
7. Typography depends on rule order (typography section last among component rules, components use font:inherit); .fkStatePanel .fkStateValue{font-size:inherit} sits outside the section.
8. Replace the parent.document couplings of the editor (see Shape in docs/index.md) with calls through FKE.
9. meta color-scheme only light in app.html and index.html while a dark theme exists; dark look of system controls not checked.
10. Help buttons b1 (header) and b2 (#fkSvc) are built by one mkBtn() and open one sheet.
11. Inline styles that should be classes: the texture row in app/packs-screens.mjs sets flex, margin and word-break on the file name label; shared/base.js sets outline none on the focused sheet. editor/tools.js, editor/canvas.js and editor/session.mjs only set dynamic geometry inline.
12. shared/base.js swap() animates the state panel height and rows in JavaScript (Web Animations, reads --fk-anim), outside the motion section of shared/styles.css: move it to CSS or accept it.

## Features and data
- Find search by file name (query dye_powder shows cards using that file). Today editor/session.mjs compiledSearchIds matches card, source, alias and family ids only. Decide first: what counts as a file name, all faces and states, how to show which file matched.
- Icon files with no link: leaf_litter, lantern, soul_lantern, resin_clump, candles under textures/items. Link only to the same item, only on owner decision.
- Preview states: separate loading, empty, error and transparent image; do not fix by geometry or hiding frames.
- TGA import (entries in packs are ignored now).
- All-in-one local tools without subscriptions: pack check and fix first, then ZIP to mcpack, then Java to Bedrock and Bedrock to Java texture converters, with a report of what was converted and skipped.
- Logo and app name wait for the owner's legal strategy; no branding work before.
- Owner said yes to: pixel-built loading splash, palette from the current texture.
