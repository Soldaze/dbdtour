import { useEffect, useMemo, useState } from 'react'
import { Ban, ExternalLink, MapPin, Search } from 'lucide-react'
import { TOURNAMENT_INFO } from '../data/tournamentData'
import { BBD_BASE, loadDbdrData, resolveKillerBalance } from '../utils/dbdranked'
import { KillerSelect } from './KillerSelect'

export function PerksExplorer({ lang, t, onToneChange }) {
  const [data, setData] = useState(null)
  const [error, setError] = useState(false)
  const [selectedKillerName, setSelectedKillerName] = useState('The Onryo')
  const [tab, setTab] = useState('surv-allowed')
  const [query, setQuery] = useState('')

  useEffect(() => {
    onToneChange?.(tab.endsWith('banned') ? 'ban' : 'ok')
  }, [tab, onToneChange])

  useEffect(() => {
    let active = true
    loadDbdrData()
      .then((res) => {
        if (active) setData(res)
      })
      .catch(() => {
        if (active) setError(true)
      })
    return () => {
      active = false
    }
  }, [])

  const computed = useMemo(
    () => resolveKillerBalance(data, selectedKillerName, lang),
    [data, selectedKillerName, lang]
  )

  const visiblePerks = useMemo(() => {
    if (!computed) return []
    const base =
      tab === 'surv-allowed'
        ? computed.survAllowedList
        : tab === 'killer-allowed'
          ? computed.killerAllowedList
          : tab === 'surv-banned'
            ? computed.survBannedList
            : computed.killerBannedList

    const q = query.trim().toLowerCase()
    if (!q) return base
    return base.filter(
      (p) =>
        p.displayName.toLowerCase().includes(q) ||
        p.name.toLowerCase().includes(q) ||
        (p.displayCharacter || '').toLowerCase().includes(q) ||
        (p.character || '').toLowerCase().includes(q)
    )
  }, [computed, tab, query])

  if (error) return null

  const activeCombos =
    computed && tab.startsWith('surv') ? computed.survCombos : computed?.killerCombos || []

  return (
    <section id="perks" className="scroll-mt-16 py-12 sm:py-20">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="font-dot text-3xl sm:text-5xl text-white lowercase">
            {t.perksHeading}
          </h2>
          <p className="mt-2.5 text-sm text-white/65 lowercase">
            {t.perksSubtitle}{' '}
            <a
              href={TOURNAMENT_INFO.links.balanceChecker}
              target="_blank"
              rel="noopener noreferrer"
              className="text-white underline decoration-white/30 underline-offset-4 hover:decoration-[#e03a48]"
            >
              balancedbydaylight.com
            </a>
            .
          </p>
        </div>

        <a
          href={TOURNAMENT_INFO.links.balanceChecker}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 self-start rounded-full border border-white/14 bg-white/[0.04] px-4 py-2 text-xs font-medium text-white/85 hover:bg-white/[0.1] transition-colors lowercase"
        >
          {t.perksOpenChecker}
          <ExternalLink className="h-3.5 w-3.5" />
        </a>
      </div>

      {!computed ? (
        <div className="mt-10 lane-card p-8 text-sm text-white/55 lowercase">
          {t.perksLoading}
        </div>
      ) : (
        <div className="mt-8 sm:mt-10 lane-card p-4 sm:p-7 flex flex-col gap-5 sm:gap-6">

          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between pb-6 border-b border-white/[0.08]">
            <div className="flex items-center gap-3 sm:gap-4 min-w-0">
              {computed.activeKiller.portrait && (
                <img
                  src={computed.activeKiller.portrait}
                  alt={computed.activeKiller.displayName}
                  referrerPolicy="no-referrer"
                  className="h-14 w-12 sm:h-16 sm:w-14 rounded-xl border border-white/12 bg-black object-cover shrink-0"
                  loading="lazy"
                />
              )}
              <div className="min-w-0 flex-1">
                <label className="block text-[11px] text-white/45 lowercase mb-1">
                  {t.perksSelectKiller}
                </label>
                <KillerSelect
                  killers={computed.killerList}
                  value={computed.activeKiller.name}
                  onChange={setSelectedKillerName}
                  placeholder={lang === 'en' ? 'search killer...' : 'поиск мана...'}
                  emptyText={t.builderNotFound}
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              {computed.tierNames.length > 0 && (
                <span className="rounded-full border border-white/14 bg-white/[0.05] px-3 py-1 font-mono text-white/85">
                  {t.perksKillerTier}: {computed.tierNames.join(' · ')}
                </span>
              )}
              {computed.survTierNames.length > 0 && (
                <span
                  className={`rounded-full border px-3 py-1 font-mono ${
                    computed.isSurvPerkless
                      ? 'border-[#e2934b]/45 bg-[#e2934b]/15 text-[#f6ba80]'
                      : 'border-white/14 bg-white/[0.05] text-white/80'
                  }`}
                >
                  {t.perksSurvTier}: {computed.survTierNames.join(' · ')}
                </span>
              )}
              <span className="rounded-full border border-white/14 bg-white/[0.05] px-3 py-1 text-white/80 lowercase">
                {t.perksMaxRepeat(computed.maxRepetition)}
              </span>
              {computed.requiredMaps.length > 0 && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#e03a48]/35 bg-[#e03a48]/12 px-3 py-1 text-[#ff9ca4]">
                  <MapPin className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate max-w-[260px] sm:max-w-[340px]">
                    {computed.requiredMaps.join(' / ')}
                  </span>
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div className="flex gap-1.5 overflow-x-auto pb-1 sm:pb-0 sm:flex-wrap sm:overflow-visible no-scrollbar">
              {[
                {
                  id: 'surv-allowed',
                  label: t.perksTabs.survAllowed(computed.survAllowedList.length),
                  tone: 'ok',
                },
                {
                  id: 'killer-allowed',
                  label: t.perksTabs.killerAllowed(computed.killerAllowedList.length),
                  tone: 'ok',
                },
                {
                  id: 'surv-banned',
                  label: t.perksTabs.survBanned(computed.survBannedList.length),
                  tone: 'ban',
                },
                {
                  id: 'killer-banned',
                  label: t.perksTabs.killerBanned(computed.killerBannedList.length),
                  tone: 'ban',
                },
              ].map((tb) => {
                const active = tab === tb.id
                return (
                  <button
                    key={tb.id}
                    type="button"
                    onClick={() => setTab(tb.id)}
                    className={`shrink-0 rounded-full px-3.5 py-2 sm:py-1.5 text-xs font-semibold transition-colors cursor-pointer lowercase ${
                      active
                        ? tb.tone === 'ban'
                          ? 'bg-[#e03a48] text-white'
                          : 'bg-white text-black'
                        : 'border border-white/12 bg-white/[0.03] text-white/65 hover:text-white'
                    }`}
                  >
                    {tb.label}
                  </button>
                )
              })}
            </div>

            <label className="relative flex items-center w-full md:w-64">
              <Search className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-white/40" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t.perksSearch}
                className="w-full rounded-full border border-white/14 bg-black/70 py-2.5 sm:py-1.5 pl-8 pr-3.5 text-xs text-white placeholder:text-white/35 outline-none focus:border-white/40"
              />
            </label>
          </div>

          {activeCombos.length > 0 && (
            <div className="rounded-2xl border border-[#e03a48]/30 bg-[#e03a48]/[0.07] p-4 flex flex-col gap-3">
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#ff9ca4] lowercase">
                <Ban className="h-3.5 w-3.5" />
                {t.perksComboBanner}
              </div>
              <div className="flex flex-wrap gap-2.5">
                {activeCombos.map((pair, idx) => (
                  <div
                    key={idx}
                    className="inline-flex flex-wrap items-center gap-2 rounded-xl border border-[#e03a48]/30 bg-black/70 px-3 py-1.5 text-xs text-white"
                  >
                    {pair.map((p, i) => (
                      <span key={p.id} className="inline-flex items-center gap-1.5">
                        {i > 0 && <span className="text-[#e03a48] font-bold">+</span>}
                        <img
                          src={`${BBD_BASE}${p.icon}`}
                          alt={p.displayName}
                          referrerPolicy="no-referrer"
                          className="h-6 w-6 object-contain"
                          loading="lazy"
                        />
                        <span>{p.displayName}</span>
                      </span>
                    ))}
                  </div>
                ))}
              </div>
            </div>
          )}

          {visiblePerks.length === 0 ? (
            <div className="py-10 text-center text-sm text-white/45 lowercase">
              {t.perksEmpty}
            </div>
          ) : (
            <div className="grid grid-cols-1 min-[420px]:grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2.5 max-h-[520px] overflow-y-auto pr-1">
              {visiblePerks.map((perk) => {
                const isBanned = tab.endsWith('banned')
                return (
                  <div
                    key={perk.id}
                    className={`lane-inset p-2.5 flex items-center gap-2.5 transition-colors ${
                      isBanned
                        ? 'border-[#e03a48]/30 bg-[#1a0b0e]/70'
                        : 'hover:border-white/25'
                    }`}
                  >
                    <div className="relative shrink-0">
                      <img
                        src={`${BBD_BASE}${perk.icon}`}
                        alt={perk.displayName}
                        referrerPolicy="no-referrer"
                        loading="lazy"
                        className={`h-11 w-11 object-contain ${
                          isBanned ? 'grayscale opacity-65' : ''
                        }`}
                      />
                      {isBanned && (
                        <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#e03a48] text-white">
                          <Ban className="h-2.5 w-2.5" />
                        </span>
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-white leading-snug line-clamp-2">
                        {perk.displayName}
                      </div>
                      <div className="mt-0.5 text-[10px] text-white/45 truncate">
                        {perk.displayCharacter || t.perksCommon}
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )}
    </section>
  )
}
