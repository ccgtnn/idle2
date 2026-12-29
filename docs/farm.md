# Ферма Фелларии · V0.3.42

Без связи с кошельком Idle II. [Журнал](farm-history.md) · [Поле](farm-field-041.md) · [Автоматизация](farm-automation-042.md) — `farm/automation`.

## Быстрый старт для следующего разработчика

- `npm run ctx -- farm` — список задач, без исходников и истории.
- `npm run ctx -- farm/production` (или точный файл, например `farm/save-economy`) — первые файлы, зависимости и узкие тесты.
- `npm run ctx -- farm/audit` — размеры и зависимости. Цель до 12 КБ на TS/Vue/CSS, до 10 КБ на эту карту. Разделять по владельцу логики.
- После локальных правок: тесты из ctx. Перед передачей: `npm run farm` (границы, все тесты фермы, автономная сборка), `npx vue-tsc --noEmit`; при изменениях UI — соответствующий сценарий CHROME=/path/to/chrome node tests/mobile/farm-*.mjs. В полном repo также `npm run verify` и `npm run mobile`.
- Файлы: farm.html, index.ts, start.ts, Screen.vue, dist-sandboxes/Fellaria-Farm.html (сборка). Арт: art/farm. Не читать сборки, архивы и чужие модули.

## Владельцы и маршруты

Пути от src/modules/farm.

| Маршрут | Правила / данные | UI |
|---|---|---|
| economy | economy-state.ts (схема состояния), economy.ts (порядок шагов, upgrade), progression.ts, mastery.ts | Upgrade, Mastery, Road |
| specials | special-orders, special-trade, save-special | SpecialOrders |
| inventory | inventory.ts (место, резерв, списание, обмен), catalog.ts | Trade |
| production | production.ts (рецепты, FIFO, станки, автоповтор), catalog.ts, perks.ts | Recipes, ProductionStatus |
| trade | trade.ts (разовая отправка, авто, фиксированная оплата), market.ts (bestLoad), orders.ts | Trade, Orders |
| guild | guild.ts (контракты, репутация, план состава), trade.ts | Guild |
| water | water.ts, field-crops.ts, field-plan.ts | WellPanel, Crops |
| animals | herd, forage, animal-care, helpers | HerdShop, Animals |
| collections | collections, breed-catalog, breeds | Collections, BreedShop |
| breeding | breeding, breeding-state, save-breeding | Breeding |
| pasture | pasture.ts (step), farm-state, field-herd, harvest, paths, sweep, planting | FieldObjects, Crops, world-scene |
| predators | traps.ts, helpers.ts | FieldObjects, predators.css |
| weather | season.ts (погода, отдельный RNG) | Weather, WeatherCanvas, WeatherCss, weather-art, Glade, Sound |
| calendar | calendar.ts (сезоны, испытания, печати) | Calendar, Glade |
| journey | journey.ts (6 этапов, квитанции) | Journey |
| campaign | campaign, campaign-save, farm-desk | CampaignMenu, CampaignGoals |
| encounters | encounters.ts (визиты) | Encounter |
| save | save.ts (JSON envelope), save-checks.ts (проверки формы), save-economy.ts, save-trade.ts, save-pasture.ts, save-progress.ts, session-save.ts (политика записи), ../../core/browser-snapshot.ts (IO) | SavePanel, Pause |
| screen | Screen.vue (сеанс, действия), feedback.ts | FarmScene, FarmHeader, FieldObjects, Panel, BuildingPanel |
| graphics | icon-sheet, facade-art, layout, motion | WorldCanvas, building-scene, Facade, Effects |
| progression | progression.ts, mastery.ts, catalog.ts | Upgrade, Mastery, Road |

## Инварианты

1. Один экземпляр Farm, чистые TS-команды, никаких системных часов, глобального RNG, сокрытого состояния и записи из симуляции. Не копировать механику в Vue. UI вызывает публичные команды; внутренние правила импортируют конкретного владельца, не index.ts или общий фасад. Статический граф без циклов.
2. step = 100 мс; только кнопка паузы останавливает симуляцию. Календарная граница до следующего шага; затем погода → экономика → истечение предметов/рост/визиты → животные/питомцы → цели/события/календарное начисление. Порядок экономики: отсчёт повозки, вода, работающие партии, запуск оплаченной очереди, возвращение рейса и квитанция, затем автонаполнение → автопроизводство → автодоставка. Требуется регрессия.
3. FIFO: стоимость и выход партии фиксируются при принятии, длительность при старте станка. Резерв объёма всех принятых партий входит в used(). При завершении одна запись в crafted и ровно один выход. Автоматический рецепт не подменяет последний принятый.
4. Ручной тап через planting.ts мягко привязывается к проходимой поляне; повторный посев рядом, не поверх. Малый сдвиг мыши/пальца — тап, настоящий свайп собирает продукцию. Автопосев и plant() неизменны.
5. Груз и цена фиксируются при отправке, удаляются со склада сразу; оплата, проданные товары, рейс и квитанция — только при возвращении. Автоматические действия защищают контрактный резерв; ручные доступны. Отменять контракт нельзя во время его рейса. Премии этапов/сезонов не считаются выручкой.
6. 6 зданий по 10 уровней. Выбор IV, VII, мастерство X необратим в партии; эффекты только с момента покупки. 3 облика I–III / IV–VI / VII–X, фасад без травяной подложки. Новые станки на VI и X; новые рецепты на IV, VII и IX. Не перебалансировать.
7. 9 контрактов, 5 рангов (0/5/15/30/55), автопоставка с VII по согласию. 6 этапов и дальняя цель (6 мастерств, 9 различных контрактов, 55 репутации). Прямой уровень X достижим от 60 монет.
8. 4 сезона по 1800 тиков. Базовые цели: весна 12 пшеницы и 6 продаж зерна/помола; лето 16 яиц/молока и 3 рейса; осень 12 изделий и 6 продаж изделий; зима 4 заказа или 1 контракт, плюс 400 выручки. Премии 40/55/85/110 монет. Сложность фиксируется при начале сезона по повозке I–III/IV–VI/VII–X: цели ×1/2/3, премии ×1/3/6. Пропуск без штрафа, печать уникальна на сезон. Погода независима.
9. Сохранение v7 (читает v1–v6), kind fellaria-farm, один локальный ключ idle2.fellaria.farm + предшествующая .backup. Схема, RNG, очереди, квитанции, календарь и prefs сохраняются. Миграция и тест старых снимков обязательны. Валидация при импорте и записи, восстановление ссылок травы после JSON. Ограничение 1 МБ. Новая версия/битая копия не затирается автоматически; оптимистическая защита вкладок не транзакционная. Нет офлайн-прогресса, экспорт/импорт между браузерами и путями HTML.
10. Стадо: обучение 1 раз, 80/120 мон.; быстрая ветка 5/8 с, экономная 3 продукта со следующей травы. Продажа 20/30, без выручки и возврата обучения; минимум 1 животное.
11. Кампания: отдельный ключ idle2.fellaria.campaign, 5 последовательных миссий; финал фиксирует время и лучшую медаль. Данные и ресурсы свободной фермы не смешиваются.
12. Коллекции вычисляются по gathered/crafted/sold; порода даёт один особый товар в конце корма. Питомник: резерв места, наследование, разовые выплаты.
13. Пасека (apiary.ts / apiary-state.ts / save-apiary.ts): один оплаченный урожай, созревание по tick, сбор при наличии места. Три уровня, сезонная скидка времени фиксируется при посеве. Только свободная ферма.
