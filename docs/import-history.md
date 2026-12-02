# История загрузки по пакетам 1–6 — 2026-12-02

Перенесено из docs/import-map.md без изменений текста: соответствие старых и новых файлов и изменения загрузки (import map, теги HTML, динамические импорты, версии) по каждому пакету. Актуальная загрузка app.html — docs/import-map.md, раздел 1.

## 0. Пакеты 1–5a: models/ → builder/, catalog/ → 6 файлов, превью → preview/, общее → shared/, редактор → editor/ (выполнены)

| Новый файл | Старые файлы models/ |
|---|---|
| builder/core.mjs | shapes, primitives, planar, materials, textures |
| builder/registry.mjs | registry, library |
| builder/plants.mjs | plants, growth, stems, pitcher, flowerbeds, bamboo, propagule |
| builder/wild.mjs | cave-vines, dripleaf, strands, moss, azalea, potted-azalea, aquatic, liquids, fire, gels |
| builder/furniture.mjs | barrel, chests, shulker-boxes, beds, doors, signs, banners |
| builder/creatures.mjs | skulls, dragon-head, piglin-head, copper-golem-statue, dried-ghast, amethyst, sculk |
| builder/machines.mjs | redstone, mechanisms, tracks, wires, lights, specials |
| builder/workshop.mjs | workshop, fixtures, fittings, metals, structures |

Что изменилось в загрузке: import map index.html — 13 записей, пять из них builder/ (registry, wild, creatures, machines, core, все ?v=0.9.17). fk-catalog-data.js?v=0.9.17-b1 берёт компилятор из ./builder/registry.mjs (раньше models/library.mjs). catalog/prepared-preview.mjs?v=0.9.17-b1 берёт материалы и текстуры из ../builder/core.mjs. Фильтр путей catalog-candidate.yml — builder/**. Около 60 тестов остались в tools/, в них изменены только пути; 850 из 850 до и после. docs/index.md, на который ссылаются шапки builder/*.mjs и catalog/*.mjs, будет создан в пакете 7.

Пакет 2 (9bdd647):

| Новый файл | Старые файлы |
|---|---|
| catalog/build.mjs | compile, identity, items, load |
| catalog/lookup.mjs | access, resources, states |
| catalog/policy.mjs | model-policy, rules/models, rules/material-families |
| catalog/rules-sources.mjs | rules/banner-, bed-, bell-, chest-, conduit-, copper-golem-, decorated-pot-, shulker-, sign-, skull-sources |
| catalog/rules-parts.mjs | rules/parts, aquatic-parts, pitcher-parts, utility-parts, shared |
| catalog/rules-identity.mjs | rules/forms, icons, duplicates, dependencies |

Что изменилось в загрузке: в import map index.html catalog/load → catalog/build, catalog/access → catalog/lookup, catalog/rules/skull-sources → catalog/rules-sources (13 записей). Версии: catalog/preview.mjs и builder/registry.mjs — 0.9.17-p2, fk-catalog-data.js — 0.9.17-b1-p2, fk-core.js — 0.9.29-p10-p2. fk-catalog-data.js грузит ./catalog/build.mjs (assembleChunks), ./builder/registry.mjs, ./catalog/lookup.mjs и ./catalog/preview.mjs; fk-core.js — ./catalog/rules-identity.mjs (иконки); builder/registry.mjs берёт компилятор и правила из build, policy и rules-identity. Остались на месте 17 файлов catalog/ (preview, prepared-preview, banner-*, editor-*, audit и др.): их пути обновлены, но физически они переедут в пакетах 3, 5 и scripts/.

Пакет 3a (a0c509b):

| Новый файл | Старые файлы |
|---|---|
| preview/resolver.mjs | catalog/preview |
| preview/variants.mjs | catalog/leaf-preview, sign-preview, fruit-stem-preview, fruit-stem-selection, budding-amethyst-selection |
| preview/runtime.mjs | catalog/prepared-preview, preview-images (корень), catalog/vanilla-images |
| preview/banner.mjs | catalog/banner-controls, banner-preview |

Что изменилось в загрузке: в import map index.html catalog/preview → preview/resolver, catalog/prepared-preview → preview/runtime (13 записей). Версии: fk-catalog-data.js, fk-core.js и preview-controls.mjs получили суффикс -p3. fk-catalog-data.js грузит ./preview/resolver.mjs; fk-core.js — ./preview/runtime.mjs и ./preview/banner.mjs. Встроенные скрипты workflow правились вручную: validate.yml (задача preview-slice) импортирует ./preview/resolver.mjs, catalog-candidate.yml — ./preview/runtime.mjs; в фильтр путей добавлен preview/**. В catalog/ осталось 7 файлов: audit, cauldron-controls, editor-comparison, editor-comparison-controls, editor-resource-usage, editor-selection, pitcher-controls.

Пакет 3b (f38b545 и d34cb5b):

| Новый файл | Старые файлы |
|---|---|
| preview/controls-core.mjs | preview-controls (createPreviewControls и четыре оркестратора) |
| preview/controls-families.mjs | preview-controls (таблицы и проверки по семействам), catalog/cauldron-controls, catalog/pitcher-controls |
| preview/labels-cards.mjs | preview-text (CARDS) |
| preview/labels-ui.mjs | preview-text (CONTROLS, createPreviewText), preview-config (TEXT) |
| preview/labels-families.mjs | preview-config (списки цветов, шерсти, дерева, декора, свечей) |
| preview/review-ids.mjs | preview-config (REVIEW_IDS), реэкспорт TEXT |

Что изменилось в загрузке: в import map index.html ./preview-controls.mjs → ./preview/controls-core.mjs (версия -p3c). fk-core.js грузит динамически ./preview/controls-core.mjs и ./preview/labels-ui.mjs (версия fk-core.js -p3b). Корневой preview.mjs берёт REVIEW_IDS и TEXT из preview/review-ids.mjs и вызывает createPreviewControls из controls-core. Тесты, где есть REVIEW_IDS, идут в review-ids; тесты, которым нужен только TEXT, — в labels-ui. В catalog/ осталось 5 файлов: audit, editor-comparison, editor-comparison-controls, editor-resource-usage, editor-selection.

Пакет 4 (74195e9):

| Новый файл | Старые файлы |
|---|---|
| shared/base.js | fk-log, fk-menu, fk-model-state |
| shared/styles.css | fk-base.css, fk-menu.css, fk-model-state.css |
| shared/i18n.js | fk-i18n (перенос) |
| shared/palettes.mjs | fk-palettes (перенос) |
| app/app.css | fk-style.css (перенос) |

Что изменилось в загрузке: в index.html и app.html первым грузится shared/base.js на месте fk-log (fk-menu и fk-model-state отдельными тегами убраны), вторым shared/i18n.js; стили — shared/styles.css (в app.html перед ним app/app.css). fk-editor-palettes.mjs и динамический import в app.html берут ./shared/palettes.mjs; значение fk-editor-palettes.mjs в import map index.html — версия -p4. Остаются на месте до пакетов 5 и 6: fk-help.js (editor/), fk-settings-picker.js (app/).

Пакет 5a (47d8858):

| Новый файл | Старые файлы |
|---|---|
| editor/core.js | fk-core (перенос) |
| editor/view.js | fk-view (перенос) |
| editor/tools.js | fk-tools (перенос) |
| editor/palettes.mjs | fk-editor-palettes (перенос) |
| editor/canvas.js | fk-pixel-grid, fk-png-viewport |
| editor/panels.js | fk-grid, fk-help |
| editor/session.mjs | catalog/editor-selection, editor-resource-usage, editor-comparison, editor-comparison-controls |
| editor/editor.css | fk-png-viewport.css, fk-editor-palettes.css |

Что изменилось в загрузке: index.html грузит shared/styles.css, затем editor/editor.css; скрипты по порядку: shared/base.js, shared/i18n.js, Three (CDN), fk-catalog-data.js, editor/view.js, editor/core.js, editor/canvas.js, editor/tools.js, editor/panels.js. Import map: ./editor/session.mjs (-m03) и ./editor/palettes.mjs?v=0.9.21 → ?v=0.9.22-p4. core.js грузит динамически ../preview/controls-core.mjs, ../preview/labels-ui.mjs, ../preview/runtime.mjs (дважды: без версии через import map и ?v=0.9.26), ../preview/banner.mjs, ../catalog/rules-identity.mjs и ./session.mjs (четыре раза, один модуль). tools.js грузит ../editor/palettes.mjs?v=0.9.21, тот — ../shared/palettes.mjs?v=0.9.20. В catalog/ кроме шести собранных файлов остался audit.mjs (уйдёт в scripts/).

## Что грузил app.html до пакета 6 (бывший раздел 1)

CSS (шесть): fk-menu, fk-model-state, fk-style, fk-base, fk-pack-actions (0.9.17), fk-pack-recovery (0.9.36).

Классические скрипты по порядку: fk-log, fk-i18n (0.9.18-p09), fk-editor (0.9.29), fk-app (0.9.40-p13), fk-menu, fk-settings-picker; затем import() fk-palettes.mjs?v=0.9.20; затем JSZip 3.10.1 с CDN. Import map в app.html нет: версии записаны в самих импортах.

fk-app.js подгружает динамически (версия в строке импорта):

| Модуль | Версия в импорте |
|---|---|
| fk-pack-list.mjs | 0.9.16-d02-list |
| fk-pack-textures.mjs | 0.9.16-d02-textures |
| fk-pack-import.mjs | 0.9.39-import-validate |
| fk-pack-form.mjs | 0.9.32-i01-form |
| fk-pack-clear.mjs | 0.9.31-d02-clear |
| fk-pack-recovery-host.mjs | 0.9.35-d02-host |
| fk-editor-save.mjs | 0.9.17-d02-editor-save |
| fk-backup-host.mjs | 0.9.16-d02-delete |
| fk-pack-writer.mjs | 0.9.34-d02-writer |
| fk-pack-commits.mjs | 0.9.35-d02-commits |

Внутри модулей: fk-pack-writer → fk-pack-data (?v=0.9.28); fk-backup-host → fk-backup-store (?v=0.9.16) и fk-backups (?v=0.9.16-d02-restore); fk-pack-recovery-host → fk-pack-recovery (?v=0.9.35-d02-recovery). Других статических импортов вида from './fk-...' в корне не найдено (поиск кода, всего четыре файла); остальные fk-pack-* целиком не читались (?).

fk-pack-writer.mjs подключён (импорт в fk-app.js); комментарий «not yet connected» в его шапке устарел.

