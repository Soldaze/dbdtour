import { useCallback, useEffect, useRef, useState } from 'react'

function clamp01(v) {
  return v < 0 ? 0 : v > 1 ? 1 : v
}

function smootherstep(t) {
  const x = clamp01(t)
  return x * x * x * (x * (6 * x - 15) + 10)
}

function rangeCross(top, startVh, endVh, vh) {
  return smootherstep(clamp01((vh * startVh - top) / Math.max(vh * (startVh - endVh), 1)))
}

export function useSectionChoreography(enabled = true) {
  const heroRef = useRef(null)
  const stageRef = useRef(null)
  const bandRefs = useRef(new Map())
  const latchedRef = useRef(new WeakSet())
  const activeMaskRef = useRef('')

  const [activeLayers, setActiveLayers] = useState({
    hero: true,
    swirl: false,
    dots: false,
    light: false,
    horizon: false,
  })

  const registerBand = useCallback((name) => (el) => {
    if (el) bandRefs.current.set(name, el)
    else bandRefs.current.delete(name)
  }, [])

  useEffect(() => {
    if (!enabled) return

    const reducedMq = window.matchMedia('(prefers-reduced-motion: reduce)')
    let rafId = 0

    const setLayerVars = (stage, name, opacity, extraTransform = '') => {
      if (!stage) return
      stage.style.setProperty(`--stage-${name}`, opacity.toFixed(4))
      if (extraTransform) {
        stage.style.setProperty(`--stage-${name}-tf`, extraTransform)
      }
    }

    const applyReduced = () => {
      const hero = heroRef.current
      if (hero) {
        hero.style.setProperty('--hero-y', '0px')
        hero.style.setProperty('--hero-scale', '1')
        hero.style.setProperty('--hero-opacity', '1')
      }
      const stage = stageRef.current
      if (stage) {
        stage.style.setProperty('--stage-base', '0')
        setLayerVars(stage, 'hero', 1, 'none')
        setLayerVars(stage, 'swirl', 0, 'none')
        setLayerVars(stage, 'dots', 0, 'none')
        setLayerVars(stage, 'light', 0, 'none')
        setLayerVars(stage, 'horizon', 0, 'none')
      }
      for (const band of bandRefs.current.values()) {
        band.style.setProperty('--sec-exit', '0')
        band.querySelectorAll('[data-sk-heading]').forEach((el) => el.style.setProperty('--heading-p', '1'))
        band.querySelectorAll('[data-sk-reveal]').forEach((el) => el.style.setProperty('--reveal-p', '1'))
      }
      setActiveLayers({ hero: true, swirl: false, dots: false, light: false, horizon: false })
    }

    const update = () => {
      rafId = 0
      if (reducedMq.matches) {
        applyReduced()
        return
      }

      const vh = Math.max(window.innerHeight || 800, 320)
      const sy = window.scrollY || 0
      const hero = heroRef.current
      const stage = stageRef.current

      const heroH = hero ? Math.max(hero.offsetHeight || vh, vh) : vh
      const heroExitT = smootherstep(clamp01((sy - vh * 0.04) / (heroH * 0.54)))
      const heroEnvFade = 1 - smootherstep(clamp01((sy - vh * 0.06) / (vh * 0.44)))

      if (hero) {
        hero.style.setProperty('--hero-y', `${(-heroExitT * 135).toFixed(1)}px`)
        hero.style.setProperty('--hero-scale', `${(1 - heroExitT * 0.045).toFixed(4)}`)
        hero.style.setProperty('--hero-opacity', `${(1 - heroExitT).toFixed(4)}`)
        hero.style.pointerEvents = heroExitT > 0.85 ? 'none' : ''
      }

      const rulesEl = bandRefs.current.get('rules')
      const bracketEl = bandRefs.current.get('bracket')
      const perksEl = bandRefs.current.get('perks')
      const buildsEl = bandRefs.current.get('builds')
      const footerEl = bandRefs.current.get('footer')

      const rulesTop = rulesEl ? rulesEl.getBoundingClientRect().top : vh * 2
      const bracketTop = bracketEl ? bracketEl.getBoundingClientRect().top : vh * 4
      const perksTop = perksEl ? perksEl.getBoundingClientRect().top : vh * 6
      const buildsTop = buildsEl ? buildsEl.getBoundingClientRect().top : vh * 8
      const footerTop = footerEl ? footerEl.getBoundingClientRect().top : vh * 10

      const swirlEnter = rulesEl
        ? smootherstep(clamp01((sy - vh * 0.1) / (vh * 0.62)))
        : 0
      const toBracket = rangeCross(bracketTop, 0.96, 0.24, vh)
      const toPerks = rangeCross(perksTop, 0.96, 0.24, vh)
      const toBuilds = rangeCross(buildsTop, 0.96, 0.24, vh)
      const toFooter = rangeCross(footerTop, 1.0, 0.28, vh)

      const wHero = heroEnvFade
      const wSwirl = swirlEnter * (1 - toBracket)
      const wDots = Math.max(toBracket * (1 - toPerks), toBuilds * (1 - toFooter) * 0.48)
      const wLight = toPerks * (1 - toBuilds)
      const wHorizon = toBuilds * (1 - toFooter)

      if (stage) {
        const baseLum = Math.round(wSwirl * 5 + toFooter * 8)
        stage.style.setProperty('--stage-base', String(baseLum))
        setLayerVars(stage, 'hero', wHero, `scale(${(1 + (1 - wHero) * 0.06).toFixed(4)})`)
        setLayerVars(
          stage,
          'swirl',
          wSwirl,
          `translate3d(0, ${((1 - swirlEnter) * 24 - toBracket * 28).toFixed(1)}px, 0) scale(${(1 + toBracket * 0.04).toFixed(4)})`
        )
        setLayerVars(
          stage,
          'dots',
          wDots,
          `translate3d(0, ${((1 - toBracket) * 18 - toPerks * 18).toFixed(1)}px, 0)`
        )
        setLayerVars(
          stage,
          'light',
          wLight,
          `translate3d(0, ${((1 - toPerks) * 24 - toBuilds * 24).toFixed(1)}px, 0) scale(${(0.96 + wLight * 0.04).toFixed(4)})`
        )
        setLayerVars(
          stage,
          'horizon',
          wHorizon,
          `translate3d(0, ${((1 - toBuilds) * 32 - toFooter * 36).toFixed(1)}px, 0)`
        )
        stage.style.setProperty('--stage-feather', toFooter.toFixed(4))
      }

      const nextActive = {
        hero: wHero > 0.01,
        swirl: wSwirl > 0.01,
        dots: wDots > 0.01,
        light: wLight > 0.01,
        horizon: wHorizon > 0.01,
      }
      const nextMask = `${+nextActive.hero}${+nextActive.swirl}${+nextActive.dots}${+nextActive.light}${+nextActive.horizon}`
      if (nextMask !== activeMaskRef.current) {
        activeMaskRef.current = nextMask
        setActiveLayers(nextActive)
      }

      for (const [name, band] of bandRefs.current) {
        if (name === 'footer') continue
        const rect = band.getBoundingClientRect()
        const exitP = smootherstep(clamp01((vh * 0.24 - rect.bottom) / (vh * 0.34)))
        band.style.setProperty('--sec-exit', exitP.toFixed(4))

        band.querySelectorAll('[data-sk-heading]').forEach((el) => {
          if (latchedRef.current.has(el)) {
            el.style.setProperty('--heading-p', '1')
            return
          }
          const r = el.getBoundingClientRect()
          if (r.top <= vh * 0.56) {
            latchedRef.current.add(el)
            el.style.setProperty('--heading-p', '1')
            return
          }
          const p = smootherstep(clamp01((vh * 0.96 - r.top) / (vh * 0.38)))
          if (p >= 0.99) latchedRef.current.add(el)
          el.style.setProperty('--heading-p', p.toFixed(4))
        })

        band.querySelectorAll('[data-sk-reveal]').forEach((el) => {
          if (latchedRef.current.has(el)) {
            el.style.setProperty('--reveal-p', '1')
            return
          }
          const r = el.getBoundingClientRect()
          const stagger = Number(el.dataset.revealStagger || 0) * 0.065
          if (r.top <= vh * 0.48) {
            latchedRef.current.add(el)
            el.style.setProperty('--reveal-p', '1')
            return
          }
          const raw = clamp01((vh * 0.97 - r.top) / (vh * 0.34) - stagger)
          const p = smootherstep(raw)
          if (p >= 0.99) latchedRef.current.add(el)
          el.style.setProperty('--reveal-p', p.toFixed(4))
        })
      }
    }

    const schedule = () => {
      if (!rafId) rafId = requestAnimationFrame(update)
    }

    update()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule, { passive: true })
    reducedMq.addEventListener('change', schedule)

    return () => {
      cancelAnimationFrame(rafId)
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      reducedMq.removeEventListener('change', schedule)
    }
  }, [enabled])

  return { heroRef, stageRef, registerBand, activeLayers }
}
