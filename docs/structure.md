# Целевая структура репозитория — проект 2, 2026-12-01

Статус: проект; применены пакеты 1 (builder/, 0f09480), 2 (catalog/, 9bdd647), 3a (preview/, a0c509b), 3b (preview/, f38b545 и d34cb5b) и 4 (shared/, 74195e9), 2026-12-02; остальные пакеты не начаты. Раскладка больших тематических файлов согласована владельцем в чате; состав каждого файла проверяется в начале своего пакета. «≈» — оценка по прочитанному коду, точные байты будут после переноса. Зависимости — docs/import-map.md.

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

Как выполнено (пакет 1, коммит 0f09480). Каждый старый файл стал разделом внутри группы: комментарий с исходным именем и блок const {экспорты} = (() => { ... })(); одинаковые имена (Q, FACES, FULL) не конфликтуют, код и комментарии не менялись, имена экспортов прежние. Порядок разделов — по зависимостям внутри группы; связи между группами идут через ./core.mjs, ./wild.mjs и т. д. Пути заменены в 67 файлах (тесты, fk-catalog-data.js, index.html, preview.mjs, catalog/prepared-preview.mjs, tools/model-coverage.mjs, tools/compiled-model-fixture.mjs, фильтр путей в catalog-candidate.yml). Import map в index.html — 13 записей; версии fk-catalog-data.js и catalog/prepared-preview.mjs подняты до 0.9.17-b1. Тестов 850 до и после, все прошли; сайт проверен владельцем в браузере. Тесты остались в tools/. Следом отдельными коммитами: вынести общие константы из разделов и снять обёртки; делить machines.mjs.

## catalog/ (29 из 46 файлов → 6; сделано в пакете 2)

| Файл | Источники | Байт |
|---|---|---|
| build.mjs | compile, identity, items, load | 14954 |
| lookup.mjs | access, resources, states | 17717 |
| policy.mjs | model-policy, rules/models, rules/material-families | 18040 |
| rules-sources.mjs | rules: banner, bed, bell, chest, conduit, copper-golem, decorated-pot, shulker, sign, skull -sources | 19487 |
| rules-parts.mjs | rules: parts, aquatic-parts, pitcher-parts, utility-parts, shared | 18695 |
| rules-identity.mjs | rules: forms, icons, duplicates, dependencies | 13104 |
| loader.js | fk-catalog-data.js (классический) | 2446 |

shared.mjs (только константы) входит в rules-parts, а не в rules-identity: иначе получается цикл rules-identity → lookup → rules-parts → rules-identity. fk-catalog-data.js (будущий loader.js) жёстко задаёт пути к catalog/build.mjs, builder/registry.mjs, catalog/lookup.mjs и catalog/preview.mjs; пока он остаётся в корне, при его переносе менять пути одновременно. audit.mjs уходит в scripts/, catalog-audit.json — в data/. Каталог не содержит логики геометрии. Цепочка attach*Source в compile — кандидат на таблицу регистрации отдельным коммитом после переноса.

Как выполнено (пакет 2, коммит 9bdd647). 29 файлов catalog/ и catalog/rules/ собраны в 6 файлов той же схемой разделов, что в builder/. На месте остались 17 файлов, которые принадлежат пакетам 3 и 5 и scripts/: audit, banner-controls, banner-preview, budding-amethyst-selection, cauldron-controls, editor-comparison, editor-comparison-controls, editor-resource-usage, editor-selection, fruit-stem-preview, fruit-stem-selection, leaf-preview, pitcher-controls, prepared-preview, preview, sign-preview, vanilla-images; папки rules/ больше нет. Связи между группами: build → lookup, rules-sources, rules-identity; lookup → rules-parts; rules-identity → lookup, rules-parts; rules-sources и policy → rules-identity; циклов нет. Пути заменены в 85 файлах (builder/registry.mjs, fk-catalog-data.js, fk-core.js, index.html, тесты, tools/). Тестов 850 до и после; сайт проверен владельцем в браузере.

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

Редактор берёт из preview-config только TEXT; REVIEW_IDS и три preview-*-data вместе с корневым preview.mjs (14663) — только тестовый срез для CI. Они уходят в tests/review/ (≈ 3 файла) и не считаются продуктом. REVIEW_IDS пока лежит в preview/review-ids.mjs (временно, до пакета с тестами); списки теперь экспортируются из labels-families.mjs. Таблица регистрации «семейство → поля, состояние, подписи» вместо цепочек if — отдельным коммитом после.

Как выполнено (часть 3a, коммит a0c509b). resolver.mjs — перенос catalog/preview.mjs без обёртки (20019); variants.mjs, runtime.mjs (с preview-images из корня) и banner.mjs собраны схемой разделов, как в builder/ и catalog/ (14227, 14124, 13791). Связи: resolver → variants, runtime; runtime → banner; циклов нет. После 3a в catalog/ остались 7 файлов: audit, cauldron-controls, editor-comparison, editor-comparison-controls, editor-resource-usage, editor-selection, pitcher-controls. Пути заменены в 43 файлах; в workflow пути правятся вручную (validate.yml, catalog-candidate.yml), фильтр catalog-candidate дополнен preview/**. Тестов 850 до и после; зелёный Validate в CI и сайт — со слов владельца. Часть 3b — ниже.

Как выполнено (часть 3b, коммиты f38b545 и d34cb5b). preview-controls.mjs разрезан: константы и проверки по семействам ушли в controls-families.mjs, оркестраторы остались в controls-core.mjs. Константы переехали из замыкания createPreviewControls на уровень модуля: раньше они создавались при каждом вызове, теперь один раз при загрузке; после создания таблицы не меняются. preview-text.mjs и preview-config.mjs разрезаны по содержанию: labels-cards (CARDS), labels-ui (CONTROLS, createPreviewText, TEXT), labels-families (списки), review-ids (REVIEW_IDS; реэкспортирует TEXT, чтобы тесты, которым нужны оба имени, импортировали один файл). Вместо labels-a/labels-b получилось три файла: так размеры ровнее. cauldron-controls и pitcher-controls слиты в controls-families отдельным коммитом (d34cb5b) обёртками разделов. Связи: controls-core → controls-families, variants, banner; labels-ui → labels-cards, labels-families; review-ids → labels-families, labels-ui; циклов нет. Пути заменены в 29 файлах (разрезание) и 2 файлах (слияние); импорты preview-config разведены по строке: где есть REVIEW_IDS или import * as — в review-ids, где только TEXT — в labels-ui. Из фильтра catalog-candidate.yml убран пункт preview-controls.mjs (preview/** там уже есть). Версия fk-core.js поднята до -p3b, controls-core в import map — до -p3c. Тестов 850 до и после; для разрезания зелёный Validate и сайт — со слов владельца. В catalog/ осталось 5 файлов: audit, editor-comparison, editor-comparison-controls, editor-resource-usage, editor-selection. Не сделано: tests/review/ (корневой preview.mjs, preview-*-data и review-ids) и таблица регистрации переключателей.

## shared/ (→ 4 файла; сделан в пакете 4)

| Файл | Источники | Байт |
|---|---|---|
| i18n.js | fk-i18n | 21268 |
| base.js | fk-log, fk-menu, fk-model-state (классический скрипт, три раздела) | 16612 |
| palettes.mjs | fk-palettes | 13185 |
| styles.css | fk-base (первым из-за @import), fk-menu, fk-model-state (css) | 9680 |
| (отложено) version.js | единый источник версии: новый код, не перенос; решение после пакета 7 | — |

Как выполнено (пакет 4, коммит 74195e9). Состав изменён по чтению файлов: fk-settings-picker.js при загрузке берёт кнопки #sTheme и #sLang, которые есть только в app.html, поэтому не склеивается с общим кодом и уходит в app/ (пакет 6); fk-help.js при загрузке обращается к window.FKAPI, который есть только в редакторе, и грузится последним, поэтому уходит в editor/ (пакет 5). fk-style.css — стили оболочки (в редакторе его нет): перенесён в app/app.css, пакет 6 добавит к нему pack-actions и pack-recovery. base.js собран из fk-log, fk-menu, fk-model-state без обёрток (каждый уже самодостаточная функция); он грузится на месте fk-log, первым, в обоих документах. styles.css — fk-base, fk-menu, fk-model-state; fk-base первым из-за @import шрифта. Порядок стилей в оболочке: app/app.css, затем shared/styles.css (base после локальных стилей, как требует комментарий в fk-base.css); в редакторе порядок прежний. Оболочка получила лишние ≈10,6 КБ model-state (при загрузке он ничего не делает). Три теста (menu-dialog, menu-history, model-state-ui) меняют только путь на shared/base.js; model-state-ui загружает base.js дважды в один контекст, это безвредно. Подпись в диагностическом отчёте fk-app.js теперь «app/app.css:». Версии: fk-app.js в app.html -p4, значение fk-editor-palettes.mjs в import map -p4. Тестов 850 до и после; сайт проверен владельцем в браузере. version.js не делался: это новый код.

## editor/ (→ 8 файлов кода + CSS)

| Файл | Источники | Байт |
|---|---|---|
| core.js | fk-core: состояние, выбор блока, загрузка каталога, слоты, API | ≈16000 |
| view.js | fk-view + сцена, вращение, воспроизведение кадров из fk-core | ≈11300 |
| canvas.js | fk-pixel-grid, fk-png-viewport + история правок, размер холста из fk-core | ≈14500 |
| draw.js | fk-tools: кисть, линия, заливка, замена цвета, повороты, математика цвета | ≈8000 |
| tools.js | fk-tools: панели, кнопки, иконки, настройки, палитра | ≈15300 |
| cards.js | fk-grid ? | 9056 |
| session.mjs | catalog/editor-selection, editor-resource-usage, editor-comparison, editor-comparison-controls | 21370 |
| palettes.mjs | fk-editor-palettes | 8399 |
| editor.css | fk-png-viewport.css, fk-editor-palettes.css | 3872 |

fk-core.js сейчас 24966 байт — запас 34 (после пакета 2). Сначала перенос как есть, потом отдельным коммитом разрезание по швам (сцена и воспроизведение, история и размер, выбор и каталог) с общим объектом состояния вместо замыкания. fk-tools.js 23329 делится на draw/tools по тому же принципу. Тест view-alpha читает fk-view.js по пути — менять вручную. fk-help.js (3205, справка редактора, грузится последним, требует FKAPI) войдёт в один из файлов editor/ в пакете 5.

## app/ (→ 7 файлов кода + CSS)

| Файл | Источники | Байт |
|---|---|---|
| shell.js | fk-app: навигация, экраны, экспорт/импорт паков | ≈16000 |
| settings.js | fk-app: настройки, тема, язык, диагностика (отчёт) + fk-settings-picker (3830) | ≈10800 |
| editor-bridge.js | fk-editor | 7248 |
| packs-storage.mjs | pack-data, pack-commits, pack-writer, pack-clear, pack-import, editor-save | 13400 |
| packs-screens.mjs | pack-list, pack-form, pack-textures | 14894 |
| packs-recovery.mjs | pack-recovery, pack-recovery-host | 8261 |
| backups.mjs | backup-store, backup-host, backups | 18129 |
| app.css | fk-style (4781, перенесён в пакете 4), pack-actions, pack-recovery (css) | ≈5800 |

Комментарий «not yet connected» в fk-pack-writer.mjs устарел (модуль подключён); удалить при переносе. Версии ?v= вписаны в строки импортов (docs/import-map.md, раздел 1) — править вместе с переносом.

## scripts/ и tests/

scripts/: validate.mjs; catalog-build.mjs (build-catalog-candidate, prepare-catalog-inputs, 12299); catalog-audit.mjs (audit, audit-catalog-source, catalog-audit, 12545); model-coverage.mjs; ci-banner.mjs. data/catalog-audit.json. tests/helpers.mjs (three-mock, compiled-model-fixture). Тестовые файлы по папкам кода: ≈139 → ≈38 (всего 748 КБ). tests/review/ — тестовый срез превью.

validate.mjs берёт тесты по условию tools/*.test.mjs: условие меняется в том же коммите, что и первый перенос тестов, число запущенных тестов сверяется до и после.

## Документация

Последним пакетом вся документация переносится в docs/ и переписывается с новыми названиями файлов. docs/index.md — один навигатор (4–6 КБ): таблица «что ищешь → файл → раздел». В каждой папке кода — README на 1–2 КБ. audit-*, d02-handoff, fix-progress, handoff-unified-cards, continuation — в docs/archive/ без правки содержимого. ARCHITECTURE переносится после рефакторинга, старый файл не удалять до этого (как в CONTEXT).

## Порядок и проверки

Порядок пакетов — в TODO. Перед каждым пакетом: прочитать его файлы целиком, сверить состав, проверить, где какой файл загружается (HTML, import map, ?v=, loader.js, validate.yml), записать новые имена в import-graph.test. После пакета: Validate зелёный, saved diff, размеры меньше 25000.
