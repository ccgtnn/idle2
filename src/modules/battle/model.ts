export const version = '06.3'
export type PickSlot = { id: number; level: number; stars: number }
export type Team = (PickSlot | null)[]
export type Input = {
  version: string
  teams: [Team, Team]
  seed: number
  manual: boolean
  commands: { tick: number; slot: number }[]
}
export const roles = {
  страж: [3200, 95, 160, 0.85],
  воин: [2400, 150, 100, 1],
  стрелок: [1750, 160, 60, 1.15],
  маг: [1650, 180, 55, 0.9],
  лекарь: [1850, 145, 70, 1],
  поддержка: [2000, 130, 85, 1],
}
export const catalog: readonly (readonly [string, keyof typeof roles, string, string])[] = [
  ['Веста', 'стрелок', 'SSR', 'Тихая охота'],
  ['Райна', 'воин', 'SSR', 'Реванш'],
  ['Кайя', 'воин', 'SSR', 'Воздушный коридор'],
  ['Рута', 'страж', 'SSR', 'Просека'],
  ['Никса', 'воин', 'SSR', 'Чёрный ход'],
  ['Фрея', 'воин', 'SSR', 'Стая'],
  ['Юна', 'стрелок', 'SSR', 'Противоядие'],
  ['Брида', 'страж', 'SSR', 'Охотничий круг'],
  ['Эстель', 'воин', 'SSR', 'Росчерк'],
  ['Сафира', 'стрелок', 'SSR', 'Последняя капля'],
  ['Селестия', 'маг', 'SSR', 'Две луны'],
  ['Тильда', 'стрелок', 'SSR', 'Перегрузка'],
  ['Марен', 'маг', 'SSR', 'Тишина глубин'],
  ['Одетта', 'поддержка', 'SSR', 'Звёздная карта'],
  ['Искра', 'маг', 'SSR', 'Цепная реакция'],
  ['Виола', 'поддержка', 'SSR', 'Зал зеркал'],
  ['Нелла', 'маг', 'SSR', 'Восемь узлов'],
  ['Дара', 'страж', 'SSR', 'Обвал'],
  ['Лиора', 'поддержка', 'SSR', 'Лишняя секунда'],
  ['Зора', 'стрелок', 'SSR', 'Спектр'],
  ['Мэйлин', 'лекарь', 'SSR', 'Общий стол'],
  ['Нерис', 'лекарь', 'SSR', 'Прибой'],
  ['Флора', 'лекарь', 'SSR', 'Цветение'],
  ['Сана', 'лекарь', 'SSR', 'Второе дыхание'],
  ['Беата', 'поддержка', 'SSR', 'Пасека'],
  ['Тайра', 'страж', 'SSR', 'Тёплое кольцо'],
  ['Ива', 'поддержка', 'SSR', 'Тихий лес'],
  ['Кора', 'лекарь', 'SSR', 'Переправа'],
  ['Люцетта', 'поддержка', 'SSR', 'На бис'],
  ['Рената', 'лекарь', 'SSR', 'Белое крыло'],
  ['Дрёма', 'страж', 'SSR', 'Ещё пять минут'],
  ['Плюма', 'стрелок', 'SSR', 'Сквозняк'],
  ['Грета', 'страж', 'SSR', 'Дом в пути'],
  ['Мокка', 'воин', 'SSR', 'Я всё слышала'],
  ['Соль', 'маг', 'SSR', 'Отлив'],
  ['Джуна', 'маг', 'SSR', 'Поздняя расплата'],
  ['Петра', 'страж', 'SSR', 'Колючая вязка'],
  ['Фиби', 'поддержка', 'SSR', 'Ревизия'],
  ['Лота', 'страж', 'SSR', 'Дело закрыто'],
  ['Нума', 'поддержка', 'SSR', 'Передаю смену'],
  ['Астрая', 'маг', 'SSR', 'Малая орбита'],
  ['Вейра', 'поддержка', 'SSR', 'Завтрашний день'],
  ['Элида', 'поддержка', 'SSR', 'Затонувшая гавань'],
  ['Роксана', 'воин', 'SSR', 'Печь дракона'],
  ['Оникс', 'поддержка', 'SSR', 'Обратный путь'],
  ['Иней', 'маг', 'SSR', 'Белая ночь'],
  ['Кицуна', 'поддержка', 'SSR', 'Изнанка'],
  ['Тесса', 'страж', 'SSR', 'Переплавка'],
  ['Луми', 'маг', 'SSR', 'Гроза в эфире'],
  ['Хельга', 'поддержка', 'SSR', 'Обратный песок'],
  ['Эйра', 'страж', 'SR', 'Стена моста'],
  ['Севра', 'воин', 'SR', 'Загон'],
  ['Вельма', 'поддержка', 'SR', 'Двойной узел'],
  ['Мира', 'стрелок', 'R', 'Красное перо'],
  ['Шана', 'воин', 'R', 'Улов'],
  ['Ривена', 'страж', 'SR', 'Смена полюсов'],
  ['Сильва', 'маг', 'SR', 'Встречный ветер'],
  ['Брина', 'стрелок', 'SR', 'Редкий экземпляр'],
  ['Энни', 'поддержка', 'R', 'Сигнал маяка'],
  ['Делла', 'поддержка', 'R', 'Межа'],
  ['Лисса', 'лекарь', 'SR', 'Ромашковый луг'],
  ['Ясна', 'лекарь', 'SR', 'На ноги'],
  ['Мелисса', 'лекарь', 'SR', 'Медовый дождь'],
  ['Агата', 'лекарь', 'R', 'Точная доза'],
  ['Рони', 'лекарь', 'R', 'Спасательный круг'],
  ['Тася', 'страж', 'SR', 'Завтрак в постель'],
  ['Нивея', 'поддержка', 'SR', 'Тихий час'],
  ['Элирия', 'стрелок', 'SR', 'Сонный вираж'],
  ['Бонита', 'страж', 'R', 'Пропуск закрыт'],
  ['Лианна', 'поддержка', 'R', 'Про запас'],
  ['Панцирник', 'страж', 'Враг', 'Заслон'],
  ['Скакун', 'воин', 'Враг', 'Засада'],
  ['Споровик', 'маг', 'Враг', 'Споры'],
  ['Ремонтник', 'лекарь', 'Враг', 'Ремонт'],
  ['Страж шлюза', 'воин', 'Босс', 'Разлом'],
]
export const maxStar = (id: number) => (catalog[id][2] === 'R' ? 3 : catalog[id][2] === 'SR' ? 4 : 18)
export const cap = (s: number) => (s < 5 ? 20 + s * 15 : s <= 10 ? s * 30 : Infinity)
export const example = (ids: number[], level = 35, stars = 1): Team => ids.map((id) => ({ id, level, stars }))
export const presets = [
  [3, 25, 10, 35, 27],
  [7, 38, 8, 29, 13],
  [30, 36, 33, 39, 20],
  [17, 5, 0, 28, 22],
  [1, 32, 6, 9, 23],
  [4, 2, 12, 16, 34],
  [50, 1, 53, 60, 10],
  [40, 47, 10, 48, 49],
  [70, 71, 72, 73, 71],
  [74],
  [71, 71, 71, 72, 72],
  [70, 70, 73, 73, 72],
  [72, 70, 72, 72, 73],
  [70, 71, 72],
  [70, 71, 72, 73],
  [70, 71, 72, 73, 71],
  [70, 71, 72, 73, 71],
  [70, 71, 72, 73, 71],
  [70, 71, 72, 73, 71],
]
export const labels = [
  'Таран',
  'Захват',
  'Сон',
  'Броня',
  'Кровотечение',
  'Налёт',
  'Разные редкости',
  'Орбита',
  'Патруль',
  'Босс',
  'Прорыв',
  'Оборона',
  'Контроль',
  'Дозор · обучение',
  'Застава · 4 врага ур. 32',
  'Рубеж I · ур. 28',
  'Рубеж II · усиленный тыл',
  'Рубеж III · усиленный фронт',
  'Рубеж IV · ур. 29',
]
const trainingLevels: Record<number, number[]> = {
  14: [32, 32, 32, 32],
  15: [28, 28, 28, 28, 28],
  16: [28, 28, 29, 29, 28],
  17: [29, 29, 29, 28, 28],
  18: [29, 29, 29, 29, 29],
}
export const presetTeam = (i: number): Team =>
  presets[i].map((id, slot) => ({ id, level: trainingLevels[i]?.[slot] ?? 35, stars: 1 }))
export function setup(a = 0, b = 8): Input {
  return { version, teams: [presetTeam(a), presetTeam(b)], seed: 42, manual: false, commands: [] }
}
export function validate(p: Input) {
  if (
    p.version !== version ||
    !Number.isInteger(p.seed) ||
    p.seed < 0 ||
    p.seed > 4294967295 ||
    typeof p.manual !== 'boolean' ||
    p.teams.length !== 2 ||
    !Array.isArray(p.commands)
  )
    throw Error('Неверная версия, команды или seed')
  for (const team of p.teams) {
    const seen = new Set()
    if (!Array.isArray(team) || team.length > 5 || !team.some(Boolean)) throw Error('Нужно от 1 до 5 бойцов')
    for (const u of team)
      if (u !== null) {
        if (
          !Number.isInteger(u.id) ||
          !catalog[u.id] ||
          !Number.isSafeInteger(u.level) ||
          u.level < 1 ||
          u.level > cap(u.stars) ||
          !Number.isInteger(u.stars) ||
          u.stars < 1 ||
          u.stars > maxStar(u.id)
        )
          throw Error('Недопустимая стадия')
        if (u.id < 70 && seen.has(u.id)) throw Error('Повтор героини')
        seen.add(u.id)
      }
  }
  const keys = new Set()
  for (const c of p.commands) {
    const k = c.tick * 5 + c.slot
    if (
      !p.manual ||
      !Number.isInteger(c.tick) ||
      c.tick < 1 ||
      c.tick > 900 ||
      !Number.isInteger(c.slot) ||
      !p.teams[0][c.slot] ||
      keys.has(k)
    )
      throw Error('Команда вне боя или повтор')
    keys.add(k)
  }
}
export type Effect = { end: number; v: number; from: Unit; bad: boolean }
// Laboratory tuning relative to role, independent of growth and summon rates.
const tuning: Partial<Record<number, [number, number]>> = {
  0: [1.08, 1.1],
  1: [0.92, 0.96],
  6: [1, 1.025],
  9: [0.95, 0.94],
  10: [1.05, 1],
  13: [1.05, 1.16],
  14: [1.08, 1.1],
  16: [1.12, 1.16],
  22: [1, 1.16],
  25: [0.84, 1],
  26: [1.1, 1.12],
  27: [1, 0.88],
  28: [1, 1.1],
  32: [0.79, 1],
  33: [1, 0.88],
  35: [1.05, 1.1],
  36: [0.83, 0.94],
  37: [1.08, 1.18],
  40: [1, 0.97],
  41: [1.12, 1.15],
  42: [1, 0.9],
  45: [1.05, 1.08],
  46: [1.09, 1.16],
  47: [1.06, 1.1],
  39: [1, 1.05],
  18: [1, 1.08],
  19: [1, 1.12],
  48: [1.05, 1.04],
  15: [1, 0.95],
  38: [1, 1.06],
  31: [1, 1.07],
  71: [1.13, 1.16],
  73: [1, 0.89],
  74: [7, 2.35],
}
export class Unit {
  id: number
  name: string
  role: string
  hp: number
  max: number
  atk: number
  def: number
  speed: number
  g: number
  e = 0
  basic = 0
  first = 60
  second = 90
  ready = 0
  dead = false
  effects = new Map<string, Effect>()
  mem: Record<string, number> = {}
  history: number[] = []
  loss: number[] = []
  copies: { id: number; k: number }[] = []
  stats = { damage: 0, healing: 0, absorb: 0, control: 0, alive: 0, firstUlt: 0, ults: 0 }
  constructor(
    p: PickSlot,
    public side: number,
    public slot: number,
  ) {
    const [name, role, rank] = catalog[p.id]
    this.id = p.id
    this.name = name
    this.role = role
    let [hp, atk, def, speed] = roles[role]
    this.g = (1 + 0.15 * p.stars) * (1 + 0.05 * (p.level - 1))
    let m = this.g * Math.sqrt(rank === 'R' ? 0.55 : rank === 'SR' ? 0.75 : 1)
    const [health, strength] = tuning[p.id] ?? [1, 1]
    this.max = this.hp = Math.round(hp * m * health)
    this.atk = Math.round(atk * m * strength)
    this.def = def * this.g
    this.speed = speed
  }
  stream = 0
  // Selection stays on the same frame even when another cast moves the target.
  frozenRow?: number
  frameEnergy = 0
  framePower = 0
  resonance?: Unit
  get row() {
    if (this.frozenRow !== undefined) return this.frozenRow
    return this.has('back') ? 1 : this.has('front') ? 0 : +(this.slot >= 2)
  }
  get ranged() {
    return this.role !== 'воин' && this.role !== 'страж'
  }
  has(k: string) {
    return this.effects.has(k)
  }
  val(k: string) {
    return this.effects.get(k)?.v ?? 0
  }
  src(k: string) {
    return this.effects.get(k)?.from
  }
  clear(...keys: string[]) {
    for (const k of keys) this.effects.delete(k)
  }
  get fraction() {
    return this.hp / this.max
  }
  get shields() {
    return [...this.effects].reduce((s, [k, b]) => s + (k.startsWith('#') ? b.v : 0), 0)
  }
  get power() {
    return this.atk * (1 + this.val('power') - this.val('weak'))
  }
  get armor() {
    return (
      this.def *
      (1 +
        this.val('armor') +
        this.val('fort') -
        Math.min(0.5, this.val('strip') + this.val('pack') + this.val('melt')))
    )
  }
  get rate() {
    return Math.min(
      2.5,
      Math.max(0.4, this.speed * (1 + this.val('fast') + this.val('duelSpeed') - this.val('slow'))),
    )
  }
  energy(n: number) {
    this.e = Math.min(100, Math.max(0, this.e + (n > 0 ? n * (1 + this.val('gain') - this.val('drain')) : n)))
  }
}
export const weak = (a: Unit[]) => [...a].sort((x, y) => x.fraction - y.fraction)
export const peak = (a: Unit[], fn: (u: Unit) => number) => a.reduce((x, y) => (fn(y) > fn(x) ? y : x))
export const adjacent = (a: Unit[], u: Unit) =>
  a.filter((x) => x !== u).sort((x, y) => Math.abs(x.slot - u.slot) - Math.abs(y.slot - u.slot))
