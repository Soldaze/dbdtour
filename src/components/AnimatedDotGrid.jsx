import { useEffect, useRef } from 'react'

export function AnimatedDotGrid() {
  const canvasRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const spacing = 26
    const buckets = 12
    let rafId = 0
    let w = 0
    let h = 0
    let dpr = 1
    let lastDraw = 0

    const resize = () => {
      const rect = canvas.getBoundingClientRect()
      w = Math.max(1, Math.floor(rect.width))
      h = Math.max(1, Math.floor(rect.height))
      dpr = Math.min(window.devicePixelRatio || 1, 1.5)
      canvas.width = Math.floor(w * dpr)
      canvas.height = Math.floor(h * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    const drawFrame = (ts) => {
      ctx.clearRect(0, 0, w, h)
      const t = reduced ? 0 : ts * 0.001
      const paths = Array.from({ length: buckets }, () => new Path2D())
      const cols = Math.ceil(w / spacing) + 1
      const rows = Math.ceil(h / spacing) + 1

      for (let r = 0; r < rows; r++) {
        const baseY = r * spacing + 13
        for (let c = 0; c < cols; c++) {
          const baseX = c * spacing + 13
          const waveA = Math.sin(c * 0.34 + t * 0.95) * Math.cos(r * 0.28 - t * 0.65)
          const waveB = Math.sin((c + r) * 0.22 - t * 0.55)
          const ox = reduced ? 0 : waveA * 1.35
          const oy = reduced ? 0 : waveB * 1.65
          const norm = Math.max(0, Math.min(0.999, (waveA * 0.5 + waveB * 0.5 + 1) * 0.5))
          const bIdx = Math.floor(norm * buckets)
          const radius = 0.95 + norm * 0.22
          const px = baseX + ox
          const py = baseY + oy
          paths[bIdx].moveTo(px + radius, py)
          paths[bIdx].arc(px, py, radius, 0, Math.PI * 2)
        }
      }

      for (let i = 0; i < buckets; i++) {
        const alpha = 0.18 + (i / (buckets - 1)) * 0.18
        ctx.fillStyle = `rgba(116, 123, 134, ${alpha.toFixed(3)})`
        ctx.fill(paths[i])
      }
    }

    const loop = (ts) => {
      if (ts - lastDraw >= 36) {
        lastDraw = ts
        drawFrame(ts)
      }
      rafId = requestAnimationFrame(loop)
    }

    resize()
    if (reduced) {
      drawFrame(0)
    } else {
      rafId = requestAnimationFrame(loop)
    }

    const ro = new ResizeObserver(() => {
      resize()
      if (reduced) drawFrame(0)
    })
    ro.observe(canvas)

    return () => {
      cancelAnimationFrame(rafId)
      ro.disconnect()
    }
  }, [])

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
      style={{
        maskImage:
          'linear-gradient(to bottom, transparent 0%, black 14%, black 86%, transparent 100%)',
        WebkitMaskImage:
          'linear-gradient(to bottom, transparent 0%, black 14%, black 86%, transparent 100%)',
      }}
    >
      <canvas ref={canvasRef} className="h-full w-full block" />
    </div>
  )
}
