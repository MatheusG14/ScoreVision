'use client'

import { useState } from 'react'
import { search, Team, Player, League } from '@/lib/api'
import { debounce } from '@/lib/utils'
import Escudo from '@/components/Escudo'
import Image from 'next/image'
import Link from 'next/link'

export default function SearchPage() {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<{
    teams: Team[]
    players: Player[]
    leagues: League[]
  }>({ teams: [], players: [], leagues: [] })
  const [loading, setLoading] = useState(false)

  const debouncedSearch = debounce(async (searchQuery: string) => {
    if (searchQuery.length < 2) {
      setResults({ teams: [], players: [], leagues: [] })
      return
    }

    setLoading(true)
    try {
      const data = await search(searchQuery)
      setResults(data)
    } catch (error) {
      console.error('Erro ao buscar:', error)
    } finally {
      setLoading(false)
    }
  }, 300)

  const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value
    setQuery(value)
    debouncedSearch(value)
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-midnight-950">
      <div className="container mx-auto px-4 py-6">
        <h1 className="mb-6 text-2xl font-bold">Buscar</h1>

        {/* Campo de Busca */}
        <div className="mb-6">
          <input
            type="text"
            value={query}
            onChange={handleSearch}
            placeholder="Buscar times, jogadores ou campeonatos..."
            className="w-full rounded-lg border border-gray-300 px-4 py-3 text-lg focus:outline-none focus:ring-2 focus:ring-primary-500 dark:border-white/10 dark:bg-midnight-800"
            autoFocus
          />
        </div>

        {/* Resultados */}
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary-600 border-t-transparent"></div>
          </div>
        ) : query.length < 2 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <svg
              className="h-12 w-12 text-gray-400"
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
            <p className="mt-2 text-sm text-gray-600 dark:text-slate-400">
              Digite pelo menos 2 caracteres para buscar
            </p>
          </div>
        ) : results.teams.length === 0 && results.players.length === 0 && results.leagues.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <p className="text-sm text-gray-600 dark:text-slate-400">
              Nenhum resultado encontrado para "{query}"
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Times */}
            {results.teams.length > 0 && (
              <div>
                <h2 className="mb-3 text-lg font-semibold">Times</h2>
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {results.teams.map((team) => (
                    <Link
                      key={team.id}
                      href={`/team/${team.id}`}
                      className="flex items-center space-x-3 rounded-lg border bg-white p-4 shadow-sm transition-all hover:shadow-md dark:border-white/10 dark:bg-midnight-850"
                    >
                      <Escudo
                        nome={team.name_pt || team.name}
                        sigla={team.code}
                        logo={team.logo_url}
                        tamanho={40}
                        className="h-10 w-10"
                      />
                      <span className="font-medium">{team.name}</span>
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {/* Jogadores */}
            {results.players.length > 0 && (
              <div>
                <h2 className="mb-3 text-lg font-semibold">Jogadores</h2>
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {results.players.map((player) => (
                    <Link
                      key={player.id}
                      href={`/player/${player.id}`}
                      className="flex items-center space-x-3 rounded-lg border bg-white p-4 shadow-sm transition-all hover:shadow-md dark:border-white/10 dark:bg-midnight-850"
                    >
                      {player.photo_url && (
                        <Image
                          src={player.photo_url}
                          alt={player.name}
                          width={40}
                          height={40}
                          className="h-10 w-10 rounded-full object-cover"
                        />
                      )}
                      <div>
                        <span className="font-medium">{player.name}</span>
                        {player.position && (
                          <span className="ml-2 text-xs text-gray-600 dark:text-slate-400">
                            {player.position}
                          </span>
                        )}
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {/* Campeonatos */}
            {results.leagues.length > 0 && (
              <div>
                <h2 className="mb-3 text-lg font-semibold">Campeonatos</h2>
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {results.leagues.map((league) => (
                    <Link
                      key={league.id}
                      href={`/league/${league.id}`}
                      className="flex items-center space-x-3 rounded-lg border bg-white p-4 shadow-sm transition-all hover:shadow-md dark:border-white/10 dark:bg-midnight-850"
                    >
                      {league.logo_url && (
                        <Image
                          src={league.logo_url}
                          alt={league.name}
                          width={40}
                          height={40}
                          className="h-10 w-10 object-contain"
                        />
                      )}
                      <span className="font-medium">{league.name}</span>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
