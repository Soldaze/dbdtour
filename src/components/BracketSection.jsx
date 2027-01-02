import { Minus, Plus, RefreshCw, RotateCcw, Trophy } from 'lucide-react'
import { BRACKET_TEAM_COUNT } from '../data/tournamentData'
import { ScrollReveal } from './ScrollReveal'

export function getBracketWinner(teamA, teamB, scoreA, scoreB) {
  const a = parseFloat(scoreA)
  const b = parseFloat(scoreB)
  if (Number.isNaN(a) || Number.isNaN(b) || a === b) return null
  return a > b ? teamA : teamB
}

export function getBracketLoser(teamA, teamB, scoreA, scoreB) {
  const winner = getBracketWinner(teamA, teamB, scoreA, scoreB)
  if (!winner) return null
  return winner === teamA ? teamB : teamA
}

export function MatchNode({
  matchLabel,
  seedA,
  seedB,
  teamA,
  teamB,
  scoreA,
  scoreB,
  editable = false,
  canEditNames = false,
  onChangeTeamA,
  onChangeTeamB,
  onChangeScoreA,
  onChangeScoreB,
  onSetScores,
  isFinal = false,
  doneLabel = 'завершён',
  waitLabel = 'ожидание',
}) {
  const winner = getBracketWinner(teamA, teamB, scoreA, scoreB)
  const aWon = Boolean(winner && winner === teamA)
  const bWon = Boolean(winner && winner === teamB)
  const hasAnyScore = scoreA !== '' || scoreB !== ''

  const stepScore = (current, delta, onChange) => {
    const num = current === '' ? 0 : Math.max(0, parseInt(current, 10) || 0)
    const next = Math.max(0, Math.min(99, num + delta))
    onChange(String(next))
  }

  const pickWinner = (side) => {
    if (!onSetScores) return
    if (side === 'A') {
      if (aWon) {
        onSetScores('', '')
        return
      }
      const bNum = parseInt(scoreB, 10)
      const nextB = !Number.isNaN(bNum) && bNum >= 0 && bNum < 2 ? bNum : 0
      onSetScores(String(Math.max(2, nextB + 1)), String(nextB))
    } else {
      if (bWon) {
        onSetScores('', '')
        return
      }
      const aNum = parseInt(scoreA, 10)
      const nextA = !Number.isNaN(aNum) && aNum >= 0 && aNum < 2 ? aNum : 0
      onSetScores(String(nextA), String(Math.max(2, nextA + 1)))
    }
  }

  const rowClass = (won, lost) =>
    `flex items-center justify-between gap-2 px-3 py-2.5 transition-colors ${
      won
        ? 'bg-[#53b888]/[0.13] text-white'
        : lost
          ? 'text-white/45'
          : 'text-white/80'
    }`

  return (
    <div
      className={`overflow-hidden rounded-2xl border transition-[border-color,background-color] ${
        isFinal
          ? 'border-[#e03a48]/55 bg-[#0b0b0d]/95'
          : winner && editable
            ? 'border-[#53b888]/35 bg-[#0b0b0d]/95'
            : 'border-white/[0.10] bg-[#0b0b0d]/95 hover:border-white/[0.22]'
      }`}
    >
      <div className="flex items-center justify-between gap-2 border-b border-white/[0.07] bg-white/[0.025] px-3 py-1.5 text-xs text-white/55 lowercase">
        <span>{matchLabel}</span>
        <div className="flex items-center gap-2">
          {winner ? (
            <span className="inline-flex items-center gap-1 text-[#8ae0b5]">
              <Trophy className="h-3 w-3" />
              {doneLabel}
            </span>
          ) : (
            <span>{waitLabel}</span>
          )}
          {editable && hasAnyScore && onSetScores && (
            <button
              type="button"
              onClick={() => onSetScores('', '')}
              title="сбросить счёт матча"
              className="rounded p-0.5 text-white/40 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
            >
              <RotateCcw className="h-3 w-3" />
            </button>
          )}
        </div>
      </div>

      <div className={rowClass(aWon, bWon)}>
        <div className="flex min-w-0 flex-1 items-center gap-2">
          {seedA != null && (
            <span className="w-4 text-center font-mono-num text-xs text-white/40 shrink-0">
              {seedA}
            </span>
          )}
          {aWon && !editable && (
            <Trophy className="h-3 w-3 text-[#53b888] shrink-0" />
          )}
          {editable && canEditNames ? (
            <input
              type="text"
              maxLength={60}
              placeholder="TBD"
              value={teamA}
              onChange={(e) => onChangeTeamA(e.target.value)}
              className="min-w-0 flex-1 bg-transparent text-sm font-medium text-white placeholder:text-white/25 outline-none border-b border-white/15 focus:border-white/60"
            />
          ) : (
            <span className={`truncate text-sm ${aWon ? 'font-semibold text-white' : ''}`}>
              {teamA || 'TBD'}
            </span>
          )}
        </div>

        {editable ? (
          <div className="flex items-center rounded-lg border border-white/15 bg-black/75 overflow-hidden shrink-0">
            <button
              type="button"
              onClick={() => stepScore(scoreA, -1, onChangeScoreA)}
              className="px-2.5 py-2 sm:px-1.5 sm:py-1 text-white/50 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
              aria-label="Уменьшить счёт A"
            >
              <Minus className="h-3 w-3 sm:h-2.5 sm:w-2.5" />
            </button>
            <input
              type="text"
              inputMode="decimal"
              maxLength={6}
              value={scoreA}
              onChange={(e) => {
                const v = e.target.value.replace(/[^\d.]/g, '')
                if (v === '' || /^\d{1,3}(\.\d{0,2})?$/.test(v)) onChangeScoreA(v)
              }}
              placeholder="-"
              className="w-9 sm:w-8 bg-transparent py-1 sm:py-0.5 text-center font-mono-num text-xs font-semibold text-white outline-none"
            />
            <button
              type="button"
              onClick={() => stepScore(scoreA, 1, onChangeScoreA)}
              className="px-2.5 py-2 sm:px-1.5 sm:py-1 text-white/50 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
              aria-label="Увеличить счёт A"
            >
              <Plus className="h-3 w-3 sm:h-2.5 sm:w-2.5" />
            </button>
          </div>
        ) : (
          <span
            className={`min-w-[26px] rounded-md px-1.5 py-0.5 text-center font-mono-num text-xs font-semibold ${
              aWon ? 'bg-[#53b888] text-black' : 'bg-white/[0.05] text-white/80'
            }`}
          >
            {scoreA !== '' ? scoreA : '-'}
          </span>
        )}
      </div>

      <div className="border-t border-white/[0.06]" />

      <div className={rowClass(bWon, aWon)}>
        <div className="flex min-w-0 flex-1 items-center gap-2">
          {seedB != null && (
            <span className="w-4 text-center font-mono-num text-xs text-white/40 shrink-0">
              {seedB}
            </span>
          )}
          {bWon && !editable && (
            <Trophy className="h-3 w-3 text-[#53b888] shrink-0" />
          )}
          {editable && canEditNames ? (
            <input
              type="text"
              maxLength={60}
              placeholder="TBD"
              value={teamB}
              onChange={(e) => onChangeTeamB(e.target.value)}
              className="min-w-0 flex-1 bg-transparent text-sm font-medium text-white placeholder:text-white/25 outline-none border-b border-white/15 focus:border-white/60"
            />
          ) : (
            <span className={`truncate text-sm ${bWon ? 'font-semibold text-white' : ''}`}>
              {teamB || 'TBD'}
            </span>
          )}
        </div>

        {editable ? (
          <div className="flex items-center rounded-lg border border-white/15 bg-black/75 overflow-hidden shrink-0">
            <button
              type="button"
              onClick={() => stepScore(scoreB, -1, onChangeScoreB)}
              className="px-2.5 py-2 sm:px-1.5 sm:py-1 text-white/50 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
              aria-label="Уменьшить счёт B"
            >
              <Minus className="h-3 w-3 sm:h-2.5 sm:w-2.5" />
            </button>
            <input
              type="text"
              inputMode="decimal"
              maxLength={6}
              value={scoreB}
              onChange={(e) => {
                const v = e.target.value.replace(/[^\d.]/g, '')
                if (v === '' || /^\d{1,3}(\.\d{0,2})?$/.test(v)) onChangeScoreB(v)
              }}
              placeholder="-"
              className="w-9 sm:w-8 bg-transparent py-1 sm:py-0.5 text-center font-mono-num text-xs font-semibold text-white outline-none"
            />
            <button
              type="button"
              onClick={() => stepScore(scoreB, 1, onChangeScoreB)}
              className="px-2.5 py-2 sm:px-1.5 sm:py-1 text-white/50 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
              aria-label="Увеличить счёт B"
            >
              <Plus className="h-3 w-3 sm:h-2.5 sm:w-2.5" />
            </button>
          </div>
        ) : (
          <span
            className={`min-w-[26px] rounded-md px-1.5 py-0.5 text-center font-mono-num text-xs font-semibold ${
              bWon ? 'bg-[#53b888] text-black' : 'bg-white/[0.05] text-white/80'
            }`}
          >
            {scoreB !== '' ? scoreB : '-'}
          </span>
        )}
      </div>

      {editable && onSetScores && (
        <div className="border-t border-white/[0.07] bg-white/[0.02] px-2.5 py-2 flex flex-col gap-1.5">
          <span className="text-xs text-white/45 lowercase">
            выбрать победителя
          </span>
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => pickWinner('A')}
              className={`inline-flex items-center justify-center gap-1.5 rounded-lg border px-2 py-2.5 sm:py-1.5 text-xs font-semibold transition-[border-color,background-color,color,box-shadow] cursor-pointer ${
                aWon
                  ? 'border-[#53b888] bg-[#53b888] text-black shadow-[0_0_16px_rgba(83,184,136,0.3)]'
                  : 'border-white/12 bg-black/55 text-white/75 hover:border-[#53b888]/50 hover:bg-[#53b888]/10 hover:text-white'
              }`}
            >
              <Trophy className="h-3 w-3 shrink-0" />
              <span className="truncate">{teamA || 'К1'}</span>
            </button>
            <button
              type="button"
              onClick={() => pickWinner('B')}
              className={`inline-flex items-center justify-center gap-1.5 rounded-lg border px-2 py-2.5 sm:py-1.5 text-xs font-semibold transition-[border-color,background-color,color,box-shadow] cursor-pointer ${
                bWon
                  ? 'border-[#53b888] bg-[#53b888] text-black shadow-[0_0_16px_rgba(83,184,136,0.3)]'
                  : 'border-white/12 bg-black/55 text-white/75 hover:border-[#53b888]/50 hover:bg-[#53b888]/10 hover:text-white'
              }`}
            >
              <Trophy className="h-3 w-3 shrink-0" />
              <span className="truncate">{teamB || 'К2'}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

function BracketConnector({ heightClass = 'h-full' }) {
  return (
    <div className={`hidden lg:flex items-center justify-center ${heightClass}`} aria-hidden="true">
      <svg
        viewBox="0 0 40 200"
        preserveAspectRatio="none"
        className="h-full w-10 overflow-visible"
        fill="none"
      >
        <path
          d="M 0 50 H 20 V 150 H 0 M 20 100 H 40"
          stroke="rgba(255,255,255,0.20)"
          strokeWidth="1.5"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
    </div>
  )
}

export function BracketTree({
  bracket,
  editable = false,
  teamCount = BRACKET_TEAM_COUNT,
  onUpdateQf,
  onUpdateSf,
  onUpdateFinal,
  onSetMatchScores,
  t,
}) {
  const isFourTeams = teamCount === 4
  const qfWinners = bracket.qf.map((m) =>
    getBracketWinner(m.teamA, m.teamB, m.scoreA, m.scoreB)
  )
  const sf1TeamA = isFourTeams
    ? bracket.qf[0]?.teamA ?? 'Команда 1'
    : qfWinners[0] || (t ? t.bracketWinnerOf(1) : 'победитель м1')
  const sf1TeamB = isFourTeams
    ? bracket.qf[0]?.teamB ?? 'Команда 2'
    : qfWinners[1] || (t ? t.bracketWinnerOf(2) : 'победитель м2')
  const sf2TeamA = isFourTeams
    ? bracket.qf[1]?.teamA ?? 'Команда 3'
    : qfWinners[2] || (t ? t.bracketWinnerOf(3) : 'победитель м3')
  const sf2TeamB = isFourTeams
    ? bracket.qf[1]?.teamB ?? 'Команда 4'
    : qfWinners[3] || (t ? t.bracketWinnerOf(4) : 'победитель м4')

  const sf1Winner = getBracketWinner(
    sf1TeamA,
    sf1TeamB,
    bracket.sf[0].scoreA,
    bracket.sf[0].scoreB
  )
  const sf2Winner = getBracketWinner(
    sf2TeamA,
    sf2TeamB,
    bracket.sf[1].scoreA,
    bracket.sf[1].scoreB
  )
  const sf1Loser = getBracketLoser(
    sf1TeamA,
    sf1TeamB,
    bracket.sf[0].scoreA,
    bracket.sf[0].scoreB
  )
  const sf2Loser = getBracketLoser(
    sf2TeamA,
    sf2TeamB,
    bracket.sf[1].scoreA,
    bracket.sf[1].scoreB
  )

  const finalTeamA = sf1Winner || (t ? t.bracketSfWinnerOf(1) : 'победитель 1/2 #1')
  const finalTeamB = sf2Winner || (t ? t.bracketSfWinnerOf(2) : 'победитель 1/2 #2')
  const finalReady = Boolean(sf1Winner && sf2Winner)
  const champion = finalReady
    ? getWinnerOrNull(finalTeamA, finalTeamB, bracket.final.scoreA, bracket.final.scoreB)
    : null

  const thirdMatch = bracket.qf[2] || { scoreA: '', scoreB: '' }
  const thirdTeamA = sf1Loser || (t ? t.bracketSfLoserOf(1) : 'проигравший 1/2 #1')
  const thirdTeamB = sf2Loser || (t ? t.bracketSfLoserOf(2) : 'проигравший 1/2 #2')

  return (
    <div className="lane-card p-4 sm:p-8 overflow-x-auto">
      <div
        className={`grid grid-cols-1 gap-y-8 lg:gap-y-0 items-stretch min-w-0 ${
          isFourTeams
            ? 'lg:grid-cols-[1fr_40px_1fr] lg:max-w-4xl lg:mx-auto lg:min-w-[580px]'
            : 'lg:grid-cols-[1fr_40px_1fr_40px_1fr] lg:min-w-[820px]'
        }`}
      >
        {!isFourTeams && (
          <>
            <div className="flex flex-col justify-between gap-4">
              <div className="text-xs font-medium text-white/55 lowercase">
                {t ? t.bracketQf : '1/4 финала'}
              </div>
              <div className="flex flex-col gap-4">
                {bracket.qf.map((m, idx) => (
                  <MatchNode
                    key={m.id}
                    matchLabel={t ? t.bracketMatch(idx + 1) : `матч ${idx + 1}`}
                    seedA={m.seedA}
                    seedB={m.seedB}
                    teamA={m.teamA}
                    teamB={m.teamB}
                    scoreA={m.scoreA}
                    scoreB={m.scoreB}
                    editable={editable}
                    canEditNames={true}
                    onChangeTeamA={(v) => onUpdateQf?.(idx, 'teamA', v)}
                    onChangeTeamB={(v) => onUpdateQf?.(idx, 'teamB', v)}
                    onChangeScoreA={(v) => onUpdateQf?.(idx, 'scoreA', v)}
                    onChangeScoreB={(v) => onUpdateQf?.(idx, 'scoreB', v)}
                    onSetScores={(sa, sb) => onSetMatchScores?.({ type: 'qf', index: idx }, sa, sb)}
                    doneLabel={t?.bracketDone}
                    waitLabel={t?.bracketWait}
                  />
                ))}
              </div>
            </div>

            <div className="hidden lg:flex flex-col justify-around pt-6">
              <BracketConnector heightClass="h-[46%]" />
              <BracketConnector heightClass="h-[46%]" />
            </div>
          </>
        )}

        <div className="flex flex-col justify-between lg:col-start-1 lg:row-start-1">
          <div className="text-xs font-medium text-white/55 lowercase">
            {t ? t.bracketSf : '1/2 финала'}
          </div>
          <div className="flex flex-1 flex-col justify-around gap-6 py-4">
            <MatchNode
              matchLabel={t ? t.bracketSfMatch(1) : 'полуфинал 1'}
              seedA={isFourTeams ? 1 : null}
              seedB={isFourTeams ? 2 : null}
              teamA={sf1TeamA}
              teamB={sf1TeamB}
              scoreA={bracket.sf[0].scoreA}
              scoreB={bracket.sf[0].scoreB}
              editable={editable}
              canEditNames={isFourTeams}
              onChangeTeamA={isFourTeams ? (v) => onUpdateQf?.(0, 'teamA', v) : undefined}
              onChangeTeamB={isFourTeams ? (v) => onUpdateQf?.(0, 'teamB', v) : undefined}
              onChangeScoreA={(v) => onUpdateSf?.(0, 'scoreA', v)}
              onChangeScoreB={(v) => onUpdateSf?.(0, 'scoreB', v)}
              onSetScores={(sa, sb) => onSetMatchScores?.({ type: 'sf', index: 0 }, sa, sb)}
              doneLabel={t?.bracketDone}
              waitLabel={t?.bracketWait}
            />
            <MatchNode
              matchLabel={t ? t.bracketSfMatch(2) : 'полуфинал 2'}
              seedA={isFourTeams ? 3 : null}
              seedB={isFourTeams ? 4 : null}
              teamA={sf2TeamA}
              teamB={sf2TeamB}
              scoreA={bracket.sf[1].scoreA}
              scoreB={bracket.sf[1].scoreB}
              editable={editable}
              canEditNames={isFourTeams}
              onChangeTeamA={isFourTeams ? (v) => onUpdateQf?.(1, 'teamA', v) : undefined}
              onChangeTeamB={isFourTeams ? (v) => onUpdateQf?.(1, 'teamB', v) : undefined}
              onChangeScoreA={(v) => onUpdateSf?.(1, 'scoreA', v)}
              onChangeScoreB={(v) => onUpdateSf?.(1, 'scoreB', v)}
              onSetScores={(sa, sb) => onSetMatchScores?.({ type: 'sf', index: 1 }, sa, sb)}
              doneLabel={t?.bracketDone}
              waitLabel={t?.bracketWait}
            />
          </div>
        </div>

        <div className="hidden lg:flex flex-col justify-center pt-6 lg:col-start-2 lg:row-start-1">
          <BracketConnector heightClass="h-[58%]" />
        </div>

        <div className="flex flex-col justify-between lg:col-start-3 lg:row-start-1">
          <div className="text-xs font-medium text-[#e03a48] lowercase">
            {t ? t.bracketFinalLabel : 'финал · 1-2 место'}
          </div>
          <div className="flex flex-1 flex-col justify-center gap-5 py-4">
            <MatchNode
              matchLabel={t ? t.bracketFinalMatch : 'финал'}
              teamA={finalTeamA}
              teamB={finalTeamB}
              scoreA={bracket.final.scoreA}
              scoreB={bracket.final.scoreB}
              editable={editable}
              canEditNames={false}
              onChangeScoreA={(v) => onUpdateFinal?.('scoreA', v)}
              onChangeScoreB={(v) => onUpdateFinal?.('scoreB', v)}
              onSetScores={(sa, sb) => onSetMatchScores?.({ type: 'final', index: 0 }, sa, sb)}
              isFinal={true}
              doneLabel={t?.bracketDone}
              waitLabel={t?.bracketWait}
            />

            {!isFourTeams && (
              <div className="rounded-2xl border border-white/[0.10] bg-[#0b0b0d]/95 p-4 flex items-center gap-3.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#e03a48]/15 border border-[#e03a48]/35 text-[#e03a48] shrink-0">
                  <Trophy className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs text-white/55 lowercase">
                    {t ? t.bracketChampionLabel : '1 место · чемпион'}
                  </div>
                  <div className="mt-0.5 text-sm font-semibold text-white truncate">
                    {champion || (t ? t.bracketChampionTbd : 'определится в финале')}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {isFourTeams && (
          <div className="flex flex-col gap-3 lg:col-start-1 lg:row-start-2 lg:pt-6">
            <div className="text-xs font-medium text-white/55 lowercase">
              {t ? t.bracketThirdLabel : 'за 3 место'}
            </div>
            <MatchNode
              matchLabel={t ? t.bracketThirdMatch : 'матч за 3 место'}
              teamA={thirdTeamA}
              teamB={thirdTeamB}
              scoreA={thirdMatch.scoreA}
              scoreB={thirdMatch.scoreB}
              editable={editable}
              canEditNames={false}
              onChangeScoreA={(v) => onUpdateQf?.(2, 'scoreA', v)}
              onChangeScoreB={(v) => onUpdateQf?.(2, 'scoreB', v)}
              onSetScores={(sa, sb) => onSetMatchScores?.({ type: 'qf', index: 2 }, sa, sb)}
              doneLabel={t?.bracketDone}
              waitLabel={t?.bracketWait}
            />
          </div>
        )}
      </div>
    </div>
  )
}

function getWinnerOrNull(a, b, sa, sb) {
  return getBracketWinner(a, b, sa, sb)
}

export function BracketSection({ bracket, syncStatus, lastUpdated, onRefresh, lang, t }) {
  const formattedTime = lastUpdated
    ? new Date(lastUpdated).toLocaleTimeString(lang === 'en' ? 'en-US' : 'ru-RU', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      })
    : null

  return (
    <section id="bracket" className="scroll-mt-16 py-12 sm:py-20">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="sk-heading-clip">
            <h2 data-sk-heading="" className="sk-heading-reveal font-dot text-3xl sm:text-5xl text-white lowercase">
              {t.bracketHeading}
            </h2>
          </div>
          <p className="mt-2.5 max-w-[65ch] text-sm text-white/65 lowercase">
            {t.bracketSubtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <span className="text-xs text-white/60 lowercase">
            {syncStatus === 'live'
              ? formattedTime
                ? t.bracketLiveAt(formattedTime)
                : t.bracketLive
              : syncStatus === 'error'
                ? t.bracketError
                : t.bracketDemo}
          </span>

          {syncStatus !== 'local' && (
            <button
              type="button"
              onClick={onRefresh}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/14 bg-white/[0.04] px-3.5 py-1.5 text-xs font-medium text-white/85 hover:text-white hover:border-white/30 transition-colors cursor-pointer lowercase"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              {t.bracketRefresh}
            </button>
          )}
        </div>
      </div>

      <ScrollReveal className="mt-10">
        <BracketTree bracket={bracket} editable={false} t={t} />
      </ScrollReveal>
    </section>
  )
}
