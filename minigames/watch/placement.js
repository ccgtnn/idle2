function meadowControl(field, read, choose, describe) {
  let drag = null
  const layer = document.createElement('canvas'),
    map = document.createElement('canvas')
  layer.className = 'placement-map'
  layer.width = map.width = 576
  layer.height = map.height = 1024
  const g = layer.getContext('2d'),
    m = map.getContext('2d')
  field.appendChild(layer)
  let active = null,
    hide = 0,
    origin = null
  function reset() {
    drag = null
    field.classList.remove('placingNow')
    active = null
    clearTimeout(hide)
    layer.hidden = true
  }
  reset()
  function mask(units) {
    paintLawns(m, units)
  }
  function show(e) {
    const run = read()
    if (!run) {
      reset()
      return
    }
    const box = field.getBoundingClientRect()
    const x = Math.round(((e.clientX - box.left) * 1152) / box.width),
      y = Math.round(((e.clientY - box.top) * 2048) / box.height)
    const pos = { x, y },
      why = siteReason(run.units, pos)
    layer.hidden = false
    g.clearRect(0, 0, 576, 1024)
    g.drawImage(map, 0, 0)
    const sight = drag && !why ? draftReach(run, drag.hero.unit.i, pos, drag.hero.radius, g) : null
    g.save()
    g.translate(x / 2, y / 2)
    if (drag) {
      if (!bondGlobal(drag.hero.unit)) {
        g.beginPath()
        g.arc(0, 0, (sight?.radius ?? drag.hero.radius) / 2, 0, Math.PI * 2)
        g.fillStyle = why ? '#b33f281f' : sight.warn ? '#ff9c341f' : sightColors[activeTrail] + '20'
        g.fill()
        g.lineWidth = 2
        g.strokeStyle = why ? '#ff9b88' : sight.warn ? '#ffb556' : '#fff1b4'
        g.stroke()
      }
      if (drag.img?.complete && drag.img.naturalWidth) {
        g.save()
        g.beginPath()
        g.arc(0, -70, 38, 0, Math.PI * 2)
        g.clip()
        g.drawImage(drag.img, -38, -108, 76, 76)
        g.restore()
        g.stroke()
      }
    }
    g.fillStyle = why ? '#ac282897' : '#145e49bd'
    g.strokeStyle = why ? '#ffb29c' : '#f3ffc3'
    g.lineWidth = 3
    g.beginPath()
    g.ellipse(0, 0, 36, 19, 0, 0, Math.PI * 2)
    g.fill()
    g.stroke()
    g.textAlign = 'center'
    g.fillStyle = '#fff9d8'
    g.font = 'bold 28px system-ui'
    g.fillText(why ? '×' : '+', 0, 9)
    g.restore()
    const msg = why || (drag ? drag.hero.unit.name + ' · ' + sight.label : 'Отпусти, чтобы выбрать героиню')
    g.font = 'bold 19px system-ui'
    const w = g.measureText(msg).width + 42,
      top = y < 820 ? 817 : 176
    g.fillStyle = '#0c2024ed'
    g.beginPath()
    g.roundRect(288 - w / 2, top, w, 47, 16)
    g.fill()
    g.strokeStyle = why ? '#f49179' : sight?.warn ? '#ffbb66' : sightColors[activeTrail]
    g.lineWidth = 2
    g.stroke()
    g.textAlign = 'center'
    g.fillStyle = '#fff1d1'
    g.fillText(msg, 288, top + 30)
    return { pos, why, run }
  }
  field.addEventListener('pointerdown', (e) => {
    const run = read(),
      button = e.target.closest('[data-unit]')
    if (!run || active !== null || e.button !== 0 || e.isPrimary === false) return
    if (!button && e.target.closest('button,.deployRack,.barTD,.panel,.veil,.meter,.royal,input,select')) return
    reset()
    active = e.pointerId
    origin = run.units
    if (button) {
      const strip = button.parentElement
      drag = {
        button,
        strip,
        sx: e.clientX,
        sy: e.clientY,
        left: strip.scrollLeft,
        hero: describe(+button.dataset.unit),
        img: button.querySelector('img'),
        up: false,
        side: false,
      }
      button.setPointerCapture(e.pointerId)
      return
    }
    field.setPointerCapture(e.pointerId)
    mask(run.units)
    show(e)
    e.preventDefault()
  })
  field.addEventListener('pointermove', (e) => {
    if (active !== e.pointerId) return
    if (drag && !drag.up) {
      const dx = e.clientX - drag.sx,
        dy = e.clientY - drag.sy
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 7) return
      if (drag.side || Math.abs(dx) > Math.abs(dy)) {
        drag.side = true
        if (e.pointerType === 'mouse') drag.strip.scrollLeft = drag.left - dx
        return
      }
      if (!drag.hero || dy >= 0) return
      drag.up = true
      mask(origin)
      field.classList.add('placingNow')
    }
    show(e)
  })
  field.addEventListener('pointerup', (e) => {
    if (active !== e.pointerId) return
    if (drag && !drag.up) {
      reset()
      return
    }
    const end = show(e),
      h = drag?.hero
    active = null
    if (!end || end.run.units !== origin) {
      reset()
      return
    }
    if (end.why) {
      field.classList.remove('placingNow')
      drag = null
      hide = setTimeout(reset, 750)
      return
    }
    reset()
    choose(end.pos, h?.unit)
  })
  for (const type of ['pointercancel', 'lostpointercapture'])
    field.addEventListener(type, (e) => {
      if (active === e.pointerId) reset()
    })
  return reset
}

function Zl(A, e, f, spot = RA[e]) {
  return !RA[e] ||
    !spot ||
    A.units[e] ||
    !A.team.includes(f) ||
    A.gold < gA[f].cost ||
    A.units.filter((r) => r?.i === f).length >= Nr(f)
    ? !1
    : ((A.gold -= gA[f].cost),
      (A.units[e] = {
        x: spot.x,
        y: spot.y,
        skill: A.skill,
        low: !gA[f].key.startsWith('SSR'),
        p: e,
        i: f,
        l: [0, 0],
        paid: gA[f].cost,
        shots: 0,
        wait: 0,
        acid: 0,
        echo: 0,
        streak: 0,
        full: A.phase === 'ready',
        credit: 0,
        damage: 0,
        target: 0,
        focus: 0,
        last: -1e6,
      }),
      !0)
}
function Gl(A, e, f) {
  let r = A.units[e]
  if (!r || !po(r, f) || A.gold < Er(r, f)) return !1
  let t = Er(r, f)
  return ((A.gold -= t), (r.paid += t), r.l[f]++, !0)
}
function _l(A, e) {
  let f = A.units[e]
  f &&
    ((A.gold += Math.floor(f.paid * [0.7, 0.75, 0.8, 0.85][f.skill[1]])),
    (A.units[e] = null),
    (A.traps = A.traps.filter((r) => r.u !== f)),
    (A.zones = A.zones.filter((r) => r.u !== f)))
}
const iceSites = new WeakMap(),
  iceAim = new WeakMap()
function iceCount(world, unit) {
  let n = 0
  for (const trap of world.traps) if (trap.u === unit) n++
  return n
}
function iceSpot(world, u) {
  if (iceCount(world, u) >= 8) return null
  const radius = cA(u)
  let cache = iceSites.get(u)
  if (!cache || cache.radius !== radius) {
    const points = []
    for (let d = 8; d < ee; d += 4) {
      const p = LA(d)
      if (Math.hypot(p.x - u.x, p.y - u.y) > radius + 34) continue
      for (const offset of [0, -36, 36, -18, 18]) {
        let x = p.x - Math.sin(p.angle) * offset,
          y = p.y + Math.cos(p.angle) * offset
        const dist = Math.hypot(x - u.x, y - u.y)
        if (dist <= radius - 4) points.push({ x, y, d, angle: p.angle, dist, offset })
      }
    }
    cache = { points, radius }
    iceSites.set(u, cache)
  }
  if (
    cache.snapshot &&
    cache.snapshot.length === world.traps.length &&
    cache.snapshot.every((trap, i) => trap === world.traps[i])
  )
    return cache.best
  let best = null,
    score = -Infinity
  for (const p of cache.points) {
    let clearance = Infinity,
      along = Infinity,
      own = Infinity
    for (const t of world.traps) {
      const dx = t.x - p.x,
        dy = t.y - p.y
      clearance = Math.min(clearance, dx * dx + dy * dy)
      if (t.u === u) own = Math.min(own, dx * dx + dy * dy)
      if (t.u.i === 4) along = Math.min(along, Math.abs(p.d - t.d))
    }
    if (clearance < 48 * 48 || along < 16) continue
    let value = own === Infinity ? -p.dist : Math.sqrt(own) + Math.min(100, along) * 0.35
    value -= Math.abs(p.offset) * 0.18
    if (value > score) {
      score = value
      best = p
    }
  }
  cache.best = best
  cache.snapshot = world.traps.slice()
  return best
}
function iceThrow(world, u) {
  const spot = iceSpot(world, u)
  if (!spot) return false
  const trap = { x: spot.x, y: spot.y, d: spot.d, angle: spot.angle, u, seed: false, armedAt: world.clock + 6 }
  world.traps.push(trap)
  u.shots++
  u.last = world.t
  iceAim.set(u, trap)
  emitAttack(world, u, trap)
  return true
}

function Ir(A, e, f, r = !1) {
  if (!Number.isFinite(f)) return
  if (A.traps.filter((i) => i.u === e).length >= (e.i === 6 && e.l[1] >= 5 ? 16 : 8)) return
  const t = LA(f)
  ;(A.traps.push({ ...t, u: e, d: f, seed: r }),
    e.i === 6 ? wingEvent(A, e, A.traps.at(-1)) : e.i === 16 && tideEvent(A, e, A.traps.at(-1)),
    (e.i === 16 || e.i === 6) && ((e.trapAt = A.clock), (e.trapX = t.x)))
}
function Co(A, e, f) {
  return f
    ? A.reduce((r, t) => (Math.abs(t - f.d - 18) < Math.abs(r - f.d - 18) ? t : r))
    : A[(e.shots * 7 + Math.floor(A.length * 0.4)) % A.length]
}
function $l(A, e) {
  if (A.traps.filter((t) => t.u === e).length >= (e.i === 6 && e.l[1] >= 5 ? 16 : 8)) return
  const f = Pt(e)
  if (!f.length) return
  const r = A.enemies.find((t) => t.hp > 0 && fA(t, e) <= cA(e))
  return LA(Co(f, e, r)).x
}
function yo(A, e) {
  return A.reduce((f, r) => (Math.abs(r - e.d - 13) < Math.abs(f - e.d - 13) ? r : f))
}
function Lo(A) {
  return A.i === 52 ? (A.l[1] >= 3 ? 9 : A.l[1] ? 5 : 2) : 6
}
function A8(A, e) {
  if (A.traps.filter((i) => i.u === e && !i.mini).length >= Lo(e)) return
  const f = (i) => i.hp > 0 && fA(i, e) <= cA(e),
    r = A.enemies.find((i) => i.brood && f(i)) || A.enemies.find(f)
  if (!r) return
  const t = Pt(e)
  return t.length ? LA(yo(t, r)).x : void 0
}
function e8(A) {
  if (A.phase !== 'ready' || !A.units.some((e) => e && !ke(e.i))) return !1
  if (A.statsTD) {
    A.statsTD.wave = {}
    A.statsTD.num = A.wave
    A.statsTD.missing = false
  }
  ;((A.pulses = []), (A.echoes = []), (A.nodes = []), (A.rubble = []))
  for (const e of A.units)
    e &&
      ((e.spared = e.tyra = e.renew = 0),
      (e.voices = []),
      (e.charged = e.before = null),
      (e.rescues = e.gather = e.pull = e.charge = e.clean = e.refresh = 0),
      (e.healed = e.gate = !1),
      (e.saves = e.resetAt = 0),
      (e.prev = null),
      (e.counts = {}),
      (e.kinds = []),
      (e.thefts = 0),
      (e.elitePaid = !1),
      (e.lastKind = -1),
      (e.stolen = new Set()),
      (e.nextPulse = e.nextWave = e.stealTime = 0),
      e.i === 53 && delete e.pulseAt,
      e.i === 55 && delete e.mirrorAt,
      e.i === 56 && delete e.repairAt,
      delete e.supportAt,
      (e.i === 6 || e.i === 57) && delete e.trapAt,
      e.i === 8 && delete e.goldAt)
  ;((A.phase = 'fight'), (A.t = A.spawn = A.bonus = 0), (A.breach = !1), (A.report = ''))
  for (let e of A.units)
    if (
      e &&
      ((e.full = !0),
      (e.pots = e.gravity = e.heal = 0),
      (e.credit = e.wait = e.acid = e.focus = e.echo = 0),
      (e.last = -1e6),
      e.i === 8 && e.l[1] >= 2)
    ) {
      let f = Pt(e),
        r = f.length ? (e.l[1] >= 3 ? 8 : 4) : 0
      for (let t = 0; t < r; t++) Ir(A, e, f[Math.floor((f.length * (t + 0.5)) / r)], !0)
    }
  return !0
}
function mo(A, e, f = 0) {
  let r = Math.round(
      Bo[e] *
        (1 + (A.stage - 1) * 0.0015 + (A.stage % 12 === 0 ? 0.04 : 0)) *
        (1 + Math.max(0, A.wave - 20) * 0.022) *
        (e === 6 && A.wave === 30 ? 1.35 : 1) *
        (1 + Math.max(0, A.wave - 6) * 0.014 + A.level * (0.09 + 0.009 * A.wave)) *
        (e === 6 ? (A.wave === 10 ? 0.24 : A.wave === 20 ? 0.48 : 0.82) : 1 + Math.max(0, A.wave - 17) * 0.025) *
        (1 + (A.wave - 1) * 0.22),
    ),
    t = {
      ...LA(f),
      d: f,
      k: e,
      id: ++A.id,
      max: r,
      hp: r,
      stop: 0,
      slow: 0,
      ice: 0,
      fire: 0,
      venom: 0,
      dose: 0,
      acid: 0,
      guard: 0,
      dead: !1,
      shield: e === 2 ? Math.round(r * 0.16) : 0,
      brood: e === 6 ? { rage: !1, clock: 0 } : null,
    }
  return (
    t.brood && A.wave === 10 && ((t.elite = 3), (t.shield = Math.round(r * 0.16))),
    t.brood && A.wave === 20 && (t.elite = 5),
    A.enemies.push(t),
    t
  )
}
function Me(A, e, f, v) {
  let r = Math.min(f, 30 - A.bonus)
  ;((A.gold += r),
    (A.bonus += r),
    tally(A, e.i, 'coins', r),
    (e.credit += r),
    v && r > 0 && e.i === 27 && emberShot(A, e, v, 2),
    e.i === 8 && r > 0 && ((e.goldAt = A.clock), wingEvent(A, e, e, false, r)))
}
function fe(A, e, f) {
  ;((e.supportAt = A.clock), (e.supportX = f))
}
function mA(A, e, f, r = 60) {
  A.lines.length < 42 && A.lines.push({ x: e.x, y: e.y, color: f, r, age: 0 })
}
function wA(A, e, f, r = gA[e.i].color, hop = -1, bounce = -1, boost = false, extra = false) {
  const musical = e.i >= 60 && e.i <= 65,
    special =
      musical ||
      e.i === 69 ||
      e.i === 55 ||
      e.i === 59 ||
      bounce >= 0 ||
      hop >= 0 ||
      (e.i >= 9 && e.i <= 50 && e.i !== 16 && A.units.includes(e))
  if (e.i === 69) beaconShot(A, e, f, '', e.ringAt === A.clock ? cA(e) : 0)
  else if (musical) chordShot(A, e, f)
  else if (e.i === 55 || e.i === 59) dawnShot(A, e, f)
  else if (special && e.i >= 48 && e.i <= 50 && hop < 0 && bounce < 0) echoShot(A, e, f, A.units.includes(f))
  else if (special && e.i >= 42 && e.i <= 47 && hop < 0 && bounce < 0) lunarShot(A, e, f, A.units.includes(f))
  else if (special && e.i >= 36 && e.i <= 41 && bounce < 0 && hop < 0) {
    if (e.i !== 41) pearlShot(A, e, f, 0, e, 0, A.units.includes(f))
  } else if (bounce >= 0) plumeShot(A, e, f, bounce)
  else if (special && e.i >= 30) plumeShot(A, e, f, 0, boost, extra)
  else if (hop >= 0) arcShot(A, e, f, 19, hop > 0, Math.min(9, hop) * 32)
  else if (special && e.i >= 24) emberShot(A, e, f, e.i === 28 && (e.l[0] >= 3 || e.shots % 2 === 0) ? 3 : 0)
  else if (special && e.i >= 18) arcShot(A, e, f)
  else if (special && e.i >= 12) tideEvent(A, e, f)
  else if (special) wingEvent(A, e, f, false, r === '#fff8cd' ? 1 : 0)
  if (A.lines.length < 42) {
    const beam = { x: e.x, y: e.y - 50, tx: f.x, ty: f.y - 20, color: r, age: 0 }
    A.lines.push(beam)
    if (special) attackLines.add(beam)
    if (
      e.i < 6 &&
      A.units.includes(e) &&
      r === gA[e.i].color &&
      !A.lines.some((l) => l !== beam && !l.age && l.x === beam.x && l.y === beam.y && l.tx !== void 0)
    )
      attackLines.add(beam)
  }
}
function xf(A, e, f, r, t, i) {
  ;(A.zones.length >= 30 && A.zones.shift(), A.zones.push({ ...LA(f), d: f, r, u: e, kind: t, life: i }))
}
function Ze(A, e) {
  A.slow = Math.max(A.slow, e)
}
function hA(A, e) {
  if (A.brood) {
    Ze(A, 20)
    return
  }
  A.guard || ((A.stop = Math.max(A.stop, e)), (A.guard = e + 30))
}
function V(A, e, f, r, t = !1, i = !0) {
  if (f.hp <= 0) return
  let o = A.tag?.k === f.k && A.tag.until > A.clock && A.units[A.tag.u.p] === A.tag.u ? A.tag.u.l[1] : 0
  ;((o >= 5 || f.crack) && (t = !0),
    f.sign > A.clock && f.mark === 1.25 && (t = !0),
    i && e.nextPower && ((r *= e.nextPower), (e.nextPower = 0)),
    e.sight > A.clock && (t = !0),
    i && e.charged && (r += H8(A, e, f) || 0))
  let n =
    r *
    (1 +
      (e.low ? 0.04 * A.skill[3] : 0) +
      (f.k === 2 || f.k === 3 ? 0.05 * A.skill[4] : f.k === 6 ? 0.06 * A.skill[5] : 0)) *
    (e.inspire || 1) *
    (f.marked || 1) *
    (f.exposed > A.clock ? f.expose : 1) *
    (e.watch >= 2 && [3, 5, 6].includes(f.k) ? (e.watch >= 4 ? 1.35 : 1.2) : 1) *
    (1 + (e.lunch || 0)) *
    (f.sign > A.clock ? f.mark : 1) *
    (f.netEnd > A.clock ? f.net : 1) *
    (o >= 4 ? 1.2 : o >= 2 ? 1.1 : 1) *
    (e.boostEnd > A.clock ? e.boost : 1) *
    (f.curse > 0 ? 1.25 : 1) *
    (f.k === 2 && !t ? Math.min(1, 0.65 + (f.stripEnd > A.clock ? f.strip : 0)) : 1)
  if (f.shield && !t) {
    let s = Math.min(f.shield, n)
    ;((f.shield -= s), (n -= s), tally(A, e.i, 'armor', s))
  }
  ;(n > 0 && b8(A, f, n),
    f.debt && (f.debt.sum += Math.min(f.hp, n)),
    tally(A, e.i, 'hp', Math.min(f.hp, n)),
    f.marked > 1 && n > 0 && tally(A, 51, 'mark'),
    (e.damage += Math.min(f.hp, n)),
    (f.hp -= n),
    f.hp <= 0 && (f.finisher = e.i),
    i &&
      f.hp > 0 &&
      !A.fx.some((s) => s.id === f.id) &&
      A.fx.push({ id: f.id, ticks: 10, x: f.x, y: f.y, k: 0, kill: !1, value: Math.round(n) }))
}
