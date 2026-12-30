import type { Ability } from './context'

export const enemies = {
  // Панцирник
  shell({ a, front, high, put, hit, shield, one, ult }) {
    if (ult)
      front.forEach((x) => {
        hit(x, 1.7)
        put(x, 'stun', 12)
      })
    else if (one) shield(a, 0.18)
    else put(high, 'taunt', 25)
  },
  // Скакун
  runner({ a, e, far, hit, move, one, ult }) {
    if (!one || move(a)) hit(a.has('root') || a.has('taunt') ? e : far, ult ? 2.6 : 1.35)
  },
  // Споровик
  spores({ e, far, en, put, area, one, two }) {
    if (one) put(far, 'mute', 25)
    else if (two) put(e, 'stun', 15)
    else {
      area(en, 1.2)
      en.forEach((x) => put(x, 'slow', 35, 0.3))
    }
  },
  // Ремонтник
  repair({ team, w, heal, shield, one, ult }) {
    if (ult) team.forEach((x) => heal(x, 1.6))
    else if (one) heal(w, 1.6)
    else shield(w, 0.15)
  },
  // Страж шлюза
  gatekeeper({ far, en, front, put, hit, area, one, two }) {
    if (one) area(front, 1.5)
    else if (two) {
      hit(far, 1.8)
      put(far, 'stun', 15)
    } else area(en, 1.55)
  },
} satisfies Record<string, Ability>
