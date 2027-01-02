import { useEffect, useMemo, useState } from 'react'
import { ArrowUpRight, Check, Copy, Minus, Plus, RotateCcw, Trophy } from 'lucide-react'
import { getBracketLoser, getBracketWinner } from './BracketSection'
import { BRACKET_TEAM_COUNT } from '../data/tournamentData'

const LOGS_STORAGE_KEY = 'dvizhniki_dbd_match_logs_v1'
const FOUR_K_OPTIONS = ['4к5', '4к4', '4к3', '4к2', '4к1', '4к0']

const EMPTY_SIDE = () => ({
  killer: '',
  mode: '',
  fourK: '4к3',
  hooks: 6,
  fresh: 6,
})

const EMPTY_LOG = () => ({
  r1: { g1: EMPTY_SIDE(), g2: EMPTY_SIDE() },
  r2: { g1: EMPTY_SIDE(), g2: EMPTY_SIDE() },
  r3: { g1: EMPTY_SIDE(), g2: EMPTY_SIDE() },
})

function loadLogs() {
  try {
    const raw = localStorage.getItem(LOGS_STORAGE_KEY)
    if (!raw) return {}
    const parsed = JSON.parse(raw)
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {}
  } catch {
    return {}
  }
}

function rankResult(side) {
  if (!side || !side.mode) return null
  if (side.mode === '4k') {
    const gens = Number(side.fourK?.slice(-1))
    return { tier: 2, primary: Number.isNaN(gens) ? 0 : gens, secondary: 0 }
  }
  const hooks = Math.max(0, Math.min(12, Number(side.hooks) || 0))
  const fresh = Math.max(0, Math.min(hooks, Number(side.fresh) || 0))
  return { tier: 1, primary: hooks, secondary: fresh }
}

function compareSides(aSide, bSide) {
  const a = rankResult(aSide)
  const b = rankResult(bSide)
  if (!a || !b) return null
  if (a.tier !== b.tier) return a.tier > b.tier ? 'A' : 'B'
  if (a.primary !== b.primary) return a.primary > b.primary ? 'A' : 'B'
  if (a.secondary !== b.secondary) return a.secondary > b.secondary ? 'A' : 'B'
  return 'TIE'
}

function formatSide(side) {
  if (!side || !side.mode) return '-'
  if (side.mode === '4k') return side.fourK
  return `${side.hooks} пов (${side.fresh} фреш)`
}

function HalfEditor({ title, killerTeam, survTeam, value, onChange }) {
  const setField = (patch) => onChange({ ...value, ...patch })

  return (
    <div className="lane-surface p-4 flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold text-white lowercase">{title}</span>
        <span className="text-xs text-white/55 lowercase">
          ман: <strong className="text-[#ff9ca4]">{killerTeam}</strong> · сурвы:{' '}
          <strong className="text-[#8ae0b5]">{survTeam}</strong>
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <input
          type="text"
          maxLength={40}
          value={value.killer}
          onChange={(e) => setField({ killer: e.target.value })}
          placeholder="маньяк (опционально)"
          className="rounded-lg border border-white/12 bg-black/75 px-3 py-1.5 text-xs text-white placeholder:text-white/30 outline-none focus:border-white/40"
        />

        <div className="grid grid-cols-2 gap-1 rounded-lg border border-white/12 bg-black/60 p-0.5">
          <button
            type="button"
            onClick={() => setField({ mode: value.mode === '4k' ? '' : '4k' })}
            className={`rounded-md py-2 sm:py-1 text-xs font-semibold transition-colors cursor-pointer ${
              value.mode === '4k'
                ? 'bg-[#e03a48] text-white'
                : 'text-white/55 hover:text-white'
            }`}
          >
            4K (никто не выжил)
          </button>
          <button
            type="button"
            onClick={() => setField({ mode: value.mode === 'hooks' ? '' : 'hooks' })}
            className={`rounded-md py-2 sm:py-1 text-xs font-semibold transition-colors cursor-pointer ${
              value.mode === 'hooks'
                ? 'bg-[#53b888] text-black'
                : 'text-white/55 hover:text-white'
            }`}
          >
            повесы (1-12)
          </button>
        </div>
      </div>

      {value.mode === '4k' && (
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
          {FOUR_K_OPTIONS.map((opt) => {
            const active = value.fourK === opt
            return (
              <button
                key={opt}
                type="button"
                onClick={() => setField({ fourK: opt })}
                className={`rounded-lg border py-2.5 sm:py-1.5 font-mono-num text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'border-[#e03a48] bg-[#e03a48] text-white'
                    : 'border-white/12 bg-white/[0.03] text-white/65 hover:border-white/30 hover:text-white'
                }`}
              >
                {opt}
              </button>
            )
          })}
        </div>
      )}

      {value.mode === 'hooks' && (
        <div className="grid grid-cols-2 gap-3">
          <div className="flex flex-col gap-1">
            <span className="text-xs text-white/55 lowercase">повесы (0-12)</span>
            <div className="flex items-center rounded-lg border border-white/15 bg-black/75 overflow-hidden">
              <button
                type="button"
                onClick={() => {
                  const h = Math.max(0, (Number(value.hooks) || 0) - 1)
                  setField({ hooks: h, fresh: Math.min(value.fresh, h) })
                }}
                className="px-3 py-2.5 sm:px-2.5 sm:py-2 text-white/60 hover:bg-white/10 hover:text-white cursor-pointer"
              >
                <Minus className="h-3 w-3" />
              </button>
              <input
                type="number"
                min={0}
                max={12}
                value={value.hooks}
                onChange={(e) => {
                  const h = Math.max(0, Math.min(12, Number(e.target.value) || 0))
                  setField({ hooks: h, fresh: Math.min(value.fresh, h) })
                }}
                className="min-w-0 flex-1 bg-transparent py-1.5 text-center font-mono-num text-sm font-semibold text-white outline-none"
              />
              <button
                type="button"
                onClick={() => {
                  const h = Math.min(12, (Number(value.hooks) || 0) + 1)
                  setField({ hooks: h, fresh: Math.min(value.fresh, h) })
                }}
                className="px-3 py-2.5 sm:px-2.5 sm:py-2 text-white/60 hover:bg-white/10 hover:text-white cursor-pointer"
              >
                <Plus className="h-3 w-3" />
              </button>
            </div>
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-xs text-white/55 lowercase">фреш-хуки (0-{value.hooks})</span>
            <div className="flex items-center rounded-lg border border-white/15 bg-black/75 overflow-hidden">
              <button
                type="button"
                onClick={() => {
                  const f = Math.max(0, (Number(value.fresh) || 0) - 1)
                  setField({ fresh: f })
                }}
                className="px-3 py-2.5 sm:px-2.5 sm:py-2 text-white/60 hover:bg-white/10 hover:text-white cursor-pointer"
              >
                <Minus className="h-3 w-3" />
              </button>
              <input
                type="number"
                min={0}
                max={value.hooks}
                value={value.fresh}
                onChange={(e) => {
                  const f = Math.max(0, Math.min(value.hooks, Number(e.target.value) || 0))
                  setField({ fresh: f })
                }}
                className="min-w-0 flex-1 bg-transparent py-1.5 text-center font-mono-num text-sm font-semibold text-white outline-none"
              />
              <button
                type="button"
                onClick={() => {
                  const f = Math.min(value.hooks, (Number(value.fresh) || 0) + 1)
                  setField({ fresh: f })
                }}
                className="px-3 py-2.5 sm:px-2.5 sm:py-2 text-white/60 hover:bg-white/10 hover:text-white cursor-pointer"
              >
                <Plus className="h-3 w-3" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export function MatchRecorder({ bracket, onApplyMatchScore }) {
  const isFourTeams = BRACKET_TEAM_COUNT === 4
  const [logs, setLogs] = useState(loadLogs)
  const [selectedMatchId, setSelectedMatchId] = useState(isFourTeams ? 'sf-1' : 'qf-1')
  const [copied, setCopied] = useState(false)
  const [appliedNote, setAppliedNote] = useState('')

  useEffect(() => {
    try {
      localStorage.setItem(LOGS_STORAGE_KEY, JSON.stringify(logs))
    } catch {}
  }, [logs])

  const matches = useMemo(() => {
    const qfW = bracket.qf.map((m) => getBracketWinner(m.teamA, m.teamB, m.scoreA, m.scoreB))
    const sf1A = isFourTeams
      ? bracket.qf[0]?.teamA ?? 'Команда 1'
      : qfW[0] || 'Победитель м1'
    const sf1B = isFourTeams
      ? bracket.qf[0]?.teamB ?? 'Команда 2'
      : qfW[1] || 'Победитель м2'
    const sf2A = isFourTeams
      ? bracket.qf[1]?.teamA ?? 'Команда 3'
      : qfW[2] || 'Победитель м3'
    const sf2B = isFourTeams
      ? bracket.qf[1]?.teamB ?? 'Команда 4'
      : qfW[3] || 'Победитель м4'
    const sf1W = getBracketWinner(sf1A, sf1B, bracket.sf[0].scoreA, bracket.sf[0].scoreB)
    const sf2W = getBracketWinner(sf2A, sf2B, bracket.sf[1].scoreA, bracket.sf[1].scoreB)
    const sf1L = getBracketLoser(sf1A, sf1B, bracket.sf[0].scoreA, bracket.sf[0].scoreB)
    const sf2L = getBracketLoser(sf2A, sf2B, bracket.sf[1].scoreA, bracket.sf[1].scoreB)

    const qfMatches = isFourTeams
      ? []
      : bracket.qf.map((m, i) => ({
          id: m.id,
          label: `1/4 · матч ${i + 1}: ${m.teamA} vs ${m.teamB}`,
          teamA: m.teamA,
          teamB: m.teamB,
          type: 'qf',
          index: i,
        }))

    const thirdMatch = isFourTeams
      ? [
          {
            id: 'third-1',
            label: `за 3 место: ${sf1L || 'Проигравший 1/2 #1'} vs ${sf2L || 'Проигравший 1/2 #2'}`,
            teamA: sf1L || 'Проигравший 1/2 #1',
            teamB: sf2L || 'Проигравший 1/2 #2',
            type: 'qf',
            index: 2,
          },
        ]
      : []

    return [
      ...qfMatches,
      {
        id: 'sf-1',
        label: `1/2 · полуфинал 1: ${sf1A} vs ${sf1B}`,
        teamA: sf1A,
        teamB: sf1B,
        type: 'sf',
        index: 0,
      },
      {
        id: 'sf-2',
        label: `1/2 · полуфинал 2: ${sf2A} vs ${sf2B}`,
        teamA: sf2A,
        teamB: sf2B,
        type: 'sf',
        index: 1,
      },
      {
        id: 'final-1',
        label: `финал (1-2 место): ${sf1W || 'Победитель 1/2 #1'} vs ${sf2W || 'Победитель 1/2 #2'}`,
        teamA: sf1W || 'Победитель 1/2 #1',
        teamB: sf2W || 'Победитель 1/2 #2',
        type: 'final',
        index: 0,
      },
      ...thirdMatch,
    ]
  }, [bracket, isFourTeams])

  const activeMatch = matches.find((m) => m.id === selectedMatchId) || matches[0]
  const currentLog = logs[activeMatch.id] || EMPTY_LOG()

  const updateGame = (roundKey, gameKey, nextVal) => {
    setLogs((prev) => {
      const base = prev[activeMatch.id] || EMPTY_LOG()
      return {
        ...prev,
        [activeMatch.id]: {
          ...base,
          [roundKey]: {
            ...base[roundKey],
            [gameKey]: nextVal,
          },
        },
      }
    })
  }

  const resetCurrent = () => {
    setLogs((prev) => ({ ...prev, [activeMatch.id]: EMPTY_LOG() }))
  }

  const r1Winner = compareSides(currentLog.r1.g2, currentLog.r1.g1)
  const r2Winner = compareSides(currentLog.r2.g1, currentLog.r2.g2)
  const r3Winner = compareSides(currentLog.r3.g2, currentLog.r3.g1)

  const rounds = [
    { key: 'r1', title: '1 кон', winner: r1Winner },
    { key: 'r2', title: '2 кон', winner: r2Winner },
    { key: 'r3', title: '3 кон (при ничьей)', winner: r3Winner },
  ]

  let winsA = 0
  let winsB = 0
  for (const r of rounds) {
    if (r.winner === 'A') winsA += 1
    else if (r.winner === 'B') winsB += 1
  }

  const overallWinner =
    winsA > winsB ? activeMatch.teamA : winsB > winsA ? activeMatch.teamB : 'ничья'

  const handleApply = () => {
    onApplyMatchScore(activeMatch, String(winsA), String(winsB))
    setAppliedNote(`счёт ${winsA} : ${winsB} внесён в сетку. не забудь нажать «опубликовать для всех»`)
    setTimeout(() => setAppliedNote(''), 3500)
  }

  const handleDirectWinner = (side) => {
    const sa = side === 'A' ? '2' : '0'
    const sb = side === 'B' ? '2' : '0'
    const name = side === 'A' ? activeMatch.teamA : activeMatch.teamB
    onApplyMatchScore(activeMatch, sa, sb)
    setAppliedNote(`победитель «${name}» (${sa}:${sb}) внесён в сетку. нажми «опубликовать для всех»`)
    setTimeout(() => setAppliedNote(''), 3500)
  }

  const handleCopy = async () => {
    const lines = [
      `Движники DBD · ${activeMatch.teamA} vs ${activeMatch.teamB}`,
      `1 кон: ${activeMatch.teamA} (${formatSide(currentLog.r1.g2)}) vs ${activeMatch.teamB} (${formatSide(currentLog.r1.g1)})`,
      `2 кон: ${activeMatch.teamA} (${formatSide(currentLog.r2.g1)}) vs ${activeMatch.teamB} (${formatSide(currentLog.r2.g2)})`,
    ]
    if (currentLog.r3.g1.mode || currentLog.r3.g2.mode) {
      lines.push(
        `3 кон: ${activeMatch.teamA} (${formatSide(currentLog.r3.g2)}) vs ${activeMatch.teamB} (${formatSide(currentLog.r3.g1)})`
      )
    }
    lines.push(`Итог по конам: ${activeMatch.teamA} ${winsA} : ${winsB} ${activeMatch.teamB}`)
    try {
      await navigator.clipboard.writeText(lines.join('\n'))
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {}
  }

  const winnerBadge = (w) => {
    if (!w) return <span className="text-xs text-white/40 lowercase">не заполнен</span>
    if (w === 'TIE') return <span className="text-xs text-[#f6ba80] lowercase">ничья</span>
    return (
      <span className="text-xs text-[#8ae0b5]">
        победа: {w === 'A' ? activeMatch.teamA : activeMatch.teamB}
      </span>
    )
  }

  return (
    <section className="flex flex-col gap-6 pt-4">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="font-dot text-2xl sm:text-4xl text-white lowercase">
            протокол каток.
          </h2>
          <p className="mt-1.5 text-xs sm:text-sm text-white/55 lowercase">
            записывай результаты каждой катки (4к5-4к0 или повесы + фреш-хуки): итог по конам считается сам и переносится в сетку одной кнопкой.
          </p>
        </div>

        <button
          type="button"
          onClick={resetCurrent}
          className="inline-flex items-center gap-1.5 self-start rounded-full border border-white/14 bg-white/[0.04] px-3.5 py-2 text-xs text-white/70 hover:text-white cursor-pointer lowercase"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          очистить матч
        </button>
      </div>

      <div className="lane-card p-5 flex flex-col gap-4">
        <label className="flex flex-col gap-1.5">
          <span className="text-xs text-white/50 lowercase">выбери матч из сетки</span>
          <select
            value={activeMatch.id}
            onChange={(e) => setSelectedMatchId(e.target.value)}
            className="rounded-xl border border-white/16 bg-black/80 px-3.5 py-2.5 text-sm font-semibold text-white outline-none focus:border-white/45 cursor-pointer"
          >
            {matches.map((m) => (
              <option key={m.id} value={m.id} className="bg-[#0b0b0d] text-white">
                {m.label}
              </option>
            ))}
          </select>
        </label>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="rounded-2xl border border-white/10 bg-black/45 p-4 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-white/[0.08]">
              <span className="font-dot text-xl text-white lowercase">1 кон</span>
              {winnerBadge(r1Winner)}
            </div>
            <HalfEditor
              title="катка 1"
              killerTeam={activeMatch.teamB}
              survTeam={activeMatch.teamA}
              value={currentLog.r1.g1}
              onChange={(v) => updateGame('r1', 'g1', v)}
            />
            <HalfEditor
              title="катка 2"
              killerTeam={activeMatch.teamA}
              survTeam={activeMatch.teamB}
              value={currentLog.r1.g2}
              onChange={(v) => updateGame('r1', 'g2', v)}
            />
          </div>

          <div className="rounded-2xl border border-white/10 bg-black/45 p-4 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-white/[0.08]">
              <span className="font-dot text-xl text-white lowercase">2 кон</span>
              {winnerBadge(r2Winner)}
            </div>
            <HalfEditor
              title="катка 1"
              killerTeam={activeMatch.teamA}
              survTeam={activeMatch.teamB}
              value={currentLog.r2.g1}
              onChange={(v) => updateGame('r2', 'g1', v)}
            />
            <HalfEditor
              title="катка 2"
              killerTeam={activeMatch.teamB}
              survTeam={activeMatch.teamA}
              value={currentLog.r2.g2}
              onChange={(v) => updateGame('r2', 'g2', v)}
            />
          </div>

          <div className="rounded-2xl border border-[#e03a48]/30 bg-black/45 p-4 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-white/[0.08]">
              <span className="font-dot text-xl text-white lowercase">3 кон (ничья)</span>
              {winnerBadge(r3Winner)}
            </div>
            <HalfEditor
              title="катка 1 (лист 7 манов)"
              killerTeam={activeMatch.teamB}
              survTeam={activeMatch.teamA}
              value={currentLog.r3.g1}
              onChange={(v) => updateGame('r3', 'g1', v)}
            />
            <HalfEditor
              title="катка 2 (если снова ничья)"
              killerTeam={activeMatch.teamA}
              survTeam={activeMatch.teamB}
              value={currentLog.r3.g2}
              onChange={(v) => updateGame('r3', 'g2', v)}
            />
          </div>
        </div>

        <div className="rounded-2xl border border-white/12 bg-[#08080b] p-5 flex flex-col gap-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {[
              { side: 'A', name: activeMatch.teamA, wins: winsA, won: winsA > winsB },
              { side: 'B', name: activeMatch.teamB, wins: winsB, won: winsB > winsA },
            ].map((item) => (
              <div
                key={item.side}
                className={`rounded-xl border p-4 flex items-center justify-between gap-3 transition-colors ${
                  item.won
                    ? 'border-[#53b888]/55 bg-[#53b888]/[0.10]'
                    : 'border-white/[0.08] bg-black/50'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-white truncate">
                      {item.name}
                    </span>
                    {item.won && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#53b888] px-2 py-0.5 text-[10px] font-mono font-semibold text-black shrink-0 lowercase">
                        <Trophy className="h-2.5 w-2.5" />
                        лидер
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDirectWinner(item.side)}
                    className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-white/14 bg-white/[0.04] px-3 py-1 text-[11px] font-medium text-white/75 hover:border-[#53b888]/60 hover:bg-[#53b888]/15 hover:text-[#8ae0b5] transition-colors cursor-pointer lowercase"
                  >
                    <Trophy className="h-3 w-3" />
                    назначить победителем
                  </button>
                </div>
                <div
                  className={`font-dot text-4xl font-mono-num shrink-0 ${
                    item.won ? 'text-[#8ae0b5]' : 'text-white/80'
                  }`}
                >
                  {item.wins}
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-white/[0.07]">
            <div className="inline-flex items-center gap-2 text-xs text-white/65 lowercase">
              <Trophy className="h-3.5 w-3.5 text-[#53b888]" />
              <span>итог по конам:</span>
              <strong className="text-white">{overallWinner}</strong>
            </div>

            <div className="flex w-full sm:w-auto flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2">
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex min-h-[42px] sm:min-h-0 items-center justify-center gap-1.5 rounded-full border border-white/15 bg-white/[0.05] px-4 py-2 text-xs font-medium text-white hover:bg-white/[0.1] cursor-pointer lowercase"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[#53b888]" />
                    протокол скопирован
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    скопировать протокол
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleApply}
                className="inline-flex min-h-[42px] sm:min-h-0 items-center justify-center gap-1.5 rounded-full bg-white px-5 py-2 text-xs font-semibold text-black hover:bg-white/90 cursor-pointer lowercase"
              >
                внести счёт {winsA} : {winsB} в сетку
                <ArrowUpRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>

        {appliedNote && (
          <div className="rounded-xl border border-[#53b888]/35 bg-[#53b888]/10 px-4 py-2.5 text-xs text-[#8ae0b5] flex items-center gap-2 lowercase">
            <Check className="h-4 w-4 shrink-0" />
            <span>{appliedNote}</span>
          </div>
        )}
      </div>
    </section>
  )
}
