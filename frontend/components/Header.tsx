'use client'

import Link from 'next/link'
import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useTheme } from '@/components/ThemeProvider'
import { soundManager } from '@/lib/sound'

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
    <header className="sticky top-0 z-50 w-full border-b bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/60 dark:bg-gray-900/95 dark:supports-[backdrop-filter]:bg-gray-900/60">
      <div className="container mx-auto px-4">
        <div className="flex h-16 items-center justify-between">
          {/* Logo */}
          <Link href="/" className="flex items-center space-x-2">
            <img
              src="/logo.png"
              alt="ScoreVision Logo"
              className="h-8 w-auto"
              style={{ objectFit: 'contain' }}
            />
            <span className="hidden font-bold text-xl sm:inline-block">
              ScoreVision
            </span>
          </Link>

          {/* Botões de Ação */}
          <div className="flex items-center space-x-2 ml-auto">
            <Link
              href="/login"
              className="text-xs font-semibold px-2.5 py-1.5 rounded-lg text-primary-600 hover:bg-primary-50 dark:hover:bg-gray-800 transition-colors"
            >
              Entrar
            </Link>
            {/* Botão de Controle de Som (Autoplay Policy) */}
            <button
              onClick={toggleSound}
              className={`flex items-center space-x-1 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                soundEnabled
                  ? 'border-green-500 text-green-600 bg-green-50 dark:bg-green-950/30'
                  : 'border-gray-300 text-gray-500 hover:bg-gray-100 dark:border-gray-700 dark:hover:bg-gray-800'
              }`}
              title={soundEnabled ? 'Sons ativados' : 'Ativar sons (política de autoplay)'}
            >
              <span>{soundEnabled ? '🔔 Sons On' : '🔕 Ativar Sons'}</span>
            </button>

            {/* Botão de Busca */}
            <button
              onClick={() => setSearchOpen(!searchOpen)}
              className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
              aria-label="Buscar"
            >
              <svg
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
              className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
              aria-label="Alternar tema"
            >
              {theme === 'light' ? (
                <svg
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

        {/* Barra de Busca Expansível */}
        {searchOpen && (
          <form onSubmit={handleSearchSubmit} className="py-3 border-t dark:border-gray-800">
            <div className="flex gap-2">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar times, jogadores ou campeonatos..."
                className="w-full rounded-lg border border-gray-300 px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 dark:border-gray-700 dark:bg-gray-800"
                autoFocus
              />
              <button
                type="submit"
                className="px-4 py-2 bg-primary-600 text-white text-sm font-medium rounded-lg hover:bg-primary-700 transition-colors"
              >
                Buscar
              </button>
            </div>
          </form>
        )}
      </div>
    </header>
  )
}
