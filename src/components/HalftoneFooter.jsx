import { useEffect, useRef } from 'react'

export function HalftoneFooter({ word = 'движники', t }) {
  const footerRef = useRef(null)
  const canvasRef = useRef(null)

  useEffect(() => {
    const footer = footerRef.current
    const canvas = canvasRef.current
    if (!footer || !canvas) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    let width = 0
    let height = 0
    let dpr = Math.min(window.devicePixelRatio || 1, 2)
    let dots = []
    let pulses = []
    let rafId = 0
    let isRunning = false
    let inView = true

    const pointer = {
      x: -9999,
      y: -9999,
      active: false,
    }

    const noiseCanvas = document.createElement('canvas')
    noiseCanvas.width = 256
    noiseCanvas.height = 256
    const nctx = noiseCanvas.getContext('2d')
    if (nctx) {
      const nData = nctx.createImageData(256, 256)
      for (let i = 0; i < nData.data.length; i += 4) {
        const v = Math.random() * 255
        nData.data[i] = v
        nData.data[i + 1] = v
        nData.data[i + 2] = v
        nData.data[i + 3] = 255
      }
      nctx.putImageData(nData, 0, 0)
    }
    const noisePattern = ctx.createPattern(noiseCanvas, 'repeat')

    const buildDots = () => {
      const rect = footer.getBoundingClientRect()
      width = Math.max(1, Math.floor(rect.width))
      height = Math.max(1, Math.floor(rect.height))
      dpr = Math.min(window.devicePixelRatio || 1, 2)

      canvas.width = Math.floor(width * dpr)
      canvas.height = Math.floor(height * dpr)
      canvas.style.width = `${width}px`
      canvas.style.height = `${height}px`

      const off = document.createElement('canvas')
      off.width = width
      off.height = height
      const octx = off.getContext('2d')
      if (!octx) return

      let fontSize = Math.min(width * 0.24, height * 0.68)
      octx.font = `700 ${fontSize}px "Manrope", system-ui, sans-serif`
      const measured = octx.measureText(word).width
      if (measured > width * 0.96) {
        fontSize = fontSize * ((width * 0.96) / measured)
      }

      octx.clearRect(0, 0, width, height)
      octx.font = `700 ${fontSize}px "Manrope", system-ui, sans-serif`
      octx.fillStyle = '#ffffff'
      octx.textAlign = 'center'
      octx.textBaseline = 'alphabetic'

      const baselineY = height + fontSize * 0.04
      octx.fillText(word, width / 2, baselineY)

      const imgData = octx.getImageData(0, 0, width, height).data
      const step = width < 640 ? 3 : 4
      const maxRadius = step * 0.45

      const nextDots = []
      const startY = Math.max(0, Math.floor(height * 0.34))

      for (let y = startY; y < height; y += step) {
        for (let x = 0; x < width; x += step) {
          const idx = (y * width + x) * 4 + 3
          const alpha = imgData[idx]
          if (alpha > 24) {
            const norm = alpha / 255
            nextDots.push({
              ox: x,
              oy: y,
              x,
              y,
              vx: 0,
              vy: 0,
              baseR: Math.max(0.75, Math.sqrt(norm) * maxRadius),
              heat: 0,
            })
          }
        }
      }

      dots = nextDots
      drawFrame(true)
    }

    const drawFrame = (staticOnly = false) => {
      const now = performance.now()
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, width, height)

      pulses = pulses.filter((p) => now - p.t0 < 900)
      const interactRadius = width < 640 ? 80 : 110
      const radiusSq = interactRadius * interactRadius
      let stillMoving = pulses.length > 0

      const idlePath = new Path2D()
      let hasIdle = false

      for (let i = 0; i < dots.length; i++) {
        const d = dots[i]

        if (!staticOnly && !reducedMotion) {
          if (pointer.active) {
            const dx = d.x - pointer.x
            const dy = d.y - pointer.y
            const distSq = dx * dx + dy * dy

            if (distSq < radiusSq && distSq > 0.01) {
              const dist = Math.sqrt(distSq)
              const force = 1 - dist / interactRadius
              const push = force * force * 16
              d.vx += (dx / dist) * push
              d.vy += (dy / dist) * push
              d.heat = Math.min(1, d.heat + force * 0.38)
            }
          }

          for (let pIdx = 0; pIdx < pulses.length; pIdx++) {
            const p = pulses[pIdx]
            const age = now - p.t0
            const ringR = age * 0.9
            const dx = d.x - p.x
            const dy = d.y - p.y
            const dist = Math.hypot(dx, dy)
            const band = 42
            const diff = Math.abs(dist - ringR)
            if (diff < band && dist > 0.5) {
              const fade = (1 - age / 900) * (1 - diff / band)
              const push = fade * 10
              d.vx += (dx / dist) * push
              d.vy += (dy / dist) * push
              d.heat = Math.min(1, d.heat + fade * 0.48)
            }
          }

          d.vx += (d.ox - d.x) * 0.06
          d.vy += (d.oy - d.y) * 0.06
          d.vx *= 0.84
          d.vy *= 0.84
          d.x += d.vx
          d.y += d.vy
          const disp = Math.min(1, Math.hypot(d.x - d.ox, d.y - d.oy) / 28)
          d.heat = Math.max(disp, d.heat * 0.9)

          if (
            Math.abs(d.vx) > 0.04 ||
            Math.abs(d.vy) > 0.04 ||
            Math.abs(d.ox - d.x) > 0.08 ||
            Math.abs(d.oy - d.y) > 0.08 ||
            d.heat > 0.015
          ) {
            stillMoving = true
          } else {
            d.x = d.ox
            d.y = d.oy
            d.vx = 0
            d.vy = 0
            d.heat = 0
          }
        }

        const h = d.heat
        const radius = d.baseR * (1 + h * 0.14)
        if (h > 0.01) {
          const r = Math.round(229 + (185 - 229) * h)
          const g = Math.round(229 + (76 - 229) * h)
          const b = Math.round(229 + (88 - 229) * h)
          ctx.fillStyle = `rgb(${r},${g},${b})`
          ctx.beginPath()
          ctx.arc(d.x, d.y, radius, 0, Math.PI * 2)
          ctx.fill()
        } else {
          idlePath.moveTo(d.x + radius, d.y)
          idlePath.arc(d.x, d.y, radius, 0, Math.PI * 2)
          hasIdle = true
        }
      }

      if (hasIdle) {
        ctx.fillStyle = '#E5E5E5'
        ctx.fill(idlePath)
      }

      if (noisePattern) {
        ctx.save()
        ctx.globalCompositeOperation = 'overlay'
        ctx.globalAlpha = 0.013
        ctx.fillStyle = noisePattern
        ctx.fillRect(0, 0, width, height)
        ctx.restore()
      }

      if (!staticOnly && inView && (stillMoving || pointer.active)) {
        rafId = requestAnimationFrame(() => drawFrame(false))
      } else {
        isRunning = false
      }
    }

    const startLoop = () => {
      if (reducedMotion || isRunning || !inView) return
      isRunning = true
      rafId = requestAnimationFrame(() => drawFrame(false))
    }

    const onPointerMove = (e) => {
      const rect = footer.getBoundingClientRect()
      pointer.x = e.clientX - rect.left
      pointer.y = e.clientY - rect.top
      pointer.active = true
      startLoop()
    }

    const onPointerLeave = () => {
      pointer.active = false
      startLoop()
    }

    const onPointerDown = (e) => {
      if (e.target.closest('a, button')) return
      const rect = footer.getBoundingClientRect()
      pulses.push({
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
        t0: performance.now(),
      })
      startLoop()
    }

    let cancelled = false
    document.fonts.ready.then(() => {
      if (!cancelled) buildDots()
    })

    const io = new IntersectionObserver(
      ([entry]) => {
        inView = entry.isIntersecting
        if (!inView && rafId) {
          cancelAnimationFrame(rafId)
          rafId = 0
          isRunning = false
        }
      },
      { rootMargin: '120px' }
    )
    io.observe(footer)

    const ro = new ResizeObserver(() => {
      buildDots()
    })
    ro.observe(footer)

    footer.addEventListener('pointermove', onPointerMove, { passive: true })
    footer.addEventListener('pointerleave', onPointerLeave)
    footer.addEventListener('pointerdown', onPointerDown)

    return () => {
      cancelled = true
      io.disconnect()
      ro.disconnect()
      cancelAnimationFrame(rafId)
      footer.removeEventListener('pointermove', onPointerMove)
      footer.removeEventListener('pointerleave', onPointerLeave)
      footer.removeEventListener('pointerdown', onPointerDown)
    }
  }, [word])

  return (
    <footer
      ref={footerRef}
      className="relative z-10 isolate h-[380px] sm:h-[560px] w-full overflow-hidden bg-transparent pb-[env(safe-area-inset-bottom)]"
    >
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full"
        style={{
          maskImage: 'linear-gradient(to bottom, transparent 0%, black 14%, black 100%)',
          WebkitMaskImage: 'linear-gradient(to bottom, transparent 0%, black 14%, black 100%)',
        }}
      />

      <div className="relative z-10 mx-auto max-w-6xl px-6 sm:px-10 pt-12 sm:pt-14">
        <div className="grid grid-cols-2 sm:grid-cols-[minmax(0,1.25fr)_repeat(3,minmax(0,1fr))] gap-6 text-xs tracking-[0.01em] lowercase">
          <div>
            <div className="font-semibold text-[#e5e5e5] normal-case">{word} DBD</div>
            <p className="mt-2 text-[#e5e5e5]/55 leading-relaxed">
              {t ? t.footerTagline1 : '4 игрока включая мана.'}
              <br />
              {t ? t.footerTagline2 : 'баланс по dbdranked.'}
            </p>
          </div>

          <div className="flex flex-col gap-2">
            <div className="font-medium text-[#e5e5e5]/45">{t ? t.footerCol1 : 'разделы'}</div>
            <a href="#top" className="text-[#e5e5e5]/75 hover:text-white transition-colors">
              {t ? t.footerHome : 'главная'}
            </a>
            <a href="#rules" className="text-[#e5e5e5]/75 hover:text-white transition-colors">
              {t ? t.footerRules : 'правила'}
            </a>
          </div>

          <div className="flex flex-col gap-2">
            <div className="font-medium text-[#e5e5e5]/45">{t ? t.footerCol2 : 'турнир'}</div>
            <a href="#bracket" className="text-[#e5e5e5]/75 hover:text-white transition-colors">
              {t ? t.footerBracket : 'сетка команд'}
            </a>
            <a href="#perks" className="text-[#e5e5e5]/75 hover:text-white transition-colors">
              {t ? t.footerPerks : 'перки dbdranked'}
            </a>
          </div>

          <div className="flex flex-col gap-2">
            <div className="font-medium text-[#e5e5e5]/45">{t ? t.footerCol3 : 'инструменты'}</div>
            <a href="#builds" className="text-[#e5e5e5]/75 hover:text-white transition-colors">
              {t ? t.footerBuilder : 'конструктор билдов'}
            </a>
          </div>
        </div>
      </div>
    </footer>
  )
}
