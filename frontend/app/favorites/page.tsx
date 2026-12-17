'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import Image from 'next/image'

interface FavoriteItem {
  id: number
  type: 'team' | 'player' | 'league'
  name: string
  logo?: string
  extra?: string
}

export default function FavoritesPage() {
  const [favorites, setFavorites] = useState<FavoriteItem[]>([])
  const [activeTab, setActiveTab] = useState<'all' | 'team' | 'player' | 'league'>('all')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    try {
      const saved = localStorage.getItem('scorevision_favorites')
      if (saved) {
        setFavorites(JSON.parse(saved))
      } else {
        // Dados de exemplo caso não haja favoritos salvos
        setFavorites([
          { id: 120, type: 'team', name: 'São Paulo', logo: 'https://media.api-sports.io/football/teams/120.png', extra: 'Brasileirão Série A' },
          { id: 124, type: 'team', name: 'Flamengo', logo: 'https://media.api-sports.io/football/teams/124.png', extra: 'Brasileirão Série A' },
          { id: 1001, type: 'player', name: 'Lucas Moura', logo: 'https://media.api-sports.io/football/players/1001.png', extra: 'São Paulo • Meio-campo' },
          { id: 71, type: 'league', name: 'Brasileirão Série A', logo: 'https://media.api-sports.io/football/leagues/71.png', extra: 'Brasil' },
        ])
      }
    } catch {
      setFavorites([])
    } finally {
      setLoading(false)
    }
  }, [])

  const removeFavorite = (id: number, type: string) => {
    const updated = favorites.filter((f) => !(f.id === id && f.type === type))
    setFavorites(updated)
    try {
      localStorage.setItem('scorevision_favorites', JSON.stringify(updated))
    } catch {}
  }

  const filtered = favorites.filter((f) => (activeTab === 'all' ? true : f.type === activeTab))

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-midnight-950">
      <main className="container mx-auto px-4 py-6">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Meus Favoritos</h1>
          <p className="text-sm text-gray-500">Acompanhe seus times, atletas e competições prediletas.</p>
        </div>

        {/* Abas de filtro */}
        <div className="mb-6 flex space-x-2 border-b border-gray-200 dark:border-white/10">
          {(['all', 'team', 'player', 'league'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-4 py-2 text-sm font-medium transition-colors border-b-2 whitespace-nowrap capitalize ${
                activeTab === tab
                  ? 'border-primary-600 text-primary-600'
                  : 'border-transparent text-gray-600 hover:text-gray-900 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              {tab === 'all' && 'Todos'}
              {tab === 'team' && 'Times'}
              {tab === 'player' && 'Jogadores'}
              {tab === 'league' && 'Campeonatos'}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="flex justify-center py-16">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary-600 border-t-transparent"></div>
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-lg border bg-white p-12 text-center dark:border-white/10 dark:bg-midnight-850">
            <span className="text-4xl block mb-2">⭐</span>
            <h3 className="text-lg font-semibold mb-1">Nenhum favorito encontrado</h3>
            <p className="text-sm text-gray-500 mb-4">Adicione clubes, atletas ou ligas para receber alertas e acompanhar resultados.</p>
            <Link
              href="/search"
              className="inline-block px-4 py-2 bg-primary-600 text-white rounded-lg text-sm font-medium hover:bg-primary-700 transition-colors"
            >
              Explorar e Buscar
            </Link>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filtered.map((item) => {
              const linkUrl =
                item.type === 'team'
                  ? `/team/${item.id}`
                  : item.type === 'player'
                  ? `/player/${item.id}`
                  : `/league/${item.id}`

              return (
                <div
                  key={`${item.type}-${item.id}`}
                  className="flex items-center justify-between p-4 rounded-lg border bg-white shadow-sm dark:border-white/10 dark:bg-midnight-850 hover:shadow-md transition-all"
                >
                  <Link href={linkUrl} className="flex items-center space-x-3 flex-1">
                    {item.logo ? (
                      <Image
                        src={item.logo}
                        alt={item.name}
                        width={40}
                        height={40}
                        className="h-10 w-10 object-contain rounded-full bg-gray-50 dark:bg-midnight-800"
                      />
                    ) : (
                      <div className="h-10 w-10 rounded-full bg-primary-100 dark:bg-primary-900/40 flex items-center justify-center font-bold text-primary-600 text-sm">
                        {item.name.slice(0, 2).toUpperCase()}
                      </div>
                    )}
                    <div>
                      <h4 className="font-semibold text-sm line-clamp-1">{item.name}</h4>
                      {item.extra && <p className="text-xs text-gray-500">{item.extra}</p>}
                    </div>
                  </Link>

                  <button
                    onClick={() => removeFavorite(item.id, item.type)}
                    className="p-1.5 text-yellow-500 hover:text-gray-400 transition-colors"
                    title="Remover dos favoritos"
                  >
                    ★
                  </button>
                </div>
              )
            })}
          </div>
        )}
      </main>
    </div>
  )
}
