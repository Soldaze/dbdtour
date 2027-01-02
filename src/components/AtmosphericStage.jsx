import { HeroShaderWave } from './HeroShaderWave'
import { DitherSwirl } from './DitherSwirl'
import { AnimatedDotGrid } from './AnimatedDotGrid'
import { HorizonShader } from './HorizonShader'

export function AtmosphericStage({ stageRef, activeLayers, perksTone }) {
  return (
    <div
      ref={stageRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
      style={{
        backgroundColor: 'rgb(var(--stage-base, 0) var(--stage-base, 0) var(--stage-base, 0))',
      }}
    >
      <div
        className="absolute inset-0 will-change-transform"
        style={{
          opacity: 'var(--stage-hero, 1)',
          transform: 'var(--stage-hero-tf, none)',
          visibility: activeLayers.hero ? 'visible' : 'hidden',
        }}
      >
        <div className="hero-env-enter absolute inset-0">
          <HeroShaderWave active={activeLayers.hero} />
          <div className="hero-ambient pointer-events-none absolute inset-0" />
        </div>
      </div>

      <div
        className="absolute inset-0 will-change-transform"
        style={{
          opacity: 'var(--stage-swirl, 0)',
          transform: 'var(--stage-swirl-tf, none)',
          visibility: activeLayers.swirl ? 'visible' : 'hidden',
        }}
      >
        <DitherSwirl active={activeLayers.swirl} />
      </div>

      <div
        className="absolute inset-0 will-change-transform"
        style={{
          opacity: 'var(--stage-dots, 0)',
          transform: 'var(--stage-dots-tf, none)',
          visibility: activeLayers.dots ? 'visible' : 'hidden',
        }}
      >
        <AnimatedDotGrid active={activeLayers.dots} />
      </div>

      <div
        data-tone={perksTone}
        className="reflected-light-field absolute inset-0 will-change-transform"
        style={{
          opacity: 'var(--stage-light, 0)',
          transform: 'var(--stage-light-tf, none)',
          visibility: activeLayers.light ? 'visible' : 'hidden',
        }}
      />

      <div
        className="absolute inset-0 will-change-transform"
        style={{
          opacity: 'var(--stage-horizon, 0)',
          transform: 'var(--stage-horizon-tf, none)',
          visibility: activeLayers.horizon ? 'visible' : 'hidden',
        }}
      >
        <HorizonShader active={activeLayers.horizon} />
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[18svh]"
          style={{
            opacity: 'var(--stage-feather, 0)',
            background:
              'linear-gradient(to bottom, transparent 0%, rgba(8,8,8,0.55) 60%, #080808 100%)',
          }}
        />
      </div>
    </div>
  )
}
