# Целевая структура репозитория — проект 2, 2026-12-01

Статус: проект; применены пакеты 1 (builder/, 0f09480), 2 (catalog/, 9bdd647), 3a (preview/, a0c509b), 3b (preview/, f38b545 и d34cb5b) , 4 (shared/, 74195e9), 5a (editor/, 47d8858), 6 (app/, e15ad04) 7a-1 (tests/, c533504) и 7b (scripts/, a68e11f и d00dd22), 2026-12-02; остальные пакеты не начаты. Раскладка больших тематических файлов согласована владельцем в чате; состав каждого файла проверяется в начале своего пакета. «≈» — оценка по прочитанному коду, точные байты будут после переноса. Зависимости — docs/import-map.md.

## Принципы

1. Папка — подсистема целиком; внутри 2–10 больших файлов, каждый — одна тема. Цель до 22000 байт, жёсткий предел 25000 (строго меньше). Мелких файлов не оставлять: маленький модуль уходит в файл той подсистемы, которая его использует.
2. Без префикса fk-: имя папки уже называет подсистему.
3. Тип файла сохраняется. Классические скрипты (.js, window.FK*) не склеивать с ES-модулями (.mjs).
4. Рост. Файл до 23000 байт делится по теме до следующей правки в нём; делить по логике, не по байтам. Автоматическая проверка порога в validate — только после отдельного согласования.
5. Один builder, каталог — данные, поиск, адресация. Хранилище и пиксельная логика не в UI.
6. Тесты: tests/<папка>/<имя файла кода>.test.mjs, утверждения не ослаблять, имена экспортов сохранять (меняются только пути).
7. Перенос без смены логики; разрезание и перестановка кусков — отдельным коммитом; старый путь удаляется в том же пакете; import-graph.test зелёный.
8. В шапке каждого большого файла одна строка: название и ссылка на docs/index.md. Оглавления внутри файлов не нужны: навигация живёт в docs/index.md и в README папки (1–2 КБ).

Было (по листингу 2026-12-01): корень 49 (39 код, 8 CSS, 2 HTML), catalog/ 25, catalog/rules/ 21, models/ 49; tools/ — 139 по прежней записи, не пересчитывалось. Станет: около 45 файлов кода + 2 HTML, около 38 тестовых файлов, 5 скриптов.

## Дерево

```
/  index.html  app.html  README.md
app/      оболочка: паки, бэкапы, восстановление, настройки, мост к редактору
editor/    редактор: ядро, 3D, холст, рисование, панели, карточки, сессия, палитры
shared/   общее: тексты, меню, палитры, журнал и справка, стили, версия
preview/  что и как показывать для выбранного блока и состояния
builder/  построитель моделей: вся геометрия
catalog/  данные каталога: сборка, поиск, правила
data/     готовые данные каталога (как есть)
scripts/  сборка и аудит каталога, validate
tests/    тесты по папкам кода + tests/review (тестовый срез превью для CI)
docs/     навигатор index.md, документация, archive/
```

## builder/ ← models/ (49 → 8 файлов, 4 темы; сделано в пакете 1)

Весь код построителя 145605 байт; при пределе 25000 нужно минимум 6 файлов, поэтому 2–4 файла на построитель невозможно. Байты в таблице — фактические размеры файлов builder/ после слияния, всего 151312 (исходные файлы давали 145605; разница в основном от заголовков и обёрток разделов, по файлам не разбиралась).

| Тема | Файл | Источники | Байт |
|---|---|---|---|
| Основа | core.mjs | shapes, primitives, planar, materials, textures | 20437 |
| Основа | registry.mjs | registry, library | 9759 |
| Природа | plants.mjs | plants, growth, stems, pitcher, flowerbeds, bamboo, propagule | 20817 |
| Природа | wild.mjs | cave-vines, dripleaf, strands, moss, azalea, potted-azalea, aquatic, liquids, fire, gels | 21183 |
| Предметы | furniture.mjs | barrel, chests, shulker-boxes, beds, doors, signs, banners | 17395 |
| Предметы | creatures.mjs | skulls, dragon-head, piglin-head, copper-golem-statue, dried-ghast, amethyst, sculk | 19138 |
| Предметы | machines.mjs | redstone, mechanisms, tracks, wires, lights, specials | 22969 |
| Предметы | workshop.mjs | workshop, fixtures, fittings, metals, structures | 19614 |

Связи: все семейства → core (shapes); amethyst (creatures) → planar (core); specials (machines) → fire (wild); skulls → piglin-head, dragon-head внутри creatures; registry → все фабрики и catalog/build, policy, rules-identity. machines.mjs (22969) выше цели 22000: первый кандидат на деление (механика отдельно, спецблоки отдельно). Питчер остаётся в plants.mjs; состояние pod/stage — в preview/controls-families.mjs. registry.mjs совмещает createModelRegistry и library (границу компилятора): тесты, которым нужен только реестр, теперь загружают все фабрики. Вынести createModelRegistry (3144 байта) в core.mjs — решение отдельным коммитом.

Как выполнено — см. docs/refactor-log.md, раздел «пакет 1, коммит 0f09480».

## catalog/ (29 из 46 файлов → 6; сделано в пакете 2)

| Файл | Источники | Байт |
|---|---|---|
| build.mjs | compile, identity, items, load | 14954 |
| lookup.mjs | access, resources, states | 17717 |
| policy.mjs | model-policy, rules/models, rules/material-families | 18040 |
| rules-sources.mjs | rules: banner, bed, bell, chest, conduit, copper-golem, decorated-pot, shulker, sign, skull -sources | 19487 |
| rules-parts.mjs | rules: parts, aquatic-parts, pitcher-parts, utility-parts, shared | 18695 |
| rules-identity.mjs | rules: forms, icons, duplicates, dependencies | 13104 |
| loader.js | fk-catalog-data.js (классический; пакет 6, пути внутри стали относительными от catalog/) | 2543 |

shared.mjs (только константы) входит в rules-parts, а не в rules-identity: иначе получается цикл rules-identity → lookup → rules-parts → rules-identity. loader.js (бывший fk-catalog-data.js) жёстко задаёт пути ./build.mjs, ../builder/registry.mjs, ./lookup.mjs и ../preview/resolver.mjs: при переносе этих файлов менять пути одновременно. audit.mjs уходит в scripts/, catalog-audit.json — в data/. Каталог не содержит логики геометрии. Цепочка attach*Source в compile — кандидат на таблицу регистрации отдельным коммитом после переноса.

Как выполнено — см. docs/refactor-log.md, раздел «пакет 2, коммит 9bdd647».

## preview/ (продукт → 10 файлов; сделаны части 3a и 3b)

| Файл | Источники | Байт |
|---|---|---|
| resolver.mjs | catalog/preview | 20019 |
| variants.mjs | leaf-preview, sign-preview, fruit-stem-preview, fruit-stem-selection, budding-amethyst-selection | 14227 |
| runtime.mjs | prepared-preview, preview-images, vanilla-images | 14124 |
| banner.mjs | banner-controls, banner-preview | 13791 |
| controls-core.mjs | preview-controls: createPreviewControls (previewFields, previewControlSpec, previewControlSelection, previewTextureField) | 10499 |
| controls-families.mjs | константы и проверки по семействам: кубы с индексом, хорус, грибы, снег, пахота, какао, лозы, мох, механизмы, рельсы, горшок + cauldron-controls, pitcher-controls | 18325 |
| labels-families.mjs | списки цветов, шерсти, дерева, декора, свечей из preview-config | 9567 |
| labels-cards.mjs | CARDS из preview-text (названия карточек, EN/RU) | 12987 |
| labels-ui.mjs | CONTROLS и createPreviewText из preview-text + сборка TEXT из preview-config | 9821 |
| review-ids.mjs | REVIEW_IDS из preview-config (временно; уйдёт в tests/review/), реэкспортирует TEXT | 3915 |

Редактор берёт из preview-config только TEXT; REVIEW_IDS и три preview-*-data вместе с preview.mjs (14663) — только тестовый срез для CI. Перенесены в tests/review/ (5 файлов, пакет 7a-3, 08859fc) и не считаются продуктом. REVIEW_IDS лежит в tests/review/review-ids.mjs; списки теперь экспортируются из labels-families.mjs. Таблица регистрации «семейство → поля, состояние, подписи» вместо цепочек if — отдельным коммитом после.

Как выполнено — см. docs/refactor-log.md, раздел «часть 3a, коммит a0c509b».

Как выполнено — см. docs/refactor-log.md, раздел «часть 3b, коммиты f38b545 и d34cb5b».

## shared/ (→ 4 файла; сделан в пакете 4)

| Файл | Источники | Байт |
|---|---|---|
| i18n.js | fk-i18n | 21268 |
| base.js | fk-log, fk-menu, fk-model-state (классический скрипт, три раздела) | 16612 |
| palettes.mjs | fk-palettes | 13185 |
| styles.css | fk-base (первым из-за @import), fk-menu, fk-model-state (css) | 9680 |
| (отложено) version.js | единый источник версии: новый код, не перенос; решение после пакета 7 | — |

Как выполнено — см. docs/refactor-log.md, раздел «пакет 4, коммит 74195e9».

## editor/ (→ 7 файлов кода + CSS; сделана часть 5a)

| Файл | Источники | Байт |
|---|---|---|
| core.js | fk-core (перенос без изменений; разрезание — пакет 5b) | 24965 |
| view.js | fk-view (перенос; вырастет, когда из ядра выйдут сцена и воспроизведение) | 5854 |
| canvas.js | fk-pixel-grid, fk-png-viewport (история правок и размер холста из fk-core — пакет 5b) | 11715 |
| (5b) draw.js | из fk-tools: кисть, линия, заливка, замена цвета, повороты, математика цвета | ≈8000 |
| tools.js | fk-tools (перенос без изменений; в пакете 5b панели и кнопки останутся здесь, рисование уйдёт в draw.js) | 23414 |
| panels.js | fk-grid, fk-help (вместо cards.js: сетка карточек и справка) | 12409 |
| session.mjs | catalog/editor-selection, editor-resource-usage, editor-comparison, editor-comparison-controls | 21720 |
| palettes.mjs | fk-editor-palettes | 8486 |
| editor.css | fk-png-viewport.css, fk-editor-palettes.css | 4055 |

fk-core.js после переноса 24965 байт — запас 35. Перенос как есть сделан (пакет 5a); дальше отдельным пакетом 5b разрезание по швам (сцена и воспроизведение, история и размер, выбор и каталог) с общим объектом состояния вместо замыкания. fk-tools.js 23329 делится на draw/tools по тому же принципу. Тест view-alpha читает fk-view.js по пути — менять вручную.

Как выполнено — см. docs/refactor-log.md, раздел «пакет 5a, коммит 47d8858».

## app/ (→ 7 файлов кода + CSS; сделан в пакете 6)

| Файл | Источники | Байт |
|---|---|---|
| shell.js | fk-app (перенос без изменений; разрезание — отдельным решением) | 22965 |
| settings.js | fk-settings-picker (выбор темы и языка) | 3925 |
| editor-bridge.js | fk-editor | 7335 |
| packs-storage.mjs | fk-pack-data, fk-pack-commits, fk-pack-writer, fk-pack-clear, fk-pack-import, fk-editor-save | 14198 |
| packs-screens.mjs | fk-pack-list, fk-pack-form, fk-pack-textures | 15341 |
| packs-recovery.mjs | fk-pack-recovery, fk-pack-recovery-host | 8547 |
| backups.mjs | fk-backup-store, fk-backups, fk-backup-host | 18531 |
| app.css | fk-style (пакет 4), fk-pack-actions, fk-pack-recovery (css) | 5938 |

Раскладка отличается от плана: fk-app целиком стал shell.js (логика не менялась), поэтому в settings.js только fk-settings-picker, а shell.js 22965 — запас 2035; делить по теме до следующей правки в нём. Группы .mjs не импортируют друг друга, циклов нет. Десять динамических импортов shell.js ведут на четыре файла с общей версией ?v=0.9.40-p6. Классические скрипты с элементами своего документа (settings.js, editor-bridge.js) остаются в app/.

Как выполнено — см. docs/refactor-log.md, раздел «пакет 6, коммит e15ad04».

## scripts/ и tests/ (сделаны шаги 7a-1, 7a-3 и 7b)

tests/review/ (7a-3, 08859fc): preview.mjs, preview-leaf-data.mjs, preview-stone-data.mjs, preview-wood-data.mjs и review-ids.mjs — тестовый срез для CI, не продукт. Файлы в корне и в preview/ больше не лежат.

scripts/ (7b, a68e11f и d00dd22): 9 скриптов один к одному, без склейки: validate.mjs, model-coverage.mjs, ci-banner.mjs, ci-preview-slice.mjs (скрипт задания preview-slice, вынесен из validate.yml), audit.mjs (из catalog/), audit-catalog-source.mjs, catalog-audit.mjs, build-catalog-candidate.mjs, prepare-catalog-inputs.mjs. data/catalog-audit.json. Склейка в catalog-build.mjs (build-catalog-candidate + prepare-catalog-inputs, ≈12300) и catalog-audit.mjs (audit + audit-catalog-source + catalog-audit, ≈12500) — шаг 7b-3, по отдельному решению: у скриптов есть main() и проверка точки входа.

tests/ (7a-1, c533504): 129 тестов и 2 помощника перенесены из tools/ один к одному, без смены логики. Папка выбрана по подсистеме, на которую тест ссылается чаще всего: builder 36, catalog 50, preview 26, app 5, shared 4, editor 1, repo 7 (без ссылок на подсистемы: import-graph, curation и др.), helpers 2 (compiled-model-fixture, three-mock). validate.mjs берёт tests/*.test.mjs; import-graph.test не сканирует tests/. Раскладка временная: часть тестов лежит не в «своей» папке по смыслу (view-alpha в builder, model-library в preview); склейка ≈139 → ≈38 по подсистемам — шаг 7a-2, отдельным решением. tests/review/ (тестовый срез превью: preview.mjs в корне, preview-*-data) переносится в 7a-2 или 7b.

validate.yml: 2064 байта после выноса скрипта preview-slice в scripts/ci-preview-slice.mjs (20173 байта, логика не менялась); в 7a-1 было 24976 при пределе 25000.

Как выполнено — см. docs/refactor-log.md, раздел «пакет 7a-1, коммит c533504».

Как выполнено — см. docs/refactor-log.md, раздел «пакет 7b, коммиты a68e11f и d00dd22».

## Документация

Последним пакетом вся документация переносится в docs/ и переписывается с новыми названиями файлов. docs/index.md — один навигатор (4–6 КБ): таблица «что ищешь → файл → раздел». В каждой папке кода — README на 1–2 КБ. audit-*, d02-handoff, fix-progress, handoff-unified-cards, continuation — в docs/archive/ без правки содержимого. ARCHITECTURE переносится после рефакторинга, старый файл не удалять до этого (как в CONTEXT).

## Порядок и проверки

Порядок пакетов — в TODO. Перед каждым пакетом: прочитать его файлы целиком, сверить состав, проверить, где какой файл загружается (HTML, import map, ?v=, loader.js, validate.yml), записать новые имена в import-graph.test. После пакета: Validate зелёный, saved diff, размеры меньше 25000.
