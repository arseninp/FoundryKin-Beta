# Проверенный список проблем UI — 2026-12-16

Статус: список составлен по коду main на версии 0.9.124. Каждый пункт прочитан в указанном файле. Это материал для чистой пересборки интерфейса по слоям; правки по нему делаются отдельными коммитами с проверкой владельца. Правила — docs/ui-rules.md, текст — docs/ui-typography.md.

## Подтверждено по коду

1. Размер «Shared texture». Плашка — `<details>` с `<summary class="fkResourceRow">` (editor/session.mjs, группы ресурсов — editor/core.js). Класса `.fkResourceRow` нет ни в одном списке раздела typography, поэтому текст берёт t2b (15/800) от общего списка кнопок, а кнопки текстур рядом (`#slots button`) — t3 (17/800). Строки групп ресурсов мельче соседних кнопок. Исправление: добавить `.fkResourceRow` в список t3.
2. Две системы кнопок в редакторе. В editor/editor.css есть голое правило `button{background:transparent;border:0}` и правила по id и классам: `#fkTop button`, `#tools .seg button`, `#shapes button`, `#frames button`, `#fkPalBtn`, `.fkPick`, `.fkMenu button`, `#fkPaletteDialog .fkPaletteDelete`. Общий шаблон `.btn` их не заменяет; такие правила перекрывают `data-kind`.
3. Старое имя `.ghost` и `fkHelpBtn` в JS: editor/panels.js (кнопка категорий и кнопки справки), app/settings.js (варианты выбора), editor/palettes.mjs (кнопки листа).
4. Три копии одного листа. Окно «справка» (editor/panels.js), окно выбора темы и языка (app/settings.js) и окно палитр (editor/palettes.mjs) каждое строит свои `.fkBack`, `.fkSheet`, `.fkHead` и свой обработчик клавиш (Tab, Escape, стрелки). Общего компонента нет.
5. Меню категорий (editor/panels.js) — `.fkMenu` с инлайн-стилями из JS: ширина 224px, максимальная высота 65vh, прокрутка, позиция по `getBoundingClientRect`. Правило 1 в ui-rules.md запрещает style из JavaScript.
6. Справка в редакторе. Строки состояния и ошибок (`errText`, `catText`, `infoText`) выводятся обычным `p.lbl` без статуса: ошибки не красные, справка не бронзовая.
7. Две справочные кнопки (`b1` в шапке и `b2` в ряду `#fkSvc`) собираются одной функцией `mkBtn()` и управляют одним листом.
8. Плашка заголовка (app/shell.js, `head(name,pill)`) собирается строкой HTML: `.fkTn` (20px) и `.fkTf` (12px, t1), коэффициенты сжатия 1 и 3. `.fkHead` используется и в плашке, и в шапках листов; для плашки есть отдельное правило `#top .fkHead{margin-bottom:0}` в app/app.css.
9. Анимация зависит от формата инлайн-стиля: раздел motion ловит `[style*="display: none"]` и `[style*="visibility: hidden"]`. Запись без пробела молча отключит исчезновение.
10. Порядок правил держит типографику: компоненты ставят `font:inherit`, раздел typography стоит последним. Правило `.fkStatePanel .fkStateValue{font-size:inherit}` лежит вне раздела.
11. Мост через iframe. `#fkBack` (editor/panels.js) нажимает `parent.document.getElementById('back')`; тема берётся из `parent.document` (editor/core.js).
12. `<meta name="color-scheme" content="only light">` стоит в app.html и index.html при наличии тёмной темы. Вид системных элементов в тёмной теме не проверен.
13. Токен `--find` объявлен в :root и нигде не используется.
14. Блоки со своим фоном и рамкой, которые прячут статус, если его на них повесить: `.card`, `.fkc`, `.fkError`, `.fkSettingsDanger`. `.tcard` и `#msg` уже читают `--fk-fill` и `--fk-line`.
15. Тосты редактора: `#msg` в editor/editor.css серый (`color:var(--mute)`), статус не задаётся.

## Не проверено

Файлы editor/tools.js, editor/canvas.js, editor/session.mjs (кроме createComparisonControls и блока ресурсов), app/packs-screens.mjs, shared/boot.js, shared/base.js прочитаны не полностью. В них могут быть свои инлайн-стили и дубли.

## Порядок пересборки (предложение)

1. Добавить `.fkResourceRow` в список t3; удалить `--find`.
2. Один компонент листа (`.fkBack` + `.fkSheet` + `.fkHead` + клавиши) для справки, настроек и палитр.
3. Один шаблон кнопки в редакторе вместо правил по id; убрать `.ghost`.
4. Меню категорий — тот же лист или `.fkMenu` без инлайн-стилей.
5. Плашка заголовка как компонент без innerHTML; `.fkHead` только для листов.
6. Статусы на оставшихся блоках (пункты 6, 14, 15).
