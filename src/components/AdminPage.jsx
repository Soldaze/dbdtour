import { useEffect, useState } from 'react'
import { ArrowLeft, Check, CloudUpload, KeyRound, Lock, RotateCcw } from 'lucide-react'
import { BracketTree } from './BracketSection'
import { MatchRecorder } from './MatchRecorder'
import { WORKER_API_URL } from '../config'

const TOKEN_SESSION_KEY = 'dvizhniki_dbd_admin_token'

export function AdminPage({
  bracket,
  setBracket,
  onResetBracket,
  onPublish,
  onExitAdmin,
  t,
}) {
  const [token, setToken] = useState(() => sessionStorage.getItem(TOKEN_SESSION_KEY) || '')
  const [unlocked, setUnlocked] = useState(() => !WORKER_API_URL)
  const [verifying, setVerifying] = useState(
    () => Boolean(WORKER_API_URL && sessionStorage.getItem(TOKEN_SESSION_KEY))
  )
  const [saving, setSaving] = useState(false)
  const [hasUnsaved, setHasUnsaved] = useState(false)
  const [statusMsg, setStatusMsg] = useState({ type: '', text: '' })

  const verifyWithServer = async (candidateToken) => {
    if (!WORKER_API_URL) return { ok: true }
    const res = await fetch(`${WORKER_API_URL}/api/bracket/verify`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${candidateToken}` },
      cache: 'no-store',
    })
    if (res.ok) return { ok: true }
    if (res.status === 404) {
      return { ok: false, status: 404, error: 'обнови код worker (нет маршрута /api/bracket/verify)' }
    }
    if (res.status === 429) {
      return { ok: false, status: 429, error: 'слишком много попыток, подожди пару минут' }
    }
    return { ok: false, status: res.status, error: 'неверный пароль администратора' }
  }

  useEffect(() => {
    if (!WORKER_API_URL) return
    const saved = sessionStorage.getItem(TOKEN_SESSION_KEY)
    if (!saved) {
      setVerifying(false)
      return
    }
    let cancelled = false
    verifyWithServer(saved)
      .then((res) => {
        if (cancelled) return
        if (res.ok) {
          setUnlocked(true)
        } else {
          sessionStorage.removeItem(TOKEN_SESSION_KEY)
          setToken('')
          setUnlocked(false)
          if (res.status === 404 || res.status === 429) {
            setStatusMsg({ type: 'err', text: res.error })
          }
        }
      })
      .catch(() => {
        if (!cancelled) {
          setStatusMsg({ type: 'err', text: 'не удалось связаться с cloudflare worker' })
        }
      })
      .finally(() => {
        if (!cancelled) setVerifying(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  const updateQf = (idx, field, value) => {
    setHasUnsaved(true)
    setBracket((prev) => ({
      ...prev,
      qf: prev.qf.map((m, i) => (i === idx ? { ...m, [field]: value } : m)),
    }))
  }

  const updateSf = (idx, field, value) => {
    setHasUnsaved(true)
    setBracket((prev) => ({
      ...prev,
      sf: prev.sf.map((m, i) => (i === idx ? { ...m, [field]: value } : m)),
    }))
  }

  const updateFinal = (field, value) => {
    setHasUnsaved(true)
    setBracket((prev) => ({
      ...prev,
      final: { ...prev.final, [field]: value },
    }))
  }

  const applyMatchScore = (matchMeta, scoreA, scoreB) => {
    setHasUnsaved(true)
    if (matchMeta.type === 'qf') {
      setBracket((prev) => ({
        ...prev,
        qf: prev.qf.map((m, i) =>
          i === matchMeta.index ? { ...m, scoreA, scoreB } : m
        ),
      }))
    } else if (matchMeta.type === 'sf') {
      setBracket((prev) => ({
        ...prev,
        sf: prev.sf.map((m, i) =>
          i === matchMeta.index ? { ...m, scoreA, scoreB } : m
        ),
      }))
    } else if (matchMeta.type === 'final') {
      setBracket((prev) => ({
        ...prev,
        final: { ...prev.final, scoreA, scoreB },
      }))
    }
  }

  const handleLogin = async (e) => {
    e.preventDefault()
    const trimmed = token.trim()
    if (!trimmed) return
    setVerifying(true)
    setStatusMsg({ type: '', text: '' })
    try {
      const res = await verifyWithServer(trimmed)
      if (res.ok) {
        sessionStorage.setItem(TOKEN_SESSION_KEY, trimmed)
        setUnlocked(true)
      } else {
        sessionStorage.removeItem(TOKEN_SESSION_KEY)
        setUnlocked(false)
        setStatusMsg({ type: 'err', text: res.error })
      }
    } catch {
      setStatusMsg({ type: 'err', text: 'ошибка сети при проверке пароля' })
    } finally {
      setVerifying(false)
    }
  }

  const handleLogout = () => {
    sessionStorage.removeItem(TOKEN_SESSION_KEY)
    setToken('')
    setUnlocked(false)
    setStatusMsg({ type: '', text: '' })
  }

  const handlePublish = async () => {
    setSaving(true)
    setStatusMsg({ type: '', text: '' })
    try {
      const res = await onPublish(bracket, token.trim())
      if (res.ok) {
        setHasUnsaved(false)
        setStatusMsg({
          type: 'ok',
          text:
            res.mode === 'remote'
              ? 'опубликовано в cloudflare kv: у всех зрителей обновится в течение 10-12 сек'
              : 'сохранено локально (укажи WORKER_API_URL в src/config.js для публикации всем)',
        })
      } else {
        if (res.status === 401) {
          sessionStorage.removeItem(TOKEN_SESSION_KEY)
          setUnlocked(false)
        }
        setStatusMsg({
          type: 'err',
          text:
            res.status === 401
              ? 'неверный пароль администратора (ADMIN_TOKEN)'
              : res.status === 429
                ? 'слишком много попыток, подожди пару минут'
                : res.error || 'не удалось сохранить',
        })
      }
    } catch {
      setStatusMsg({ type: 'err', text: 'ошибка сети при обращении к cloudflare worker' })
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="min-h-screen bg-black text-white px-4 sm:px-10 py-6 sm:py-10 pb-[max(2rem,env(safe-area-inset-bottom))]">
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-8 border-b border-white/[0.08]">
          <div>
            <button
              type="button"
              onClick={onExitAdmin}
              className="inline-flex items-center gap-1.5 text-xs text-white/55 hover:text-white transition-colors cursor-pointer lowercase"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              вернуться на сайт турнира
            </button>
            <h1 className="mt-3 font-dot text-3xl sm:text-5xl text-white lowercase">
              админка сетки.
            </h1>
            <p className="mt-2 text-xs sm:text-sm text-white/55 lowercase">
              {WORKER_API_URL
                ? 'защищённый доступ по секретному токену · обновление сетки в реальном времени'
                : 'локальный режим: пропиши URL своего Cloudflare Worker в src/config.js'}
            </p>
          </div>

          {unlocked && WORKER_API_URL && (
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/14 bg-white/[0.04] px-4 py-2 text-xs text-white/75 hover:text-white cursor-pointer lowercase"
            >
              <Lock className="h-3.5 w-3.5" />
              выйти
            </button>
          )}
        </div>

        {verifying && !unlocked ? (
          <div className="mt-14 mx-auto max-w-md lane-card p-7 text-center text-sm text-white/60 lowercase">
            проверка доступа...
          </div>
        ) : !unlocked ? (
          <form onSubmit={handleLogin} className="mt-14 mx-auto max-w-md lane-card p-7 flex flex-col gap-4">
            <div className="flex items-center gap-2.5 text-sm font-semibold text-white lowercase">
              <KeyRound className="h-4 w-4 text-[#e03a48]" />
              вход для организатора
            </div>
            <p className="text-xs text-white/55 leading-relaxed lowercase">
              введи секретный пароль <code className="font-mono text-white/80">ADMIN_TOKEN</code>, заданный в настройках твоего cloudflare worker.
            </p>
            <input
              type="password"
              value={token}
              onChange={(e) => setToken(e.target.value)}
              placeholder="Пароль администратора"
              autoComplete="current-password"
              className="rounded-xl border border-white/16 bg-black/75 px-4 py-2.5 text-sm text-white outline-none focus:border-white/50"
              autoFocus
            />
            {statusMsg.text && (
              <div className="text-xs text-[#ff8a93] lowercase">{statusMsg.text}</div>
            )}
            <button
              type="submit"
              disabled={verifying || !token.trim()}
              className="rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-black hover:bg-white/90 disabled:opacity-50 transition-colors cursor-pointer lowercase"
            >
              {verifying ? 'проверка...' : 'войти в управление'}
            </button>
          </form>
        ) : (
          <div className="mt-10 flex flex-col gap-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2.5 text-sm text-white/70 lowercase">
                <span>выбери победителя кнопкой в карточке матча или скорректируй счёт.</span>
                {hasUnsaved && (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#e2934b]/45 bg-[#e2934b]/12 px-2.5 py-0.5 text-xs font-medium text-[#f6ba80]">
                    не опубликовано
                  </span>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    onResetBracket()
                    setHasUnsaved(true)
                  }}
                  className="inline-flex min-h-[42px] sm:min-h-0 items-center gap-1.5 rounded-full border border-white/14 bg-white/[0.03] px-4 py-2 text-xs text-white/70 hover:text-white cursor-pointer lowercase"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  сбросить
                </button>
                <button
                  type="button"
                  onClick={handlePublish}
                  disabled={saving}
                  className={`inline-flex min-h-[42px] sm:min-h-0 items-center gap-2 rounded-full px-5 py-2.5 text-xs font-semibold transition-[background-color,color,box-shadow,opacity] cursor-pointer lowercase disabled:opacity-50 ${
                    hasUnsaved
                      ? 'bg-[#53b888] text-black hover:bg-[#66c99a] shadow-[0_0_24px_rgba(83,184,136,0.35)]'
                      : 'bg-white text-black hover:bg-white/90'
                  }`}
                >
                  {saving ? (
                    'сохранение...'
                  ) : (
                    <>
                      <CloudUpload className="h-4 w-4" />
                      опубликовать для всех
                    </>
                  )}
                </button>
              </div>
            </div>

            {statusMsg.text && (
              <div
                className={`rounded-2xl border px-4 py-3 text-xs flex items-center gap-2 lowercase ${
                  statusMsg.type === 'ok'
                    ? 'border-[#53b888]/35 bg-[#53b888]/10 text-[#8ae0b5]'
                    : 'border-[#e03a48]/40 bg-[#e03a48]/12 text-[#ff8a93]'
                }`}
              >
                {statusMsg.type === 'ok' && <Check className="h-4 w-4 shrink-0" />}
                <span>{statusMsg.text}</span>
              </div>
            )}

            <BracketTree
              bracket={bracket}
              editable={true}
              onUpdateQf={updateQf}
              onUpdateSf={updateSf}
              onUpdateFinal={updateFinal}
              onSetMatchScores={applyMatchScore}
              t={t}
            />

            <div className="border-t border-white/[0.08] pt-6">
              <MatchRecorder
                bracket={bracket}
                onApplyMatchScore={applyMatchScore}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
