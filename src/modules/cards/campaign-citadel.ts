// Chapter III: authored decks using normal cards and abilities. No engine branch.
const deck=(...groups:readonly string[][])=>groups.flat()
export const citadelStages=[
 {id:'sentinel',chapter:'citadel',name:'Обсидиановый страж',role:'Внешние ворота',art:'boss-sentinel',arena:'forge',health:48,armor:4,power:'order-bastion',intro:'Разлом закрыт, но за ним осталась крепость. Её ворота хранит несгибаемая стража Скверны.',tactic:'Броня усиливает его отряды. Разбивайте защиту, обходите щиты заклинаниями и берегите средства против провокации.',seed:111,deck:deck(
  ['order-stone-idol','cultist','order-leech','order-blade'],['order-knight','order-rune','cultist-guard','order-brand'],
  ['order-stone-idol','order-knight','order-necromancer','order-chain'],['order-rune','order-leech','order-avatar','order-blade'],
  ['cultist','order-stone-idol','order-knight','order-brand'],['order-avatar','order-necromancer','order-rune','order-knight'],
  ['order-chain','order-leech','order-avatar','order-blade'],['order-stone-idol','order-rune','order-avatar','order-knight'],
  ['order-brand','cultist-guard','order-necromancer','order-avatar'],['order-rune','order-knight','order-avatar','order-blade'],
  ['order-brand','order-stone-idol','order-knight','order-avatar'])},
 {id:'priestess',chapter:'citadel',name:'Жрица Пустоты',role:'Собор чёрных звёзд',art:'boss-priestess',arena:'observatory',health:51,armor:0,power:'order-procession',intro:'В соборе Жрица собирает последние силы Ордена. Бесконечная процессия охраняет её алтарь.',tactic:'Призывает культистов и восстанавливает здоровье. Сдерживайте рой массовым уроном, затем наносите решающий урон герою.',seed:112,deck:deck(
  ['order-thrall','cultist','order-herald','order-offering'],['order-necromancer','cultist-guard','order-thrall','order-brand'],
  ['echo-warden','order-infusion','order-knight','order-offering'],['order-thrall','order-avatar','order-necromancer','order-brand'],
  ['order-herald','order-thrall','order-offering','order-knight'],['echo-warden','order-infusion','order-avatar','order-necromancer'],
  ['order-thrall','order-brand','order-offering','order-necromancer'],['order-avatar','order-knight','order-thrall','order-herald'],
  ['order-infusion','order-offering','order-avatar','order-necromancer'],['order-thrall','order-brand','echo-warden','order-avatar'],
  ['order-knight','order-thrall','order-offering','order-avatar'],['order-necromancer','order-avatar'])},
 {id:'sovereign',chapter:'citadel',name:'Владыка Скверны',role:'Обсидиановый трон',art:'boss-sovereign',arena:'ice',health:54,armor:5,power:'order-collapse',intro:'На троне крепости Владыка готовит последний обряд. Здесь решится судьба всех врат Скверны.',tactic:'Периодически обрушивает массовый урон на поле. Оставляйте резерв в руке, используйте обереги, броню и сильные одиночные угрозы.',seed:113,deck:deck(
  ['order-thrall','order-leech','order-herald','order-brand'],['order-knight','order-chain','order-offering','order-infusion'],
  ['order-necromancer','order-blade','order-brand','order-avatar'],['order-leech','order-knight','order-thrall','order-offering'],
  ['order-avatar','order-herald','order-brand','order-necromancer'],['order-infusion','order-avatar','order-knight','order-chain'],
  ['order-leech','order-offering','order-avatar','order-necromancer'],['order-brand','order-thrall','order-knight','order-avatar'],
  ['order-infusion','order-necromancer','order-avatar','order-offering'],['order-brand','order-chain','order-avatar','order-knight'],
  ['order-necromancer','order-blade','order-avatar','order-infusion'],['order-brand','order-offering','order-knight','order-avatar'])},
] as const
