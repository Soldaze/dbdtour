import { useEffect, useRef } from 'react'
import { TOURNAMENT_INFO } from '../data/tournamentData'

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
    let rafId = 0
    let isRunning = false

    const pointer = {
      x: -9999,
      y: -9999,
      active: false,
    }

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
      const step = width < 640 ? 5 : width < 1100 ? 6 : 7
      const maxRadius = step * 0.43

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
              baseR: Math.max(0.85, norm * maxRadius),
              heat: 0,
            })
          }
        }
      }

      dots = nextDots
      drawFrame(true)
    }

    const drawFrame = (staticOnly = false) => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, width, height)

      const interactRadius = width < 640 ? 82 : 120
      const radiusSq = interactRadius * interactRadius
      let stillMoving = false

      for (let i = 0; i < dots.length; i++) {
        const d = dots[i]

        if (!staticOnly && !reducedMotion) {
          if (pointer.active) {
            const dx = d.x - pointer.x
            const dy = d.y - pointer.y
            const distSq = dx * dx + dy * dy

            if (distSq < radiusSq && distSq > 0.01) {
              const dist = Math.sqrt(distSq)
              const force = (1 - dist / interactRadius)
              const push = force * force * 18
              d.vx += (dx / dist) * push
              d.vy += (dy / dist) * push
              d.heat = Math.min(1, d.heat + force * 0.42)
            }
          }

          d.vx += (d.ox - d.x) * 0.11
          d.vy += (d.oy - d.y) * 0.11
          d.vx *= 0.78
          d.vy *= 0.78
          d.x += d.vx
          d.y += d.vy
          d.heat *= 0.91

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
        if (h > 0.01) {
          const r = Math.round(229 + (238 - 229) * h)
          const g = Math.round(229 + (78 - 229) * h)
          const b = Math.round(229 + (98 - 229) * h)
          ctx.fillStyle = `rgb(${r},${g},${b})`
        } else {
          ctx.fillStyle = '#e5e5e5'
        }

        const radius = d.baseR * (1 + h * 0.14)
        ctx.beginPath()
        ctx.arc(d.x, d.y, radius, 0, Math.PI * 2)
        ctx.fill()
      }

      if (!staticOnly && (stillMoving || pointer.active)) {
        rafId = requestAnimationFrame(() => drawFrame(false))
      } else {
        isRunning = false
      }
    }

    const startLoop = () => {
      if (reducedMotion || isRunning) return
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

    let cancelled = false
    document.fonts.ready.then(() => {
      if (!cancelled) buildDots()
    })

    const ro = new ResizeObserver(() => {
      buildDots()
    })
    ro.observe(footer)

    footer.addEventListener('pointermove', onPointerMove, { passive: true })
    footer.addEventListener('pointerleave', onPointerLeave)

    return () => {
      cancelled = true
      ro.disconnect()
      cancelAnimationFrame(rafId)
      footer.removeEventListener('pointermove', onPointerMove)
      footer.removeEventListener('pointerleave', onPointerLeave)
    }
  }, [word])

  return (
    <footer
      ref={footerRef}
      className="relative z-10 isolate h-[380px] sm:h-[560px] w-full overflow-hidden bg-gradient-to-b from-black via-[#080808] to-[#080808] pb-[env(safe-area-inset-bottom)]"
    >
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full"
      />

      <div className="relative z-10 mx-auto max-w-6xl px-6 sm:px-10 pt-12 sm:pt-14">
        <div className="grid grid-cols-2 sm:grid-cols-[minmax(0,1.25fr)_repeat(3,minmax(0,1fr))] gap-6 text-[12px] tracking-[0.01em] lowercase">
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
