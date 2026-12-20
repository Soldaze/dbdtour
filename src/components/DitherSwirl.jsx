import { Dithering } from '@paper-design/shaders-react'

export function DitherSwirl({ className = '' }) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}
      style={{
        maskImage:
          'linear-gradient(to bottom, transparent 0%, black 22%, black 78%, transparent 100%)',
        WebkitMaskImage:
          'linear-gradient(to bottom, transparent 0%, black 22%, black 78%, transparent 100%)',
      }}
    >
      <Dithering
        style={{ width: '100%', height: '100%', imageRendering: 'pixelated' }}
        shape="swirl"
        type="8x8"
        colorBack="#00000000"
        colorFront="#1C1C1C"
        size={3}
        speed={1}
        scale={1.64}
        rotation={0}
        offsetX={0}
        offsetY={0}
      />
    </div>
  )
}
