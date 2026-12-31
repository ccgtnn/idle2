const orders = ['Авто', 'Первый', 'Последний', 'Сильнейший', 'Ближний']
function canAim(u) {
  return !!gA[u.i].d && ![4, 6, 16].includes(u.i)
}
function waveGunner(u) {
  return !!u && canAim(u) && u.i !== 53
}
function validQuarry(u, now) {
  if (u.quarry === undefined) return true
  if (!waveGunner(u) || !u.quarry || Object.getPrototypeOf(u.quarry) !== Object.prototype) return false
  return Object.entries(u.quarry).every(
    ([w, k]) =>
      String(+w) === w &&
      Number.isInteger(+w) &&
      +w >= now &&
      +w <= x8.length &&
      Number.isInteger(k) &&
      x8[w - 1].includes(k),
  )
}
function applyQuarry(u, wave, k) {
  if (k == null) {
    if (!u.quarry || !Object.hasOwn(u.quarry, wave)) return false
    delete u.quarry[wave]
    if (!Object.keys(u.quarry).length) delete u.quarry
  } else {
    if (!waveGunner(u) || !Number.isInteger(wave) || !x8[wave - 1]?.includes(k) || u.quarry?.[wave] === k)
      return false
    ;(u.quarry ??= {})[wave] = k
  }
  return true
}
function prioritize(unit, list, wave) {
  const p = unit.order,
    wanted = unit.quarry?.[wave]
  if (wanted === undefined && (!p || list.length < 2)) return false
  let best = 0,
    score = -Infinity,
    matched = false
  for (let i = 0; i < list.length; i++) {
    const v = list[i],
      hit = wanted !== undefined && v.k === wanted
    if (matched && !hit) continue
    if (hit && !matched) {
      matched = true
      best = i
      score = -Infinity
      if (!p) break
    }
    if (!p) continue
    const s = p === 1 ? v.d : p === 2 ? -v.d : p === 3 ? v.hp : -((unit.x - v.x) ** 2 + (unit.y - v.y) ** 2)
    if (s > score || (s === score && v.d > list[best].d)) {
      best = i
      score = s
    }
  }
  if (best) {
    const b = list[best]
    for (let j = best; j > 0; j--) list[j] = list[j - 1]
    list[0] = b
  }
  return matched
}
const Lineup = Tf({
  props: { run: {}, money: {}, count: {} },
  setup(props) {
    const open = lA(!props.count),
      run = props.run
    const team = run.team.slice().sort((a, b) => gA[a.i].cost - gA[b.i].cost)
    return () => {
      let money = props.money,
        count = props.count
      return B('div', { class: 'deployRack' }, [
        B(
          'button',
          { class: 'deployTab', onClick: () => (open.value = !open.value), 'aria-expanded': open.value },
          open.value ? 'Свернуть  ▾' : '＋  Героини  ·  ' + count + '/10',
        ),
        open.value
          ? B('div', { class: 'deployWindow' }, [
              B('div', { class: 'deployHelp' }, 'Листай вбок · тяни портрет на поляну'),
              B(
                'div',
                { class: 'deployStrip' },
                team.map((h) => {
                  const cost = gA[h.i].cost,
                    off = !run.free(h) || money < cost || count >= 10
                  return B(
                    'button',
                    {
                      key: h.i,
                      'data-unit': h.i,
                      'aria-label': h.name + ' · ' + cost,
                      'aria-disabled': off,
                      class: off ? 'dim' : '',
                    },
                    [
                      B('img', { src: faceArt[h.i] || h.image, alt: h.name, draggable: false, loading: 'lazy' }),
                      B('b', null, run.free(h) ? cost + ' ◈' : '—'),
                    ],
                  )
                }),
              ),
            ])
          : null,
      ])
    }
  },
})

// Arc-length intervals on the active trail. A bend may enter the same circle repeatedly.
function sightSpans(site, radius, edge = false) {
  const spans = []
  let d = 0
  for (let k = 0; k < Sr.length; k++) {
    const a = Cf[k],
      b = Cf[k + 1],
      len = Sr[k]
    if (!len) continue
    const ux = (b.x - a.x) / len,
      uy = (b.y - a.y) / len,
      dx = site.x - a.x,
      dy = site.y - a.y
    const along = dx * ux + dy * uy,
      off = Math.abs(dx * uy - dy * ux)
    const h = edge ? Math.min(off, Math.abs(off - 18), Math.abs(off - 36)) : off
    if (h < radius) {
      const half = Math.sqrt(radius * radius - h * h),
        lo = d + Math.max(0, along - half),
        hi = d + Math.min(len, along + half)
      if (hi > lo) {
        const last = spans.at(-1)
        if (last && last[1] + 0.00001 >= lo) last[1] = hi
        else spans.push([lo, hi])
      }
    }
    d += len
  }
  return spans
}
const laneCache = new WeakMap()
function Pt(u) {
  const radius = cA(u),
    cache = laneCache.get(u)
  if (cache && cache.radius === radius && cache.trail === activeTrail && cache.x === u.x && cache.y === u.y)
    return cache.points
  const points = []
  for (const [from, to] of sightSpans(u, radius)) {
    const n = points.length
    for (let d = Math.ceil(from / 26) * 26; d < to; d += 26) if (fA(LA(d), u) < radius - 10) points.push(d)
    if (points.length === n) points.push((from + to) / 2)
  }
  laneCache.set(u, { points, radius, trail: activeTrail, x: u.x, y: u.y })
  return points
}
const sightColors = ['#8bffdb', '#ffdc81', '#94ecff']
function traceReach(ctx, from, to) {
  const p = LA(from),
    q = LA(to)
  ctx.moveTo(p.x, p.y)
  for (let k = 0, d = 0; k < Sr.length; k++) {
    d += Sr[k]
    if (d >= to) break
    if (d > from && k + 2 < Cf.length) {
      const a = Cf[k],
        b = Cf[k + 1],
        c = Cf[k + 2]
      const bend = Math.min(38, (d - from) / 2, (to - d) / 2, Sr[k] * 0.45, Sr[k + 1] * 0.45)
      if (!bend) continue
      ctx.lineTo(b.x + ((a.x - b.x) * bend) / Sr[k], b.y + ((a.y - b.y) * bend) / Sr[k])
      ctx.quadraticCurveTo(
        b.x,
        b.y,
        b.x + ((c.x - b.x) * bend) / Sr[k + 1],
        b.y + ((c.y - b.y) * bend) / Sr[k + 1],
      )
    }
  }
  ctx.lineTo(q.x, q.y)
}
// Describe the primary effect only. Passive bonuses and conditional cleanses
// have different rules, and a cleanse cannot promise a target before a hit.
function bondGlobal(u) {
  return (u.i === 68 && !u.l?.[0]) || ([8, 36, 39, 56, 60].includes(u.i) && !u.l?.[1])
}
function bondSight(world, id, site, radius, ctx, ink) {
  const u = site.l ? site : { ...site, i: id, l: [0, 0], skill: world.skill }
  const [a, b] = u.l
  if (bondGlobal(u))
    return {
      label: id === 60 ? 'Очистка по всей карте' : [8, 36].includes(id) ? 'Доход за волну' : 'Защита ворот',
    }
  const eligible = world.units.filter((v) => v && !ke(v.i) && fA(v, u) <= radius)
  eligible.sort((x, y) => fA(x, u) - fA(y, u))
  let targets = eligible,
    rule = 'Все в радиусе',
    conditional = false
  switch (id) {
    case 68:
      targets = eligible.slice(0, a >= 5 ? 10 : a >= 3 ? 2 : 1)
      rule = 'Повязка'
      break
    case 36:
      targets = eligible.slice(0, b >= 5 ? 10 : b >= 3 ? 2 : 1)
      rule = 'Ближайшие'
      break
    case 37:
      targets = eligible.slice(0, a >= 5 ? 10 : a >= 3 ? 3 : 2)
      rule = a >= 5 ? 'Все в радиусе' : 'Ближайшие'
      break
    case 47:
      targets = eligible.filter((v) => ![4, 6, 16].includes(v.i)).slice(0, [1, 2, 3, 4, 4, 10][b])
      rule = 'Заряд выстрела'
      break
    case 55:
      targets = eligible.slice(0, 1)
      rule = 'Ближайшая'
      break
    case 64:
    case 65: {
      const priority = eligible.slice().sort((x, y) => y.paid - x.paid)
      if (id === 64 && b && b < 5) {
        const index = Math.floor(world.t / (b >= 3 ? 40 : 80)) % priority.length
        targets = priority.length ? [priority[index]] : []
        rule = 'По очереди'
      } else {
        targets = priority.slice(0, id === 64 ? (b === 5 ? 10 : 1) : b >= 4 ? 5 : b ? 3 : 1)
        rule = id === 64 && b === 5 ? 'Все в радиусе' : 'По вложениям'
      }
      break
    }
    case 66:
      targets = eligible.slice(0, Math.max(a >= 3 ? 2 : 1, b >= 4 ? 3 : 1))
      rule = 'Ближайшие'
      break
    case 17:
    case 46:
    case 49:
    case 67:
      rule = 'Снятие кислоты'
      conditional = true
      break
    case 58:
    case 59:
      rule = 'Под защитой'
      conditional = true
      break
    case 56:
      rule = 'При угрозе воротам'
      conditional = true
      break
    case 60:
      rule = 'Медпункт'
      conditional = true
      break
  }
  const n = targets.length
  const label = n
    ? (conditional ? 'В зоне · ' : 'Цели · ') + n + (eligible.length > n ? ' из ' + eligible.length : '')
    : id === 47 && eligible.length
      ? 'Нет целей для заряда'
      : 'Нет союзниц рядом'
  if (ctx && n) {
    ctx.save()
    ctx.scale(0.5, 0.5)
    ctx.lineCap = 'round'
    ctx.beginPath()
    for (const v of targets) {
      ctx.moveTo(v.x + 76, v.y)
      ctx.ellipse(v.x, v.y, 76, 39, 0, 0, Math.PI * 2)
    }
    for (const [w, color, alpha] of [
      [18, '#112330', 0.46],
      [10, ink, 0.94],
      [3, '#ffffdf', 1],
    ]) {
      ctx.lineWidth = w
      ctx.strokeStyle = color
      ctx.globalAlpha = alpha
      ctx.stroke()
    }
    ctx.restore()
  }
  return { label, rule, targets, conditional, warn: !n }
}
function bondRow(data) {
  const names = data.targets.map((t) => gA[t.i].n)
  return B('div', { class: 'bondRow', 'aria-label': data.rule + ' · ' + names.join(', ') }, [
    B('span', { class: 'bondRule' }, data.rule),
    B('div', { class: 'bondFaces' }, [
      ...data.targets
        .slice(0, 5)
        .map((t, i) =>
          B('img', { key: t.p ?? i, src: faceArt[t.i], alt: names[i], title: names[i], draggable: false }),
        ),
      names.length === 1
        ? B('b', null, names[0])
        : names.length > 5
          ? B('b', null, '+' + (names.length - 5))
          : null,
    ]),
  ])
}

function fieldSight(world, id, site, radius, ctx, ink = sightColors[activeTrail]) {
  if (!site) return { label: '' }
  if (ke(id) && id !== 51 && !(id === 8 && site.l?.[1])) return bondSight(world, id, site, radius, ctx, ink)
  let label,
    warn = false
  if (ctx) {
    ctx.save()
    ctx.scale(0.5, 0.5)
    ctx.beginPath()
  }
  {
    const spans = sightSpans(site, radius - (id === 4 ? 4 : 0), id === 4)
    let total = 0
    for (const [from, to] of spans) {
      if (id === 4 && Math.max(8, Math.ceil(from / 4) * 4) >= Math.min(ee, to)) continue
      total += to - from
      if (!ctx) continue
      traceReach(ctx, from, to)
    }
    const share = (100 * total) / ee
    warn = !total
    label = warn
      ? 'Дорога вне радиуса'
      : (id === 4 ? 'Капканы · ' : 'В радиусе · ') + (share < 1 ? '<1' : Math.round(share)) + '% пути'
  }
  if (ctx) {
    if (!warn) {
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'
      for (const [width, color, alpha] of [
        [35, '#0e2334', 0.32],
        [24, '#142a31', 0.53],
        [15, ink, 0.96],
        [5, '#fffce3', 0.9],
      ]) {
        ctx.strokeStyle = color
        ctx.globalAlpha = alpha
        ctx.lineWidth = width
        ctx.stroke()
      }
    }
    ctx.restore()
  }
  return { label, warn }
}
// Coverage is a snapshot of attack ranges, including potential trap sites.
function reachBands(units) {
  const events = [
      [0, 0],
      [ee, 0],
    ],
    lengths = [0, 0, 0],
    bands = []
  for (const u of units) {
    if (!u || ke(u.i)) continue
    const ice = u.i === 4
    for (const [lo, hi] of sightSpans(u, cA(u) - (ice ? 4 : 0), ice)) {
      if (ice && Math.max(8, Math.ceil(lo / 4) * 4) >= Math.min(ee, hi)) continue
      events.push([lo, 1], [hi, -1])
    }
  }
  events.sort((a, b) => a[0] - b[0])
  let last = 0,
    count = 0
  for (const [d, delta] of events) {
    if (d > last) {
      const tier = Math.min(count, 2),
        tail = bands.at(-1)
      lengths[tier] += d - last
      if (tail && tail[2] === tier) tail[1] = d
      else bands.push([last, d, tier])
    }
    last = d
    count += delta
  }
  return { bands, lengths }
}
function viewPercent(value) {
  const p = (value / ee) * 100
  if (p < 0.00001) return '0%'
  if (p < 0.5) return '<1%'
  if (p >= 99.5 && p < 99.99999) return '>99%'
  return Math.round(p) + '%'
}
function reachView(world, u, params, mode) {
  if (world.units.some(localSource)) {
    const index = world.units.indexOf(u),
      projected = relayBase(world).group.units
    if (index !== -1) u = projected[index]
    world = { units: projected, t: world.t }
    if (params.after && params.path != null) {
      const probe = { ...u, l: u.l.slice() }
      probe.l[params.path] = params.level
      params = { ...params, after: cA(probe) }
    }
  }
  const now = cA(u),
    after = params.after || now,
    all = mode === 'team',
    compare = mode === 'next',
    radius = compare ? after : now
  const colors = ['#ff937a', '#6ff3e1', '#ffd674']
  const info = [],
    legend = (color, label) => info.push({ color, label })
  let bands = []
  if (all) {
    const result = reachBands(world.units)
    bands = result.bands
    const raw = result.lengths.map((v) => (v * 100) / ee),
      pct = raw.map(Math.floor)
    const order = [0, 1, 2].sort((i, j) => raw[j] - pct[j] - (raw[i] - pct[i]))
    for (let i = 0, n = 100 - pct[0] - pct[1] - pct[2]; i < n; i++) pct[order[i]]++
    ;['Вне зон', 'Одна', 'Две и более'].forEach((t, k) =>
      legend(
        colors[k],
        t +
          ' · ' +
          (pct[k] === 0 && raw[k] > 0.00001 ? '<1' : pct[k] === 100 && raw[k] < 99.99999 ? '>99' : pct[k]) +
          '%',
      ),
    )
  } else if (u.i === 51 || u.i === 8) {
    for (const [from, to] of sightSpans(u, radius)) bands.push([from, to, 1])
    legend(
      colors[1],
      u.i === 51 ? 'Метка · ' + viewPercent(bands.reduce((n, v) => n + v[1] - v[0], 0)) + ' пути' : 'Зона корней',
    )
  } else if (ke(u.i)) {
    const current = fieldSight(world, u.i, u, now),
      before = current.label,
      afterText = fieldSight(world, u.i, u, radius).label
    legend(colors[1], before)
    if (!compare && current.targets?.length)
      legend(colors[2], current.targets.length === 1 ? gA[current.targets[0].i].n : current.rule)
    if (compare) legend(colors[2], 'После · ' + afterText.replace(/^(Цели|В зоне) · /, ''))
  } else {
    const solo = reachBands([u])
    if (compare) {
      const preview = { ...u, l: u.l.slice() }
      preview.l[params.path] = params.level
      const both = reachBands([u, preview])
      bands = both.bands.map(([x, y, t]) => [x, y, [0, 2, 1][t]])
      legend(colors[1], 'Сейчас · ' + viewPercent(solo.lengths[1]))
      legend(colors[2], 'После · ' + viewPercent(both.lengths[2] + both.lengths[1]))
    } else {
      bands = solo.bands
      legend(
        colors[1],
        ([4, 6, 16, 52, 57].includes(u.i) ? 'Зона ловушек' : 'В радиусе') + ' · ' + viewPercent(solo.lengths[1]),
      )
    }
  }
  function paint(el) {
    const g = el.getContext('2d')
    g.save()
    g.scale(0.5, 0.5)
    const circle = (r, color, dash) => {
      g.beginPath()
      g.arc(u.x, u.y, r, 0, 2 * Math.PI)
      g.fillStyle = color + '13'
      g.fill()
      g.setLineDash(dash)
      g.strokeStyle = color
      g.lineWidth = 4
      g.stroke()
      g.setLineDash([])
    }
    if (!all) {
      if (compare) circle(after, colors[2], [])
      circle(now, colors[1], compare ? [14, 10] : [])
      if (ke(u.i) && u.i !== 51 && u.i !== 8) {
        g.save()
        g.scale(2, 2)
        if (compare) fieldSight(world, u.i, u, radius, g, colors[2])
        fieldSight(world, u.i, u, now, g, colors[1])
        g.restore()
      }
    }
    g.lineJoin = 'round'
    g.lineCap = 'round'
    for (const tier of [0, 1, 2]) {
      if (!tier && !all) continue
      g.beginPath()
      for (const [lo, hi, k] of bands) if (k === tier) traceReach(g, lo, hi)
      if (!tier) g.setLineDash([12, 25])
      for (const [w, c, a] of [
        [34, '#102134', 0.28],
        [23, '#142331', 0.63],
        [15, colors[tier], 1],
        [5, '#fffbd9', 0.78],
      ]) {
        g.lineWidth = w * (tier ? 1 : 0.75)
        g.strokeStyle = c
        g.globalAlpha = a
        g.stroke()
      }
      g.setLineDash([])
    }
    g.restore()
  }
  return { info, paint }
}
const WatchMap = Tf({
  props: { run: {}, unit: {}, params: {} },
  emits: ['back'],
  setup(props, { emit }) {
    const unit = props.unit,
      plan = props.params,
      world = props.run.world
    const mode = lA(plan.after ? 'next' : 'team'),
      top = lA(false)
    const tabs = [['team', 'Отряд']]
    if (!bondGlobal(unit)) tabs.push(['self', gA[unit.i].n])
    if (plan.after) tabs.push(['next', 'Ур. ' + plan.level])
    const pages = new Map()
    function back() {
      emit('back')
    }
    return () => {
      const id = mode.value
      if (!pages.has(id)) pages.set(id, reachView(world, unit, plan, id))
      const data = pages.get(id)
      return B(
        'div',
        {
          class: 'watchLayer',
          onKeydown: (e) => {
            if (e.key === 'Escape') back()
          },
        },
        [
          B('canvas', {
            key: id,
            class: 'watchInk',
            width: 576,
            height: 1024,
            'aria-hidden': 'true',
            onVnodeMounted: (v) => data.paint(v.el),
          }),
          B('button', {
            class: 'dockSwap',
            type: 'button',
            'aria-label': 'Перенести панель ' + (top.value ? 'вниз' : 'наверх'),
            onClick: () => (top.value = !top.value),
          }),
          B('div', { class: top.value ? 'watchDock highDock' : 'watchDock' }, [
            B('div', { class: 'watchControls' }, [
              ...tabs.map(([k, name]) =>
                B(
                  'button',
                  { key: k, class: 'watchTab', 'aria-pressed': id === k, onClick: () => (mode.value = k) },
                  name,
                ),
              ),
              B(
                'button',
                {
                  class: 'watchBack',
                  onClick: back,
                  onVnodeMounted: (v) => v.el.focus?.({ preventScroll: true }),
                },
                'Назад',
              ),
            ]),
            B(
              'div',
              { class: 'watchInfo', 'aria-live': 'polite' },
              data.info.map((i) => B('span', { style: { '--inkColor': i.color } }, i.label)),
            ),
          ]),
        ],
      )
    }
  },
})

// Cache only the occupied ranges. A pointer move changes the candidate, not the team.
const formationCache = new WeakMap()
function placedReach(world) {
  const units = world.units
  let cache = formationCache.get(world)
  if (cache && cache.trail === activeTrail && cache.slots.length === units.length) {
    let match = true
    for (let i = 0; i < units.length; i++) {
      const u = units[i],
        slot = cache.slots[i]
      if (u ? !slot || u.i !== slot.id || slot.x !== u.x || slot.y !== u.y || slot.r !== cA(u) : !!slot) {
        match = false
        break
      }
    }
    if (match) return cache
  }
  const team = reachBands(units),
    bands = []
  for (const [a, b, tier] of team.bands) {
    const covered = !!tier
    if (bands.length && bands.at(-1)[2] === covered) bands.at(-1)[1] = b
    else bands.push([a, b, covered])
  }
  cache = {
    trail: activeTrail,
    bands,
    covered: team.lengths[1] + team.lengths[2],
    slots: units.map((u) => u && { id: u.i, x: u.x, y: u.y, r: cA(u) }),
  }
  formationCache.set(world, cache)
  return cache
}
// Use a detached lineup. Slot order is significant when distance and cost tie.
const relayCache = new WeakMap()
function localSource(u) {
  return u && ke(u.i) && u.i !== 51 && u.i !== 8 && !bondGlobal(u)
}
// Preview a vacant slot without touching combat state, cooldowns or currency.
function tradePreview(run, slot) {
  const world = run.world,
    unit = world.units[slot]
  if (!unit) return null
  const lineup = world.units.slice()
  lineup[slot] = null
  const full = relayGroup(world, world.units),
    left = relayGroup(world, lineup)
  const before = reachBands(full.units),
    after = reachBands(left.units)
  const spans = [[], [], []],
    sizes = [0, 0, 0]
  for (let i = 0, j = 0; i < before.bands.length && j < after.bands.length;) {
    const [a, b, c] = before.bands[i],
      [d, e, f] = after.bands[j]
    const start = Math.max(a, d),
      end = Math.min(b, e)
    if (end > start && (c || f)) {
      const key = !f ? 0 : !c ? 2 : 1,
        parts = spans[key],
        tail = parts.at(-1)
      if (tail && tail[1] === start) tail[1] = end
      else parts.push([start, end])
      sizes[key] += end - start
    }
    if (b <= e) i++
    if (e <= b) j++
  }
  const affected = [],
    added = []
  function collect(from, to, out) {
    for (const link of from.links) {
      const twin = to.links.find((x) => x.u === link.u)
      for (const t of link.info.targets)
        if (t !== unit && !twin?.info.targets.includes(t) && !out.includes(t)) out.push(t)
    }
  }
  collect(full, left, affected)
  collect(left, full, added)
  const traps = world.traps.filter((t) => t.u === unit).length,
    zones = world.zones.filter((t) => t.u === unit).length
  return {
    unit,
    slot,
    refund: run.refund(unit),
    spans,
    sizes,
    before: ee - before.lengths[0],
    after: ee - after.lengths[0],
    beforeDouble: before.lengths[2],
    afterDouble: after.lengths[2],
    affected,
    added,
    traps,
    zones,
    last: !ke(unit.i) && !lineup.some((t) => t && !ke(t.i)),
  }
}
function tradePaint(el, plan) {
  const g = el.getContext('2d')
  g.save()
  g.scale(0.5, 0.5)
  g.lineCap = 'round'
  g.lineJoin = 'round'
  for (const k of [1, 2, 0]) {
    if (!plan.spans[k].length) continue
    g.beginPath()
    for (const [a, b] of plan.spans[k]) traceReach(g, a, b)
    const loss = k === 0,
      normal = k === 1
    g.setLineDash(loss ? [17, 24] : [])
    for (const [width, color, opacity] of [
      [32, '#14202c', 0.33],
      [23, '#18222c', 0.65],
      [15, ['#ff826f', '#83ced7', '#7ffdb4'][k], 1],
      [5, '#fff8e3', 0.78],
    ]) {
      g.strokeStyle = color
      g.lineWidth = width * (normal ? 0.63 : 1)
      g.globalAlpha = opacity * (normal ? 0.76 : 1)
      g.stroke()
    }
  }
  g.setLineDash([])
  g.globalAlpha = 1
  for (const [units, color] of [
    [plan.affected, '#ff9e89'],
    [plan.added, '#7ffdb4'],
    [[plan.unit], '#ffdf92'],
  ]) {
    g.beginPath()
    for (const u of units) {
      g.moveTo(u.x + 77, u.y)
      g.ellipse(u.x, u.y, 77, 38, 0, 0, Math.PI * 2)
    }
    g.lineWidth = 15
    g.strokeStyle = '#131c28ad'
    g.stroke()
    g.lineWidth = 7
    g.strokeStyle = color
    g.stroke()
  }
  g.restore()
}
const TradePanel = Tf({
  props: { run: {}, slot: {} },
  emits: ['back', 'confirm'],
  setup(props, { emit }) {
    const plan = tradePreview(props.run, props.slot)
    if (!plan) return () => null
    const u = plan.unit,
      name = gA[u.i].n
    const high = lA(u.y > 1060),
      armed = lA(false)
    let done = false
    const unlock = setTimeout(() => {
      armed.value = true
    }, 380)
    function finish(confirm) {
      if (done || (confirm && !armed.value)) return
      done = true
      clearTimeout(unlock)
      emit(confirm ? 'confirm' : 'back', plan)
    }
    function bar(title, value, full) {
      return B('div', { class: 'tradeStat' }, [
        B('span', null, title),
        B('b', null, viewPercent(value) + ' → ' + viewPercent(full)),
      ])
    }
    function targets(text, units, kind) {
      if (!units.length) return null
      return B('div', { class: 'tradeTargets ' + kind }, [
        B('span', null, text),
        B('div', null, [
          ...units.map((t) =>
            B('img', { key: t.p, src: faceArt[t.i], alt: gA[t.i].n, title: gA[t.i].n, draggable: false }),
          ),
          units.length === 1 ? B('b', null, gA[units[0].i].n) : null,
        ]),
      ])
    }
    const delta = Math.round((100 * plan.before) / ee) - Math.round((100 * plan.after) / ee)
    const change = (k) => {
      if (!plan.sizes[k]) return ''
      const plus = Math.max(-delta, Math.round((plan.sizes[2] * 100) / ee))
      const value = k === 2 ? plus : plus + delta
      return value <= 0 ? '<1%' : value === 100 && plan.sizes[k] < ee - 0.00001 ? '>99%' : value + '%'
    }
    const removed = [plan.traps ? 'Ловушки · ' + plan.traps : '', plan.zones ? 'Зоны · ' + plan.zones : '']
      .filter(Boolean)
      .join('   ')
    return () =>
      B(
        'div',
        {
          class: 'watchLayer tradeLayer',
          role: 'dialog',
          'aria-label': 'Продажа · ' + name,
          'aria-modal': 'true',
          onKeydown: (e) => {
            if (e.key === 'Escape') finish(false)
          },
          onVnodeBeforeUnmount: () => {
            done = true
            clearTimeout(unlock)
          },
        },
        [
          B('canvas', {
            class: 'watchInk',
            width: 576,
            height: 1024,
            'aria-hidden': 'true',
            onVnodeMounted: (v) => tradePaint(v.el, plan),
          }),
          B('button', {
            class: 'dockSwap',
            type: 'button',
            'aria-label': 'Перенести панель',
            onClick: () => (high.value = !high.value),
          }),
          B('section', { class: 'watchDock tradeDock' + (high.value ? ' highDock' : '') }, [
            B('div', { class: 'tradeHead' }, [
              B('img', { src: faceArt[u.i], alt: '', draggable: false }),
              B('div', null, [B('b', null, name), B('small', null, 'До конца боя вернуть нельзя')]),
              B('strong', null, '+' + plan.refund + ' ◈'),
            ]),
            B('div', { class: 'tradeStats' }, [
              bar('Охват пути', plan.before, plan.after),
              bar('Двойной охват', plan.beforeDouble, plan.afterDouble),
            ]),
            B('div', { class: 'tradeImpact' }, [
              B(
                'span',
                { class: plan.sizes[0] ? 'lostRoad' : '' },
                plan.sizes[0] ? 'Потеря · ' + change(0) + ' пути' : 'Новых брешей нет',
              ),
              plan.sizes[2] ? B('span', { class: 'newRoad' }, 'Новый охват · ' + change(2)) : null,
            ]),
            targets('Потеряют бонус', plan.affected, 'lostRoad'),
            targets('Получат бонус', plan.added, 'newRoad'),
            removed ? B('div', { class: 'tradeNote' }, 'Исчезнут с поля · ' + removed) : null,
            plan.last ? B('div', { class: 'tradeWarning' }, 'Это последняя атакующая героиня') : null,
            B('div', { class: 'watchControls' }, [
              B(
                'button',
                {
                  class: 'tradeCancel',
                  onClick: () => finish(false),
                  onVnodeMounted: (v) => v.el.focus?.({ preventScroll: true }),
                },
                'Отмена',
              ),
              B(
                'button',
                { class: 'tradeCommit', disabled: !armed.value, onClick: () => finish(true) },
                'Продать за ' + plan.refund + ' ◈',
              ),
            ]),
          ]),
        ],
      )
  },
})

function relayGroup(world, units) {
  const links = [],
    range = new Map()
  for (const u of units) {
    if (!localSource(u)) continue
    const info = bondSight({ units, t: world.t ?? 0 }, u.i, u, cA(u))
    links.push({ u, info })
    const [a, b] = u.l
    if (u.i !== 37 && u.i !== 54 && !(u.i === 66 && b)) continue
    for (const [k, t] of info.targets.entries()) {
      if (u.i === 66 && k >= (b >= 4 ? 3 : 1)) continue
      const boost = range.get(t) || { scope: 0, ext: 0 }
      if (u.i === 37) boost.scope = [0.06, 0.06, 0.1, 0.1, 0.16, 0.22][a]
      if (u.i === 54) boost.ext += a >= 3 ? 0.21 : a ? 0.14 : 0.06
      if (u.i === 66) boost.ext += b >= 5 ? 0.2 : b >= 3 ? 0.12 : 0.05
      range.set(t, boost)
    }
  }
  const projected = units.map((t) => {
    if (!t || ke(t.i)) return t
    const add = range.get(t)
    return add || t.scope || t.ext ? { ...t, scope: add?.scope || 0, ext: add?.ext || 0 } : t
  })
  return { links, units: projected }
}
function relayBase(world) {
  const units = world.units
  const key = [
    activeTrail,
    Math.floor((world.t || 0) / 40),
    ...units.map((v) => (v ? [v.i, v.x, v.y, v.paid, ...v.l, cA(v)].join(',') : '')),
  ].join('|')
  let cached = relayCache.get(world)
  if (!cached || key !== cached.key || units.some((v, k) => cached.refs[k] !== v)) {
    const group = relayGroup(world, units)
    cached = { key, refs: units.slice(), group, field: placedReach(group) }
    relayCache.set(world, cached)
  }
  return cached
}
function relayDraft(world, id, site) {
  const base = relayBase(world),
    units = world.units.slice()
  let slot = units.indexOf(null)
  if (slot < 0) slot = units.length
  const unit = (units[slot] = {
    i: id,
    p: slot,
    l: [0, 0],
    paid: gA[id].cost,
    skill: world.skill,
    x: site.x,
    y: site.y,
  })
  const next = relayGroup(world, units),
    sources = [],
    possible = [],
    former = []
  for (const [index, { u, info }] of next.links.entries()) {
    const pos = info.targets.indexOf(unit)
    const rotating = u.i === 64 && u.l[1] > 0 && u.l[1] < 5
    if (pos < 0 && !(rotating && fA(u, unit) <= cA(u))) continue
    const prior = base.group.links[index].info.targets
    if (info.conditional || rotating || u.i === 68) {
      possible.push(u)
      continue
    }
    sources.push(u)
    for (const t of prior) if (!info.targets.includes(t) && !former.includes(t)) former.push(t)
    if (u.i === 65 && pos === 0 && prior[0] && !former.includes(prior[0])) former.push(prior[0])
    if (u.i === 66) {
      const [a, b] = u.l
      for (const n of [a >= 3 ? 2 : 1, b ? (b >= 4 ? 3 : 1) : 0])
        if (pos < n && prior[n - 1] && !former.includes(prior[n - 1])) former.push(prior[n - 1])
    }
  }
  return { base, next, slot, sources, possible, former, radius: cA(next.units[slot]) }
}
function relayMarks(g, links, loss) {
  g.save()
  g.scale(0.5, 0.5)
  g.lineCap = 'round'
  g.lineJoin = 'round'
  for (const [list, color] of [
    [links.sources, '#8bffe1'],
    [links.possible, '#b6cffd'],
    [links.former, '#ff957c'],
  ]) {
    if (!list.length) continue
    g.beginPath()
    for (const t of list) {
      g.moveTo(t.x + 76, t.y)
      g.ellipse(t.x, t.y, 76, 39, 0, 0, Math.PI * 2)
    }
    g.lineWidth = 16
    g.strokeStyle = '#0a2132aa'
    g.stroke()
    g.lineWidth = 8
    g.strokeStyle = color
    g.stroke()
  }
  if (loss.length) {
    g.beginPath()
    for (const [lo, hi] of loss) traceReach(g, lo, hi)
    g.setLineDash([12, 22])
    g.strokeStyle = '#4a2225bd'
    g.lineWidth = 20
    g.stroke()
    g.strokeStyle = '#ff9478'
    g.lineWidth = 11
    g.stroke()
  }
  g.restore()
}
function draftReach(world, id, site, radius, ctx) {
  if (!site || ke(id) || !world.units.some(localSource)) return plainReach(world, id, site, radius, ctx)
  const links = relayDraft(world, id, site),
    old = links.base.field
  const data = plainReach(world, id, site, links.radius, ctx, old)
  const { next, slot } = links
  const changed = next.units.some((u, i) => i !== slot && u && cA(u) !== cA(links.base.group.units[i]))
  const loss = []
  let lost = 0
  if (changed) {
    const result = reachBands(next.units)
    for (const [lo, hi, k] of result.bands)
      if (!k)
        for (const [a, b, covered] of old.bands)
          if (covered) {
            const start = Math.max(a, lo),
              end = Math.min(b, hi)
            if (end > start) {
              loss.push([start, end])
              lost += end - start
            }
          }
    data.before = old.covered
    data.after = result.lengths[1] + result.lengths[2]
    if (!data.warn) data.label = 'Отряд · ' + viewPercent(data.before) + ' → ' + viewPercent(data.after)
    if (lost > 0.0001) {
      data.fresh = viewPercent(data.gain || 0)
      data.shared = viewPercent(data.overlap || 0)
      data.lost = viewPercent(lost)
    }
  }
  if (ctx) relayMarks(ctx, links, loss)
  data.radius = links.radius
  if (links.sources.length || links.possible.length || links.former.length)
    data.relay = { sources: links.sources, possible: links.possible, former: links.former }
  return data
}
function relayStrip(data) {
  const { sources, possible, former } = data.relay
  const groups = [
    [sources, 'Поддержка', 'supply'],
    [possible, 'В зоне', 'aura'],
    [former, 'Уступят бонус', 'shift'],
  ].filter(([list]) => list.length)
  return B(
    'div',
    { class: 'relayStrip' },
    groups.map(([list, label, css]) => {
      const max = groups.length === 3 ? 1 : groups.length === 2 ? 3 : 5
      return B(
        'div',
        {
          key: css,
          class: 'relayGroup ' + css,
          'aria-label': label + ' · ' + list.map((t) => gA[t.i].n).join(', '),
        },
        [
          B('span', null, label),
          ...list
            .slice(0, max)
            .map((t) =>
              B('img', { key: t.p, src: faceArt[t.i], alt: gA[t.i].n, title: gA[t.i].n, draggable: false }),
            ),
          list.length > max
            ? B('b', null, '+' + (list.length - max))
            : list.length === 1 && groups.length === 1
              ? B('b', null, gA[list[0].i].n)
              : null,
        ],
      )
    }),
  )
}

function plainReach(world, id, site, radius, ctx, existing) {
  if (!site) return { label: '' }
  if (ke(id)) return fieldSight(world, id, site, cA({ i: id, l: [0, 0], skill: world.skill }), ctx)
  if (!existing) radius = cA({ i: id, l: [0, 0], skill: world.skill })
  const team = existing || placedReach(world)
  if (!team.covered) return fieldSight(world, id, site, radius, ctx)
  const spans = sightSpans(site, radius - (id === 4 ? 4 : 0), id === 4)
  const paths = [[], []],
    distance = [0, 0]
  let cursor = 0
  for (const [a, b] of spans) {
    if (id === 4 && Math.max(8, Math.ceil(a / 4) * 4) >= Math.min(ee, b)) continue
    while (cursor < team.bands.length && team.bands[cursor][1] <= a) cursor++
    for (let j = cursor; j < team.bands.length; j++) {
      const [left, right, covered] = team.bands[j]
      if (left >= b) break
      const lo = Math.max(left, a),
        hi = Math.min(right, b),
        k = covered ? 1 : 0
      if (hi <= lo) continue
      distance[k] += hi - lo
      if (ctx) paths[k].push([lo, hi])
    }
  }
  const [gain, overlap] = distance
  if (!gain && !overlap) return { label: 'Дорога вне радиуса', warn: true }
  if (ctx) {
    ctx.save()
    ctx.scale(0.5, 0.5)
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    for (let k = 0; k < 2; k++) {
      if (!paths[k].length) continue
      ctx.beginPath()
      for (const [a, b] of paths[k]) traceReach(ctx, a, b)
      for (const [width, c, alpha] of [
        [34, '#102134', 0.3],
        [23, '#142331', 0.65],
        [15, k ? '#ffd674' : '#6ff3e1', 1],
        [5, '#fffbd9', 0.79],
      ]) {
        ctx.lineWidth = width
        ctx.strokeStyle = c
        ctx.globalAlpha = alpha
        ctx.stroke()
      }
    }
    ctx.restore()
  }
  const before = team.covered,
    after = Math.min(ee, before + gain)
  const points = Math.round((after / ee) * 100) - Math.round((before / ee) * 100)
  const added = gain < 1e-6 ? '0%' : points === 0 ? '<1%' : points + '%'
  return {
    before,
    after,
    gain,
    overlap,
    warn: false,
    label: 'Отряд · ' + viewPercent(before) + ' → ' + viewPercent(after),
    fresh: added,
    shared: viewPercent(overlap),
  }
}
function gainLegend(data) {
  return B('div', { class: 'gainLegend' }, [
    B('span', null, (data.lost ? 'Новые · ' : 'Новые участки · ') + data.fresh),
    B('span', null, 'Вместе · ' + data.shared),
    data.lost ? B('span', { class: 'relayLoss' }, 'Потеря · ' + data.lost) : null,
  ])
}
const GainDetail = Tf({
  props: { data: {} },
  setup(p) {
    return () =>
      p.data.relay
        ? B('div', { class: 'relayDetail' }, [p.data.fresh ? gainLegend(p.data) : null, relayStrip(p.data)])
        : p.data.fresh
          ? gainLegend(p.data)
          : p.data.targets?.length
            ? bondRow(p.data)
            : null
  },
})

function sightCanvas(run, index, hero, site, radius) {
  const id = run?.world.units[index]?.i ?? hero?.i
  function paint(v, prev) {
    if (!run || id == null || prev?.props?.['data-site'] === v.props['data-site']) return
    const ctx = v.el.getContext('2d')
    ctx.clearRect(0, 0, 576, 1024)
    if (run.world.units[index]) fieldSight(run.world, id, run.world.units[index], cA(run.world.units[index]), ctx)
    else draftReach(run.world, id, site, radius, ctx)
  }
  return (
    C(),
    y(
      'canvas',
      {
        class: 'coverage sightPath',
        key: [activeTrail, index, id].join('-'),
        width: 576,
        height: 1024,
        'aria-hidden': 'true',
        'data-site': [site.x, site.y, radius, run?.world.units[index]?.l?.join('.')].join(':'),
        onVnodeMounted: paint,
        onVnodeUpdated: paint,
      },
      null,
      8,
      ['data-site'],
    )
  )
}
function paintLawns(m, units) {
  m.clearRect(0, 0, 576, 1024)
  m.fillStyle = ['#36f5af60', '#ffcd665e', '#68dfff60'][activeTrail]
  for (const [y, runs] of lawns)
    for (let i = 0; i < runs.length; i += 2) m.fillRect(runs[i], y, runs[i + 1] - runs[i], 1)
  m.globalCompositeOperation = 'destination-out'
  m.fillStyle = '#000'
  for (const u of units)
    if (u) {
      m.beginPath()
      m.ellipse(u.x / 2, u.y / 2, 84, 71, 0, 0, Math.PI * 2)
      m.fill()
    }
  m.globalCompositeOperation = 'source-over'
}
const AimField = Tf({
  props: { run: {}, hero: {}, site: {}, slot: {} },
  emits: ['move', 'back', 'accept', 'cancel'],
  setup(props, { emit }) {
    const run = props.run,
      hero = props.hero,
      world = run.world,
      cost = gA[hero.i].cost
    const error = lA(''),
      mark = lA(null),
      busy = lA(false)
    let gesture = null,
      raf = 0,
      latest = null,
      done = false
    const info = CA(() => draftReach(world, hero.i, props.site, run.range(hero.i)))
    function ready() {
      return (
        !done &&
        !world.units[props.slot] &&
        ['ready', 'fight'].includes(world.phase) &&
        run.free(hero) &&
        world.gold >= cost
      )
    }
    function show(pos) {
      if (!ready()) return
      const why = siteReason(world.units, pos)
      error.value = why
      mark.value = why ? pos : null
      if (!why) emit('move', pos)
    }
    function flush() {
      if (raf) cancelAnimationFrame(raf)
      raf = 0
      latest = null
    }
    function point(e) {
      const b = gesture.box
      return {
        x: Math.round(((e.clientX - b.left) * 1152) / b.width),
        y: Math.round(((e.clientY - b.top) * 2048) / b.height),
      }
    }
    function down(e) {
      if (gesture || e.button !== 0 || e.isPrimary === false || !ready()) return
      e.preventDefault()
      gesture = { id: e.pointerId, box: e.currentTarget.getBoundingClientRect(), origin: props.site }
      e.currentTarget.setPointerCapture(e.pointerId)
      busy.value = true
      show(point(e))
    }
    function drag(e) {
      if (gesture?.id !== e.pointerId) return
      latest = point(e)
      if (!raf)
        raf = requestAnimationFrame(() => {
          raf = 0
          if (gesture && latest) show(latest)
        })
    }
    function finish(e, cancelled = false) {
      if (gesture?.id !== e.pointerId) return
      flush()
      const start = gesture.origin
      if (cancelled) show(start)
      else {
        show(point(e))
        if (error.value) emit('move', start)
      }
      gesture = null
      busy.value = false
    }
    function leave(type) {
      if (done || gesture) return
      if (type === 'accept' && (!ready() || error.value || siteReason(world.units, run.pendingSite))) return
      done = true
      flush()
      emit(type)
    }
    function keys(e) {
      if (gesture) return
      const dir = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]
      if (e.key === 'Escape') return leave('back')
      if (!dir) return
      e.preventDefault()
      const n = e.shiftKey ? 16 : 4
      show({ x: props.site.x + dir[0] * n, y: props.site.y + dir[1] * n })
    }
    return () =>
      B(
        'div',
        {
          class: 'aimSurface',
          onKeydown: keys,
          onVnodeBeforeUnmount: () => {
            done = true
            flush()
          },
        },
        [
          !error.value && info.value.relay ? relayStrip(info.value) : null,
          B('canvas', {
            class: 'aimLawn',
            width: 576,
            height: 1024,
            tabindex: 0,
            'aria-label': 'Уточнить место касанием или стрелками',
            onVnodeMounted: (v) => {
              paintLawns(v.el.getContext('2d'), world.units)
              v.el.focus?.({ preventScroll: true })
            },
            onPointerdown: down,
            onPointermove: drag,
            onPointerup: (e) => finish(e),
            onPointercancel: (e) => finish(e, true),
            onLostpointercapture: (e) => finish(e, true),
          }),
          mark.value
            ? B(
                'span',
                {
                  class: 'aimInvalid',
                  style: { left: mark.value.x / 11.52 + '%', top: mark.value.y / 20.48 + '%' },
                },
                '×',
              )
            : null,
          B('div', { class: 'aimBar' }, [
            B('div', { class: 'aimLine' }, [
              B('img', { src: faceArt[hero.i] || hero.image, alt: '', draggable: false }),
              B('div', { class: 'aimInfo' }, [
                B('b', null, hero.name),
                B(
                  'span',
                  { class: info.value.warn ? 'aimCaution' : '' },
                  info.value.fresh ? info.value.label.replace('Отряд · ', '') : info.value.label,
                ),
              ]),
              B('button', { class: 'aimBack', disabled: busy.value, onClick: () => leave('back') }, 'К выбору'),
              B(
                'button',
                {
                  class: 'aimBuy',
                  disabled: busy.value || !!error.value || !ready(),
                  onClick: () => leave('accept'),
                },
                'Поставить · ' + cost + ' ◈',
              ),
            ]),
            B('div', { class: 'aimTip' }, [
              !error.value && info.value.targets?.length
                ? bondRow(info.value)
                : !error.value && info.value.fresh
                  ? gainLegend(info.value)
                  : B(
                      'span',
                      { role: 'status', class: error.value ? 'aimCaution' : '' },
                      error.value || 'Коснись поляны или веди пальцем',
                    ),
              B('button', { class: 'aimCancel', disabled: busy.value, onClick: () => leave('cancel') }, 'Отмена'),
            ]),
          ]),
        ],
      )
  },
})

const bossBrief = {
  10: ['Бронелом', 'При 50% здоровья восстанавливает щит.'],
  20: ['Жнец', 'После остановки делает рывок. Торможение мешает разгону.'],
  30: ['Матка роя', 'Призывает двух рабочих и бегуна. При 50% здоровья переходит на рывки.'],
}
const bugBrief = [
  'Идёт со средней скоростью.',
  'Быстро проходит зону обстрела.',
  'Вступает в бой со щитом.',
  'При прорыве наносит 4 урона.',
  'Брызгает кислотой в героиню рядом.',
  'При здоровье ниже 50% ускоряется на 30%.',
]
function bugArt(k, wave) {
  return k === 6 ? (wave === 10 ? 3 : wave === 20 ? 5 : 6) : k
}
function bugName(k, wave) {
  return k === 6 ? bossBrief[wave][0] : Nl[k]
}
function scoutInfo(world, wave) {
  const order = x8[wave - 1],
    counts = new Map()
  for (const k of order) counts.set(k, (counts.get(k) || 0) + 1)
  // Spawn only into this disposable model, using the same scaling as the battle.
  const model = { wave, level: world.level, stage: world.stage, id: 0, enemies: [] }
  const rows = Array.from(counts, ([k, n]) => {
    const { max, shield } = mo(model, k)
    return { k, n, max, shield, name: bugName(k, wave), note: k === 6 ? bossBrief[wave][1] : bugBrief[k] }
  }).sort((a, b) => Number(b.k === 6) - Number(a.k === 6))
  return { order, rows }
}
