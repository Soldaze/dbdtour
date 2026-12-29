import { useEffect, useRef, useState } from 'react'
import { GrainGradient } from '@paper-design/shaders-react'

export function HeroShaderWave({ active = true }) {
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
  )
  const [docVisible, setDocVisible] = useState(() =>
    typeof document !== 'undefined' ? document.visibilityState === 'visible' : true
  )
  const [reduced, setReduced] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  )
  const layerRef = useRef(null)

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)')
    const onChange = (e) => setIsDesktop(e.matches)
    setIsDesktop(mq.matches)
    mq.addEventListener('change', onChange)

    const redMq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const onRed = (e) => setReduced(e.matches)
    redMq.addEventListener('change', onRed)

    const onVis = () => setDocVisible(document.visibilityState === 'visible')
    document.addEventListener('visibilitychange', onVis)

    return () => {
      mq.removeEventListener('change', onChange)
      redMq.removeEventListener('change', onRed)
      document.removeEventListener('visibilitychange', onVis)
    }
  }, [])

  useEffect(() => {
    const el = layerRef.current
    if (!el) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    let tx = 0
    let ty = 0
    let x = 0
    let y = 0
    let vx = 0
    let vy = 0
    let rafId = 0
    let last = 0
    const stiffness = 90
    const damping = 24
    const mass = 0.7

    const step = (ts) => {
      const dt = last ? Math.min(0.05, (ts - last) / 1000) : 0.016
      last = ts
      const ax = (stiffness * (tx - x) - damping * vx) / mass
      const ay = (stiffness * (ty - y) - damping * vy) / mass
      vx += ax * dt
      vy += ay * dt
      x += vx * dt
      y += vy * dt

      const mag = Math.max(Math.abs(x), Math.abs(y)) / 10
      const scale = 1.035 + mag * 0.012
      el.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) scale(${scale.toFixed(4)})`

      if (Math.abs(tx - x) > 0.02 || Math.abs(ty - y) > 0.02 || Math.abs(vx) > 0.02 || Math.abs(vy) > 0.02) {
        rafId = requestAnimationFrame(step)
      } else {
        rafId = 0
      }
    }

    const wake = () => {
      if (!rafId) {
        last = 0
        rafId = requestAnimationFrame(step)
      }
    }

    const onMove = (e) => {
      if (window.scrollY > window.innerHeight) return
      const nx = (e.clientX / Math.max(window.innerWidth, 1) - 0.5) * 2
      const ny = (e.clientY / Math.max(window.innerHeight, 1) - 0.5) * 2
      tx = -nx * 10
      ty = -ny * 8
      wake()
    }

    const onLeave = () => {
      tx = 0
      ty = 0
      wake()
    }

    window.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('pointerleave', onLeave, { passive: true })
    return () => {
      cancelAnimationFrame(rafId)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerleave', onLeave)
    }
  }, [])

  const playing = active && docVisible && !reduced

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      <div ref={layerRef} className="h-full w-full will-change-transform scale-[1.035]">
        <GrainGradient
          style={{ width: '100%', height: '100%' }}
          shape="wave"
          colorBack="#000000"
          colors={['#e3e7ed', '#747b86', '#25282c']}
          softness={0.81}
          intensity={0.18}
          noise={0.36}
          speed={playing ? 0.62 : 0}
          maxPixelCount={2073600}
          scale={isDesktop ? 1.4 : 1.2}
          rotation={0}
          offsetX={0}
          offsetY={isDesktop ? 0.43 : 0.5}
          fit={isDesktop ? 'cover' : 'contain'}
        />
      </div>
    </div>
  )
}
