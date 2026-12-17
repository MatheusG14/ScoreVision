'use client'

import Link from 'next/link'
import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useTheme } from '@/components/ThemeProvider'
import { soundManager } from '@/lib/sound'
import { BottomSheet } from '@/components/ui/BottomSheet'

export default function Header() {
  const router = useRouter()
  const [searchOpen, setSearchOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [soundEnabled, setSoundEnabled] = useState(false)
  const { theme, toggleTheme } = useTheme()

  useEffect(() => {
    setSoundEnabled(soundManager.isEnabled())
  }, [])

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (searchQuery.trim()) {
      router.push(`/search?q=${encodeURIComponent(searchQuery.trim())}`)
      setSearchOpen(false)
    }
  }

  const toggleSound = () => {
    if (soundEnabled) {
      soundManager.disableSound()
      setSoundEnabled(false)
    } else {
      soundManager.enableSound()
      setSoundEnabled(true)
    }
  }

  return (
    <header className="sticky top-0 z-50 w-full border-b border-line bg-white/85 backdrop-blur-xl supports-[backdrop-filter]:bg-white/70 dark:border-white/10 dark:bg-midnight-900/85 dark:supports-[backdrop-filter]:bg-midnight-900/70" style={{ paddingTop: 'env(safe-area-inset-top)' }}>
      <div className="container mx-auto px-4">
        <div className="flex h-16 items-center justify-between">
          {/* Logo */}
          <Link
            href="/"
            aria-label="ScoreVision - início"
            className="flex items-center rounded-xl transition-shadow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 dark:focus-visible:ring-offset-midnight-900"
          >
            <svg
              viewBox="0 0 256 256"
              width={44}
              height={44}
              className="h-11 w-11 text-brand-deep dark:text-white"
              role="img"
              aria-label="ScoreVision"
              draggable={false}
            >
              <g transform="translate(25 25) scale(.8)">
                <g fill="none" stroke="currentColor" strokeWidth={18} strokeLinecap="round">
                  <path d="M168.5 56.2 A96 96 0 1 0 214 101" />
                  <path d="M38 222 C60 152 112 96 184 66" />
                </g>
                <circle cx="196" cy="60" r="27" fill="none" stroke="currentColor" strokeWidth={12} />
                <circle cx="196" cy="60" r="11" fill="#FF6B1A" />
                <circle cx="92" cy="129" r="18" fill="currentColor" />
              </g>
            </svg>
          </Link>

          {/* Botões de Ação */}
          <div className="flex items-center space-x-2 ml-auto">
            <Link
              href="/login"
              className="text-xs font-semibold px-2.5 py-1.5 rounded-lg text-brand-deep hover:bg-primary-50 dark:text-primary-300 dark:hover:bg-white/5 transition-colors"
            >
              Entrar
            </Link>
            {/* Botão de Controle de Som (Autoplay Policy) */}
            <button
              onClick={toggleSound}
              className={`flex min-h-[44px] items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-colors ${
                soundEnabled
                  ? 'border-emerald-500/40 text-emerald-600 bg-emerald-50 dark:bg-emerald-500/10 dark:text-emerald-400'
                  : 'border-slate-300 text-muted hover:bg-gray-100 dark:border-white/10 dark:text-slate-400 dark:hover:bg-white/5'
              }`}
              title={soundEnabled ? 'Sons ativados' : 'Ativar sons (política de autoplay)'}
            >
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth={1.8} className="h-4 w-4" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75v-.7V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0" />
                {!soundEnabled && <path strokeLinecap="round" strokeLinejoin="round" d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" />}
              </svg>
              <span className="hidden sm:inline">{soundEnabled ? 'Sons on' : 'Sons'}</span>
            </button>

            {/* Botão de Busca */}
            <button
              onClick={() => setSearchOpen(!searchOpen)}
              className="flex h-11 w-11 items-center justify-center rounded-lg text-muted hover:bg-slate-100 hover:text-slate-700 dark:text-slate-400 dark:hover:bg-white/5 dark:hover:text-slate-200 transition-colors"
              aria-label="Buscar"
            >
              <svg
                width={20}
                height={20}
                className="h-5 w-5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                />
              </svg>
            </button>

            {/* Botão de Tema */}
            <button
              onClick={toggleTheme}
              className="flex h-11 w-11 items-center justify-center rounded-lg text-muted hover:bg-slate-100 hover:text-slate-700 dark:text-slate-400 dark:hover:bg-white/5 dark:hover:text-slate-200 transition-colors"
              aria-label="Alternar tema"
            >
              {theme === 'light' ? (
                <svg
                  width={20}
                  height={20}
                  className="h-5 w-5"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z"
                  />
                </svg>
              ) : (
                <svg
                  width={20}
                  height={20}
                  className="h-5 w-5"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z"
                  />
                </svg>
              )}
            </button>
          </div>
        </div>

      </div>

      {/* Busca em bottom sheet — surge de baixo em qualquer tela */}
      <BottomSheet aberto={searchOpen} onFechar={() => setSearchOpen(false)} titulo="Buscar">
        <form onSubmit={handleSearchSubmit} className="pt-2">
          <div className="flex gap-2">
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar times, jogadores ou campeonatos..."
              aria-label="Buscar times, jogadores ou campeonatos"
              className="min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-4 text-base sm:text-sm text-ink placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary-500 dark:border-white/10 dark:bg-white/5 dark:text-white"
              autoFocus
            />
            <button
              type="submit"
              className="min-h-[44px] shrink-0 rounded-lg bg-primary-500 px-4 text-sm font-semibold text-midnight-950 transition-colors hover:bg-primary-400"
            >
              Buscar
            </button>
          </div>
        </form>
      </BottomSheet>
    </header>
  )
}
