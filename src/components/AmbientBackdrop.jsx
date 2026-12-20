import { useEffect, useRef } from 'react'

export function AmbientBackdrop() {
  const canvasRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    let w = 0
    let h = 0
    let dpr = 1
    let rafId = 0
    let flakes = []

    const pointer = { x: -999, y: -999, vx: 0, active: false }

    const createFlake = (randomY = false) => {
      const layer = Math.random() < 0.55 ? 0 : Math.random() < 0.78 ? 1 : 2
      const size =
        layer === 0
          ? 3.2 + Math.random() * 2.2
          : layer === 1
            ? 5.5 + Math.random() * 3.2
            : 8.5 + Math.random() * 4.5

      return {
        x: Math.random() * w,
        y: randomY ? Math.random() * h : -size * 2,
        size,
        layer,
        vy:
          layer === 0
            ? 0.28 + Math.random() * 0.25
            : layer === 1
              ? 0.52 + Math.random() * 0.35
              : 0.8 + Math.random() * 0.45,
        vx: (Math.random() - 0.5) * 0.28,
        phase: Math.random() * Math.PI * 2,
        swayAmp: 0.25 + Math.random() * 0.45,
        rot: Math.random() * Math.PI * 0.5,
        vRot: (Math.random() - 0.5) * (layer === 2 ? 0.012 : 0.006),
        alpha:
          layer === 0
            ? 0.22 + Math.random() * 0.22
            : layer === 1
              ? 0.36 + Math.random() * 0.26
              : 0.52 + Math.random() * 0.30,
        tinted: Math.random() < 0.14,
      }
    }

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 1.5)
      w = window.innerWidth
      h = window.innerHeight
      canvas.width = Math.floor(w * dpr)
      canvas.height = Math.floor(h * dpr)
      canvas.style.width = `${w}px`
      canvas.style.height = `${h}px`

      const targetCount = Math.min(85, Math.max(36, Math.floor((w * h) / 24000)))
      flakes = Array.from({ length: targetCount }, () => createFlake(true))
    }

    const drawLowPolyPlus = (f) => {
      const s = f.size
      const arm = s * 0.3

      ctx.save()
      ctx.translate(f.x, f.y)
      ctx.rotate(f.rot)

      if (f.layer === 0) {
        ctx.strokeStyle = f.tinted
          ? `rgba(232, 165, 175, ${f.alpha})`
          : `rgba(229, 236, 245, ${f.alpha})`
        ctx.lineWidth = 1.15
        ctx.beginPath()
        ctx.moveTo(-s, 0)
        ctx.lineTo(s, 0)
        ctx.moveTo(0, -s)
        ctx.lineTo(0, s)
        ctx.stroke()
        ctx.restore()
        return
      }

      const tip = s
      const shoulder = s * 0.72
      ctx.beginPath()
      ctx.moveTo(0, -tip)
      ctx.lineTo(arm, -shoulder)
      ctx.lineTo(arm, -arm)
      ctx.lineTo(shoulder, -arm)
      ctx.lineTo(tip, 0)
      ctx.lineTo(shoulder, arm)
      ctx.lineTo(arm, arm)
      ctx.lineTo(arm, shoulder)
      ctx.lineTo(0, tip)
      ctx.lineTo(-arm, shoulder)
      ctx.lineTo(-arm, arm)
      ctx.lineTo(-shoulder, arm)
      ctx.lineTo(-tip, 0)
      ctx.lineTo(-shoulder, -arm)
      ctx.lineTo(-arm, -arm)
      ctx.lineTo(-arm, -shoulder)
      ctx.closePath()

      ctx.fillStyle = f.tinted
        ? `rgba(235, 172, 182, ${f.alpha * 0.22})`
        : `rgba(225, 236, 250, ${f.alpha * 0.20})`
      ctx.fill()

      ctx.strokeStyle = f.tinted
        ? `rgba(245, 188, 198, ${f.alpha * 0.85})`
        : `rgba(235, 243, 255, ${f.alpha * 0.82})`
      ctx.lineWidth = f.layer === 2 ? 1.05 : 0.85
      ctx.stroke()

      ctx.strokeStyle = `rgba(255, 255, 255, ${f.alpha * 0.42})`
      ctx.lineWidth = 0.7
      ctx.beginPath()
      ctx.moveTo(-tip * 0.85, 0)
      ctx.lineTo(tip * 0.85, 0)
      ctx.moveTo(0, -tip * 0.85)
      ctx.lineTo(0, tip * 0.85)
      ctx.stroke()

      ctx.restore()
    }

    const onMove = (e) => {
      if (pointer.active) {
        pointer.vx = Math.max(-20, Math.min(20, e.clientX - pointer.x))
      }
      pointer.x = e.clientX
      pointer.y = e.clientY
      pointer.active = true
    }

    const onLeave = () => {
      pointer.active = false
      pointer.vx = 0
    }

    resize()
    window.addEventListener('resize', resize)
    window.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('pointerleave', onLeave)

    const start = performance.now()

    const render = (now) => {
      const t = reducedMotion ? 0 : (now - start) * 0.001
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, w, h)

      pointer.vx *= 0.92
      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i]
        if (!reducedMotion) {
          f.y += f.vy
          f.x += f.vx + Math.sin(t * 0.9 + f.phase) * f.swayAmp
          f.rot += f.vRot

          if (pointer.active) {
            const dx = f.x - pointer.x
            const dy = f.y - pointer.y
            const d2 = dx * dx + dy * dy
            if (d2 < 14400 && d2 > 1) {
              const dist = Math.sqrt(d2)
              const push = (1 - dist / 120) * (0.45 + f.layer * 0.25)
              f.x += (dx / dist) * push + pointer.vx * 0.025
              f.y += (dy / dist) * push * 0.4
            }
          }

          if (f.y > h + 20) {
            flakes[i] = createFlake(false)
          } else if (f.x < -20) {
            f.x = w + 16
          } else if (f.x > w + 20) {
            f.x = -16
          }
        }

        drawLowPolyPlus(f)
      }

      if (!reducedMotion) {
        rafId = requestAnimationFrame(render)
      }
    }

    rafId = requestAnimationFrame(render)

    return () => {
      cancelAnimationFrame(rafId)
      window.removeEventListener('resize', resize)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerleave', onLeave)
    }
  }, [])

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-20 h-full w-full"
    />
  )
}
