# Целевая структура репозитория — проект, 2026-12-01

Статус: проект для согласования, ничего не применено. Состав сгруппирован по именам и размерам файлов; содержимое каждого проверяется в начале своего пакета (знак «?» — состав неочевиден).

## Принципы

1. Папка — подсистема целиком. Внутри одна тема — один файл. Цель до 22000 байт, жёсткий предел 25000 (строго меньше).
2. Без префикса fk-: имя папки уже называет подсистему.
3. Тип файла сохраняется. Классические скрипты (.js, window.FK*) не склеивать с ES-модулями (.mjs); объединять внутри типа.
4. Файл у границы лимита не растёт: fk-core.js, fk-app.js, fk-tools.js, preview-text.mjs остаются отдельными.
5. Один builder, каталог — данные, поиск, адресация. Хранилище и пиксельная логика не в UI.
6. Тесты: tests/<папка>/<имя файла кода>.test.mjs, утверждения не ослаблять.
7. Перенос без смены логики; старый путь удаляется в том же пакете; import-graph.test зелёный.

Было: 149 файлов кода (49 в корне, 28 в catalog/, 23 в catalog/rules/, 49 в models/) и 139 файлов в tools/. Станет: 53 файла кода (включая 2 HTML), около 38 тестовых файлов, 5 скриптов.

## Дерево

```
/  index.html  app.html  README.md  (документы позже в docs/)
app/      оболочка: паки, бэкапы, восстановление, мост к редактору, справка
editor/   редактор: ядро, инструменты, холст, карточки, 3D-вид, сессия, палитры
shared/   общее для оболочки и редактора: тексты, меню, палитры, стили, версия
preview/  что и как показывается для выбранного блока и состояния
builder/  построитель моделей: вся геометрия
catalog/  данные каталога: сборка, поиск, правила
data/     готовые данные каталога (как есть)
scripts/  сборка и аудит каталога, validate
tests/    тесты по папкам кода
docs/     документация
```

## builder/ ← models/ (49 → 12)

| Файл | Источники | Байт |
|---|---|---|
| core-shapes.mjs | shapes, primitives, planar | 11943 |
| core-materials.mjs | materials, textures | 7608 |
| registry.mjs | registry, library ? | 10288 |
| flora-crops.mjs | plants, growth, stems, pitcher, flowerbeds, bamboo, propagule | 20005 |
| flora-vines.mjs | cave-vines, dripleaf, strands, moss, azalea, potted-azalea | 12978 |
| nature.mjs | aquatic, liquids, fire, gels, amethyst, sculk | 10820 |
| furniture.mjs | barrel, chests, shulker-boxes, beds, doors, signs, banners | 16435 |
| heads.mjs | skulls, dragon-head, piglin-head, copper-golem-statue | 12287 |
| mechanics.mjs | redstone, mechanisms, tracks, wires, lights | 14163 |
| workshop.mjs | workshop, fixtures, fittings, metals ? | 14953 |
| special.mjs | specials ?, structures, dried-ghast | 14125 |

Питчер остаётся в flora-crops.mjs; состояние pod/stage — в preview/controls-flora.mjs.

## catalog/ (51 → 8)

| Файл | Источники | Байт |
|---|---|---|
| build.mjs | compile, identity, items, load | 14885 |
| lookup.mjs | access, resources, states | 16942 |
| policy.mjs | model-policy | 7455 |
| rules-sources.mjs | rules: banner, bed, bell, chest, conduit, copper-golem, decorated-pot, shulker, sign, skull -sources | 17371 |
| rules-parts.mjs | rules: parts, aquatic-parts, pitcher-parts, utility-parts | 17308 |
| rules-identity.mjs | rules: forms, icons, duplicates, dependencies, shared | 12777 |
| rules-materials.mjs | rules: material-families, models | 9958 |
| loader.js | fk-catalog-data.js (классический) | 2443 |

audit.mjs и catalog-audit.json уходят в scripts/ и data/. Каталог не содержит логики геометрии.

## preview/ (23 файла → 12)

| Файл | Источники | Байт |
|---|---|---|
| index.mjs | preview.mjs | 14663 |
| resolver.mjs | catalog/preview | 20053 |
| instances.mjs | catalog/prepared-preview | 5780 |
| images.mjs | preview-images, catalog/vanilla-images | 7656 |
| config.mjs | preview-config | 13524 |
| labels.mjs | preview-text | 22006 |
| block-groups.mjs | preview-leaf-data, preview-stone-data, preview-wood-data ? | 14774 |
| controls-core.mjs | каркас preview-controls: схема, подписи, выбор | ≈6000 |
| controls-flora.mjs | питчер, какао, лозы, азалия, мох, снег, пашня, грибы, хорус, стадии; fruit-stem-*, budding-amethyst-selection | ≈16000 |
| controls-blocks.mjs | кубы с индексом, улей, свеча, листва, таблички, котёл, горшок | ≈14000 |
| controls-banner.mjs | banner-controls, banner-preview | 13257 |
| controls-mechanics.mjs | поршень, повторитель, компаратор, рельсы, громоотвод, воронка | ≈5000 |

Первый шаг — перенос as is (preview-controls.mjs делится по блокам). Таблица регистрации «семейство → поля, состояние, подписи» вместо цепочек if — отдельным коммитом после.

## shared/ (14 → 5)

| Файл | Источники | Байт |
|---|---|---|
| i18n.js | fk-i18n | 21268 |
| menu.js | fk-menu, fk-model-state, fk-settings-picker | 17064 |
| palettes.mjs | fk-palettes | 13185 |
| styles.css | fk-base, fk-style, fk-menu, fk-model-state (css) | 14274 |
| version.js | единый источник версии, новый | малый |

## editor/ (13 → 8)

| Файл | Источники | Байт |
|---|---|---|
| core.js | fk-core | 24963 |
| tools.js | fk-tools | 23329 |
| canvas.js | fk-pixel-grid, fk-png-viewport | 11542 |
| cards.js | fk-grid ? | 9056 |
| view.js | fk-view | 5765 |
| session.mjs | catalog/editor-selection, editor-resource-usage, editor-comparison, editor-comparison-controls | 21370 |
| palettes.mjs | fk-editor-palettes | 8399 |
| editor.css | fk-png-viewport.css, fk-editor-palettes.css | 3872 |

## app/ (22 → 8)

| Файл | Источники | Байт |
|---|---|---|
| shell.js | fk-app | 22974 |
| editor-bridge.js | fk-editor | 7248 |
| packs-storage.mjs | pack-data, pack-commits, pack-writer, pack-clear, pack-import, editor-save | 13400 |
| packs-screens.mjs | pack-list, pack-form, pack-textures | 14894 |
| packs-recovery.mjs | pack-recovery, pack-recovery-host | 8261 |
| backups.mjs | backup-store, backup-host, backups | 18129 |
| support.js | fk-help, fk-log | 6321 |
| app.css | pack-actions, pack-recovery (css) | 1062 |

## scripts/ и tests/

scripts/: validate.mjs; catalog-build.mjs (build-catalog-candidate, prepare-catalog-inputs, 12299); catalog-audit.mjs (audit, audit-catalog-source, catalog-audit, 12545); model-coverage.mjs; ci-banner.mjs. data/catalog-audit.json. tests/helpers.mjs (three-mock, compiled-model-fixture). Тестовые файлы по папкам кода: ≈139 → ≈38 (всего 748 КБ).

## Порядок и проверки

Порядок пакетов — в TODO. Перед каждым пакетом: прочитать его файлы целиком, сверить состав, проверить, где какой файл загружается (HTML, import map, ?v=), записать новые имена в import-graph.test. После пакета: Validate зелёный, saved diff, размеры меньше 25000. Документы переносятся в docs/ последним пакетом; audit-*, d02-handoff, fix-progress, handoff-unified-cards, continuation — в docs/archive/ без правки содержимого.
