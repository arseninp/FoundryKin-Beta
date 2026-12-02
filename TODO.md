# TODO — очередь, 2026-12-02

Код: main d00dd22. Статус аудита — CONTEXT. Отложенное — docs/backlog.md. Структура — docs/structure.md. Прежняя подробная очередь на [7cfed34](https://github.com/arseninp/FoundryKin-Beta/blob/7cfed3426a0b69f8451aa555bb720989241ac8c9/TODO.md) не отменена сокращением.

## Сейчас

- [x] Validate и питчер проверены владельцем (по его сообщению).
- [ ] Согласовать остальные разделы docs/structure.md (catalog, preview, shared, editor, app) перед началом своих пакетов. Раздел builder/ выполнен.
- [x] Пакет 0: карта зависимостей — docs/import-map.md.
- [x] Пакет 1: builder/ (коммит 0f09480): 49 файлов models/ → 8, пути заменены в 67 файлах. Тесты 850 из 850, сайт в браузере проверен владельцем. Тесты пока в tools/.
- [x] Пакет 2: catalog/ (коммит 9bdd647): 29 файлов catalog/ и catalog/rules/ → 6, пути заменены в 85 файлах. Тесты 850 из 850, сайт проверен владельцем. Остальные 17 файлов catalog/ ждут пакетов 3, 5 и scripts/.
- [x] Пакет 3a: preview/ (коммит a0c509b): resolver, variants, runtime, banner из 11 файлов, пути заменены в 43 файлах, workflow поправлены вручную. Тесты 850 из 850, Validate в CI зелёный.
- [x] Пакет 3b: preview/ (коммиты f38b545 и d34cb5b): preview-controls, preview-config, preview-text → controls-core, controls-families, labels-families, labels-cards, labels-ui, review-ids; cauldron-controls и pitcher-controls слиты в controls-families. Пути заменены в 29 и 2 файлах. Тесты 850 из 850.
- [x] Пакет 4: shared/ (коммит 74195e9): base.js, i18n.js, palettes.mjs, styles.css; fk-style.css → app/app.css. fk-help ушёл в план editor/, fk-settings-picker — в app/ (читаны файлы: при загрузке требуют элементов своего документа). Тесты 850 из 850, сайт проверен владельцем.
- [x] Пакет 5a: editor/ (коммит 47d8858): core, view, canvas, tools, panels, session, palettes, editor.css из 17 файлов; core.js и tools.js только перенесены. Девять тестов меняют пути. Тесты 850 из 850, сайт проверен владельцем.
- [x] Пакет 6: app/ (коммит e15ad04): 20 файлов → shell.js, editor-bridge.js, settings.js, четыре группы .mjs, app.css; fk-catalog-data.js → catalog/loader.js. shell.js — перенос fk-app как есть. Шесть тестов меняют пути, в pack-shell-writer заглушки модулей переписаны под четыре файла. Тесты 850 из 850, сайт проверен владельцем.
- [x] Пакет 7a-1: tests/ (коммит c533504): 129 тестов и 2 помощника tools/ → tests/<папка>/ один к одному; validate.mjs, import-graph.test и три workflow обновлены. Тесты 850 из 850, Validate зелёный.
- [x] Пакет 7b: scripts/ (коммиты a68e11f и d00dd22): скрипт preview-slice вынесен из validate.yml (24976 → 2064 байта); 8 файлов tools/ и catalog/audit.mjs → scripts/, catalog-audit.json → data/. Тесты 850 из 850, Validate зелёный.
- [ ] Решить: склеивать ли 129 тестов в ≈38 файлов (шаг 7a-2) и когда переносить tests/review/.
- [ ] Решить: склеивать ли скрипты (шаг 7b-3: catalog-build, catalog-audit).

## Пакеты рефакторинга, по порядку

Каждый пакет: код + импорты + HTML/import map + тесты + workflow + удаление старого пути; Validate зелёный; saved diff; размер каждого файла меньше 25000.

1. Сделано (0f09480): builder/, 49 файлов models/ → 8. Перенос тестов — см. «Сейчас».
2. Сделано (9bdd647): catalog/, 29 файлов → 6. audit.mjs → scripts/ и catalog-audit.json → data/ сделаны в 7b.
3. Части 3a (a0c509b) и 3b (f38b545, d34cb5b) сделаны. Осталось в пакете: тестовый срез (review-ids, корневой preview.mjs, preview-*-data) → tests/review/ вместе с пакетом тестов; затем отдельным коммитом таблица регистрации переключателей вместо цепочек if.
4. Сделано (74195e9): shared/ — base.js, i18n.js, palettes.mjs, styles.css; app/app.css. Единый источник версии (version.js) — отдельное решение после пакета 7.
5. Часть 5a сделана (47d8858): editor/ — перенос. Часть 5b: разрезание core.js и tools.js (общий объект состояния, переписать editor-playback и catalog-family-paths) — только по отдельному решению владельца.
6. Сделано (e15ad04): app/ — shell.js, editor-bridge.js, settings.js, packs-storage, packs-screens, packs-recovery, backups, app.css; catalog/loader.js. Разрезание shell.js — отдельным решением.
7. Корень. Сделано 7a-1 (c533504): тесты → tests/. Сделано 7b (a68e11f и d00dd22): tools/ → scripts/ и data/, скрипт preview-slice вынесен из validate.yml. Дальше: 7a-2 склейка тестов и 7b-3 склейка скриптов (по решению); 7c документы в docs/, docs/index.md, README папок.
8. UI-основа: роли тонов, полосы прокрутки, автовозврат после сохранения, единый красный стиль ошибок.

## После пакетов 1–2, отдельными коммитами

- Вынести общие константы (Q, FACES, FULL) из разделов builder/*.mjs и снять обёртки разделов.
- Делить builder/machines.mjs (22969, выше цели 22000) по теме.
- Решить, оставлять ли createModelRegistry в registry.mjs или вернуть в core.mjs.
- Цепочка attach*Source в catalog/build.mjs → таблица регистрации.
- Повторяющиеся const own/dictionary из разделов builder/*.mjs и catalog/*.mjs вынести в общие константы после снятия обёрток.
- editor/core.js: 24965 байт, запас 35. Делить в пакете 5b до любой правки в нём.
- app/shell.js: 22965 байт, запас 2035. Делить по теме (навигация, экраны паков, экспорт и импорт) до следующей правки в нём.

## Остаток аудита

D07, D08, I02, P03, M04, L02 (после D07), C01. D08, D05 и проверка D02 двумя вкладками — бета-пользователям (docs/backlog.md). P06 не делать.

## Правила работы

Делить запросы на небольшие части. Не повторять пройденное без причины. Не создавать подготовительные компоненты ради отчёта. Не менять данные, кэш, backup, refactor-0.9, PIN, Three, JSZip попутно. Не обещать ускорение по числу файлов, не минифицировать ради лимита.
