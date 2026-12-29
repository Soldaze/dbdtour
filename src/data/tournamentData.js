export const TOURNAMENT_INFO = {
  title: 'ДВИЖНИКИ DBD',
  rulesetName: 'DBDRanked',
  teamFormat: '4 игрока (включая мана)',
  links: {
    balanceChecker: 'https://balancedbydaylight.com/balance-checker',
  },
}

export const BRACKET_TEAM_COUNT = 4

export const INITIAL_BRACKET = {
  qf: [
    { id: 'qf-1', seedA: 1, seedB: 8, teamA: 'Команда 1', teamB: 'Команда 2', scoreA: '', scoreB: '' },
    { id: 'qf-2', seedA: 4, seedB: 5, teamA: 'Команда 3', teamB: 'Команда 4', scoreA: '', scoreB: '' },
    { id: 'qf-3', seedA: 2, seedB: 7, teamA: 'Команда 5', teamB: 'Команда 6', scoreA: '', scoreB: '' },
    { id: 'qf-4', seedA: 3, seedB: 6, teamA: 'Команда 7', teamB: 'Команда 8', scoreA: '', scoreB: '' },
  ],
  sf: [
    { id: 'sf-1', scoreA: '', scoreB: '' },
    { id: 'sf-2', scoreA: '', scoreB: '' },
  ],
  final: { id: 'final-1', scoreA: '', scoreB: '' },
}
