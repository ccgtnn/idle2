import type { Ability } from './context'
import { peak } from '../model'

export const allies = {
  // Эйра
  wolf({ w, e, put, hit, shield, row, delay, one, two }) {
    if (one) put(w, 'block', 40)
    else if (two) {
      hit(e, 1.1)
      delay(e)
    } else {
      row(0).forEach((x) => shield(x, 0.15))
      put(e, 'stun', 10)
    }
  },
  // Севра
  sr02({ en, put, hit, move, find, one, two, ult }) {
    if (one)
      put(
        peak(en, (x) => x.rate),
        'prey',
        50,
      )
    else {
      const x = find('prey')
      hit(x, two ? 1.35 : 2.2)
      if (ult) {
        move(x, 'front')
        put(x, 'root', 30)
      }
    }
  },
  // Вельма
  sr03({ en, back, put, hit, one, two }) {
    if (one)
      back.forEach((x) => {
        put(x, 'net', 40)
        put(x, 'slow', 40, 0.2)
      })
    else if (two)
      en.forEach((x) => {
        if (x.has('net')) {
          x.effects.get('net')!.end += 10
          put(x, 'slow', 20, 0.2)
        }
      })
    else
      back.slice(0, 2).forEach((x) => {
        put(x, 'root', 20)
        hit(x, 1.35)
      })
  },
  // Мира
  cat({ a, e, put, hit, move, one, two }) {
    if (one) hit(e, 1.45)
    else if (two) {
      move(a)
      put(a, 'aim', 40, 0.2)
    } else {
      hit(e, 0.7)
      hit(e, 0.7)
      hit(e, 0.7, 0.4)
    }
  },
  // Шана
  r02({ e, put, hit, move, one, two }) {
    if (one) hit(e, 1.3)
    else if (two) move(e)
    else {
      hit(e, 1.9)
      put(e, 'stun', 7)
    }
  },
  // Ривена
  sr04({ a, en, put, hit, move, one, two }) {
    const x = peak(en, (y) => y.armor)
    if (one) {
      move(x, 'front')
      put(a, 'armor', 40, (0.2 * x.armor) / a.def)
    } else if (two) put(x, 'strip', 40, 0.2)
    else
      en.sort((x, y) => y.armor - x.armor)
        .slice(0, 2)
        .forEach((y) => {
          hit(y, en.length > 1 ? 1.7 : 1.5)
          if (en.length > 1) put(y, 'stun', 10)
        })
  },
  // Сильва
  sr05({ m, en, front, hit, area, one, two, ult }) {
    if (two) {
      area(en.slice(0, 2), m.boost ? 1.8 : 1.2)
      m.boost = 0
    } else {
      front.forEach((x) => {
        x.basic -= x.rate * (one ? 1 : 1.5)
        if (ult) hit(x, 1.35)
      })
      m.boost = 1
    }
  },
  // Брина
  sr06({ en, put, hit, find, one, two }) {
    const x = find('specimen')
    if (one)
      put(
        peak(en, (u) => u.max),
        'specimen',
        60,
      )
    else if (two) {
      hit(x, 0.65)
      hit(x, 0.65)
    } else {
      hit(x, 2.2)
      put(x, 'specimen', 40)
    }
  },
  // Энни
  r03({ m, team, e, put, row, one, two }) {
    if (one) {
      const x = peak(team, (x) => -x.rate)
      x.basic += 0.4
      if ((m.flash = (m.flash || 0) + 1) % 3 === 0) x.energy(6)
    } else if (two) put(e, 'seen', 50)
    else row(1).forEach((x) => put(x, 'fast', 40, 0.15))
  },
  // Делла
  r04({ a, e, put, hit, move, one, two }) {
    if (one) put(a, 'line', 60)
    else if (two) {
      move(e)
      hit(e, 0.95)
    } else {
      put(a, 'barrier', 20)
      hit(e, 1.35)
    }
  },
  // Лисса
  fox({ b, r, w, heal, one, two }) {
    if (one) heal(w, 1.55)
    else if (two) {
      b.clean(w)
      heal(w, 0.6)
    } else {
      r.slice(0, 2).forEach((x) => heal(x, 1.1))
      heal(w, 0.5)
    }
  },
  // Ясна
  sr08({ r, w, put, heal, one, two }) {
    if (two) put(w, 'free', 40)
    else
      r.slice(0, one ? 1 : 2).forEach((x) => {
        const held = x.has('root')
        if (held) {
          x.clear('root')
          put(x, 'fast', 30, 0.2)
        }
        heal(x, one ? 0.95 : held ? 1.6 : 1)
      })
  },
  // Мелисса
  sr09({ team, w, near, put, heal, row, one, ult }) {
    if (ult) {
      team.forEach((x) => {
        if (x.has('comb')) heal(x, 0.9)
        x.clear('comb')
      })
      row(0).forEach((x) => put(x, 'comb', 60))
    } else put(one ? w : near, 'comb', 60)
  },
  // Агата
  r05({ b, r, w, put, heal, one, two }) {
    if (two) put(w, 'hotHeal', 31, 0.3)
    else {
      const x = r.find((x) => x.has('poison'))
      if (x) {
        b.detox(x)
        heal(x, 0.45)
      }
      r.slice(0, one ? 1 : 2).forEach((x) => heal(x, one ? 0.9 : 0.85))
    }
  },
  // Рони
  r06({ w, heal, shield, one, two, ult }) {
    heal(w, one ? 1.1 : two ? 0.75 : 1.75)
    if (!one) shield(w, ult ? 0.07 : 0.05, 40)
  },
  // Тася
  sr10({ b, a, scale, m, e, en, put, shield, move, sleep, one, two }) {
    if (one) {
      sleep(40)
      shield(a, 0.18, 40)
    } else if (two) put(e, 'taunt', 20)
    else {
      const x = en.find((x) => x.slot === m.who) ?? e
      move(x, 'front')
      b.strike(a, x, 2 * scale, true, 0, true)
    }
  },
  // Нивея
  sr11({ en, mage, put, shield, row, delay, one, two }) {
    if (one) put(mage, 'mute', 20)
    else if (two) row(1).forEach((x) => shield(x, 0.12, 40))
    else {
      delay(mage)
      en.filter((x) => x.row === mage.row).forEach((x) => put(x, 'weak', 40, 0.15))
    }
  },
  // Элирия
  sr12({ a, e, en, back, put, area, one, two }) {
    if (one) put(a, 'dodge', 30, 0.3)
    else if (two) put(en.find((x) => x.role === 'стрелок') ?? e, 'blind', 40, 0.3)
    else {
      area(back, 1.45)
      put(a, 'avoidBasic', 10)
    }
  },
  // Бонита
  r07({ a, e, put, hit, shield, one, two }) {
    if (one) put(e, 'root', 20)
    else if (two) shield(a, 0.15, 40)
    else {
      hit(e, 1.4)
      put(e, 'root', 20)
    }
  },
  // Лианна
  r08({ a, w, near, put, heal, shield, one, two }) {
    if (one) heal(near, 0.9)
    else if (two) put(a, 'pillow', 60, 0.4)
    else {
      shield(w, 0.12)
      heal(w, 0.6)
    }
  },
} satisfies Record<string, Ability>
