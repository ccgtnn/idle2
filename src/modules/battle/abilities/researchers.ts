import type { Ability } from './context'
import { peak, adjacent } from '../model'

export const researchers = {
  // Селестия
  cel({ b, a, m, e, en, put, find, line, one, two, relic }) {
    if (one) {
      put(e, 'mirror', 70)
      m.line = e.slot % 2
    } else if (two) {
      const x = find('mirror')
      line(x, 1)
      if (x.has('mirror')) {
        if(relic)b.note(a,relic.name)
        line(x, relic?.value??0.6)
        put(x, 'slow', 30, 0.3)
        x.clear('mirror')
      }
    } else {
      const x = en.find((u) => u.slot % 2 === m.line) ?? e
      line(x, 1.1)
      line(x, 1.1)
    }
  },
  // Тильда
  ssr12({ a, near, front, put, shield, area, one, two }) {
    if (one) put(a, 'turret', 101)
    else if (two) {
      const v = a.effects.get('turret')
      if (v) v.end += 30
      shield(near, 0.14, 40)
    } else {
      if (!a.has('turret')) put(a, 'turret', 101)
      for (let i = 0; i < 4; i++) area(front, 0.55)
      put(a, 'pause', 21)
    }
  },
  // Марен
  ssr13({ e, en, put, hit, delay, one, two }) {
    if (one) delay(e, 20)
    else if (two) put(e, 'resonance', 70)
    else
      en.forEach((x) => {
        delay(x)
        hit(x, 1.2 + (x.has('resonance') ? 1.1 : 0))
        x.clear('resonance')
      })
  },
  // Одетта
  ssr14({ b, a, en, put, row, one, two }) {
    if (one) b.team(a, true).forEach((x) => put(x, 'seen', 50))
    else if (two) row(1).forEach((x) => put(x, 'aim', 50, 0.3))
    else en.forEach((x) => put(x, 'exposed', 60, 0.3))
  },
  // Искра
  ssr15({ t, e, en, put, hit, find, one, two }) {
    if (one) put(e, 'bomb', 80, Math.min(3, e.val('bomb') + 1))
    else if (two) {
      const x = find('bomb'),
        y = adjacent(en, x)[0] ?? x
      put(y, 'bomb', Math.max(1, (x.effects.get('bomb')?.end ?? t + 50) - t), Math.min(3, y.val('bomb') + 1))
    } else {
      const count = en.filter((x) => x.has('bomb')).length
      en.forEach((x) => {
        hit(x, 0.9 + 1.1 * x.val('bomb') * (1 + 0.15 * Math.min(2, count - 1)))
        x.clear('bomb')
      })
    }
  },
  // Виола
  ssr16({ a, shield, row, move, one, two }) {
    if (one) shield(a, 0.2, 50, 'decoy')
    else if (two) {
      move(a)
      shield(a, 0.12, 40)
    } else row(1).forEach((x) => shield(x, (0.25 * a.max) / x.max, 60, 'decoy'))
  },
  // Нелла
  ssr17({ e, en, put, hit, area, one, two }) {
    if (one) en.slice(0, 2).forEach((x) => put(x, 'link', 60))
    else if (two) {
      hit(e, 0.9)
      put(e, 'blind', 40, 0.35)
    } else {
      area(en, 1.3)
      en.filter((x) => [...x.effects.values()].some((y) => y.bad)).forEach((x) => put(x, 'root', 30))
    }
  },
  // Дара
  ssr18({ a, e, front, put, shield, area, one, two }) {
    if (one) put(e, 'strip', 60, 0.25)
    else if (two) shield(a, 0.25, 60, 'wall')
    else {
      const wall = a.has('#wall' + a.slot)
      area(front, wall ? 2.1 : 1.4)
      if (wall) front.forEach((x) => put(x, 'stun', 10))
      a.clear('#wall' + a.slot)
    }
  },
  // Лиора
  ssr19({ t, other, en, put, one, ult }) {
    if (one)
      put(
        peak(en, (x) => x.rate),
        'slow',
        40,
        0.35,
      )
    else
      for (const x of ult
        ? other
        : other.length
          ? [peak(other, (y) => Math.max(y.first, y.id === 30 ? 0 : y.second))]
          : []) {
        if (x.has('reset') || x.id === 41) continue
        const key = x.first >= x.second || x.id === 30 ? 'first' : 'second'
        x[key] = ult ? t + 1 : Math.max(t + 1, x[key] - 20)
        put(x, 'reset', 30)
      }
  },
  // Зора
  ssr20({ en, a, m, friends, high, put, one, two }) {
    if (one) {
      if (m.typeSeen !== undefined && m.typeSeen !== high.mem.type) a.energy(15)
      m.typeSeen = high.mem.type ?? +high.ranged
    } else if (two) friends.forEach((x) => put(x, m.typeSeen ? 'rangeGuard' : 'closeGuard', 50))
    else {
      const key = ['power', 'armor', 'fast'].sort(
        (i, j) => Math.max(...en.map((x) => x.val(j))) - Math.max(...en.map((x) => x.val(i))),
      )[0]
      const v = Math.max(...en.map((x) => x.val(key)))
      friends.forEach((x) => put(x, v ? key : 'power', v ? 50 : 40, v || 0.15))
    }
  },
} satisfies Record<string, Ability>
