import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { Match } from '@/lib/api'
import Escudo from '@/components/Escudo'
import { formatTime, getStatusLabel, getStatusColor, formatMinute } from '@/lib/utils'
import { cn } from '@/lib/utils'

interface MatchCardProps {
  match: Match
  showLeague?: boolean
}

export default function MatchCard({ match, showLeague = true }: MatchCardProps) {
  const isLive = match.status === 'LIVE' || match.status === 'HT'
  const isFinished = match.status === 'FT'

  const xgHomeNum = Number(match.xg_home || 0)
  const xgAwayNum = Number(match.xg_away || 0)
  const hasXG = xgHomeNum > 0 || xgAwayNum > 0

  // Animação sutil quando o placar muda
  const scoreKey = `${match.home_score}-${match.away_score}`
  const prevScore = useRef(scoreKey)
  const [scoreChanged, setScoreChanged] = useState(false)

  useEffect(() => {
    if (prevScore.current !== scoreKey) {
      prevScore.current = scoreKey
      setScoreChanged(true)
      const t = setTimeout(() => setScoreChanged(false), 1200)
      return () => clearTimeout(t)
    }
  }, [scoreKey])

  return (
    <Link href={`/jogo/${match.id}`}>
      <div className="group rounded-lg border bg-white p-4 shadow-sm transition-all hover:shadow-md dark:border-gray-800 dark:bg-gray-900">
        {/* Cabeçalho do Campeonato */}
        {showLeague && match.league_name && (
          <div className="mb-3 flex items-center space-x-2">
            {match.league_flag && (
              <Image
                src={match.league_flag}
                alt={match.league_name}
                width={20}
                height={15}
                className="rounded"
              />
            )}
            <span className="text-xs font-medium text-gray-600 dark:text-gray-400">
              {match.league_name}
            </span>
          </div>
        )}

        {/* Status */}
        <div className="mb-3 flex items-center justify-between">
          <span className={cn('text-xs font-medium', getStatusColor(match.status))}>
            {isLive && (
              <span className="flex items-center space-x-1">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
                </span>
                <span>AO VIVO</span>
                {match.minute && <span>{formatMinute(match.minute)}</span>}
              </span>
            )}
            {!isLive && getStatusLabel(match.status)}
          </span>
          {match.stadium && (
            <span className="text-xs text-gray-500 dark:text-gray-400">
              {match.stadium}
            </span>
          )}
        </div>

        {/* Placar */}
        <div className="flex items-center justify-between space-x-4">
          {/* Time da Casa */}
          <div className="flex flex-1 flex-col items-center space-y-2">
            <Escudo
              nome={match.home_team_name}
              logo={match.home_team_logo}
              tamanho={40}
              className="h-10 w-10 rounded-full bg-gray-100 dark:bg-gray-800"
            />
            <span className="text-center text-sm font-medium line-clamp-1">
              {match.home_team_name}
            </span>
          </div>

          {/* Placar Central */}
          <div className="flex flex-col items-center space-y-1">
            {isLive || isFinished ? (
              <div
                className={cn(
                  'flex items-center space-x-2 text-2xl font-bold rounded px-2 py-0.5 transition-colors',
                  scoreChanged && 'score-flash bg-green-100 dark:bg-green-950'
                )}
              >
                <span>{match.home_score}</span>
                <span className="text-gray-400">-</span>
                <span>{match.away_score}</span>
              </div>
            ) : (
              <div className="text-lg font-medium text-gray-500 dark:text-gray-400">
                {formatTime(match.scheduled_date)}
              </div>
            )}
            {hasXG ? (
              <div className="flex items-center space-x-2 text-xs text-gray-500 dark:text-gray-400">
                <span>xG: {xgHomeNum.toFixed(2)}</span>
                <span className="text-gray-300">-</span>
                <span>{xgAwayNum.toFixed(2)}</span>
              </div>
            ) : null}
          </div>

          {/* Time Visitante */}
          <div className="flex flex-1 flex-col items-center space-y-2">
            <Escudo
              nome={match.away_team_name}
              logo={match.away_team_logo}
              tamanho={40}
              className="h-10 w-10 rounded-full bg-gray-100 dark:bg-gray-800"
            />
            <span className="text-center text-sm font-medium line-clamp-1">
              {match.away_team_name}
            </span>
          </div>
        </div>
      </div>
    </Link>
  )
}
