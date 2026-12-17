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
    <Link href={`/jogo/${match.id}`} className="block h-full">
      <div className="group flex h-full flex-col rounded-card border border-slate-200 bg-white p-4 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-primary-300 hover:shadow-lg hover:shadow-sky-500/10 dark:border-white/[0.07] dark:bg-midnight-850 dark:hover:border-primary-400/30 dark:hover:bg-midnight-800">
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
            <span className="truncate text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              {match.league_name}
            </span>
          </div>
        )}

        {/* Status */}
        <div className="mb-3 flex items-center justify-between gap-2">
          <span className={cn('inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide', getStatusColor(match.status))}>
            {isLive && (
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-signal opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-signal"></span>
              </span>
            )}
            {isLive ? 'Ao vivo' : getStatusLabel(match.status)}
            {isLive && match.minute && <span className="font-semibold normal-case">{formatMinute(match.minute)}</span>}
          </span>
          {match.stadium && (
            <span className="truncate text-[11px] text-slate-400 dark:text-slate-500">
              {match.stadium}
            </span>
          )}
        </div>

        {/* Placar */}
        <div className="mt-auto flex items-center justify-between gap-3">
          {/* Time da Casa */}
          <div className="flex min-w-0 flex-1 flex-col items-center gap-1.5">
            <Escudo
              nome={match.home_team_name}
              logo={match.home_team_logo}
              tamanho={44}
              className="h-11 w-11 rounded-full bg-slate-100 dark:bg-white/[0.06]"
            />
            <span className="w-full truncate text-center text-sm font-medium text-slate-800 dark:text-slate-100">
              {match.home_team_name}
            </span>
          </div>

          {/* Placar Central */}
          <div className="flex shrink-0 flex-col items-center gap-1">
            {isLive || isFinished ? (
              <div
                className={cn(
                  'flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-2xl font-bold tabular-nums tracking-tight transition-colors',
                  isLive ? 'text-signal' : 'text-slate-900 dark:text-white',
                  scoreChanged && 'score-flash bg-emerald-100 dark:bg-emerald-500/15'
                )}
              >
                <span>{match.home_score}</span>
                <span className="text-slate-300 dark:text-slate-600">-</span>
                <span>{match.away_score}</span>
              </div>
            ) : (
              <div className="text-base font-semibold tabular-nums text-slate-500 dark:text-slate-400">
                {formatTime(match.scheduled_date)}
              </div>
            )}
            {hasXG ? (
              <div className="text-[11px] font-medium tabular-nums text-slate-400 dark:text-slate-500">
                xG {xgHomeNum.toFixed(2)} – {xgAwayNum.toFixed(2)}
              </div>
            ) : null}
          </div>

          {/* Time Visitante */}
          <div className="flex min-w-0 flex-1 flex-col items-center gap-1.5">
            <Escudo
              nome={match.away_team_name}
              logo={match.away_team_logo}
              tamanho={44}
              className="h-11 w-11 rounded-full bg-slate-100 dark:bg-white/[0.06]"
            />
            <span className="w-full truncate text-center text-sm font-medium text-slate-800 dark:text-slate-100">
              {match.away_team_name}
            </span>
          </div>
        </div>
      </div>
    </Link>
  )
}
