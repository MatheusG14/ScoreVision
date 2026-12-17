'use client'

import { useState, useEffect } from 'react'
import { useParams } from 'next/navigation'
import { getPlayerById, Player } from '@/lib/api'
import Image from 'next/image'

export default function PlayerPage() {
  const params = useParams()
  const playerId = parseInt(params.id as string)

  const [player, setPlayer] = useState<Player | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchPlayerData = async () => {
      setLoading(true)
      try {
        const data = await getPlayerById(playerId)
        setPlayer(data.player)
      } catch (error) {
        console.error('Erro ao buscar dados do jogador:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchPlayerData()
  }, [playerId])

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary-600 border-t-transparent"></div>
      </div>
    )
  }

  if (!player) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-gray-600 dark:text-slate-400">Jogador não encontrado</p>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-midnight-950">
      <div className="container mx-auto px-4 py-6">
        {/* Header do Jogador */}
        <div className="mb-6 rounded-lg border bg-white p-6 dark:border-white/10 dark:bg-midnight-850">
          <div className="flex items-center space-x-6">
            {player.photo_url && (
              <Image
                src={player.photo_url}
                alt={player.name}
                width={120}
                height={120}
                className="h-32 w-32 rounded-full object-cover"
              />
            )}
            <div>
              <h1 className="text-2xl font-bold">{player.name}</h1>
              {player.position && (
                <p className="text-gray-600 dark:text-slate-400">{player.position}</p>
              )}
              {player.nationality && (
                <p className="text-gray-600 dark:text-slate-400">{player.nationality}</p>
              )}
              {player.age && (
                <p className="text-sm text-gray-600 dark:text-slate-400">
                  Idade: {player.age} anos
                </p>
              )}
              {player.shirt_number && (
                <p className="text-sm text-gray-600 dark:text-slate-400">
                  Camisa: {player.shirt_number}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Estatísticas da Temporada */}
        <div className="rounded-lg border bg-white p-6 dark:border-white/10 dark:bg-midnight-850">
          <h2 className="mb-4 text-lg font-semibold">Estatísticas da Temporada</h2>
          <p className="text-gray-600 dark:text-slate-400">
            Estatísticas não disponíveis no momento
          </p>
        </div>
      </div>
    </div>
  )
}
