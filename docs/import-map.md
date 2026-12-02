# Карта зависимостей — 2026-12-02 (пакет 0, обновлено после пакетов 1–5a)

Код: main 47d8858 (после пакетов 1–5a: models/ заменён на builder/, превью-файлы собраны в preview/, catalog/ и catalog/rules/ собраны в 6 файлов). Разделы 1–4 описывают состояние до пакета 1; названия models/*, catalog/<файл> и catalog/rules/* в них исторические, соответствие старых и новых имён — в разделе 0. Составлено чтением файлов и поиском кода через GitHub; тесты и Validate ассистент не запускал и результатов не видел. Зелёный Validate и проверка питчера — со слов владельца. Знак «?» — не прочитано, не проверено.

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

## 1. Что грузит app.html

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

## 2. Что грузит index.html (редактор в iframe)

CSS: fk-base, fk-menu, fk-model-state, fk-png-viewport (0.9.17), fk-editor-palettes (0.9.22).

Классические скрипты по порядку: fk-log, fk-i18n (0.9.19-p10), Three r128 (CDN), fk-catalog-data, fk-view (0.9.24), fk-menu (0.9.17-u04), fk-model-state (0.9.26), fk-core (0.9.29-p10), fk-png-viewport (0.9.19-p05), fk-pixel-grid, fk-tools (0.9.26-p07), fk-grid (0.9.34), fk-help.

Import map (до пакета 1 — 16 записей, сейчас 13): catalog/editor-resource-usage, preview-controls, catalog/load, catalog/access, catalog/preview, models/library, catalog/prepared-preview, catalog/rules/skull-sources, models/azalea, copper-golem-statue, lights, materials, moss, piglin-head, planar, registry и fk-editor-palettes (ключ ?v=0.9.21 → значение ?v=0.9.22). Это не весь граф импортов.

fk-core.js загружает динамически (десять импортов при старте): catalog/editor-selection, FKCatalogData.loadCompiled (fk-catalog-data.js), preview-controls, preview-config (берёт TEXT), preview-images, catalog/editor-resource-usage, catalog/rules/icons, catalog/editor-comparison (?v=0.9.14), catalog/editor-comparison-controls (?v=0.9.14), catalog/vanilla-images (?v=0.9.26); позже по требованию catalog/banner-preview. fk-tools.js загружает fk-editor-palettes.mjs?v=0.9.21, тот — fk-palettes.mjs?v=0.9.20.

fk-catalog-data.js (классический загрузчик) динамически импортирует жёсткими путями ./catalog/load.mjs (assembleChunks), ./builder/registry.mjs (compileModelCatalog; до пакета 1 — ./models/library.mjs), ./catalog/access.mjs, ./catalog/preview.mjs. При переносе в пакетах 1–3 эти четыре пути менять одновременно.

## 3. Цепочки модулей (проверено поиском кода и чтением)

- preview-controls → catalog/leaf-preview, sign-preview, cauldron-controls, banner-controls, pitcher-controls. banner-controls → rules/banner-sources и banner-preview; banner-preview → rules/banner-sources.
- preview-config → preview-text (createPreviewText). Экспортирует только REVIEW_IDS и TEXT; списки цветов, шерсти, дерева, декора внутри — const без export. TEXT строится из этих списков (продукт), REVIEW_IDS — из них же (тестовое представление).
- preview.mjs (корень, тестовый срез) → models/library, preview-controls, preview-config, preview-stone-data, preview-wood-data, preview-leaf-data. Редактор его не импортирует.
- models/library → все 42 фабрики models/* и catalog/compile, catalog/model-policy, catalog/rules/dependencies, catalog/rules/material-families. Есть связь builder → catalog. models/registry.mjs сам ничего не импортирует (createModelRegistry); его берут library и три теста (model-registry, gel-models, piglin-depth-policy).
- models → shapes (composeShape, requireRoles) импортируют 35 из 49 файлов: gels, wires, stems, skulls, tracks, azalea, barrel, metals, liquids, aquatic, pitcher, moss, dripleaf, flowerbeds, cave-vines, banners, chests, dried-ghast, piglin-head, shulker-boxes, strands, propagule, growth, sculk, dragon-head, bamboo, fittings, mechanisms, specials, structures, redstone, fixtures, workshop, plants, copper-golem-statue. Между семействами есть только такие связи: skulls → piglin-head, dragon-head; amethyst → planar; specials → fire.
- Другие 14 файлов shapes не импортируют: primitives, planar, materials, textures, registry, lights, doors, beds, signs, potted-azalea, fire, shapes, amethyst (только planar), library. Тела этих файлов (кроме registry, library, amethyst) целиком не читались, внутренних импортов поиском у них не найдено (?).
- catalog/compile → все десять rules/*-sources: bed, sign, chest, shulker, banner, copper-golem, skull, decorated-pot, conduit, bell; нужный attach* выбирается цепочкой тернарных условий по assignment.model (кандидат на таблицу регистрации после переноса). bed-sources умеет также импорт из rules/icons (BED_COLORS) — единственная связь внутри *-sources.
- catalog/preview → access, leaf-preview, prepared-preview, fruit-stem-selection, budding-amethyst-selection. fruit-stem-selection → access, fruit-stem-preview. prepared-preview → models/materials, models/textures, banner-preview (связь catalog → builder).
- catalog/resources → rules/parts → pitcher-parts, utility-parts, aquatic-parts. pitcher-parts, utility-parts, rules/dependencies → rules/shared (только константы). dependencies → ../resources. identity, items → resources. budding-amethyst-selection → rules/shared. model-policy → rules/models → rules/duplicates. audit → resources, rules/dependencies.
- Статических относительных импортов (поиск from './) не найдено в catalog/: access, load, states, vanilla-images, editor-selection, editor-resource-usage, editor-comparison(-controls), leaf-preview, sign-preview, cauldron-controls, pitcher-controls, fruit-stem-preview, а также rules/forms, icons, duplicates, material-families, всех *-sources кроме bed. Динамические import() в catalog/ не искались отдельно.
- tools/model-coverage → catalog/load, model-policy, audit, models/library. tools/compiled-model-fixture → model-coverage, models/library, catalog/access, catalog/preview, preview-controls.

## 4. Риски переноса

1. Цикл при слиянии rules: dependencies → resources → rules/parts → shared. Если shared попадёт в тот же файл, что dependencies, получится rules-identity → lookup → rules-parts → rules-identity. Решение: shared входит в rules-parts.
2. tools/validate.mjs берёт тесты только по условию tools/*.test.mjs. После переноса тестов условие меняется в том же коммите, число запущенных тестов сверяется до и после.
3. Размер <25000 проверяется для .js .mjs .css .html .md .json .yml, включая data/ и docs/.
4. Около 60 тестов импортируют models/* по отдельности, плюс tools/compiled-model-fixture и model-coverage; при слиянии меняются только пути, имена экспортов сохраняются. Тесты, которые берут только createModelRegistry (model-registry, gel-models, piglin-depth-policy), после слияния registry+library будут загружать все фабрики; если это нежелательно, createModelRegistry (3144 байта) можно оставить в core.mjs.
5. view-alpha.test читает ../fk-view.js через readFileSync/vm: import-graph.test такую ссылку не видит, путь менять вручную.
6. validate.yml жёстко держит пути: tools/validate.mjs, tools/model-coverage.mjs, ./preview.mjs, ./catalog/preview.mjs, tools/ci-banner.mjs, data/catalog-candidate. Менять вместе с пакетами 2, 3, 7.
7. import-graph.test не сканирует tools/ и docs/. После переноса решить, какие папки сканировать. Динамические import() с версиями тест разбирает только в форме import('...').
8. Решено в пакете 3b: TEXT лежит в preview/labels-ui.mjs, REVIEW_IDS — в preview/review-ids.mjs (реэкспортирует TEXT), списки — в preview/labels-families.mjs и экспортируются.
9. Версии ?v= вписаны в строки импортов в fk-app.js, fk-tools.js, fk-core.js, fk-pack-*, fk-backup-host, fk-editor-palettes. При слиянии править вручную до появления единого источника версии.
10. fk-catalog-data.js жёстко задаёт пути catalog/load, models/library, catalog/access, catalog/preview (см. раздел 2). Именно он собирает каталог для редактора, поэтому ошибка в этих путях сломает загрузку каталога без падения import-graph.test.
11. Версии при слиянии: у файлов, чьё содержимое изменилось при прежнем адресе (fk-catalog-data.js, catalog/prepared-preview.mjs), версии ?v= подняты вручную до 0.9.17-b1; скрипт слияния этого не делал. Фильтры путей в workflow (catalog-candidate.yml: builder/**) тоже правятся вручную: скрипт их только показывает.
12. После пакета 2 у четырёх файлов catalog/ (banner-controls, banner-preview, budding-amethyst-selection, fruit-stem-selection) содержимое изменилось при прежнем адресе, а версии ?v= для них нигде не заданы: старая копия в кэше браузера может жить до срока кэширования Pages (порядка десяти минут). Перед следующими пакетами искать такие файлы и поднимать версию там, где она есть.
13. Встроенные скрипты workflow (validate.yml, catalog-candidate.yml) запускаются из корня репозитория: пути в них относятся к корню, а не к файлу workflow, поэтому скрипт слияния их только показывает. Правятся вручную и проверяются только в CI (задача preview-slice), локальный validate их не запускает.
14. preview/review-ids.mjs реэкспортирует TEXT из labels-ui.mjs: импорты, где вместе нужны REVIEW_IDS и TEXT, идут в один файл. При переносе в tests/review/ сохранить реэкспорт или развести импорты тестов.
15. Классические скрипты можно склеивать только после чтения их побочных эффектов при загрузке: fk-settings-picker.js (кнопки #sTheme, #sLang) и fk-help.js (window.FKAPI) падают в документе без своих элементов, поэтому остаются с их документом (app/ и editor/). Тесты menu-dialog, menu-history, model-state-ui читают shared/base.js по пути; перед переносом fk-help и fk-settings-picker искать такие чтения.
16. import-graph.test требует, чтобы ключ import map с ?v= встречался буквально в тексте какого-нибудь источника. При переносе файла, который импортирует версионированный ключ, писать спецификатор в форме, содержащей ключ как подстроку (например ../editor/palettes.mjs?v=0.9.21, а не ./palettes.mjs?v=0.9.21): относительный спецификатор из подпапки разрешается от адреса скрипта, ключ import map — от документа, адрес получается один.

## 5. Не прочитано

fk-editor.js, fk-i18n.js (прочитаны только загрузка и ссылки), fk-tools.js (только начало и импорты); fk-pack-list/textures/import/form/clear/commits/data/recovery, fk-backups, fk-backup-store, fk-editor-save (целиком); preview-text, preview-images, preview-*-data; тела большинства models/*, catalog/* и rules/* (читались только импорты); tools/*.test.mjs, кроме перечисленных. Файлы, относящиеся к пакетам 4–6, читаются целиком в начале своего пакета, как записано в docs/structure.md.
