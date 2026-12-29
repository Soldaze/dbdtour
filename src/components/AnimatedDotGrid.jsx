import { useEffect, useRef } from 'react'

export function AnimatedDotGrid({ active = true }) {
  const canvasRef = useRef(null)
  const activeRef = useRef(active)
  activeRef.current = active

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
    let docVisible = document.visibilityState === 'visible'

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
          const ox = reduced ? 0 : waveA * 1.65
          const oy = reduced ? 0 : waveB * 2.05
          const norm = Math.max(0, Math.min(0.999, (waveA * 0.5 + waveB * 0.5 + 1) * 0.5))
          const bIdx = Math.floor(norm * buckets)
          const radius = 1.05 + norm * 0.32
          const px = baseX + ox
          const py = baseY + oy
          paths[bIdx].moveTo(px + radius, py)
          paths[bIdx].arc(px, py, radius, 0, Math.PI * 2)
        }
      }

      for (let i = 0; i < buckets; i++) {
        const alpha = 0.26 + (i / (buckets - 1)) * 0.16
        ctx.fillStyle = `rgba(92, 98, 108, ${alpha.toFixed(3)})`
        ctx.fill(paths[i])
      }
    }

    const loop = (ts) => {
      if (!activeRef.current || !docVisible || reduced) {
        rafId = 0
        return
      }
      if (ts - lastDraw >= 34) {
        lastDraw = ts
        drawFrame(ts)
      }
      rafId = requestAnimationFrame(loop)
    }

    const syncLoop = () => {
      if (activeRef.current && docVisible && !reduced && !rafId) {
        rafId = requestAnimationFrame(loop)
      } else if ((!activeRef.current || !docVisible || reduced) && rafId) {
        cancelAnimationFrame(rafId)
        rafId = 0
      }
    }

    resize()
    drawFrame(0)
    syncLoop()

    const onVis = () => {
      docVisible = document.visibilityState === 'visible'
      syncLoop()
    }
    document.addEventListener('visibilitychange', onVis)

    const ro = new ResizeObserver(() => {
      resize()
      if (reduced || !activeRef.current) drawFrame(0)
    })
    ro.observe(canvas)

    const checkInterval = setInterval(syncLoop, 180)

    return () => {
      clearInterval(checkInterval)
      cancelAnimationFrame(rafId)
      ro.disconnect()
      document.removeEventListener('visibilitychange', onVis)
    }
  }, [])

  return <canvas ref={canvasRef} className="h-full w-full block" />
}
