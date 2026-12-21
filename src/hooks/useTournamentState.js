import { useCallback, useEffect, useState } from 'react'
import { INITIAL_BRACKET } from '../data/tournamentData'
import { WORKER_API_URL } from '../config'

const BRACKET_KEY = 'dvizhniki_dbd_bracket_persistent'

function isValidScore(v) {
  return v === '' || typeof v === 'string' || (typeof v === 'number' && Number.isFinite(v))
}

function isValidBracket(b) {
  return Boolean(
    b &&
      Array.isArray(b.qf) &&
      b.qf.length === 4 &&
      b.qf.every(
        (m) =>
          m &&
          typeof m === 'object' &&
          typeof m.teamA === 'string' &&
          typeof m.teamB === 'string' &&
          isValidScore(m.scoreA) &&
          isValidScore(m.scoreB)
      ) &&
      Array.isArray(b.sf) &&
      b.sf.length === 2 &&
      b.sf.every(
        (m) => m && typeof m === 'object' && isValidScore(m.scoreA) && isValidScore(m.scoreB)
      ) &&
      b.final &&
      typeof b.final === 'object' &&
      isValidScore(b.final.scoreA) &&
      isValidScore(b.final.scoreB)
  )
}

function loadBracketLocal() {
  try {
    const raw = localStorage.getItem(BRACKET_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (isValidBracket(parsed)) return parsed
      localStorage.removeItem(BRACKET_KEY)
    }
  } catch {}
  return INITIAL_BRACKET
}

export function useTournamentState({ pollLive = true } = {}) {
  const [bracket, setBracket] = useState(loadBracketLocal)
  const [syncStatus, setSyncStatus] = useState(WORKER_API_URL ? 'loading' : 'local')
  const [lastUpdated, setLastUpdated] = useState(null)

  const fetchLiveBracket = useCallback(async () => {
    if (!WORKER_API_URL) {
      setSyncStatus('local')
      return
    }
    try {
      const res = await fetch(`${WORKER_API_URL}/api/bracket`, { cache: 'no-store' })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const remote = await res.json()
      if (isValidBracket(remote)) {
        setBracket(remote)
        setLastUpdated(typeof remote.updatedAt === 'string' ? remote.updatedAt : null)
        setSyncStatus('live')
      }
    } catch {
      setSyncStatus('error')
    }
  }, [])

  useEffect(() => {
    if (!WORKER_API_URL) return
    fetchLiveBracket()
    if (!pollLive) return
    const id = setInterval(fetchLiveBracket, 12000)
    return () => clearInterval(id)
  }, [fetchLiveBracket, pollLive])

  useEffect(() => {
    try {
      localStorage.setItem(BRACKET_KEY, JSON.stringify(bracket))
    } catch {}
  }, [bracket])

  const publishBracketToWorker = useCallback(async (nextBracket, adminToken) => {
    if (!WORKER_API_URL) {
      setBracket(nextBracket)
      return { ok: true, mode: 'local' }
    }
    const res = await fetch(`${WORKER_API_URL}/api/bracket`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify(nextBracket),
    })
    const data = await res.json().catch(() => ({}))
    if (!res.ok) {
      return { ok: false, status: res.status, error: data.error || `Ошибка ${res.status}` }
    }
    setBracket(data)
    setLastUpdated(data.updatedAt || new Date().toISOString())
    setSyncStatus('live')
    return { ok: true, mode: 'remote', data }
  }, [])

  const resetBracket = () => {
    setBracket(INITIAL_BRACKET)
  }

  return {
    bracket,
    setBracket,
    syncStatus,
    lastUpdated,
    fetchLiveBracket,
    publishBracketToWorker,
    resetBracket,
  }
}
