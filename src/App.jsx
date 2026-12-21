import { useEffect, useState } from 'react'
import { AlertTriangle, ArrowRight, ExternalLink } from 'lucide-react'
import { AmbientBackdrop } from './components/AmbientBackdrop'
import { HeroShaderWave } from './components/HeroShaderWave'
import { DitherSwirl } from './components/DitherSwirl'
import { AnimatedDotGrid } from './components/AnimatedDotGrid'
import { HorizonShader } from './components/HorizonShader'
import { ScrollReveal } from './components/ScrollReveal'
import { HalftoneFooter } from './components/HalftoneFooter'
import { BracketSection } from './components/BracketSection'
import { PerksExplorer } from './components/PerksExplorer'
import { BuildCreator } from './components/BuildCreator'
import { AdminPage } from './components/AdminPage'
import { useTournamentState } from './hooks/useTournamentState'
import { useLang } from './i18n'
import { TOURNAMENT_INFO } from './data/tournamentData'

function LangSwitcher({ lang, setLang }) {
  return (
    <div
      className="fixed right-[max(0.75rem,env(safe-area-inset-right))] top-[max(0.75rem,env(safe-area-inset-top))] z-50 inline-flex items-center rounded-full border border-white/15 bg-black/75 p-0.5 backdrop-blur-md"
      role="group"
      aria-label="Language"
    >
      {['ru', 'en'].map((code) => {
        const active = lang === code
        return (
          <button
            key={code}
            type="button"
            onClick={() => setLang(code)}
            className={`rounded-full px-3.5 py-2 sm:px-3 sm:py-1 text-[11px] font-mono font-semibold uppercase transition-colors cursor-pointer ${
              active
                ? 'bg-white text-black'
                : 'text-white/60 hover:text-white'
            }`}
          >
            {code}
          </button>
        )
      })}
    </div>
  )
}

function RoleChip({ team, role, t }) {
  const isKiller = role === 'killer'
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-lg border px-2 py-1 text-[11px] font-medium ${
        isKiller
          ? 'border-[#e03a48]/35 bg-[#e03a48]/12 text-[#ff9ca4]'
          : 'border-[#53b888]/35 bg-[#53b888]/12 text-[#8ae0b5]'
      }`}
    >
      <span className="font-mono font-semibold text-white">{team}</span>
      <span className="lowercase">{isKiller ? t.rulesKillerTag : t.rulesSurvTag}</span>
    </span>
  )
}

function DraftRow({ draft }) {
  return (
    <div className="lane-inset px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
      <span className="text-white/80 lowercase">
        <strong className="text-white font-semibold">{draft.from}</strong> · {draft.count}
      </span>
      <span className="inline-flex items-center gap-1 text-[11px] text-white/55 lowercase">
        <ArrowRight className="h-3 w-3 text-[#e03a48]" />
        {draft.picker}
      </span>
    </div>
  )
}

export default function App() {
  const [isAdmin, setIsAdmin] = useState(() => window.location.hash === '#admin')
  const [perksTone, setPerksTone] = useState('ok')
  const { lang, setLang, t } = useLang()

  useEffect(() => {
    const onHash = () => setIsAdmin(window.location.hash === '#admin')
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  const {
    bracket,
    setBracket,
    syncStatus,
    lastUpdated,
    fetchLiveBracket,
    publishBracketToWorker,
    resetBracket,
  } = useTournamentState({ pollLive: !isAdmin })

  const exitAdmin = () => {
    window.history.replaceState(null, '', window.location.pathname + window.location.search)
    setIsAdmin(false)
    window.scrollTo(0, 0)
  }

  if (isAdmin) {
    return (
      <AdminPage
        bracket={bracket}
        setBracket={setBracket}
        onResetBracket={resetBracket}
        onPublish={publishBracketToWorker}
        onExitAdmin={exitAdmin}
      />
    )
  }

  return (
    <div id="top" className="relative min-h-screen bg-black text-white flex flex-col">
      <LangSwitcher lang={lang} setLang={setLang} />

      <AmbientBackdrop />

      <section className="relative z-10 flex min-h-[100svh] flex-col items-center justify-center overflow-hidden bg-black px-4 sm:px-6 pb-16 sm:pb-24 pt-20 sm:pt-12 text-center">
        <HeroShaderWave />
        <div
          aria-hidden="true"
          className="hero-ambient pointer-events-none absolute inset-0"
        />

        <div className="relative z-10 flex max-w-3xl flex-col items-center">
          <h1
            key={lang}
            className="font-dot text-[clamp(2.1rem,6vw,4.5rem)] leading-[1.08] tracking-[-0.04em] text-white drop-shadow-[0_2px_18px_rgba(0,0,0,0.85)]"
          >
            {t.heroTitle.split('').map((ch, idx) => (
              <span
                key={`${ch}-${idx}`}
                className="hero-glyph"
                style={{ animationDelay: `${idx * 24}ms` }}
              >
                {ch === ' ' ? '\u00A0' : ch}
              </span>
            ))}
          </h1>

          <p
            style={{ animationDelay: '340ms' }}
            className="hero-stagger mt-5 max-w-lg text-sm sm:text-base font-medium text-white/85 leading-relaxed lowercase drop-shadow-[0_2px_14px_rgba(0,0,0,0.9)]"
          >
            {t.heroSubtitle}
          </p>

          <div
            style={{ animationDelay: '460ms' }}
            className="hero-stagger mt-8 flex w-full max-w-xs sm:max-w-none flex-col sm:flex-row flex-wrap items-stretch sm:items-center justify-center gap-3"
          >
            <a
              href="#bracket"
              className="inline-flex min-h-[44px] items-center justify-center rounded-full bg-white px-6 py-3 text-sm font-semibold text-black hover:bg-[#e9e9e9] active:bg-[#d6d6d6] transition-colors lowercase shadow-[0_8px_28px_rgba(0,0,0,0.45)]"
            >
              {t.heroCtaBracket}
            </a>
            <a
              href="#perks"
              className="inline-flex min-h-[44px] items-center justify-center rounded-full border border-white/22 bg-black/55 backdrop-blur-md px-6 py-3 text-sm font-medium text-white hover:bg-white/[0.14] hover:border-white/35 transition-colors lowercase"
            >
              {t.heroCtaPerks}
            </a>
          </div>

          <nav
            aria-label="Quick navigation"
            style={{ animationDelay: '580ms' }}
            className="hero-stagger mt-8 sm:mt-9 flex flex-wrap items-center justify-center gap-x-4 sm:gap-x-5 gap-y-1 text-xs sm:text-sm font-medium text-white/75 lowercase drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)]"
          >
            <a href="#rules" className="py-2 px-1 hover:text-white transition-colors">
              {t.navRules}
            </a>
            <a href="#bracket" className="py-2 px-1 hover:text-white transition-colors">
              {t.navBracket}
            </a>
            <a href="#perks" className="py-2 px-1 hover:text-white transition-colors">
              {t.navPerks}
            </a>
            <a href="#builds" className="py-2 px-1 hover:text-white transition-colors">
              {t.navBuilds}
            </a>
          </nav>
        </div>
      </section>

      <div className="relative z-10 w-full overflow-hidden bg-black py-8 sm:py-12">
        <DitherSwirl />
        <div className="relative z-10 mx-auto w-full max-w-6xl px-4 sm:px-10">
          <section id="rules" className="scroll-mt-16 py-12 sm:py-16 flex flex-col gap-6 sm:gap-8">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h2 className="font-dot text-3xl sm:text-5xl text-white lowercase">
                  {t.rulesHeading}
                </h2>
                <p className="mt-2.5 max-w-2xl text-sm text-white/65 lowercase">
                  {t.rulesSubtitle}
                </p>
              </div>
              <a
                href={TOURNAMENT_INFO.links.balanceChecker}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 self-start rounded-full border border-white/14 bg-white/[0.04] px-4 py-2 text-xs font-medium text-white/85 hover:bg-white/[0.1] transition-colors lowercase"
              >
                {t.cardBalanceCta}
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-stretch">
              {t.rounds.map((round) => (
                <article
                  key={round.id}
                  className={`lane-card p-4 sm:p-6 flex flex-col justify-between gap-5 ${
                    round.id === 'r3' ? 'border-[#e03a48]/30' : ''
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 pb-4 border-b border-white/[0.08]">
                      <h3 className="font-dot text-2xl text-white lowercase">{round.title}</h3>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[11px] font-mono lowercase ${
                          round.id === 'r3'
                            ? 'border-[#e03a48]/40 bg-[#e03a48]/12 text-[#ff9ca4]'
                            : 'border-white/14 bg-white/[0.04] text-white/75'
                        }`}
                      >
                        {round.badge}
                      </span>
                    </div>

                    {round.drafts && round.drafts.length > 0 && (
                      <div className="mt-4 flex flex-col gap-2">
                        {round.drafts.map((d, i) => (
                          <DraftRow key={i} draft={d} />
                        ))}
                      </div>
                    )}

                    {round.noDraftNote && (
                      <p className="mt-4 text-xs text-white/55 leading-relaxed lowercase">
                        {round.noDraftNote}
                      </p>
                    )}

                    {round.games && (
                      <div className="mt-4 flex flex-col gap-2">
                        {round.games.map((g) => (
                          <div
                            key={g.n}
                            className="lane-inset px-3 py-2.5 flex flex-wrap items-center justify-between gap-2"
                          >
                            <span className="text-[11px] font-mono text-white/45 lowercase shrink-0">
                              {t.rulesGame(g.n)}
                            </span>
                            <div className="flex items-center gap-1.5">
                              <RoleChip team={t.rulesTeam1} role={g.t1Role} t={t} />
                              <span className="text-[10px] font-mono text-white/30">vs</span>
                              <RoleChip team={t.rulesTeam2} role={g.t2Role} t={t} />
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {round.tieSteps && (
                      <div className="mt-4 flex flex-col gap-3">
                        {round.tieSteps.map((step, i) => (
                          <div key={i} className="flex flex-col gap-2">
                            {step.conditional && (
                              <div className="text-[10px] font-mono uppercase tracking-wider text-[#ff9ca4] pt-1">
                                {t.rulesIfTieAgain}
                              </div>
                            )}
                            <DraftRow draft={step.draft} />
                            <div className="lane-inset px-3 py-2.5 flex flex-wrap items-center justify-between gap-2">
                              <span className="text-[11px] font-mono text-white/45 lowercase shrink-0">
                                {t.rulesGame(step.game.n)}
                              </span>
                              <div className="flex items-center gap-1.5">
                                <RoleChip team={step.game.left} role={step.game.leftRole} t={t} />
                                <span className="text-[10px] font-mono text-white/30">vs</span>
                                <RoleChip team={step.game.right} role={step.game.rightRole} t={t} />
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </article>
              ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
              <div className="lg:col-span-5 lane-card p-4 sm:p-7 flex flex-col">
                <div className="flex items-center justify-between pb-4 border-b border-white/[0.08]">
                  <h3 className="inline-flex items-center gap-2.5 text-base font-semibold text-white lowercase">
                    <img
                      src="./images/icon-killer.png"
                      alt="Killer"
                      className="h-7 w-7 object-contain"
                    />
                    {t.scoring4kTitle}
                  </h3>
                  <span className="text-xs font-mono text-[#e03a48]">{t.scoring4kBadge}</span>
                </div>
                <p className="mt-4 text-xs text-white/65 leading-relaxed lowercase">
                  {t.scoring4kDesc}
                </p>

                <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-2 gap-2.5">
                  {t.scoring4kGrades.map((g, idx) => {
                    const gensLeft = 5 - idx
                    return (
                      <div
                        key={g.code}
                        className={`rounded-2xl border p-3.5 flex flex-col justify-between gap-2 ${
                          idx === 0
                            ? 'border-[#e03a48]/50 bg-[#e03a48]/[0.10]'
                            : 'border-white/[0.08] bg-black/60'
                        }`}
                      >
                        <div className="flex items-baseline justify-between gap-2">
                          <span
                            className={`font-dot text-2xl leading-none font-mono-num ${
                              idx === 0 ? 'text-[#ff8a93]' : 'text-white'
                            }`}
                          >
                            {g.code}
                          </span>
                          <span className="text-[10px] font-mono text-white/45 lowercase">
                            {g.gens}
                          </span>
                        </div>
                        <div className="flex items-center gap-1" aria-hidden="true">
                          {Array.from({ length: 5 }, (_, dotIdx) => (
                            <span
                              key={dotIdx}
                              className={`h-1.5 flex-1 rounded-full ${
                                dotIdx < gensLeft ? 'bg-[#e03a48]' : 'bg-white/[0.09]'
                              }`}
                            />
                          ))}
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>

              <div className="lg:col-span-7 lane-card p-4 sm:p-7 flex flex-col justify-between gap-5">
                <div>
                  <div className="flex items-center justify-between pb-4 border-b border-white/[0.08]">
                    <h3 className="inline-flex items-center gap-2.5 text-base font-semibold text-white lowercase">
                      <img
                        src="./images/icon-survivor.png"
                        alt="Survivors"
                        className="h-7 w-7 object-contain"
                      />
                      {t.scoringHooksTitle}
                    </h3>
                    <span className="text-xs font-mono text-[#53b888]">{t.scoringHooksBadge}</span>
                  </div>

                  <p className="mt-4 text-sm text-white/75 leading-relaxed lowercase">
                    {t.scoringHooksLead}
                  </p>

                  <div className="mt-5">
                    <div className="text-[11px] font-mono uppercase tracking-wider text-white/45 mb-3">
                      {t.scoringFreshTitle}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      {t.scoringFreshPoints.map((pt, idx) => (
                        <div
                          key={pt.label}
                          className={`rounded-2xl border p-4 flex flex-col gap-2 ${
                            idx === 2
                              ? 'border-[#53b888]/40 bg-[#53b888]/[0.07]'
                              : 'border-white/[0.08] bg-black/55'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={`text-xs font-semibold lowercase ${
                                idx === 2 ? 'text-[#8ae0b5]' : 'text-white'
                              }`}
                            >
                              {pt.label}
                            </span>
                            <span className="font-mono text-[10px] text-white/35">
                              0{idx + 1}
                            </span>
                          </div>
                          <p className="text-xs text-white/65 leading-relaxed lowercase">
                            {pt.text}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="rounded-2xl border border-[#e03a48]/55 bg-[#e03a48]/[0.13] px-5 py-4 flex items-start gap-3">
                  <AlertTriangle className="h-5 w-5 text-[#ff8a93] shrink-0 mt-0.5" />
                  <div>
                    <div className="font-dot text-lg sm:text-xl text-white uppercase tracking-wide">
                      {t.scoringHatchAlert}
                    </div>
                    <p className="mt-1 text-xs text-[#ffb4ba] lowercase">
                      {t.scoringHatchSub}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>

      <div className="relative z-10 w-full overflow-hidden bg-black">
        <AnimatedDotGrid />
        <div className="relative z-10 mx-auto w-full max-w-6xl px-4 sm:px-10">
          <ScrollReveal>
            <BracketSection
              bracket={bracket}
              syncStatus={syncStatus}
              lastUpdated={lastUpdated}
              onRefresh={fetchLiveBracket}
              lang={lang}
              t={t}
            />
          </ScrollReveal>
        </div>
      </div>

      <div className="relative z-10 w-full overflow-hidden bg-black">
        <div
          aria-hidden="true"
          data-tone={perksTone}
          className="reflected-light-field pointer-events-none absolute inset-0 z-0"
        />
        <div className="relative z-10 mx-auto w-full max-w-6xl px-4 sm:px-10">
          <ScrollReveal>
            <PerksExplorer lang={lang} t={t} onToneChange={setPerksTone} />
          </ScrollReveal>
        </div>
      </div>

      <div className="relative z-10 w-full overflow-hidden bg-black">
        <HorizonShader />
        <div className="relative z-10 mx-auto w-full max-w-6xl px-4 sm:px-10">
          <ScrollReveal>
            <BuildCreator lang={lang} t={t} />
          </ScrollReveal>
        </div>
      </div>

      <HalftoneFooter word={t.footerWord} t={t} />
    </div>
  )
}
