const steelTrap = new Image()
steelTrap.src = 'watch-art:da640fa0a7af7aec6a56.webp'
const attackAtlas = new Image(),
  attackLog = new WeakMap(),
  attackLines = new WeakSet(),
  trapLanding = new WeakMap()
attackAtlas.src = 'watch-art:4e714e5077fef0e662d6.webp'
function emitAttack(world, hero, target, snap = false) {
  let queue = attackLog.get(world)
  if (!queue) attackLog.set(world, (queue = []))
  if (queue.length >= 24) return
  let k = hero.i,
    side = k === 1 || target.x >= hero.x ? 1 : -1
  queue.push({
    k,
    x: hero.x + side * [90, 44, 83, 68, 83, 52][k],
    y: hero.y - [137, 127, 139, 106, 122, 127][k],
    toX: target.x,
    toY: target.y - (k === 4 ? 0 : 20),
    target,
    age: 0,
    flight: snap ? 0 : [130, 265, 98, 215, 185, 143][k],
    snap,
    radius: k === 3 ? (hero.l[1] >= 3 ? 139 : 103) : 0,
  })
}
const wingsArt = new Image()
wingsArt.src = 'watch-art:d4d72d399c5ad0a73a1b.webp'
const wingsOrigins = [84, 58, -49, 82, 82, 78],
  wingsHeight = [105, 165, 91, 125, 129, 135],
  wingsTime = [205, 620, 680, 155, 188, 105]
function wingEvent(world, u, target, snap = false, bonus = 0) {
  let q = attackLog.get(world)
  if (!q) attackLog.set(world, (q = []))
  if (q.length >= 24) return
  const k = u.i,
    idx = k - 6,
    side = k === 8 ? 1 : target.x < u.x ? -1 : 1
  q.push({
    k,
    x: u.x + side * wingsOrigins[idx],
    y: u.y - wingsHeight[idx],
    toX: target.x,
    toY: target.y - (k === 6 ? 0 : k === 7 ? 116 : 22),
    target,
    snap,
    age: 0,
    bonus,
    flight: snap ? 0 : wingsTime[idx],
  })
}
function wingBrush(ctx) {
  function stamp(id, x, y, w, rot = 0, alpha = 1, stretch = 1) {
    if (alpha <= 0 || !wingsArt.naturalWidth) return
    ctx.save()
    ctx.globalAlpha = Math.min(1, alpha)
    ctx.translate(x, y)
    if (rot) ctx.rotate(rot)
    ctx.drawImage(
      wingsArt,
      (id % 3) * 192,
      Math.floor(id / 3) * 192,
      192,
      192,
      (-w * stretch) / 2,
      -w / 2,
      w * stretch,
      w,
    )
    ctx.restore()
  }
  function mine(t) {
    const ev = trapLanding.get(t)
    if (!ev || ev.age >= ev.flight) stamp(0, t.x, t.y, 64)
  }
  function paint(h, compact) {
    const { k, x, y, toX: X, toY: Y, age: t, flight: d } = h,
      p = d ? Math.min(1, t / d) : 1,
      f = Math.max(0, t - d) / 370,
      dx = X - x,
      dy = Y - y,
      ang = Math.atan2(dy, dx),
      a = x + dx * p,
      b = y + dy * p,
      r = Math.sin(Math.PI * p)
    if (k === 6) {
      if (h.snap) {
        stamp(6, X, Y - 32, 110 + 110 * Math.sqrt(f), 0, Math.min(1, (1 - f) * 1.7))
        return
      }
      if (p < 1) stamp(0, a, b - 95 * r, 61, -r * 0.7)
      return
    }
    if (k === 7) {
      const flap = 0.38 + 0.62 * Math.abs(Math.cos(p * 14))
      stamp(1, a, b - 62 * r, 57, -0.4 * Math.cos(p * 9), 1 - f, flap)
      if (!compact) stamp(1, a - 24 * r, b + 32 * r - 32 * r, 33, 0.45, 1 - f, 1.35 - flap * 0.6)
      if (f) stamp(8, X, Y, 76, 0.3, (1 - f) * 0.74)
      return
    }
    if (k === 8) {
      for (let i = 0; i < (compact ? 1 : 3); i++) {
        const u = (t - i * 100) / 680
        if (u >= 0 && u < 1)
          stamp(
            2,
            x - 46 * u + Math.sin(4 * u + i * 2) * 24,
            y - 133 * u,
            56,
            0.2 * Math.sin(u * 5),
            Math.min(1, 5 * (1 - u)),
            0.23 + 0.77 * Math.abs(Math.cos(u * 6)),
          )
      }
      stamp(7, x - 15, y + 45 - 50 * p, 58, 0.5 * p, 1 - p)
      if (h.bonus > 0) {
        ctx.save()
        ctx.globalAlpha = 1 - f
        ctx.fillStyle = '#ffe886'
        ctx.strokeStyle = '#37221a'
        ctx.lineWidth = 6
        ctx.font = 'bold 32px Georgia'
        ctx.textAlign = 'center'
        ctx.strokeText('+' + h.bonus, x + 162, y - p * 85)
        ctx.fillText('+' + h.bonus, x + 162, y - p * 85)
        ctx.restore()
      }
      return
    }
    if (k === 9) {
      if (p < 1) stamp(3, a, b, h.bonus ? 130 : 94, ang)
      else stamp(6, X, Y - 12, 80 + 52 * f, 0, Math.max(0, 1 - f * 1.45))
      return
    }
    if (k === 10) {
      if (p < 1) {
        const len = Math.min(166, Math.hypot(dx, dy) * 0.84),
          head = Math.max(0, p * len * 0.5)
        stamp(4, a - head * Math.cos(ang), b - head * Math.sin(ang), len, ang)
      } else stamp(8, X + 25 * Math.cos(ang), Y + 25 * Math.sin(ang), 105, ang, 1 - f)
      return
    }
    if (k === 11) {
      if (p < 1) stamp(5, a, b, 86 + 65 * r, ang - 0.8 + 1.5 * p)
      else {
        stamp(5, X, Y, 140 + 34 * f, ang + 0.65 + f, 0.86 - 1.8 * f)
        stamp(8, X + 28 * Math.cos(ang), Y + 28 * Math.sin(ang), 116 + 38 * f, ang, 1 - f)
      }
    }
  }
  return { mine, paint, stamp }
}

const tideArt = new Image()
tideArt.src = 'watch-art:437909cf559acc019b47.webp'
const tideX = [84, 74, 78, 78, 60, 73],
  tideY = [137, 142, 156, 138, 126, 133],
  tideMs = [135, 198, 108, 253, 220, 425]
function tideEvent(A, e, f, snap = false) {
  let q = attackLog.get(A)
  if (!q) attackLog.set(A, (q = []))
  if (q.length >= 24) return
  const k = e.i,
    j = k - 12
  q.push({
    k,
    x: e.x + (f.x < e.x ? -1 : 1) * tideX[j],
    y: e.y - tideY[j],
    toX: f.x,
    toY: f.y - (k === 16 ? 0 : k === 17 ? 100 : 22),
    target: f,
    snap,
    age: 0,
    flight: snap ? 0 : tideMs[j],
  })
}
function tideBrush(ctx) {
  function put(i, x, y, w, rot = 0, alpha = 1) {
    if (!tideArt.naturalWidth || alpha <= 0) return
    ctx.save()
    ctx.translate(x, y)
    if (rot) ctx.rotate(rot)
    ctx.globalAlpha = Math.min(1, alpha)
    ctx.drawImage(tideArt, (i % 3) * 192, Math.floor(i / 3) * 192, 192, 192, -w / 2, -w / 2, w, w)
    ctx.restore()
  }
  function honey(obj) {
    const h = trapLanding.get(obj)
    if (!h || h.age >= h.flight) put(5, obj.x, obj.y, 78)
  }
  function paint(h, compact) {
    const { k, x, y, toX: X, toY: Y, age: t, flight: d } = h,
      p = d ? Math.min(1, t / d) : 1,
      s = Math.max(0, t - d) / 370,
      dx = X - x,
      dy = Y - y,
      a = Math.atan2(dy, dx),
      r = Math.sin(Math.PI * p),
      u = x + dx * p,
      v = y + dy * p
    if (k === 16) {
      if (h.snap) put(8, X, Y - 18, 78 + 96 * Math.sqrt(s), s * 0.4, 1 - s)
      else if (p < 1) put(4, u, v - 100 * r, 59, (dx < 0 ? -1 : 1) * p * 4)
      return
    }
    if (k === 17) {
      put(6, u, v - 60 * r, 76 + 58 * s, p * 2.2 + s, 1 - s)
      if (!compact && p < 1) put(6, u - dx * 0.07, v - 40 * r, 44, -p * 3, 0.72 * r)
      return
    }
    if (k === 15) {
      if (p < 1) {
        ctx.save()
        ctx.translate(u, v)
        ctx.rotate(a)
        if (dx < 0) ctx.scale(1, -1)
        const size = 96 + 12 * r,
          cut = Math.max(0, Math.ceil(96 - (192 * p * Math.hypot(dx, dy)) / size))
        if (tideArt.naturalWidth)
          ctx.drawImage(
            tideArt,
            cut,
            192,
            192 - cut,
            192,
            (cut / 192 - 0.75) * size,
            -size / 2,
            (1 - cut / 192) * size,
            size,
          )
        ctx.restore()
      } else put(7, X, Y - 22, 77 + 126 * Math.sqrt(s), 0, 1 - s)
      return
    }
    if (k === 14) {
      if (!compact && s < 0.25) put(2, x, y, 56, a, 1 - 4 * s)
      if (p < 1) put(2, u, v, 116, a)
      else put(2, X, Y, 120 - 66 * s, a, 1 - 2 * s)
      return
    }
    const w = k === 12 ? 63 : 88
    if (p < 1) put(k - 12, u, v, w, a + (k === 13 ? 0.34 * r : 0))
    else if (s < 0.35) put(k - 12, X - w * 0.28 * Math.cos(a), Y - w * 0.28 * Math.sin(a), w, a, 1 - s / 0.35)
  }
  return { paint, honey }
}

const arcAtlas = new Image()
arcAtlas.src = 'watch-art:d4a80e72e09c193b1e3f.webp'
const arcOrigins = [73, 65, 76, 66, 91, 86],
  arcHigh = [164, 183, 147, 147, 145, 146],
  arcMs = [179, 125, 142, 166, 179, 91]
function arcShot(A, e, f, k = e.i, link = false, delay = 0) {
  let q = attackLog.get(A)
  if (!q) attackLog.set(A, (q = []))
  if (q.length >= 24) return
  const j = k - 18,
    side = f.x < e.x ? -1 : 1
  q.push({
    k,
    heroLink: k === 19 && !link,
    x: link ? e.x : e.x + side * arcOrigins[j],
    y: e.y - (link ? 22 : arcHigh[j]),
    toX: f.x,
    toY: f.y - 22,
    target: f,
    age: -delay,
    flight: k === 24 ? 0 : arcMs[j],
    side,
  })
}
function arcBrush(g) {
  function sprite(n, x, y, w, angle = 0, alpha = 1, h = w) {
    if (alpha <= 0 || w < 1) return
    g.save()
    g.translate(x, y)
    if (angle) g.rotate(angle)
    g.globalAlpha = Math.min(1, alpha)
    g.drawImage(arcAtlas, (n % 3) * 192, Math.floor(n / 3) * 192, 192, 192, -w / 2, -h / 2, w, h)
    g.restore()
  }
  return function (o, compact) {
    const { k, x, y, toX: X, toY: Y, age: t, flight: d, target } = o
    if (t < 0 || !arcAtlas.naturalWidth) return
    let dx = X - x,
      dy = Y - y,
      p = d ? Math.min(1, t / d) : 1,
      s = Math.max(0, t - d) / 370,
      a = Math.atan2(dy, dx),
      u = x + dx * p,
      v = y + dy * p,
      r = Math.sin(Math.PI * p)
    if (k === 24) {
      sprite(0, X, Y, 112 + 52 * Math.sin(Math.PI * s), s * 3, 0.56 * (1 - s * s))
      return
    }
    if (k === 18) {
      if (!compact && p < 1) sprite(6, u - dx * 0.075, v - dy * 0.075 - 42 * r, 42, -t * 0.012, r * 0.65)
      sprite(6, u, v - 42 * r, 70 + 60 * s, t * 0.009, 1 - s * 2)
      return
    }
    if (k === 19 || k === 22) {
      const b = k === 19,
        dyHand = b && o.heroLink ? Math.min(1, Math.max(0, (t - 80) / 55)) * 54 : 0
      dy -= dyHand
      a = Math.atan2(dy, dx)
      const len = Math.hypot(dx, dy)
      const fade = 1 - s * 3,
        reach = Math.min(1, p * 3),
        pulse = Math.floor(t / 39) % 2
      if (fade > 0 && len > 3) {
        g.save()
        g.translate(x, y + dyHand)
        g.rotate(a)
        if (pulse) g.scale(1, -1)
        sprite(
          b ? 1 : 4,
          len * reach * 0.5,
          0,
          len * reach * 1.12,
          0,
          fade,
          Math.min(b ? 116 : 176, len * 0.7) * (pulse ? 0.85 : 1),
        )
        g.restore()
        if (reach === 1) sprite(7, X, Y, b ? 82 : 114, t * 0.01, fade)
      }
      return
    }
    if (k === 21) {
      const w = 55 + p * 79
      if (p < 1) sprite(3, u, v - 60 * r, w, -1.6 * (1 - p))
      else sprite(3, target.x, target.y - 22, w + 8 * Math.sin(6 * s), 0, (1 - s) * 2)
      return
    }
    if (k === 23 && t < 91) sprite(8, x + 18 * Math.cos(a), y + 18 * Math.sin(a), 83, a, 1 - p)
    if (p < 1) sprite(k === 20 ? 2 : 5, u, v, k === 20 ? 95 : 122, a)
    else sprite(8, X, Y, 59 + 53 * s, a, 1 - 4 * s)
  }
}

const knotStarts = new WeakMap()
const emberArt = new Image()
emberArt.src = 'watch-art:eb752be20831263bf713.webp'
const emberX = [68, 78, 83, 79, 76, 61],
  emberY = [139, 138, 134, 136, 152, 144],
  emberMs = [225, 201, 214, 153, 126, 164]
function emberShot(world, e, f, mode = 0) {
  let q = attackLog.get(world)
  if (!q) attackLog.set(world, (q = []))
  if (q.length >= 24) return
  const j = e.i - 24,
    side = f.x < e.x ? -1 : 1
  q.push({
    k: 30 + j,
    x: e.x + side * emberX[j],
    y: e.y - emberY[j],
    toX: f.x,
    toY: f.y - 22,
    target: f,
    age: 0,
    mode,
    flight: mode === 1 ? 0 : mode === 2 ? 385 : emberMs[j],
  })
}
function emberBrush(g, wings) {
  function stamp(id, x, y, w, angle = 0, alpha = 1, h = w) {
    if (!emberArt.naturalWidth || alpha <= 0 || w < 1) return
    g.save()
    g.translate(x, y)
    g.rotate(angle)
    g.globalAlpha = Math.min(alpha, 1)
    g.drawImage(emberArt, (id % 3) * 192, Math.floor(id / 3) * 192, 192, 192, -w / 2, -h / 2, w, h)
    g.restore()
  }
  function nodes(list, clock) {
    let n = 0
    for (let b of list) {
      if (++n > 24) break
      let t = b.at - clock
      if (t > 0 && clock - (knotStarts.get(b) ?? -10) >= 4)
        stamp(1, b.e.x, b.e.y - 28, (b.small ? 39 : 59) + (t < 15 ? 13 : 5) * Math.sin(t * 0.9), t * 0.07, 0.95)
    }
  }
  function paint(o, compact) {
    const { k, x, y, toX: X, toY: Y, age: t, flight: d, mode } = o
    const p = d ? Math.min(1, t / d) : 1,
      s = Math.max(0, t - d) / 370,
      dx = X - x,
      dy = Y - y,
      a = Math.atan2(dy, dx),
      r = Math.sin(Math.PI * p),
      u = x + dx * p,
      v = y + dy * p
    if (k === 30) {
      if (p < 1) stamp(0, u, v - r * 87, 69, t * 0.021)
      else stamp(6, X, Y, 90 + 106 * Math.sqrt(s), s * 0.4, 1 - s * 1.4)
    } else if (k === 31) {
      if (mode === 1) stamp(7, X, Y, 122 + 103 * Math.sqrt(s), s * 0.3, 1 - s)
      else if (p < 1) stamp(1, u, v - 51 * r, 50 + 22 * p, p * 3)
    } else if (k === 32) {
      if (p < 1) stamp(2, u, v - 12 * r, 132, a, 1, 76)
      else if (!compact) stamp(2, X + dx * 0.12 * s, Y + dy * 0.12 * s, 120 + 80 * s, a, 1 - 2 * s, 92)
    } else if (k === 33) {
      if (mode === 2) {
        if (p < 1)
          wings.stamp(
            2,
            X - dx * p,
            Y - dy * p - r * 57,
            48,
            0,
            Math.min(1, 6 * (1 - p)),
            0.24 + 0.76 * Math.abs(Math.cos(p * 9)),
          )
      } else if (p < 1) stamp(3, u, v, 80, a)
    } else if (k === 34) {
      if (p < 1) {
        let q = Math.min(1, p * 4)
        stamp(4, x + (dx * q) / 2, y + (dy * q) / 2, Math.hypot(dx, dy) * q * 1.09, a, Math.min(1, 4 - 4 * p), 105)
      }
      if (mode === 3 && p > 0.4) stamp(8, X, Y, 85 + s * 64, s * 0.6, 1 - s)
    } else if (k === 35) {
      if (p < 1) {
        let w = Math.min(154, Math.hypot(dx, dy) * 0.85)
        stamp(5, u + (0.34 - 0.78 * p) * w * Math.cos(a), v + (0.34 - 0.78 * p) * w * Math.sin(a), w, a)
      } else wings.stamp(6, X, Y - 20, 106 + 48 * s, 0, 1 - s)
    }
  }
  return { paint, nodes }
}

const plumeArt = new Image()
plumeArt.src = 'watch-art:4b0f98c51aab1d1ac3ca.webp'
const plumeX = [82, 56, 74, 79, 66, 96],
  plumeY = [135, 119, 126, 155, 116, 116],
  plumeTime = [191, 183, 123, 143, 134, 125]
function plumeShot(A, e, f, hop = 0, boost = false, extra = false) {
  let q = attackLog.get(A)
  if (!q) attackLog.set(A, (q = []))
  if (q.length >= 24) return
  const i = hop ? 3 : e.i - 30,
    side = f.x < e.x ? -1 : 1
  q.push({
    k: 40 + i,
    x: hop ? e.x : e.x + side * plumeX[i],
    y: e.y - (hop ? 22 : plumeY[i]),
    toX: f.x,
    toY: f.y - 22,
    side,
    age: -hop * 143,
    flight: plumeTime[i],
    boost,
    extra,
    target: f,
  })
}
function plumeBrush(g) {
  function stamp(id, x, y, w, rot = 0, alpha = 1, height = w) {
    if (alpha <= 0 || w <= 0) return
    g.save()
    g.translate(x, y)
    g.rotate(rot)
    g.globalAlpha = Math.min(1, alpha)
    g.drawImage(plumeArt, (id % 3) * 192, Math.floor(id / 3) * 192, 192, 192, -w / 2, -height / 2, w, height)
    g.restore()
  }
  return function (o, compact) {
    const { k, x, y, toX: X, toY: Y, age: t, flight: d, side, boost } = o
    if (!plumeArt.naturalWidth || t < 0) return
    const p = Math.min(1, t / d),
      s = Math.max(0, t - d) / 370,
      dx = X - x,
      dy = Y - y,
      a = Math.atan2(dy, dx),
      r = Math.sin(Math.PI * p),
      u = x + dx * p,
      v = y + dy * p
    if (k === 42 || k === 45) {
      const tail = k === 45
      if (s < 0.38 && !o.extra) {
        g.save()
        g.translate(u, v)
        g.rotate(a)
        g.scale(1, side)
        stamp(
          tail ? 5 : 2,
          0,
          0,
          (tail ? (boost ? 210 : 154) : 224) * (0.64 + 0.36 * p),
          (tail ? -1.57 : -0.65) + (p - 0.5) * 1.65,
          1 - s * 2.7,
        )
        g.restore()
      }
      if (p === 1) stamp(tail ? 8 : 7, X, Y, tail && boost ? 141 : 91, 0, 1 - s * 2.4)
      return
    }
    if (p < 1) {
      if (k === 43) {
        const arc = 36 * r
        if (!compact) stamp(3, u - dx * 0.12, v - arc - dy * 0.12, 51, a - 0.3, r * 0.25)
        stamp(3, u, v - arc, 77, a - 0.55 * Math.cos(p * Math.PI) * side)
      } else {
        let w = Math.min(k === 40 ? 157 : k === 41 ? 153 : 78, Math.hypot(dx, dy) * 0.85)
        let offset = (k === 40 ? 0.19 - 0.61 * p : 0.34 - 0.76 * p) * w
        stamp(
          k - 40,
          u + offset * Math.cos(a),
          v + offset * Math.sin(a),
          w,
          a + (k === 44 ? 6.283 * p : 0),
          1,
          k === 40 ? w * 1.38 : w,
        )
      }
    } else {
      stamp(7, X, Y, k === 41 ? 105 : 69, a, 1 - s * 4)
      if (k === 40 && boost)
        stamp(
          6,
          o.target.x,
          o.target.y - 77 + 4 * Math.sin(s * 10),
          86,
          0.18 * Math.sin(s * 9),
          Math.min(1, 4 - 4 * s),
        )
    }
  }
}

const pearlArt = new Image()
pearlArt.src = 'watch-art:1a2c62b22e41e30588ce.webp'
const pearlX = [53, 81, 84, 71, 84, 76],
  pearlY = [150, 157, 153, 137, 151, 120],
  pearlTime = [730, 445, 213, 278, 257, 209]
function pearlShot(world, hero, target, hop = 0, origin = hero, value = 0, ally = false) {
  let q = attackLog.get(world)
  if (!q) attackLog.set(world, (q = []))
  if (q.length >= 24) return
  const j = hero.i - 36,
    side = target.x < origin.x ? -1 : 1
  q.push({
    k: 50 + j,
    x: hop ? origin.x : origin.x + side * pearlX[j],
    y: origin.y - (hop ? 22 : pearlY[j]),
    toX: target.x,
    toY: target.y - (ally ? 109 : 22),
    target,
    ally,
    value,
    age: -hop * 209 - (j === 0 ? 310 : 0),
    flight: pearlTime[j],
  })
}
function pearlBrush(g) {
  function stamp(id, x, y, w, angle = 0, opacity = 1, h = w) {
    if (!pearlArt.naturalWidth || opacity <= 0 || w < 1) return
    g.save()
    g.translate(x, y)
    g.rotate(angle)
    g.globalAlpha = Math.min(1, opacity)
    g.drawImage(pearlArt, (id % 3) * 192, Math.floor(id / 3) * 192, 192, 192, -w / 2, -h / 2, w, h)
    g.restore()
  }
  function buoy(pos, t) {
    stamp(6, pos.x, pos.y - 16 + 3 * Math.sin(t * 0.18), 64)
  }
  function paint(o, compact) {
    const { k, x, y, toX: X, toY: Y, age: t, flight: d, ally } = o
    if (t < 0) return
    const p = Math.min(1, t / d),
      s = Math.max(0, t - d) / 370,
      dx = X - x,
      dy = Y - y,
      a = Math.atan2(dy, dx),
      r = Math.sin(Math.PI * p),
      u = x + dx * p,
      v = y + dy * p
    if (k === 50) {
      for (let i = 0; i < (compact ? 1 : 3); i++) {
        const j = (t - 95 * i) / 700
        if (j >= 0 && j < 1)
          stamp(
            0,
            x + j * i * 58 + i * 6,
            y - j * 78,
            41 * (0.3 + 0.7 * Math.abs(Math.cos(7 * j))),
            0,
            4 * (1 - j),
            41,
          )
      }
      if (o.value) {
        g.save()
        g.font = 'bold 33px Georgia'
        g.fillStyle = '#ffe783'
        g.strokeStyle = '#392114'
        g.globalAlpha = 1 - s
        g.lineWidth = 5
        g.strokeText('+' + o.value, x + 95, y - 36 * p)
        g.fillText('+' + o.value, x + 95, y - 36 * p)
        g.restore()
      }
    } else if (k === 51) {
      stamp(1, u, v - r * 36, 55 + 39 * p, t * 0.007 * (1 - p), 1 - s)
    } else if (k === 52) {
      if (p < 1) stamp(2, u, v - r * 36, 93, a + Math.PI - 0.31 * Math.cos(Math.PI * p) * Math.sign(dx))
      else stamp(2, X, Y, 82 + 58 * s, Math.PI + a + s * 2, 1 - s * 2)
    } else if (k === 53) {
      stamp(3, u, v - 34 * r, 63 + p * (ally ? 29 : 74), 0, 1 - s)
    } else if (k === 54) {
      if (ally) {
        stamp(3, u, v - 22 * r, 68, 0, 1 - s)
        return
      }
      if (p < 1) stamp(4, u, v - 90 * r, 53, 5 * p * Math.sign(dx))
      else stamp(7, X, Y, 86 + 75 * Math.sqrt(s), 0, 1 - s)
    } else if (k === 55) {
      if (!compact && p < 1) stamp(5, u - 0.11 * dx, v - 0.11 * dy - r * 41, 47, -p, r * 0.7)
      stamp(5, u, v - 41 * r, 78 + s * 50, 3 * p + s, 1 - s * 2)
    }
  }
  return { paint, buoy, gate: (x, y) => stamp(8, x, y, 203) }
}

const lunarArt = new Image()
lunarArt.src = 'watch-art:cf5c67f9e4f54414b961.webp'
const lunarX = [80, 75, 68, 80, 76, 78],
  lunarY = [154, 146, 142, 143, 128, 141],
  lunarTimes = [241, 139, 192, 175, 373, 318]
function lunarShot(A, e, f, ally) {
  let q = attackLog.get(A)
  if (!q) attackLog.set(A, (q = []))
  if (q.length >= 24) return
  const i = e.i - 42,
    side = f.x < e.x ? -1 : 1
  const strong =
    i === 0 &&
    (e.before == null ||
      A.clock - e.before >= (typeof gA === 'undefined' ? 40 : gA[42].cd + 12) ||
      (e.l[1] && e.shots % (e.l[1] >= 3 ? 2 : e.l[1] >= 2 ? 3 : 4) === 0))
  q.push({
    k: 60 + i,
    x: e.x + side * lunarX[i],
    y: e.y - lunarY[i],
    toX: f.x,
    toY: f.y - (ally ? 98 : 22),
    target: f,
    ally,
    age: 0,
    strong,
    flight: lunarTimes[i],
  })
}
function lunarBrush(g) {
  function stamp(id, x, y, w, a = 0, alpha = 1, h = w) {
    if (!lunarArt.naturalWidth || w < 1 || alpha <= 0) return
    g.save()
    g.translate(x, y)
    g.rotate(a)
    g.globalAlpha = Math.min(1, alpha)
    g.drawImage(lunarArt, (id % 3) * 192, Math.floor(id / 3) * 192, 192, 192, -w / 2, -h / 2, w, h)
    g.restore()
  }
  function swirl(n, t) {
    stamp(6, n.x, n.y, 143, t * 0.083, 0.82)
  }
  function link(a, b, t) {
    const dx = b.x - a.x,
      dy = b.y - a.y,
      len = Math.hypot(dx, dy)
    if (len < 27) return
    stamp(2, (a.x + b.x) / 2, (a.y + b.y) / 2 - 20, len * 1.06, Math.atan2(dy, dx), 0.84, 112)
    const p = (t % 24) / 24
    stamp(7, a.x + dx * p, a.y - 20 + dy * p, 27, t * 0.04)
  }
  const seen = new Set()
  function chains(A) {
    seen.clear()
    let budget = 24
    for (const enemy of A.enemies) {
      let c = enemy.chain
      if (!c || seen.has(c) || c.until <= A.clock || A.units[c.hero.p] !== c.hero) continue
      seen.add(c)
      let last
      for (const b of c.list)
        if (b.hp > 0 && !b.escaped && b.chain === c) {
          if (last) {
            link(last, b, A.clock)
            if (!--budget) return
          }
          last = b
        }
    }
  }
  function charge(u, t) {
    stamp(5, u.x + 49, u.y - 170, 49 + 6 * Math.sin(t * 0.25), t * 0.032)
  }
  function paint(h, compact) {
    const { x, y, toX: X, toY: Y, k, age: t, flight: d, strong, ally } = h
    const p = Math.min(1, t / d),
      s = Math.max(0, t - d) / 370,
      dx = X - x,
      dy = Y - y,
      a = Math.atan2(dy, dx),
      r = Math.sin(p * Math.PI),
      u = x + dx * p,
      v = y + dy * p
    if (k === 65 && !ally) {
      stamp(5, X, Y, 75 + 57 * p, t * 0.008, 1 - p)
      return
    }
    if (ally) {
      const star = k === 65
      stamp(star ? 5 : 4, u, v - r * 53, (star ? 86 : 68) + s * 46, star ? t * 0.005 : 0.25 * r, 1 - s * 1.7)
      return
    }
    if (k === 60) {
      if (p < 1) stamp(0, u, v - 39 * r, strong ? 91 : 60, 0.8 * p)
      else stamp(8, X, Y, (strong ? 135 : 86) + s * 55, s * 0.46, 1 - s)
    } else if (k === 61) {
      if (p < 1) {
        let w = Math.min(74, Math.hypot(dx, dy) * 0.8),
          q = (0.31 - 0.74 * p) * w
        stamp(1, u + Math.cos(a) * q, v + Math.sin(a) * q, w, a)
      } else if (!compact) stamp(8, X, Y, 49, 0, 0.62 - 3 * s)
    } else if (k === 62) stamp(7, u, v - 24 * r, 60 + 31 * s, p * 3.14, 1 - s * 2)
    else if (k === 63) {
      let start = Math.min(1, s * 4 + Math.max(0, t - 95) / 185),
        end = Math.min(1, p * 1.45)
      if (end > start) {
        const off = Math.min(35, Math.max(0, t - 88) * 0.8)
        stamp(
          3,
          x + (dx * (start + end)) / 2,
          y + off + ((dy - off) * (start + end)) / 2,
          Math.hypot(dx, dy - off) * (end - start) * 1.06,
          Math.atan2(dy - off, dx),
          1,
          115,
        )
      }
    }
  }
  return { paint, charge, swirl, chains, link }
}

const echoArt = new Image()
echoArt.src = 'watch-art:3f9e971ef836a76daefd.webp'
const echoX = [78, 77, 81, 73, 77, 0],
  echoY = [142, 139, 144, 148, 140, 40],
  echoTime = [181, 366, 137, 174, 224, 460]
function echoShot(A, e, f, ally = false, snap = false, radius = 0) {
  let q = attackLog.get(A)
  if (!q) attackLog.set(A, (q = []))
  if (q.length >= 24) return
  const i = e.i - 48,
    side = f.x < e.x ? -1 : 1
  q.push({
    k: i + 70,
    x: e.x + echoX[i] * side,
    y: e.y - echoY[i],
    toX: f.x,
    toY: f.y - (ally ? 105 : i === 4 ? 0 : i === 3 ? 73 : 22),
    target: f,
    ally,
    snap,
    radius,
    age: 0,
    flight: snap ? 0 : echoTime[i],
  })
}
function echoBrush(g) {
  function stamp(i, x, y, w, a = 0, alpha = 1, h = w) {
    if (!echoArt.naturalWidth || alpha <= 0 || w < 1) return
    g.save()
    g.translate(x, y)
    g.rotate(a)
    g.globalAlpha = Math.min(1, alpha)
    g.drawImage(echoArt, (i % 3) * 192, Math.floor(i / 3) * 192, 192, 192, -w / 2, -h / 2, w, h)
    g.restore()
  }
  function mark(f, t) {
    stamp(3, f.x, f.y - 73, 52 + 4 * Math.sin(t * 0.28))
  }
  function trap(f) {
    const h = trapLanding.get(f)
    if (!h || h.age >= h.flight) stamp(4, f.x, f.y, f.mini ? 53 : 79)
  }
  function paint(h, compact) {
    const { k, x, y, age: t, flight: d, radius, target, ally } = h
    const X = k === 73 ? target.x : h.toX,
      Y = k === 73 ? target.y - 73 : h.toY
    const p = d ? Math.min(1, t / d) : 1,
      s = Math.max(0, t - d) / 370,
      dx = X - x,
      dy = Y - y,
      a = Math.atan2(dy, dx),
      r = Math.sin(Math.PI * p),
      u = x + dx * p,
      v = y + dy * p
    if (k === 70) {
      if (p < 1) stamp(0, u, v - 21 * r, 107, a - 0.23 * Math.cos(p * Math.PI) * Math.sign(dx))
      else stamp(6, X, Y, 86 + 90 * s, s, 1 - 1.8 * s)
    } else if (k === 71) {
      if (p < 1) {
        g.save()
        g.translate(u, v - r * 58)
        if (dx < 0) g.scale(-1, 1)
        stamp(1, 0, 0, 83, 0.25 * r)
        g.restore()
      } else stamp(8, X, Y, 106 + 54 * s, 0, 1 - s)
    } else if (k === 72) {
      if (p < 1) {
        const w = Math.min(92, Math.hypot(dx, dy) * 0.9),
          shift = w * (0.23 - 0.65 * p)
        stamp(2, u + shift * Math.cos(a), v + shift * Math.sin(a), w, a)
      } else stamp(6, X, Y, 67 + 53 * s, 0, 1 - 3 * s)
    } else if (k === 73) {
      if (p < 1) stamp(3, u, v, 43 + 12 * p, (p - 1) * 1.57)
      else stamp(3, X, Y, 53 + 43 * s, 0, 1 - 3 * s)
    } else if (k === 74) {
      if (h.snap) {
        const size = target.mini ? 59 : 92
        stamp(7, X, Y - 16, size, 0, 2 - 2 * s)
        stamp(8, X, Y - 24, size * (1 + s), s, 0.85 - 1.8 * s)
      } else if (p < 1) stamp(4, u, v - 81 * r, 69, -r * 0.83)
    } else if (k === 75) {
      const size = 2.28 * radius
      stamp(5, x, y, size * p, 0, 0.79 - 2 * s)
      if (!compact && t > 178) stamp(5, x, y, size * Math.min(1, (t - 178) / d), 0, 0.39 - s)
    }
  }
  return { mark, trap, paint }
}

const dawnArt = new Image()
dawnArt.src = 'watch-art:e4199c1a86c524c4f9fa.webp'
const dawnX = [72, 75, 79, 73, 62, 68],
  dawnY = [144, 163, 135, 118, 131, 148],
  dawnMs = [300, 190, 440, 290, 166, 270]
function dawnShot(A, e, f, mode = '') {
  let q = attackLog.get(A)
  if (!q) attackLog.set(A, (q = []))
  if (q.length >= 24) return
  const i = mode === 'block' ? 4 : e.i - 54,
    side = f.x < e.x ? -1 : 1,
    snap = mode === 'burst'
  q.push({
    k: 80 + i,
    x: mode === 'block' ? f.x : e.x + side * dawnX[i],
    y: mode === 'block' ? f.y - 92 : e.y - dawnY[i],
    target: f,
    toX: f.x,
    toY: f.y - (mode === 'block' || mode === 'ally' ? 92 : mode === 'gate' ? 68 : i === 3 ? 0 : 27),
    age: mode === 'gate' ? -370 : 0,
    flight: snap || mode === 'block' ? 0 : dawnMs[i],
    snap,
    mode,
  })
}
function dawnBrush(g) {
  function stamp(i, x, y, w, a = 0, alpha = 1, h = w) {
    if (!dawnArt.naturalWidth || alpha <= 0 || w < 1) return
    g.save()
    g.translate(x, y)
    g.rotate(a)
    g.globalAlpha = Math.min(1, alpha)
    g.drawImage(dawnArt, (i % 3) * 192, Math.floor(i / 3) * 192, 192, 192, -w / 2, -h / 2, w, h)
    g.restore()
  }
  function comb(f) {
    const h = trapLanding.get(f)
    if (!h || h.age >= h.flight) stamp(3, f.x, f.y - 8, 62)
  }
  function pool(f, w, a) {
    stamp(6, f.x, f.y, w, 0, a, w * 0.59)
  }
  function paint(h, compact) {
    const { k, x, y, age: t, flight: d, target, toX: X, toY: Y, mode } = h
    if (t < 0) return
    const p = d ? Math.min(1, t / d) : 1,
      s = Math.max(0, t - d) / 370,
      dx = X - x,
      dy = Y - y,
      a = Math.atan2(dy, dx),
      r = Math.sin(Math.PI * p),
      u = x + dx * p,
      v = y + dy * p
    if (h.snap) {
      pool(target, 84 + 85 * s, 1 - s)
      stamp(7, X, Y - 8, 76 + 68 * s, s, 0.86 - 2 * s)
      return
    }
    if (p < 1) {
      const arc = k === 83 ? 82 : k === 82 ? 60 : k === 81 ? 0 : 25
      if (!compact && k !== 83) stamp(7, u - dx * 0.075, v - r * arc - dy * 0.075, 44, a, 0.7)
      stamp(
        k - 80,
        u,
        v - arc * r,
        [54, 84, 59, 56, 66, 68][k - 80],
        k === 81 ? a : k === 83 ? 4 * p : k === 80 || k === 85 ? p * 2 : 0,
      )
      if (k === 81 && t < 110) stamp(7, x, y, 68, 0, 1 - t / 110)
    } else if (k !== 83) {
      if (k === 84 || k === 80) stamp(k - 80, X, Y, 80 + s * 30, 0, 1.45 - 1.45 * s)
      if (k === 85 || k === 82) stamp(8, X, Y, 95 + 55 * s, s, 1.5 - 1.5 * s)
      stamp(7, X, Y, 80 + 55 * s, s, 1 - 1.6 * s)
    }
  }
  return { comb, pool, paint, stamp }
}

const chordArt = new Image()
chordArt.src = 'watch-art:4a0a14b4e09f936eb496.webp'
const chordX = [87, 76, 82, 81, 76, 76],
  chordY = [151, 143, 147, 142, 132, 139],
  chordMs = [288, 194, 151, 188, 303, 252]
const chordState = new WeakMap()
function chordStop(b, ticks, kind, clock) {
  const before = b.stop
  hA(b, ticks)
  if (b.stop > before) chordState.set(b, { kind, begin: clock, end: clock + b.stop })
}
function chordShot(A, e, f) {
  let q = attackLog.get(A)
  if (!q) attackLog.set(A, (q = []))
  if (q.length >= 24) return
  const i = e.i - 60,
    ally = i === 0 || i === 4
  const origin = e.supportAt === A.clock ? e.supportX : e.chordAt === A.clock ? e.chordX : f.x
  if (i >= 1 && i <= 3 && e.chordAt !== A.clock) {
    e.chordAt = A.clock
    e.chordX = f.x
  }
  q.push({
    k: 90 + i,
    x: e.x + chordX[i] * (origin < e.x ? -1 : 1),
    y: e.y - chordY[i],
    target: f,
    snap: false,
    toX: f.x,
    toY: f.y - (ally ? 88 : 24),
    age: 0,
    flight: chordMs[i],
  })
}
function chordBrush(g) {
  function stamp(i, x, y, w, a = 0, alpha = 1, h = w) {
    if (!chordArt.naturalWidth || alpha <= 0 || w < 1) return
    g.save()
    g.translate(x, y)
    g.rotate(a)
    g.globalAlpha = Math.min(1, alpha)
    g.drawImage(chordArt, (i % 3) * 192, Math.floor(i / 3) * 192, 192, 192, -w / 2, -h / 2, w, h)
    g.restore()
  }
  function status(b, t) {
    const c = chordState.get(b)
    if (b.thorn && b.thorn.end >= t) {
      const flash = Math.max(0, 1 - (t - (b.thorn.flash ?? -100)) / 4)
      stamp(7, b.x, b.y - 8, 89 + 19 * flash, 0, 0.78 + 0.22 * flash, 61 + 18 * flash)
    }
    if (!c || !b.stop || t >= c.end) return
    const a = Math.min(1, (t - c.begin + 1) / 3, (c.end - t) / 2)
    if (c.kind === 1) stamp(6, b.x, b.y + 23 + (1 - a) * 15, 101, 0, a, 71)
    else if (t - c.begin >= 3) stamp(8, b.x, b.y - 76, 54, 0, a)
  }
  function paint(h, compact) {
    const { k, x, y, age: t, flight: d, target: b } = h,
      i = k - 90
    const X = b.x,
      Y = b.y - (i === 0 || i === 4 ? 88 : 24)
    const p = Math.min(1, t / d),
      s = Math.max(0, t - d) / 370,
      dx = X - x,
      dy = Y - y,
      a = Math.atan2(dy, dx)
    const r = Math.sin(Math.PI * p),
      u = x + dx * p,
      v = y + dy * p - r * (i === 0 ? 46 : i === 4 ? 36 : i === 5 ? 32 : 0)
    if (p < 1) {
      const size = [65, 61, 101, 63, 63, 66][i]
      if (!compact && i !== 2)
        for (let j = 1; j <= 2; j++)
          stamp(i, u - dx * 0.058 * j, v - dy * 0.058 * j, size * (1 - j * 0.19), i === 1 ? a : 0, 0.26 / j)
      stamp(i, u, v, size, i === 1 || i === 2 ? a : i === 3 ? Math.PI * p * 2 : i === 5 ? -0.28 * r : 0)
    } else if (i === 0) {
      for (let j = 0; j < 5; j++) {
        let z = 1.257 * j
        stamp(0, X + Math.cos(z) * (18 + s * 44), Y + Math.sin(z) * 25 - 51 * s, 25 - 13 * s, z, 1 - s)
      }
    } else if (i === 4) stamp(4, X, Y - 45 * s, 71 + 19 * s, 0, 1 - s)
    else if (i === 5) {
      stamp(5, X - 20, Y - 56 * s, 54, -0.32, 1 - s)
      stamp(5, X + 17, Y - 83 * s, 43, 0.28, 1 - s)
    } else if (i === 1) {
      for (let j = 0; j < 4; j++) {
        let z = 1.571 * j + 0.3
        stamp(1, X + Math.cos(z) * 76 * s, Y + Math.sin(z) * 76 * s, 35 - 28 * s, z, 1 - 1.6 * s)
      }
    } else if (i === 2) stamp(7, X, Y, 66 + s * 114, s, 1 - 2 * s)
    else if (!b.stop) stamp(3, X, Y, 49 + 45 * s, a + s, 1 - 2 * s)
  }
  return { paint, status }
}

const beaconArt = new Image()
beaconArt.src = 'watch-art:bce24b3b68bd25d1910b.webp'
const beaconX = [82, 80, 77, 64],
  beaconY = [139, 133, 84, 133],
  beaconTime = [350, 270, 340, 196]
function beaconShot(A, e, f, mode = '', radius = 0) {
  let q = attackLog.get(A)
  if (!q) attackLog.set(A, (q = []))
  if (q.length >= 24) return
  const i = mode === 'block' ? 1 : e.i - 66,
    side = (i === 1 && mode !== 'block' ? (A.units[e.cleanTo]?.x ?? f.x) : f.x) < e.x ? -1 : 1
  q.push({
    k: 100 + i,
    x: e.x + beaconX[i] * side,
    y: e.y - beaconY[i],
    cx: e.x,
    cy: e.y - 54,
    target: f,
    toX: f.x,
    toY: f.y - (i === 3 ? 24 : i === 2 ? 64 : 90),
    mode,
    radius,
    snap: false,
    age: mode === 'repair' ? -440 : 0,
    flight: mode === 'block' ? 0 : beaconTime[i],
  })
}
function beaconBrush(g) {
  function stamp(i, x, y, w, a = 0, alpha = 1, h = w) {
    if (!beaconArt.naturalWidth || alpha <= 0 || w < 1) return
    g.save()
    g.translate(x, y)
    g.rotate(a)
    g.globalAlpha = Math.min(1, alpha)
    g.drawImage(beaconArt, (i % 3) * 192, Math.floor(i / 3) * 192, 192, 192, -w / 2, -h / 2, w, h)
    g.restore()
  }
  function silence(b, t) {
    if (b.mute > t) stamp(5, b.x, b.y - 79, 46, Math.sin(t * 0.44) * 0.14, Math.min(1, (b.mute - t) / 6))
  }
  function paint(h, compact) {
    const { k, x, y, age: t, flight: d, target: b, mode, radius } = h,
      i = k - 100
    if (t < 0) return
    const X = i === 3 ? b.x : h.toX,
      Y = i === 3 ? b.y - 24 : h.toY
    const p = d ? Math.min(1, t / d) : 1,
      s = Math.max(0, t - d) / 370,
      dx = X - x,
      dy = Y - y,
      a = Math.atan2(dy, dx)
    const r = Math.sin(Math.PI * p),
      u = x + dx * p,
      v = y + dy * p - r * (i === 0 ? 50 : i === 1 ? 24 : i === 2 ? 75 : 0)
    if (radius && t < 468)
      stamp(4, h.cx, h.cy, 2.36 * radius * Math.min(1, t / 420), 0, 0.46 * (1 - Math.pow(t / 468, 3)))
    if (p < 1) {
      if (i === 0) {
        if (!compact) stamp(6, u - dx * 0.06, v - 10, 32, p, 0.8)
        stamp(0, u, v, 57 * (0.76 + 0.23 * Math.cos(p * 18)), 0.16 * r, 1, 56)
      }
      if (i === 1) {
        g.save()
        g.translate(u, v)
        if (dx < 0) g.scale(-1, 1)
        stamp(1, 0, 0, 72, r * 0.38)
        g.restore()
      }
      if (i === 2) {
        stamp(6, x, y, 69, 0, 1 - 3 * p)
        stamp(6, u, v, 68, p * 3)
        if (!compact) stamp(6, u - dx * 0.09, v + 12, 39, p, 0.76)
      }
      if (i === 3) stamp(3, u, v, 93, a)
    } else {
      if (i === 0) stamp(8, X, Y - 43 * s, 94 + 24 * s, 0, 1.45 - 1.45 * s)
      if (i === 1) stamp(7, X, Y - 22 * s, 73 + 24 * s, 0, 1.5 - 1.5 * s)
      if (i === 2) {
        stamp(6, X, Y, 135 + s * 64, s, 1 - s)
      }
      if (i === 3) stamp(4, X, Y, 46 + 119 * s, s, 1 - 1.4 * s)
    }
  }
  return { paint, silence, stamp }
}

function attackLayer(ctx, glow) {
  const beacon = beaconBrush(ctx)
  const chord = chordBrush(ctx)
  const dawn = dawnBrush(ctx)
  const echo = echoBrush(ctx)
  const lunar = lunarBrush(ctx)
  const pearl = pearlBrush(ctx)
  const plume = plumeBrush(ctx)
  const renderArc = arcBrush(ctx)
  const tide = tideBrush(ctx)
  const wings = wingBrush(ctx),
    ember = emberBrush(ctx, wings)
  const active = [],
    colors = ['#ffd764', '#ffa147', '#b6ff57', '#ff6518', '#78edff', '#da92ff']
  const lowMotion = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
  function frame(k, j, x, y, size, angle = 0) {
    if (!attackAtlas.naturalWidth) return
    if (angle) {
      ctx.save()
      ctx.translate(x, y)
      ctx.rotate(angle)
      x = y = 0
    }
    ctx.drawImage(attackAtlas, 144 * j, 144 * k, 144, 144, x - size / 2, y - size / 2, size, size)
    if (angle) ctx.restore()
  }
  function take(world) {
    let queue = attackLog.get(world)
    if (!queue?.length) return
    for (let event of queue) {
      if (event.snap) {
        let prev = trapLanding.get(event.target)
        if (prev) prev.age = 999
        trapLanding.delete(event.target)
      } else if (event.k === 4 || event.k === 6 || event.k === 16 || event.k === 74 || event.k === 83)
        trapLanding.set(event.target, event)
      if (active.length >= 32) active.shift().age = 999
      active.push(event)
    }
    queue.length = 0
  }
  function jaws(x, y, open, size = 54) {
    if (!steelTrap.naturalWidth) return
    const f = Math.round(3 - 3 * Math.min(1, Math.max(0, open)))
    ctx.drawImage(steelTrap, (f % 2) * 192, (f >> 1) * 192, 192, 192, x - size * 0.5, y - size * 0.555, size, size)
  }
  function trap(t) {
    let ar = trapLanding.get(t)
    if (ar && ar.age < ar.flight && active.includes(ar)) return
    jaws(t.x, t.y, ar ? (ar.age - ar.flight) / 145 : 1)
  }
  function draw(dt) {
    if (!active.length) return
    ctx.save()
    let keep = 0,
      compact = lowMotion || active.length > 12
    for (let h of active) {
      const { k, x, y, flight, toX, toY } = h,
        c = colors[k],
        age = h.age,
        post = age - flight
      if (post >= 370) continue
      active[keep++] = h
      if (k >= 100) {
        beacon.paint(h, compact)
        h.age += dt
        continue
      }
      if (k >= 90) {
        chord.paint(h, compact)
        h.age += dt
        continue
      }
      if (k >= 80) {
        dawn.paint(h, compact)
        h.age += dt
        continue
      }
      if (k >= 70) {
        echo.paint(h, compact)
        h.age += dt
        continue
      }
      if (k >= 60) {
        lunar.paint(h, compact)
        h.age += dt
        continue
      }
      if (k >= 50) {
        pearl.paint(h, compact)
        h.age += dt
        continue
      }
      if (k >= 40) {
        plume(h, compact)
        h.age += dt
        continue
      }
      if (k >= 30) {
        ember.paint(h, compact)
        h.age += dt
        continue
      }
      if (k >= 18) {
        renderArc(h, compact)
        h.age += dt
        continue
      }
      if (k >= 12) {
        tide.paint(h, compact)
        h.age += dt
        continue
      }
      if (k >= 6) {
        wings.paint(h, compact)
        h.age += dt
        continue
      }
      const dx = toX - x,
        dy = toY - y
      let arc = k === 3 ? 112 : k === 4 ? 74 : k === 1 ? 105 : 0
      if (k === 4) {
        ctx.globalAlpha = 1
        if (post < 0) {
          const p = age / flight
          ctx.save()
          ctx.translate(x + dx * p, y + dy * p - 4 * arc * p * (1 - p))
          ctx.rotate((dx > 0 ? 1 : -1) * 0.55 * Math.sin(p * Math.PI))
          jaws(0, 0, 0, 51 + 9 * Math.sin(p * Math.PI))
          ctx.restore()
        } else if (h.snap) {
          ctx.globalAlpha = Math.min(1, (370 - post) / 130)
          jaws(toX, toY, 1 - post / 130, 54 + 7 * Math.sin(Math.PI * Math.min(1, post / 175)))
          ctx.globalAlpha = 1
        }
        h.age += dt
        continue
      }
      if (age < 75 && !h.snap) {
        ctx.globalAlpha = 1 - age / 75
        glow(x, y, 43, c)
      }
      if (post < 0 || (k === 5 && post < flight)) {
        let returning = post >= 0,
          p = returning ? 1 - post / flight : age / flight
        let px = x + dx * p,
          py = y + dy * p - 4 * arc * p * (1 - p)
        let angle = Math.atan2(dy - 4 * arc * (1 - 2 * p), dx)
        ctx.lineCap = 'round'
        let len = k === 1 ? 0.24 : k === 5 ? 1 : compact ? 0.36 : 0.51
        let begin = returning ? 1 : Math.max(0, p - len)
        ctx.beginPath()
        const sx = x + dx * begin,
          sy = y + dy * begin - 4 * arc * begin * (1 - begin)
        ctx.moveTo(sx, sy)
        ctx.quadraticCurveTo((sx + px) * 0.5, (sy + py) * 0.5 - 2 * arc * (p - begin) ** 2, px, py)
        ctx.globalAlpha = k === 1 ? 0.18 : 0.43
        ctx.lineWidth = k === 5 ? 18 : 11
        ctx.strokeStyle = c
        ctx.stroke()
        ctx.globalAlpha = k === 1 ? 0.35 : 0.92
        ctx.lineWidth = k === 5 ? 5 : 2.5
        ctx.strokeStyle = returning ? '#ffcfff' : '#fffee8'
        ctx.stroke()
        if (!compact) {
          for (let j = 1; j <= 4; j++) {
            let u = p + ((begin - p) * j) / 5
            ctx.globalAlpha = 0.8 - j * 0.13
            glow(
              x + dx * u + Math.sin(j * 5 + age * 0.02) * 5,
              y + dy * u - 4 * arc * u * (1 - u) + j * 2,
              16 - j,
              c,
            )
          }
        }
        ctx.globalAlpha = 1
        frame(k, 0, px, py, [88, 82, 65, 83, 73, 98][k], k === 1 ? p * 4 : k < 3 ? angle : p * 5)
      }
      if (post >= 0) {
        ctx.globalAlpha = 1
        let size =
          k === 3 ? h.radius * 2.4 : k === 4 && !h.snap ? 86 : k === 1 ? 195 : k === 2 ? 96 : k === 5 ? 166 : 144
        frame(k, Math.min(12, 1 + Math.floor(post / 31)), toX, toY, size)
      }
      h.age += dt
    }
    active.length = keep
    ctx.restore()
  }
  return {
    take,
    draw,
    trap,
    beacon,
    chord,
    dawn,
    echo,
    lunar,
    pearl,
    nodes: ember.nodes,
    mine: wings.mine,
    honey: tide.honey,
    reset() {
      active.length = 0
    },
  }
}

const faceArt = [
  'watch-art:f030e88b804ee39cc1ed.webp',
  'watch-art:34639169a8004b971157.webp',
  'watch-art:ce09fe6bf02b29cef5f4.webp',
  'watch-art:4a4991d8ebd260073169.webp',
  'watch-art:1bd3a93eadde2dfaa6a7.webp',
  'watch-art:6f63da51376f0146b221.webp',
  'watch-art:8df1724698d5f3307279.webp',
  'watch-art:43651c8897c0e56fbab2.webp',
  'watch-art:56a351864f4be6b83681.webp',
  'watch-art:6cc73bae296aadc2098f.webp',
  'watch-art:35caa0ae4af82bd7656e.webp',
  'watch-art:45402ccee2b3229c6293.webp',
  'watch-art:04b617377f2d368c089e.webp',
  'watch-art:7d6c991c3816f4e97022.webp',
  'watch-art:37e5216572ffec1d3da3.webp',
  'watch-art:f27590e9e60a6f73f875.webp',
  'watch-art:12555950af6576d6f16a.webp',
  'watch-art:353b87fd0f848f69c4ee.webp',
  'watch-art:f48a1c60aaae8f5b15ac.webp',
  'watch-art:036bab7fdc75c9d312f5.webp',
  'watch-art:8c2b9212fd423384f573.webp',
  'watch-art:5a78c571f403b436fcd8.webp',
  'watch-art:5cad0194c9de07beb204.webp',
  'watch-art:13132fb5ef8ee1473ba2.webp',
  'watch-art:3566a499492360b984ef.webp',
  'watch-art:a71324a676ba91b9b372.webp',
  'watch-art:aae417599beae46092c5.webp',
  'watch-art:c07588dadcd12634224d.webp',
  'watch-art:001e7dccb3b52cbea860.webp',
  'watch-art:51e52042890ee79deac0.webp',
  'watch-art:4da260f23fb17171f8b8.webp',
  'watch-art:07fcd54f495c7c65340c.webp',
  'watch-art:7a3b9cb1194e9dc350e2.webp',
  'watch-art:8cc580699e3db7c459df.webp',
  'watch-art:8b9bc99c6a6d3262f49c.webp',
  'watch-art:646851ada29e90dd782b.webp',
  'watch-art:f4c7f150f7ca68feb24a.webp',
  'watch-art:b2ee490a82569d617995.webp',
  'watch-art:6390045896b19e1824a0.webp',
  'watch-art:bdedb9a0edc40f9ee987.webp',
  'watch-art:6e58a539f47767e5c61e.webp',
  'watch-art:3adec86409e033d3f4a0.webp',
  'watch-art:6235fee2165864899a1e.webp',
  'watch-art:c080d306cf1f44f13c9a.webp',
  'watch-art:3287b8fa7b3455ca7585.webp',
  'watch-art:a4119afd9acab314157a.webp',
  'watch-art:18484fa5cad3f933dc1a.webp',
  'watch-art:b7ba8d48f6dd36b72da2.webp',
  'watch-art:86ec41f7f2286a932150.webp',
  'watch-art:6617fa66f1b5ba39e07a.webp',
  'watch-art:dd437b6a49ba5b4751ee.webp',
  'watch-art:8664c15117a7ecaeb62f.webp',
  'watch-art:776a8199131089768513.webp',
  'watch-art:6525164cad9df1207c5c.webp',
  'watch-art:721e7d09b1430acb5fd7.webp',
  'watch-art:3d0a5883b2ed58604195.webp',
  'watch-art:51110565a68e2bbd6be3.webp',
  'watch-art:f1a954eb85637a6c0830.webp',
  'watch-art:7cead3c914dc37b2b73a.webp',
  'watch-art:280a5c54e955b0e64613.webp',
  'watch-art:3647fc13f3ae26d98e5d.webp',
  'watch-art:389956e8ddc16ba19070.webp',
  'watch-art:c763f9138134890c1ab3.webp',
  'watch-art:193c42ae8219c0a25d7f.webp',
  'watch-art:a65daf45f42f6298f524.webp',
  'watch-art:30c4654bc22d15e60655.webp',
  'watch-art:d8b244ced2ddccc3f6b8.webp',
  'watch-art:899da49254480d2996f6.webp',
  'watch-art:a2df029b7b168f1413c5.webp',
  'watch-art:72a3628b7e77cfa52207.webp',
]
const forts = [
  'watch-art:73cdce140a06f8d460cc.webp',
  'watch-art:3f88af34a2027dfc9d09.webp',
  'watch-art:e94bde25ea84a5844fc5.webp',
  'watch-art:984a1108ebbe708a0699.webp',
]
function tdMedal(id, done, active, boss) {
  return forts[boss ? 3 : active ? 2 : done ? 1 : 0]
}
const Di = 'watch-art:9b556883010efb03de74.webp'
