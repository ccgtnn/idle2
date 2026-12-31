function P0(A) {
  const cell = A.naturalHeight / 7,
    colors = new Map(),
    history = new WeakMap(),
    deaths = []
  const quiet = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
  const icons = qo.map((_, k) => {
    const img = document.createElement('canvas')
    img.width = img.height = 80
    img.getContext('2d').drawImage(A, 0, k * cell, cell, cell, 0, 0, 80, 80)
    return img.toDataURL('image/webp', 0.9)
  })
  function tint(k, c) {
    const key = k + c
    if (colors.has(key)) return colors.get(key)
    const img = document.createElement('canvas'),
      n = k === 6 ? cell : 96
    img.width = 16 * n
    img.height = n
    const g = img.getContext('2d')
    g.drawImage(A, 0, k * cell, 16 * cell, cell, 0, 0, img.width, n)
    g.globalCompositeOperation = 'source-atop'
    g.fillStyle = c
    g.fillRect(0, 0, img.width, n)
    colors.set(key, img)
    return img
  }
  function beforeStep(bugs) {
    for (const b of bugs) {
      let p = history.get(b)
      if (!p) {
        p = { flash: 0, stride: (b.id * 7) % 16 || 0, delta: 0 }
        history.set(b, p)
      }
      if (b.brood) p.rage = b.brood.rage
      p.x = b.x
      p.y = b.y
      p.d = b.d
      p.hp = b.hp
      p.shield = b.shield || 0
      p.stride = (p.stride + p.delta) % 16
      p.delta = 0
    }
  }
  function afterStep(bugs) {
    for (const b of bugs) {
      const p = history.get(b)
      if (!p) continue
      if (b.hp <= 0) {
        if (p.dead || b.escaped) continue
        p.dead = true
        if (deaths.length >= 80) {
          const j = deaths.findIndex((x) => !x.b.brood)
          if (j < 0 && !b.brood) continue
          deaths.splice(Math.max(0, j), 1)
        }
        deaths.push({ b, age: 0, burst: b.brood || deaths.length < 14 })
      } else {
        if (b.elite === 3 && ((b.brood.rage && !p.rage) || (p.shield && !b.shield))) p.armor = 1
        p.delta = Math.min(2.3, Math.max(0, b.d - p.d) / (b.brood ? 3.4 : b.k === 1 ? 4.1 : 2.8))
        if (b.hp < p.hp || b.shield < p.shield) {
          p.flash = quiet ? 65 : 114
          p.tint = b.hp < p.hp ? '#ff6349a0' : '#85e7ffb0'
        }
      }
    }
  }
  function shadow(g, z, a) {
    g.fillStyle = '#250f263d'
    g.beginPath()
    g.ellipse(0, 0, z * 0.32 * a, z * 0.105 * a, 0, 0, Math.PI * 2)
    g.fill()
  }
  function draw(g, dt, state, mix, now = state.tick) {
    const dense = state.enemies.length > 28 || deaths.length > 6
    for (let i = deaths.length - 1; i >= 0; i--) {
      const rec = deaths[i],
        b = rec.b,
        k = b.elite ?? b.k,
        t = rec.age / (b.brood && !quiet ? (b.elite ? 1020 : 1250) : 430)
      rec.age += dt
      if (t >= 1) {
        deaths.splice(i, 1)
        continue
      }
      const pose = So(k, b.angle),
        z = pose.size * (b.elite ? 1.55 : 1),
        fold = Math.min(3, Math.floor(t * 11))
      g.save()
      g.translate(b.x, b.y)
      if (t < 0.65) {
        shadow(g, z, 1 - t / 0.65)
        g.save()
        g.scale(pose.flip, 1)
        g.rotate(pose.tilt)
        g.globalAlpha = Math.min(1, (0.65 - t) * 3.6)
        g.drawImage(
          A,
          (16 + fold) * cell,
          k * cell,
          cell,
          cell,
          -z / 2,
          -z * (0.5 + pose.offset - (0.095 * fold) / 3),
          z,
          z,
        )
        g.restore()
      }
      if (b.brood && !quiet && regalAtlas.naturalWidth) regalFall(g, b, z, t, dense)
      else if (t > 0.18 && !quiet && shardArt.naturalWidth && rec.burst) {
        const q = (t - 0.18) / 0.82,
          j = Math.min(3, Math.floor(q * 4)),
          w = z * (dense && !b.brood ? 1.35 : 1.82) * (0.72 + 0.43 * q),
          n = shardArt.naturalWidth / 2
        g.globalAlpha = Math.min(1, (1 - q) * 4) * (dense ? 0.73 : 1)
        g.translate(0, -z * (0.14 + 0.09 * q))
        g.rotate(((b.id % 5) - 2) * 0.29)
        g.drawImage(shardArt, (j % 2) * n, (j >> 1) * n, n, n, -w / 2, -w / 2, w, w)
      }
      g.restore()
    }
    for (const b of state.enemies) {
      const p = history.get(b),
        k = b.elite ?? b.k
      const { size, offset, flip, tilt } = So(k, b.angle),
        z = b.elite ? size * 1.55 : size
      const frame = p ? Math.floor(p.stride + p.delta * mix) % 16 : (b.id * 7) % 16 || 0
      const flags = l0(b, now),
        color = flags[0] || (b.stop ? '#ffbe5270' : b.slow ? '#5ceeff55' : b.brood?.rage ? '#fa382d66' : '')
      g.save()
      g.translate(p ? p.x + (b.x - p.x) * mix : b.x, p ? p.y + (b.y - p.y) * mix : b.y)
      shadow(g, z, 1)
      if (b.brood) regalAura(g, b, z, p, now, mix, quiet, false)
      if (!b.brood && b.hp < b.max) {
        g.fillStyle = '#331326'
        g.fillRect(-z * 0.5, -z * 0.67, z, 10)
        g.fillStyle = '#ff594e'
        g.fillRect(-z * 0.5, -z * 0.67, (z * b.hp) / b.max, 7)
      }
      for (let j = 0; j < flags.length; j++) {
        g.fillStyle = flags[j].slice(0, 7)
        g.fillRect(-flags.length * 9 + j * 18, -z * 0.79, 14, 9)
      }
      if (b.brood) g.save()
      g.scale(flip, 1)
      g.rotate(tilt)
      const sprite = color ? tint(k, color) : A,
        n = color ? sprite.height : cell,
        y = -z * (0.5 + offset)
      g.drawImage(sprite, frame * n, color ? 0 : k * cell, n, n, -z / 2, y, z, z)
      if (p?.flash > 0) {
        const lit = tint(k, p.tint)
        g.globalAlpha = Math.min(1, p.flash / 100) * (dense ? 0.7 : 1)
        g.drawImage(lit, frame * lit.height, 0, lit.height, lit.height, -z / 2, y, z, z)
        p.flash -= dt
      }
      if (b.brood) {
        g.restore()
        regalAura(g, b, z, p, now, mix, quiet, true)
        if (p?.armor) p.armor = Math.max(0, p.armor - dt / 395)
      }
      g.restore()
    }
  }
  return {
    icons,
    beforeStep,
    afterStep,
    draw,
    reset() {
      deaths.length = 0
    },
  }
}
