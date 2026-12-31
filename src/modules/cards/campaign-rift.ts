// Chapter II is authored content. No special cases in the combat engine.
const deck=(...groups:readonly string[][])=>groups.flat()
export const riftStages=[
 {id:'alchemist',chapter:'rift',name:'Алхимик Бездны',role:'Отравленные сады',art:'boss-alchemist',arena:'forest',health:37,armor:0,power:'order-toxin',intro:'Архонт пал, но за порталом раскинулись сады, где Скверну перегоняют в яд.',tactic:'Яд накапливается и ослабевает после срабатывания в конце хода владельца. Броня поглощает урон. Поражённые отряды лучше использовать сразу.',seed:107,deck:deck(
  ['cultist','order-vial','order-leech','cultist-guard'],['order-leech','order-vial','order-knight','order-chain'],
  ['cultist','order-necromancer','order-leech','order-brand'],['order-vial','cultist-guard','order-leech','order-knight'],
  ['order-brand','order-chain','order-avatar','cultist'],['order-leech','order-vial','order-necromancer','cultist-guard'],
  ['order-knight','order-brand','order-leech','order-avatar'],['order-vial','order-necromancer','cultist','order-avatar'])},
 {id:'oracle',chapter:'rift',name:'Каменный оракул',role:'Святилище идолов',art:'boss-oracle',arena:'forge',health:39,armor:1,power:'order-effigy',intro:'Оракул заставляет мёртвый камень служить Ордену. Из руин поднимаются новые стражи.',tactic:'Тотемы с провокацией берегут героя и усиливаются рунами. Убирайте идолов до розыгрыша усилений.',seed:108,deck:deck(
  ['order-stone-idol','cultist','order-rune','cultist-guard'],['order-stone-idol','order-rune','order-knight','order-brand'],
  ['cultist','order-stone-idol','order-rune','order-avatar'],['order-rune','order-knight','order-stone-idol','cultist'],
  ['order-avatar','order-rune','order-necromancer','order-stone-idol'],['order-brand','order-knight','order-rune','cultist-guard'],
  ['order-avatar','order-stone-idol','order-rune','order-knight'],['order-brand','order-avatar','order-necromancer','order-rune'],
  ['cultist','order-stone-idol'])},
 {id:'weaver',chapter:'rift',name:'Ткач Пустоты',role:'Чертог отражений',art:'boss-weaver',arena:'observatory',health:41,armor:0,power:'order-augment',intro:'В залах отражений Ткач переплетает судьбы своих слуг, наполняя их силой ещё до выхода на поле.',tactic:'Его существа могут выйти с повышенными параметрами. Возврат в руку сбрасывает усиления; заморозка даёт время для ответа.',seed:109,deck:deck(
  ['cultist','order-herald','cultist-guard','order-infusion'],['order-herald','cultist-guard','order-knight','cultist'],
  ['order-herald','order-chain','order-knight','order-infusion'],['order-necromancer','cultist','order-avatar','order-herald'],
  ['cultist-guard','order-infusion','order-knight','order-brand'],['order-herald','order-avatar','order-infusion','cultist'],
  ['order-necromancer','order-knight','order-infusion','order-avatar'],['order-herald','order-brand','order-avatar','order-necromancer'],
  ['cultist-guard','order-infusion','order-knight','order-avatar'])},
 {id:'hierophant',chapter:'rift',name:'Иерофант Разлома',role:'Престол за гранью',art:'boss-hierophant',arena:'ice',health:46,armor:3,power:'order-tribute',intro:'За вратами ждёт подлинный правитель Ордена. Иерофант питает Разлом силой собственных служителей.',tactic:'Жертвы обходят броню и запускают гибель. Не позволяйте ему накопить служителей; берегите здоровье от массового урона.',seed:110,deck:deck(
  ['order-thrall','cultist','order-offering','cultist-guard'],['order-thrall','order-necromancer','order-offering','order-knight'],
  ['order-thrall','order-brand','order-avatar','order-offering'],['cultist','order-thrall','echo-warden','order-offering'],
  ['order-avatar','order-necromancer','order-thrall','order-brand'],['order-offering','order-knight','order-avatar','order-thrall'],
  ['order-necromancer','order-offering','order-thrall','order-avatar'],['order-brand','order-thrall','order-offering','order-knight'],
  ['order-avatar','order-thrall','order-necromancer','order-offering'],['order-avatar','order-thrall'])},
] as const
