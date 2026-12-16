# Карта зависимостей — 2026-12-02 (пакет 0, обновлено после пакетов 1–6)

Код: main e15ad04 (после пакетов 1–6: models/ заменён на builder/, превью-файлы собраны в preview/, catalog/ и catalog/rules/ собраны в 6 файлов). Раздел 1 (app.html) описывает состояние после пакета 6; разделы 2–4 — состояние до пакета 1; названия models/*, catalog/<файл> и catalog/rules/* в них исторические, соответствие старых и новых имён — в docs/import-history.md. Составлено чтением файлов и поиском кода через GitHub; тесты и Validate ассистент не запускал и результатов не видел. Зелёный Validate и проверка питчера — со слов владельца. Знак «?» — не прочитано, не проверено.

## 0. Пакеты 1–6: что куда перенесено

Соответствие старых и новых файлов и изменения загрузки по каждому пакету — docs/import-history.md. Кратко: models/ → builder/ (8 файлов), catalog/ → 6 файлов и loader.js, превью → preview/ (10), общее → shared/ (4), редактор → editor/ (8), оболочка → app/ (8). Объяснения «как выполнено» — docs/refactor-log.md.

## 1. Что грузит app.html (после пакета 6)

CSS: app/app.css?v=0.9.17-p6, shared/styles.css?v=0.9.17-p4.

Классические скрипты по порядку: shared/base.js (0.9.17-p4), shared/i18n.js (0.9.18-p09), app/editor-bridge.js (0.9.29), app/shell.js (0.9.40-p13-p4), app/settings.js (0.9.19); затем import() shared/palettes.mjs?v=0.9.20; затем JSZip 3.10.1 с CDN. Import map в app.html нет: версии записаны в самих импортах.

app/shell.js подгружает динамически десять импортов из четырёх файлов; версия одна на файл, 0.9.40-p6:

| Модуль | Что берёт shell.js |
|---|---|
| packs-screens.mjs | mountPackList, mountPackTextures, mountPackForm |
| packs-storage.mjs | createPackImport, createPackClear, createEditorSave, createPackWriter, createPackCommitter |
| packs-recovery.mjs | createPackRecoveryHost |
| backups.mjs | createPackBackupHost |

Группы друг друга не импортируют: внутренние связи (writer → data, backup-host → store и ui, recovery-host → recovery) слиты в локальные имена. Тест pack-shell-writer подменяет эти четыре файла заглушками по имени файла.

## 2. Что грузит index.html (редактор в iframe)

CSS: fk-base, fk-menu, fk-model-state, fk-png-viewport (0.9.17), fk-editor-palettes (0.9.22).

Классические скрипты по порядку: fk-log, fk-i18n (0.9.19-p10), Three r128 (CDN), fk-catalog-data, fk-view (0.9.24), fk-menu (0.9.17-u04), fk-model-state (0.9.26), fk-core (0.9.29-p10), fk-png-viewport (0.9.19-p05), fk-pixel-grid, fk-tools (0.9.26-p07), fk-grid (0.9.34), fk-help.

Import map (до пакета 1 — 16 записей, сейчас 13): catalog/editor-resource-usage, preview-controls, catalog/load, catalog/access, catalog/preview, models/library, catalog/prepared-preview, catalog/rules/skull-sources, models/azalea, copper-golem-statue, lights, materials, moss, piglin-head, planar, registry и fk-editor-palettes (ключ ?v=0.9.21 → значение ?v=0.9.22). Это не весь граф импортов.

fk-core.js загружает динамически (десять импортов при старте): catalog/editor-selection, FKCatalogData.loadCompiled (fk-catalog-data.js), preview-controls, preview-config (берёт TEXT), preview-images, catalog/editor-resource-usage, catalog/rules/icons, catalog/editor-comparison (?v=0.9.14), catalog/editor-comparison-controls (?v=0.9.14), catalog/vanilla-images (?v=0.9.26); позже по требованию catalog/banner-preview. fk-tools.js загружает fk-editor-palettes.mjs?v=0.9.21, тот — fk-palettes.mjs?v=0.9.20.

fk-catalog-data.js (классический загрузчик) динамически импортирует жёсткими путями ./catalog/load.mjs (assembleChunks), ./builder/registry.mjs (compileModelCatalog; до пакета 1 — ./models/library.mjs), ./catalog/access.mjs, ./catalog/preview.mjs. При переносе в пакетах 1–3 эти четыре пути менять одновременно.

## 3. Цепочки модулей (проверено поиском кода и чтением)

- preview-controls → catalog/leaf-preview, sign-preview, cauldron-controls, banner-controls, pitcher-controls. banner-controls → rules/banner-sources и banner-preview; banner-preview → rules/banner-sources.
- preview-config → preview-text (createPreviewText). Экспортирует только REVIEW_IDS и TEXT; списки цветов, шерсти, дерева, декора внутри — const без export. TEXT строится из этих списков (продукт), REVIEW_IDS — из них же (тестовое представление).
- tests/review/preview.mjs (тестовый срез, с 7a-3) → models/library, preview-controls, preview-config, preview-stone-data, preview-wood-data, preview-leaf-data. Редактор его не импортирует.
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
2. Сделано в 7a-1: validate.mjs берёт тесты по условию tests/*.test.mjs; число запущенных тестов 850 до и после.
3. Размер <25000 проверяется для .js .mjs .css .html .md .json .yml, включая data/ и docs/.
4. Около 60 тестов импортируют models/* по отдельности, плюс tools/compiled-model-fixture и model-coverage; при слиянии меняются только пути, имена экспортов сохраняются. Тесты, которые берут только createModelRegistry (model-registry, gel-models, piglin-depth-policy), после слияния registry+library будут загружать все фабрики; если это нежелательно, createModelRegistry (3144 байта) можно оставить в core.mjs.
5. view-alpha.test читает ../fk-view.js через readFileSync/vm: import-graph.test такую ссылку не видит, путь менять вручную.
6. validate.yml жёстко держит пути: scripts/validate.mjs, scripts/model-coverage.mjs, scripts/ci-preview-slice.mjs, data/catalog-candidate (после 7b); сами импорты preview-slice живут в scripts/ci-preview-slice.mjs. Менять вместе с переносом этих файлов.
7. import-graph.test не сканирует tools/, tests/ и docs/ (tests/ добавлен в 7a-1). Динамические import() с версиями тест разбирает только в форме import('...').
8. Решено в пакете 3b: TEXT лежит в preview/labels-ui.mjs, REVIEW_IDS — в tests/review/review-ids.mjs с 7a-3 (реэкспортирует TEXT), списки — в preview/labels-families.mjs и экспортируются.
9. Версии ?v= вписаны в строки импортов в fk-app.js, fk-tools.js, fk-core.js, fk-pack-*, fk-backup-host, fk-editor-palettes. При слиянии править вручную до появления единого источника версии.
10. fk-catalog-data.js жёстко задаёт пути catalog/load, models/library, catalog/access, catalog/preview (см. раздел 2). Именно он собирает каталог для редактора, поэтому ошибка в этих путях сломает загрузку каталога без падения import-graph.test.
11. Версии при слиянии: у файлов, чьё содержимое изменилось при прежнем адресе (fk-catalog-data.js, catalog/prepared-preview.mjs), версии ?v= подняты вручную до 0.9.17-b1; скрипт слияния этого не делал. Фильтры путей в workflow (catalog-candidate.yml: builder/**) тоже правятся вручную: скрипт их только показывает.
12. После пакета 2 у четырёх файлов catalog/ (banner-controls, banner-preview, budding-amethyst-selection, fruit-stem-selection) содержимое изменилось при прежнем адресе, а версии ?v= для них нигде не заданы: старая копия в кэше браузера может жить до срока кэширования Pages (порядка десяти минут). Перед следующими пакетами искать такие файлы и поднимать версию там, где она есть.
13. Встроенные скрипты workflow (validate.yml, catalog-candidate.yml) запускаются из корня репозитория: пути в них относятся к корню, а не к файлу workflow, поэтому скрипт слияния их только показывает. Правятся вручную и проверяются только в CI (задача preview-slice), локальный validate их не запускает.
14. tests/review/review-ids.mjs реэкспортирует TEXT из labels-ui.mjs: импорты, где вместе нужны REVIEW_IDS и TEXT, идут в один файл. Реэкспорт сохранён при переносе в tests/review/ (7a-3).
15. Классические скрипты можно склеивать только после чтения их побочных эффектов при загрузке: fk-settings-picker.js (кнопки #sTheme, #sLang) и fk-help.js (window.FKAPI) падают в документе без своих элементов, поэтому остаются с их документом (app/ и editor/). Тесты menu-dialog, menu-history, model-state-ui читают shared/base.js по пути; перед переносом fk-help и fk-settings-picker искать такие чтения.
16. import-graph.test требует, чтобы ключ import map с ?v= встречался буквально в тексте какого-нибудь источника. При переносе файла, который импортирует версионированный ключ, писать спецификатор в форме, содержащей ключ как подстроку (например ../editor/palettes.mjs?v=0.9.21, а не ./palettes.mjs?v=0.9.21): относительный спецификатор из подпапки разрешается от адреса скрипта, ключ import map — от документа, адрес получается один.
17. Пакет 6: pack-shell-writer.test подменяет модули по имени файла из import() shell.js; таблица заглушек привязана к четырём групповым файлам, а условие failModule — к packs-storage (отказ затрагивает все пять его экспортов, утверждения теста те же). catalog-data.test и pack-shell-writer.test читают loader.js и shell.js по пути. В тексте i18n (editor.no_fke) осталось имя fk-editor.js: это сообщение пользователю, не ссылка.
18. Пакеты 7a-1 и 7b: validate.yml после выноса скрипта preview-slice занимает 2064 байта (в 7a-1 было 24976 при пределе 25000). Глоб node --test tests/*/*.test.mjs в catalog-audit.yml и catalog-candidate.yml, путь tests/helpers/three-mock.mjs в catalog-candidate.yml проверятся только при запуске этих workflow (Validate их не запускает); то же для путей scripts/audit-catalog-source.mjs, scripts/build-catalog-candidate.mjs и data/catalog-audit.json.

## 5. Не прочитано

fk-editor.js, fk-i18n.js (прочитаны только загрузка и ссылки), fk-tools.js (только начало и импорты); fk-pack-list/textures/import/form/clear/commits/data/recovery, fk-backups, fk-backup-store, fk-editor-save (целиком); preview-text, preview-images, preview-*-data; тела большинства models/*, catalog/* и rules/* (читались только импорты); tools/*.test.mjs, кроме перечисленных. Файлы, относящиеся к пакетам 4–6, читаются целиком в начале своего пакета, как записано в docs/structure.md. Пакет 6 выполнен скриптом слияния: логика файлов не читалась и не менялась, поведение подтверждено тестами и проверкой владельца в браузере.
