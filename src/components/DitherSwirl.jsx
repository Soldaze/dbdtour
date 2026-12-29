import { useEffect, useState } from 'react'
import { Dithering } from '@paper-design/shaders-react'

export function DitherSwirl({ className = '', active = true }) {
  const [docVisible, setDocVisible] = useState(() =>
    typeof document !== 'undefined' ? document.visibilityState === 'visible' : true
  )
  const [reduced, setReduced] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  )

  useEffect(() => {
    const redMq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const onRed = (e) => setReduced(e.matches)
    redMq.addEventListener('change', onRed)
    const onVis = () => setDocVisible(document.visibilityState === 'visible')
    document.addEventListener('visibilitychange', onVis)
    return () => {
      redMq.removeEventListener('change', onRed)
      document.removeEventListener('visibilitychange', onVis)
    }
  }, [])

  const playing = active && docVisible && !reduced

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}
    >
      <Dithering
        style={{ width: '100%', height: '100%', imageRendering: 'pixelated' }}
        shape="swirl"
        type="8x8"
        colorBack="#00000000"
        colorFront="#262626"
        size={3}
        speed={playing ? 1 : 0}
        maxPixelCount={1600000}
        scale={1.64}
        rotation={0}
        offsetX={0}
        offsetY={0}
      />
    </div>
  )
}
