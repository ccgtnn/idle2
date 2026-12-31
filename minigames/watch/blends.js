const blendTint = ['#ffac61', '#85f6ff', '#ceb2ff', '#fff0c0']
function blendHit(w, b, id) {
  const counts = (w.blends ??= [0, 0, 0, 0])
  counts[id]++
  w.combos++
  if (w.lines.length < 35 && !(w.blendFX > w.clock)) {
    w.blendFX = w.clock + 3
    w.lines.push({ x: b.x, y: b.y, age: 0, blend: id, color: blendTint[id], r: 56 })
  }
}
function blendBurst(ctx, fx) {
  ctx.save()
  ctx.translate(fx.x, fx.y)
  const t = (fx.age + 1) / 6
  ctx.globalAlpha = 1 - t * 0.85
  ctx.strokeStyle = fx.color
  ctx.lineWidth = 5 - 2 * t
  ctx.lineCap = 'round'
  ctx.beginPath()
  for (let i = 0; i < 6; i++) {
    const d = 24 + t * 34
    ctx.moveTo(d, 0)
    ctx.lineTo(d + 14, 0)
    if (fx.blend === 1) {
      ctx.moveTo(d + 8, -6)
      ctx.lineTo(d + 3, 0)
      ctx.lineTo(d + 8, 6)
    }
    if (fx.blend === 2) {
      ctx.lineTo(d + 10, -7)
      ctx.lineTo(d + 22, -4)
    }
    ctx.rotate(Math.PI / 3)
  }
  ctx.stroke()
  ctx.restore()
}
function flashDose(w, u, b) {
  if (!(b.hp > 0 && b.venom && b.dose) || b.combo === w.t || b.lock > 0) return
  b.lock = 35
  b.combo = w.t
  blendHit(w, b, 0)
  V(w, u, b, 10 * b.dose, true, false)
}
function freezeFilm(w, b) {
  if (b.hp > 0 && b.wet > 0 && b.ice > 0 && !(b.filmUntil > w.clock)) {
    b.filmUntil = w.clock + 30
    blendHit(w, b, 1)
  }
}
function wetChain(w, list) {
  if (list.some((u) => u.wet && u.salt >= 2)) {
    list.push(...w.enemies.filter((u) => u.hp > 0 && u.wet && !list.includes(u)).slice(0, 2))
    return
  }
  const start = list.find((u) => u.wet)
  if (!start) return
  let extra,
    dist = 180
  for (const u of w.enemies)
    if (u.hp > 0 && u.wet && !list.includes(u)) {
      const d = fA(start, u)
      if (d <= dist) {
        extra = u
        dist = d
      }
    }
  if (extra) list.push(extra)
}
const blendSets = [
  [
    'Вспышка',
    'Яд + огонь',
    '10 урона за дозу в любом порядке. Перерыв 1,75 с на цель.',
    [2, 40],
    [3, 9, 29, [58, 1, 1]],
  ],
  [
    'Наледь',
    'Вода + лёд',
    'Вода и охлаждение вместе снижают скорость на 40% на 1,5 с.',
    [15, [26, 1, 1], [45, 1, 5]],
    [28, [5, 0, 1]],
  ],
  [
    'Проводимость',
    'Вода + молния',
    'Луми задевает ещё одного мокрого жука рядом. С «Рассолом» от 2-го уровня — до двух дополнительных целей.',
    [15, [26, 1, 1], [45, 1, 5]],
    [19],
  ],
  [
    'Пар',
    'Огонь + лёд',
    'Луч Селестии по горящей охлаждённой цели наносит ещё 35 урона. Перерыв 2 с.',
    [3, 9, 29, [58, 1, 1]],
    [5],
  ],
]
function blendPage(world, back) {
  const group = (ids) =>
    ids.map((rule) => {
      const [id, path, rank] = Array.isArray(rule) ? rule : [rule]
      const u = world.units.find((h) => h?.i === id)
      return {
        id,
        on: !!u && (!rank || u.l[path] >= rank),
        note: gA[id].n + (rank ? ' · ' + gA[id].paths[path][0] + ' ' + rank : ''),
      }
    })
  const faces = (team) =>
    B(
      'div',
      { class: 'mixFaces' },
      team.map((h) =>
        B('img', { src: faceArt[h.id], alt: h.note, title: h.note, class: h.on ? 'lit' : '', draggable: false }),
      ),
    )
  return B('section', { class: 'scoutSheet mixSheet', key: 'mix' }, [
    B('div', { class: 'missionTitle' }, [
      B('small', null, 'Разведка · пауза'),
      B('strong', null, 'Синергии'),
      B('p', null, 'Подсвечены героини на поле с нужными умениями.'),
    ]),
    B(
      'div',
      { class: 'scoutBody' },
      blendSets.map(([title, label, note, a, b], i) => {
        const left = group(a),
          right = group(b)
        const ready =
          left.some((t) => t.on) &&
          right.some((t) => t.on) &&
          (i !== 3 || world.units.some((u) => u?.i === 28 || (u?.i === 5 && u.l[0])))
        const side = (team) =>
          (team.some((h) => h.on) ? team.filter((h) => h.on) : team)
            .map((h) => (h.on ? gA[h.id].n : h.note))
            .join(' / ')
        return B('div', { class: 'mixRow' + (ready ? ' ready' : '') }, [
          B('div', { class: 'mixHead' }, [
            B('strong', { style: { color: blendTint[i] } }, title),
            B('span', null, label),
            B('b', null, '×' + (world.blends?.[i] || 0)),
          ]),
          B('div', { class: 'mixPair' }, [faces(left), B('b', null, '+'), faces(right)]),
          B('p', null, note),
          B(
            'small',
            null,
            side(left) +
              ' + ' +
              side(right) +
              (i === 3 && !world.units.some((u) => u?.i === 28 || (u?.i === 5 && u.l[0]))
                ? ' · Нужна Иней или «Лунный холод»'
                : ''),
          ),
        ])
      }),
    ),
    B('div', { class: 'scoutNav' }, [
      B('span', null, '× — срабатывания за бой'),
      B('button', { class: 'scoutClose mixBack', onClick: back }, 'Назад'),
    ]),
  ])
}
