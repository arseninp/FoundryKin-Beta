# Карта зависимостей — 2026-12-01 (пакет 0, черновик 3)

Код: main 7a91c8f (код как на d1169f7). Составлено чтением файлов и поиском кода через GitHub; тесты и Validate ассистент не запускал и результатов не видел. Зелёный Validate и проверка питчера — со слов владельца. Знак «?» — не прочитано, не проверено.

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

Import map (16 записей): catalog/editor-resource-usage, preview-controls, catalog/load, catalog/access, catalog/preview, models/library, catalog/prepared-preview, catalog/rules/skull-sources, models/azalea, copper-golem-statue, lights, materials, moss, piglin-head, planar, registry и fk-editor-palettes (ключ ?v=0.9.21 → значение ?v=0.9.22). Это не весь граф импортов.

fk-core.js загружает динамически (десять импортов при старте): catalog/editor-selection, FKCatalogData.loadCompiled (fk-catalog-data.js), preview-controls, preview-config (берёт TEXT), preview-images, catalog/editor-resource-usage, catalog/rules/icons, catalog/editor-comparison (?v=0.9.14), catalog/editor-comparison-controls (?v=0.9.14), catalog/vanilla-images (?v=0.9.26); позже по требованию catalog/banner-preview. fk-tools.js загружает fk-editor-palettes.mjs?v=0.9.21, тот — fk-palettes.mjs?v=0.9.20.

fk-catalog-data.js (классический загрузчик) динамически импортирует жёсткими путями ./catalog/load.mjs (assembleChunks), ./models/library.mjs (compileModelCatalog), ./catalog/access.mjs, ./catalog/preview.mjs. При переносе в пакетах 1–3 эти четыре пути менять одновременно.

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
8. preview-config.mjs содержит и TEXT (его берёт редактор), и REVIEW_IDS (тестовое). Перед переносом разделить; списки, из которых строятся оба, сейчас не экспортируются.
9. Версии ?v= вписаны в строки импортов в fk-app.js, fk-tools.js, fk-core.js, fk-pack-*, fk-backup-host, fk-editor-palettes. При слиянии править вручную до появления единого источника версии.
10. fk-catalog-data.js жёстко задаёт пути catalog/load, models/library, catalog/access, catalog/preview (см. раздел 2). Именно он собирает каталог для редактора, поэтому ошибка в этих путях сломает загрузку каталога без падения import-graph.test.

## 5. Не прочитано

fk-editor.js, fk-grid.js, fk-view.js, fk-model-state.js, fk-menu.js, fk-help.js, fk-log.js, fk-i18n.js, fk-settings-picker.js; fk-pack-list/textures/import/form/clear/commits/data/recovery, fk-backups, fk-backup-store, fk-editor-save (целиком); preview-text, preview-images, preview-*-data; тела большинства models/*, catalog/* и rules/* (читались только импорты); tools/*.test.mjs, кроме перечисленных. Файлы, относящиеся к пакетам 4–6, читаются целиком в начале своего пакета, как записано в docs/structure.md.
