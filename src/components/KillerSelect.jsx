import { useEffect, useMemo, useRef, useState } from 'react'
import { Check, ChevronDown, Search } from 'lucide-react'

export function KillerSelect({
  killers,
  value,
  onChange,
  placeholder = 'поиск мана...',
  emptyText = 'не найдено',
  compact = false,
}) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const rootRef = useRef(null)
  const inputRef = useRef(null)

  const selected = useMemo(
    () => killers.find((k) => k.name === value) || killers[0],
    [killers, value]
  )

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return killers
    return killers.filter(
      (k) =>
        k.displayName.toLowerCase().includes(q) ||
        k.name.toLowerCase().includes(q)
    )
  }, [killers, query])

  useEffect(() => {
    if (!open) return
    const onDocClick = (e) => {
      if (rootRef.current && !rootRef.current.contains(e.target)) {
        setOpen(false)
        setQuery('')
      }
    }
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setOpen(false)
        setQuery('')
      }
    }
    document.addEventListener('mousedown', onDocClick)
    document.addEventListener('keydown', onKey)
    requestAnimationFrame(() => inputRef.current?.focus())
    return () => {
      document.removeEventListener('mousedown', onDocClick)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const choose = (name) => {
    onChange(name)
    setOpen(false)
    setQuery('')
  }

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={`flex w-full items-center justify-between gap-2 rounded-xl border border-white/16 bg-black/80 text-left text-white outline-none hover:border-white/35 focus:border-white/50 transition-colors cursor-pointer ${
          compact ? 'px-3 py-2.5 sm:py-2 text-xs font-semibold' : 'min-w-0 sm:min-w-[220px] px-3.5 py-2.5 sm:py-2 text-sm font-semibold'
        }`}
      >
        <span className="truncate">{selected?.displayName || value}</span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-white/50 transition-transform ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {open && (
        <div className="absolute left-0 right-0 top-[calc(100%+6px)] z-50 min-w-0 sm:min-w-[240px] w-full overflow-hidden rounded-2xl border border-white/16 bg-[#0b0b0e] shadow-[0_18px_48px_rgba(0,0,0,0.85)]">
          <div className="border-b border-white/[0.08] p-2">
            <div className="relative flex items-center">
              <Search className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-white/40" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && filtered.length > 0) {
                    e.preventDefault()
                    choose(filtered[0].name)
                  }
                }}
                placeholder={placeholder}
                className="w-full rounded-lg border border-white/12 bg-black/80 py-1.5 pl-8 pr-3 text-xs text-white placeholder:text-white/35 outline-none focus:border-white/40"
              />
            </div>
          </div>

          <ul
            role="listbox"
            className="max-h-64 overflow-y-auto p-1.5 flex flex-col gap-0.5"
          >
            {filtered.length === 0 ? (
              <li className="py-5 text-center text-xs text-white/45 lowercase">
                {emptyText}
              </li>
            ) : (
              filtered.map((k) => {
                const isSelected = k.name === value
                return (
                  <li key={k.name}>
                    <button
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      onClick={() => choose(k.name)}
                      className={`flex w-full items-center justify-between gap-2.5 rounded-xl px-2.5 py-2.5 sm:py-1.5 text-left transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-white/[0.11] text-white'
                          : 'text-white/80 hover:bg-white/[0.06] hover:text-white'
                      }`}
                    >
                      <span className="flex min-w-0 items-center gap-2.5">
                        {k.portrait && (
                          <img
                            src={k.portrait}
                            alt={k.displayName}
                            referrerPolicy="no-referrer"
                            loading="lazy"
                            className="h-7 w-6 rounded-md border border-white/10 bg-black object-cover shrink-0"
                          />
                        )}
                        <span className="min-w-0">
                          <span className="block truncate text-xs font-semibold">
                            {k.displayName}
                          </span>
                          {k.displayName !== k.name && (
                            <span className="block truncate text-[10px] text-white/40">
                              {k.name}
                            </span>
                          )}
                        </span>
                      </span>
                      {isSelected && <Check className="h-3.5 w-3.5 shrink-0 text-[#53b888]" />}
                    </button>
                  </li>
                )
              })
            )}
          </ul>
        </div>
      )}
    </div>
  )
}
